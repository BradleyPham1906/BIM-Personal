/* V363 research, teammates.md: two measurements in headless Chromium (data, never a suite).
   1. Snapshot sizes: a 1024x768 canvas drawn like a model view (flat fills, lines, text) and one drawn like a site photo
      (per-pixel noise over gradients), each encoded as PNG and as JPEG at quality 0.8. Writes the bytes to OUT_DIR for
      teammates-bcf-size.cjs to zip.
   2. WebRTC signalling by hand: the size of an offer's SDP with one data channel, after ICE gathering, with no STUN server
      (host candidates only) and the bytes once deflated and base64url'd, against a QR code's capacity.
   Run: node teammates-browser.cjs <out_dir>   (Playwright from /opt/node-tools, Chromium from /opt/pw-browsers) */
'use strict';
var path = require('path'), fs = require('fs');
var pw = require('/opt/node-tools/node_modules/playwright');
var OUT = process.argv[2] || path.join(process.cwd(), 'out');
fs.mkdirSync(OUT, { recursive: true });

(async function () {
  var browser = await pw.chromium.launch();
  var page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  console.log('chromium', browser.version());

  var shots = await page.evaluate(async function () {
    function draw(kind, seed) {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 768;
      var g = c.getContext('2d'), i, x, y, r = seed;
      function rnd() { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }
      if (kind === 'model') {
        g.fillStyle = '#e8ecef'; g.fillRect(0, 0, 1024, 768);
        for (i = 0; i < 60; i++) {
          g.fillStyle = 'hsl(' + Math.floor(rnd() * 360) + ',20%,' + Math.floor(50 + rnd() * 30) + '%)';
          x = rnd() * 900; y = rnd() * 650; g.fillRect(x, y, 40 + rnd() * 200, 20 + rnd() * 120);
          g.strokeStyle = '#333'; g.strokeRect(x, y, 40 + rnd() * 200, 20 + rnd() * 120);
        }
        g.fillStyle = '#c00'; g.beginPath(); g.arc(512, 384, 12, 0, 7); g.fill();
        g.font = '16px sans-serif'; g.fillStyle = '#000'; g.fillText('Pin 7: crack at bearing, girder G2', 530, 380);
      } else {
        var im = g.createImageData(1024, 768), d = im.data;
        for (i = 0; i < d.length; i += 4) {
          var p = i / 4, px = p % 1024, py = (p / 1024) | 0, n = rnd() * 40;
          d[i] = 90 + px / 12 + n; d[i + 1] = 100 + py / 10 + n; d[i + 2] = 110 + (px + py) / 20 + n; d[i + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      }
      return c;
    }
    function bytes(c, type, q) {
      return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { ok(Array.from(new Uint8Array(a))); }); }, type, q); });
    }
    var out = {};
    var m = draw('model', 7), p = draw('photo', 11);
    out.model_png = await bytes(m, 'image/png'); out.model_jpg = await bytes(m, 'image/jpeg', 0.8);
    out.photo_png = await bytes(p, 'image/png'); out.photo_jpg = await bytes(p, 'image/jpeg', 0.8);
    return out;
  });
  Object.keys(shots).forEach(function (k) {
    var f = path.join(OUT, k.replace('_', '.'));
    fs.writeFileSync(f, Buffer.from(shots[k]));
    console.log('snapshot', k, shots[k].length, 'bytes');
  });

  var sdp = await page.evaluate(async function () {
    var pc = new RTCPeerConnection({ iceServers: [] });
    pc.createDataChannel('bcf');
    var done = new Promise(function (ok) {
      pc.onicegatheringstatechange = function () { if (pc.iceGatheringState === 'complete') ok(); };
      setTimeout(ok, 5000);
    });
    await pc.setLocalDescription(await pc.createOffer());
    await done;
    var s = pc.localDescription.sdp;
    var raw = new TextEncoder().encode(s);
    var z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    var cands = s.split('\n').filter(function (l) { return l.indexOf('a=candidate') === 0; }).length;
    return { sdpBytes: raw.length, deflated: z.length, base64url: Math.ceil(z.length / 3) * 4, candidates: cands };
  });
  console.log('webrtc offer (no STUN):', JSON.stringify(sdp));
  console.log('QR capacity, version 40, level L, byte mode: 2953 bytes; level M: 2331 (ISO/IEC 18004 table, as reprinted by the qrcode libraries)');
  await browser.close();
})().catch(function (e) { console.error(e); process.exit(1); });
