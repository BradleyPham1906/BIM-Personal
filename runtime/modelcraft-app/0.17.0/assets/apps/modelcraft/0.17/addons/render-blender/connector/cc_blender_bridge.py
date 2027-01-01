# SPDX-License-Identifier: GPL-3.0-or-later
"""
cc_blender_bridge.py -- the connector between CadCraft and your own Blender (add-on "Blender (Cycles)").

    blender --background --factory-startup --python cc_blender_bridge.py [-- --port 8766] [--origin https://example.test]

It listens on 127.0.0.1 only and prints a token to paste into CadCraft once. A request must carry that token and come from a
CadCraft page. A render request is the hand-off package (scene.usdc + cadcraft-render.json + pictures) and a few typed numbers;
the connector writes them into a fresh temporary folder and runs a second Blender with the render script that sits beside this
file (never a script from the request). Keep the two files together. Stop with Ctrl+C.
"""
import argparse
import hmac
import json
import os
import re
import secrets
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, 'cc_blender_render.py')
ORIGINS = {'https://getcadcraft.com', 'tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'}
MAX_BODY = 768 * 1024 * 1024
FILE_OK = re.compile(r'\.(usd[caz]?|json|png|jpe?g|hdr|exr|ies)$', re.I)
TOKEN_FILE = os.path.join(os.path.expanduser('~'), '.cadcraft-blender-token')


def blender_binary():
    env = os.environ.get('CC_BLENDER')
    if env:
        return env
    import bpy   # inside Blender
    return bpy.app.binary_path


def load_token():
    try:
        with open(TOKEN_FILE, encoding='ascii') as f:
            t = f.read().strip()
        if len(t) >= 32:
            return t
    except OSError:
        pass
    t = secrets.token_hex(16)
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='ascii') as f:
        f.write(t)
    return t


def rel_ok(name):
    return (isinstance(name, str) and 0 < len(name) <= 200 and not name.startswith('/') and '\\' not in name and ':' not in name
            and all(p not in ('', '.', '..') for p in name.split('/')) and bool(FILE_OK.search(name)))


def whole(v, low, high):
    if isinstance(v, bool) or not isinstance(v, int) or not low <= v <= high:
        raise ValueError('number out of range')
    return v


def unpack(body, folder):
    """[4 bytes: header length][header JSON {job, files: [{name, size}]}][the files, one after another]. Returns the job."""
    if len(body) < 4:
        raise ValueError('short')
    n = struct.unpack('<I', body[:4])[0]
    head = json.loads(body[4:4 + n].decode('utf-8'))
    at = 4 + n
    for entry in head['files']:
        name, size = entry['name'], whole(entry['size'], 0, MAX_BODY)
        if not rel_ok(name) or at + size > len(body):
            raise ValueError('bad file')
        path = os.path.join(folder, *name.split('/'))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(body[at:at + size])
        at += size
    j = head['job']
    return {
        'format': 'cadcraft-engine-job-1', 'engine': 'cycles', 'output': 'png',
        'device': 'cpu' if j.get('device') == 'cpu' else 'gpu', 'manifest': 'cadcraft-render.json', 'out': 'out',
        'width': whole(j['width'], 16, 8192), 'height': whole(j['height'], 16, 8192), 'samples': whole(j['samples'], 1, 8192),
        'denoise': bool(j.get('denoise', True)),
    }


