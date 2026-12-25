"""V353 C-09. Compare the top-level WASI worker over file and loopback HTTP."""
import os,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[4]
os.chdir(root)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(srv.server_port)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1500,'height':940})
    page.on('pageerror',lambda e:print("Page error",e))
    for url in [(root/'canvas_v10.html').as_uri(),base+'/canvas_v10.html']:
        page.goto(url)
        out=page.evaluate("""async () => {
          const dir=new URL('runtime/bimcraft-app/0.13.0/assets/',location.href).href;
          const lib=dir+'apps/bimcraft/0.13/addons/python/lib/';
          const rt=dir+'vendor/cpython-wasi/3.14.7/';
          try {
            const {createPyHost}=await import(lib+'client.js');
            let log='';
            const host=createPyHost({workerUrl:lib+'worker.js',runtime:{wasm:rt+'python.wasm',stdlib:rt+'python-stdlib.zip'},onOutput:(_,s)=>log+=s});
            const result=await host.run({source:'print(6*7)',app:'Design',tools:[],timeMs:25000});
            host.dispose();return {result,log};
          } catch(e) {return String(e);}
        }""")
        print(url.split(':')[0],out)
        if url.startswith('http:'):
            assert isinstance(out,dict) and out['log'].strip()=='42',out
    browser.close()

srv.shutdown()
