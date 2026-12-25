"""Browser coverage for V353–361. Run with Python Playwright and Chromium."""
import os,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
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
    page.set_default_timeout(7000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(base+'/canvas_v10.html')
    page.wait_for_function('window.__a3dPg && !!window.__a3dRunCmd')
    ev=page.evaluate
    def el(q): return page.locator('#a3d-pg '+q)
    def ds(key): return el('[data-ds='+key+']')
    def run(cmd): ev('(c)=>{window.__a3dRunCmd(c)}',cmd)
    run('bubbles')
    ev(r"""()=>window.__a3dPg.csv('Use,Area,Count,Window\nLobby,22,1,0\nOffice,18,2,1\nMeeting,16,1,1\nWC,8,1,0\nKitchen,14,1,1\n')""")
    el('[data-pgact="tab:matrix"]').click()
    el('[data-ad-method]').select_option('aldep')
    el('[data-pgm="0|1"]').select_option('A')
    assert el('[data-pgm="1|0"]').input_value()=='A'
    print('matrix OK')
    run('layouts')
    el('[data-ly=order]').select_option('corelap')
    assert 'ALDEP score' in el('[data-ly=score]').inner_text()
    el('[data-ad=compare]').click()
    print('options',el('[data-ad-status]').inner_text())
    assert el('[data-use]').count()>=2
    depth=ev('()=>__a3dUndoDepth()')
    el('[data-use="0"]').click()
    rooms=ev('()=>__a3dPg.rooms()')
    assert len(rooms)==6 and ev('()=>__a3dUndoDepth()')==depth+1
    el('[data-lyact=place]').click()
    assert [r['id'] for r in rooms]==ev('()=>__a3dPg.rooms().map(o=>o.id)')
    def drag(dx,dy):
        canvas=el('canvas[data-lycv]')
        canvas.scroll_into_view_if_needed()
        pt=canvas.evaluate("""c=>{let v=c.adView,b=c.getBoundingClientRect();return [b.left+v.x*b.width/c.width,b.top+v.y*b.height/c.height]}""")
        page.mouse.move(*pt)
        page.mouse.down()
        page.mouse.move(pt[0]+dx,pt[1]+dy,steps=3)
        page.mouse.up()
    depth=ev('()=>__a3dUndoDepth()')
    drag(35,35)
    print('drag',el('[data-ad-status]').inner_text(),el('[data-ly=score]').inner_text())
    assert ev('()=>__a3dUndoDepth()')==depth+1
    run('undo')
    assert ev('()=>__a3dPg.rooms()')==rooms
    drag(-400,-250)
    assert ev('()=>__a3dUndoDepth()')==depth and 'Fresh bands' in el('[data-ad-status]').inner_text()
    ev("""()=>__a3dTestSetObjs([{id:'shell',t:'room',name:'L plate',area:228,y:0,col:'#d4d4d4',pos:[0,0,0],levelId:'lvl-0',pts:[[0,0],[18,0],[18,8],[12,8],[12,15],[0,15]]}])""")
    run('layouts')
    el('[data-ad-source]').select_option('shell')
    el('[data-ad=solve]').click()
    print('grid',el('[data-ad-results]').inner_text())
    el('[data-use]').first.click()
    assert 'spare' in el('[data-ly=score]').inner_text()
    drag(-10,-8)
    assert 'spare' in el('[data-ly=score]').inner_text()
    ev("""()=>{const ring=[[0,0],[8,0],[8,8],[0,8]];
       __a3dFloorAt(ring,0,0.25,'post-tensioned');
       document.querySelector('#a3d-lvladd').click();
       __a3dFloorAt(ring,3);
    }""")
    run('layouts')
    el('[data-ad-source]').select_option('stack')
    el('details summary').click()
    el('[data-ad-zone]').select_option('no')
    el('[data-unit=unitWidth]').fill('4')
    el('[data-unit=unitDepth]').fill('20')
    el('[data-ad=screen]').click()
    assert 'NYC unit width' in el('[data-ad-results]').inner_text()
    assert 'zoning eligibility' in el('[data-ad-results]').inner_text()
    el('details summary').click()
    el('[data-ad=solve]').click()
    print('stack',el('[data-ad-status]').inner_text(),el('[data-ad-results]').inner_text())
    el('[data-use]').first.click()
    assert 'Vertical cost' in el('[data-ly=score]').inner_text()
    assert len(set(ev('()=>__a3dTestObjs().filter(o=>o.gen).map(o=>o.levelId)')))==2
    el('[data-ad-floor]').select_option('1')
    assert ev("()=>JSON.parse(__a3dProjectEnvelope()).data.buildings[0].progGraph.adaptive.floors.length")==2
    run('sitedesign')
    for k,v in [('rain','1.2'),('acres','2.5'),('impervious','60')]: ds(k).fill(v)
    ds('water').click()
    print('water',ds('volume').inner_text())
    assert '6425.1' in ds('volume').inner_text()
    ds('edition').select_option('2015')
    ds('water').click()
    assert abs(float(ds('volume').inner_text().split('Filter ')[1].split()[0])-5354.25)<0.06
    ds('parking').click()
    print('parking',ds('counts').inner_text())
    assert '142 stalls' in ds('counts').inner_text()
    ev(r"""()=>__a3dSurveyImport('1,0,0,1,A\n2,0,40,1,B\n3,30,40,1,C\n4,30,0,1,D','PNEZD','m')""")
    ds('sample').click()
    print('terrain',ds('profile').inner_text())
    for x,y in [(210,100),(320,120),(260,160)]:ds('map').click(position={'x':x,'y':y})
    ds('route').click()
    print(ds('profile').inner_text())
    assert 'm total' in ds('profile').inner_text()
    run('civilcraft')
    page.wait_for_function("()=>document.querySelector('.a3d-cca-frame')?.contentWindow.civilcraft?.project?.state",timeout=30000)
    # Allow initial ground exchange to finish before editing the test lot.
    page.wait_for_timeout(2000)
    ev("""()=>{document.querySelector('.a3d-cca-frame').contentWindow.civilcraft.project.state.parking=[
        {id:'pk1',name:'Test lot',boundary:[{x:0,y:0},{x:230,y:0},{x:230,y:180},{x:0,y:180}],opts:{angle:90,region:'us',grade:false}}]}""")
    run('civilcraft')
    run('sitedesign')
    ds('lot').select_option('0')
    ds('parking').click()
    page.wait_for_function("()=>document.querySelector('[data-ds=counts]').textContent.length>0")
    print('civil',ds('counts').inner_text())
    assert 'stalls' in ds('counts').inner_text() and ds('lotcv').is_visible()
    run('designtools')
    el('[data-dt-list]').select_option('adjacency')
    el('[data-dt-run]').click()
    assert 'tcr' in el('[data-dt-out]').inner_text()
    el('[data-dt-file]').set_input_files({'name':'test.py','mimeType':'text/plain','buffer':b'# input n: integer(1..20) = 7 | Copies\nimport cadcraft\nprint(cadcraft.inputs["n"] * 6)\nprint(len(cadcraft.programme()["items"]))'})
    el('[data-dt-key=n]').wait_for()
    el('[data-dt-run]').click()
    page.wait_for_function("()=>{let t=document.querySelector('[data-dt-out]').textContent;return t && !t.startsWith('Starting')}",timeout=60000)
    page.wait_for_function("()=>document.querySelector('[data-dt-out]').textContent.trim().endsWith('5')")
    print('python',el('[data-dt-out]').inner_text())
    assert el('[data-dt-out]').inner_text().split()==['42','5'] and not errors,errors
    assert ev("()=>typeof document.querySelector('.a3d-bca-frame').contentWindow.bimcraftControl.tool==='function'")
    # The Programme selector can differ from the active modelling level.
    ev('()=>__a3dAddBuilding()')
    run('layouts')
    el('[data-pgb]').select_option('bldg-0')
    el('[data-ad=fresh]').click()
    el('[data-use]').first.click()
    assigned=ev('()=>__a3dTestObjs().filter(o=>o.gen).map(o=>o.levelId)')
    assert len(assigned)==6 and set(assigned)=={'lvl-0'},assigned
    assert not errors,errors
    browser.close()
srv.shutdown()