class Job:
    def __init__(self, folder):
        self.folder, self.progress, self.state, self.error, self.proc = folder, 0.0, 'running', '', None

    def run(self):
        cmd = [blender_binary(), '--background', '--factory-startup', '-noaudio', '--python-exit-code', '3',
               '--python', SCRIPT, '--', os.path.join(self.folder, 'cc-engine-job.json')]
        tail = []
        try:
            self.proc = subprocess.Popen(cmd, cwd=self.folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace')
            if self.state == 'cancelled':
                self.proc.kill()
            for line in self.proc.stdout:
                tail = (tail + [line.rstrip()])[-12:]
                if line.startswith('CCPROGRESS '):
                    try:
                        self.progress = max(0.0, min(1.0, float(line.split()[1])))
                    except (ValueError, IndexError):
                        pass
                elif line.startswith('CCERROR '):
                    self.error = line.split(None, 1)[1].strip()[:60]
            code = self.proc.wait()
            if self.state != 'cancelled':
                ok = code == 0 and os.path.isfile(os.path.join(self.folder, 'out', 'result.png'))
                self.state = 'done' if ok else 'failed'
                if not ok:
                    self.error = self.error or 'blender_failed'
                    print('\n'.join(tail), file=sys.stderr, flush=True)
        except OSError as e:
            self.state, self.error = 'failed', 'blender_not_started'
            print(e, file=sys.stderr, flush=True)


class Bridge:
    def __init__(self, token, origins):
        self.token, self.origins, self.job, self.jobs, self.lock = token, origins, None, {}, threading.Lock()

    def drop(self, key):
        job = self.jobs.pop(key, None)
        if job:
            job.state = 'cancelled'
            if job.proc and job.proc.poll() is None:
                job.proc.kill()
                job.proc.wait()
            shutil.rmtree(job.folder, ignore_errors=True)


def handler(bridge, port):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def cors(self):
            origin = self.headers.get('Origin', '')
            if origin in bridge.origins or re.match(r'^https?://(localhost|127\.0\.0\.1)(:\d+)?$', origin):
                self.send_header('Access-Control-Allow-Origin', origin)
                self.send_header('Access-Control-Allow-Headers', 'x-cc-token, content-type')
                self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
                self.send_header('Access-Control-Allow-Private-Network', 'true')
                self.send_header('Vary', 'Origin')
                return True
            return not origin

        def reply(self, code, body=b'', kind='application/json'):
            if isinstance(body, dict):
                body = json.dumps(body).encode()
            self.send_response(code)
            self.cors()
            self.send_header('Content-Type', kind)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(body)

        def allowed(self):
            # the Host check stops a web page that points its own name at 127.0.0.1
            if self.headers.get('Host', '') not in ('127.0.0.1:%d' % port, 'localhost:%d' % port):
                self.reply(403, {'error': 'host'})
                return False
            if not self.cors_origin_ok():
                self.reply(403, {'error': 'origin'})
                return False
            if not hmac.compare_digest(self.headers.get('x-cc-token', '').encode(), bridge.token.encode()):
                self.reply(401, {'error': 'token'})
                return False
            return True

        def cors_origin_ok(self):
            origin = self.headers.get('Origin', '')
            return not origin or origin in bridge.origins or bool(re.match(r'^https?://(localhost|127\.0\.0\.1)(:\d+)?$', origin))

        def do_OPTIONS(self):
            self.reply(204 if self.cors_origin_ok() else 403)

        def do_GET(self):
            if not self.allowed():
                return
            if self.path == '/hello':
                return self.reply(200, {'bridge': 'cadcraft-blender', 'version': 1})
            m = re.match(r'^/job/([0-9a-f]{16})(/result)?$', self.path)
            job = m and bridge.jobs.get(m.group(1))
            if not job:
                return self.reply(404, {'error': 'no_job'})
            if not m.group(2):
                return self.reply(200, {'state': job.state, 'progress': job.progress, 'error': job.error})
            if job.state != 'done':
                return self.reply(409, {'error': 'not_done'})
            with open(os.path.join(job.folder, 'out', 'result.png'), 'rb') as f:
                return self.reply(200, f.read(), 'image/png')

        def do_POST(self):
            if not self.allowed():
                return
            if self.path != '/render':
                return self.reply(404, {'error': 'not_found'})
            try:
                size = int(self.headers.get('Content-Length', '0'))
            except ValueError:
                size = 0
            if not 4 < size <= MAX_BODY:
                return self.reply(413, {'error': 'too_big'})
            body = self.rfile.read(size)
            with bridge.lock:
                if any(j.state == 'running' for j in bridge.jobs.values()):
                    return self.reply(409, {'error': 'busy'})
                for key in list(bridge.jobs):
                    bridge.drop(key)
                folder = tempfile.mkdtemp(prefix='cadcraft-blender-')
                try:
                    spec = unpack(body, folder)
                    os.makedirs(os.path.join(folder, 'out'), exist_ok=True)
                    with open(os.path.join(folder, 'cc-engine-job.json'), 'w', encoding='utf-8') as f:
                        json.dump(spec, f)
                except (ValueError, KeyError, TypeError, OSError, UnicodeError):
                    shutil.rmtree(folder, ignore_errors=True)
                    return self.reply(400, {'error': 'bad_package'})
                key = secrets.token_hex(8)
                job = bridge.jobs[key] = Job(folder)
                threading.Thread(target=job.run, daemon=True).start()
            self.reply(200, {'job': key})

        def do_DELETE(self):
            if not self.allowed():
                return
            m = re.match(r'^/job/([0-9a-f]{16})$', self.path)
            if m:
                bridge.drop(m.group(1))
            self.reply(204)
    return Handler


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=8766)
    ap.add_argument('--origin', action='append', default=[])
    inside = 'bpy' in sys.modules   # Blender's own arguments come before '--'
    args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [] if inside else sys.argv[1:])
    bridge = Bridge(load_token(), ORIGINS | set(args.origin))
    server = ThreadingHTTPServer(('127.0.0.1', args.port), handler(bridge, args.port))
    print('\nCadCraft Blender connector on http://127.0.0.1:%d\nToken: %s\n(paste it into CadCraft once; stop with Ctrl+C)\n' % (args.port, bridge.token), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        for key in list(bridge.jobs):
            bridge.drop(key)


if __name__ == '__main__':
    main()
