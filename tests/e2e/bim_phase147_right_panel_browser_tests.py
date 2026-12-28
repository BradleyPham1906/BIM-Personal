#!/usr/bin/env python3
"""bim_phase147_right_panel_browser_tests.py -- V147: the right panel, redesigned.

Measured in the browser, not read from the stylesheet:
  1. TOKENS: the panel's colours come from one set of variables, redefined for the light theme.
  2. THE GRID: group headers in sentence case on a hairline, not uppercase boxes; every row's label
     and value inside the panel's padding; every input the same height; one button shape.
  3. RESIZE (V322): in the left dock, its width the left panel's, the drawing taking the room given up;
     its share of the dock by the splitter, remembered across a reload; a double click resets it.
  4. OFF AND ON (V322): View > User Interface, remembered; the header still says Properties.
  5. LONG LISTS end in Show all.

The harness never waits without a bound (V123).
"""
import asyncio, pathlib, re, sys, traceback
from playwright.async_api import async_playwright

HTML = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else \
    pathlib.Path(__file__).resolve().parents[2] / 'canvas_v10.html'


class Checks:
    def __init__(self):
        self.n, self.bad = 0, []

    def __call__(self, cond, msg):
        self.n += 1
        if not cond:
            self.bad.append(msg)
        print(('  ok    ' if cond else '  FAIL  ') + msg)


CK = Checks()
STALL = 90


class Stalled(Exception):
    pass


async def within(aw, what):
    try:
        return await asyncio.wait_for(aw, STALL)
    except asyncio.TimeoutError:
        raise Stalled(what)


async def run():
    ck = CK
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 1500, 'height': 950})
        page = await ctx.new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await within(page.goto('file://' + str(HTML)), 'goto')
        await page.wait_for_timeout(2300)

        async def safe(js, arg=None):
            try:
                return await within(page.evaluate(js, arg) if arg is not None else page.evaluate(js), 'evaluate ' + js[:50])
            except Stalled:
                raise
            except Exception as e:
                print('      (evaluate failed: %s)' % str(e)[:200])
                return None

        has = await safe("()=>window.__acad3dV147")
        ck(bool(has) and 'resizable' in has and 'paneltokens' in has, "__acad3dV147 marker is present (%s)" % has)
        if not has:
            print("\n%d/%d checks passed\nRESULT: FAIL" % (ck.n - len(ck.bad), ck.n))
            await browser.close()
            return 1
        mv = re.search(r"var BIM_APP_VERSION=\{v:'V(\d+)'", HTML.read_text(encoding='utf-8'))
        ck(mv and int(mv.group(1)) >= 147, "the app says V147 or later (%s)" % (mv and mv.group(1)))

        async def width():
            return await safe("()=>document.getElementById('a3d-right').getBoundingClientRect().width")

        async def canvas_w():
            return await safe("()=>{var c=document.querySelector('#a3d-viewport canvas')||document.querySelector('canvas');return c.getBoundingClientRect().width;}")

        try:
            cid = await safe("()=>{window.__a3dColumnAt([10,10],0,0.4,0.4,3);var s=window.__a3dState().objs;return s[s.length-1].id;}")
            await safe("(i)=>{window.__a3dSelectFor([i]);window.__a3dRefreshProps();}", cid)
            await page.wait_for_timeout(150)

            print("\n-- 1. tokens")
            tok = await safe("()=>{var s=getComputedStyle(document.getElementById('a3d-right'));return [s.getPropertyValue('--pp-bg').trim(),s.getPropertyValue('--pp-text').trim(),s.backgroundColor];}")
            ck(tok and tok[0] == '#1d2125' and tok[2] == 'rgb(29, 33, 37)', "the panel's surface is its token (%s)" % tok)
            lt = await safe("()=>{document.body.classList.add('light-theme');var s=getComputedStyle(document.getElementById('a3d-right'));var r=[s.getPropertyValue('--pp-bg').trim(),s.backgroundColor,getComputedStyle(document.querySelector('#a3d-right .a3d-plabel')).color];document.body.classList.remove('light-theme');return r;}")
            ck(lt and lt[0] == '#fff' and lt[1] == 'rgb(255, 255, 255)' and lt[2] == 'rgb(86, 93, 102)', "the light theme redefines the same tokens (%s)" % lt)

            print("\n-- 2. the grid")
            g = await safe("""()=>{var e=document.querySelector('#a3d-right .a3d-pgrp'),s=getComputedStyle(e);
              return {tt:s.textTransform,fs:s.fontSize,bg:s.backgroundColor,bt:s.borderTopWidth,text:e.firstChild.textContent};}""")
            ck(g and g['tt'] == 'none' and g['fs'] == '12px' and g['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and g['bt'] == '1px',
               "group headers: sentence case, 12 px, no box, a hairline above (%s)" % g)
            box = await safe("""()=>{var b=document.getElementById('a3d-propsbody').getBoundingClientRect(),cs=getComputedStyle(document.getElementById('a3d-propsbody')),
              right=b.right-parseFloat(cs.paddingRight)-(document.getElementById('a3d-propsbody').offsetWidth-document.getElementById('a3d-propsbody').clientWidth),left=b.left+parseFloat(cs.paddingLeft),bad=[];
              [].forEach.call(document.querySelectorAll('#a3d-right .a3d-prow'),function(r){var x=r.getBoundingClientRect();if(x.width&&(x.right>right+0.5||x.left<left-0.5))bad.push([r.textContent.slice(0,20),x.left,x.right,left,right]);
                [].forEach.call(r.querySelectorAll('input,select,button'),function(c){var y=c.getBoundingClientRect();if(y.width&&y.right>right+0.5)bad.push([r.textContent.slice(0,20),'control',y.right,right]);});});
              return {n:document.querySelectorAll('#a3d-right .a3d-prow').length,bad:bad};}""")
            ck(box and box['n'] > 8 and not box['bad'], "every row and control inside the panel's padding (%d rows; %s)" % (box and box['n'], box and box['bad'][:2]))
            hs = await safe("""()=>[].map.call(document.querySelectorAll('#a3d-right .a3d-pval input[type=number],#a3d-right .a3d-pval input[type=text],#a3d-right .a3d-pval select'),function(e){return Math.round(e.getBoundingClientRect().height);}).filter(function(h){return h>0;})""") or []
            ck(len(hs) >= 4 and len(set(hs)) == 1 and hs[0] == 26, "every input the same height, 26 px (%s)" % sorted(set(hs)))
            bs = await safe("""()=>[].map.call(document.querySelectorAll('#a3d-propsbody button'),function(e){var s=getComputedStyle(e);return s.borderTopLeftRadius+'/'+Math.round(e.getBoundingClientRect().height);}).filter(function(x){return !/\\/0$/.test(x);})""") or []
            ck(bs and all(b.startswith('8px/') for b in bs), "one button shape, the 8 px corner every button has since V403 (%s)" % sorted(set(bs)))
            th = await safe("()=>{var n=document.querySelector('#a3d-right .a3d-ptypename');return n?[getComputedStyle(n).fontSize,n.textContent]:null;}")
            ck(th and th[0] == '13px' and th[1].startswith('Column'), "the element's name heads the panel, 13 px (%s)" % th)
            pc = await safe("()=>document.querySelectorAll('#a3d-propsbody [data-propf]').length")
            ck(pc and pc > 5, "the controls keep their data attributes (%d)" % pc)

            # AMENDED FOR V322 (the owner, 2026-11-29, Revit's frame): on a computer Properties is no longer a
            # panel at the right with its own edge and minimise; it is the left dock's top pane, its width the
            # left panel's (V166b), its height shared with the Project Browser by the dock's splitter, and it
            # is turned off and on in View > User Interface. Sections 3 and 4 measure that.
            print("\n-- 3. resize: in the left dock")
            dk = await safe("""()=>{var r=document.getElementById('a3d-right'),d=document.getElementById('a3d-dockprops'),lp=document.getElementById('a3d-leftpanel'),c=document.getElementById('a3d-canvas').parentElement.getBoundingClientRect();
              return {docked:!!d&&d.contains(r),w:Math.round(r.getBoundingClientRect().width),lw:Math.round(lp.getBoundingClientRect().width),right:Math.round(c.right),vw:innerWidth,
                grip:getComputedStyle(r.querySelector('.a3d-rgrip')).display,min:getComputedStyle(document.getElementById('a3d-rminbtn')).display};}""") or {}
            ck(dk.get('docked') and abs(dk.get('w', 0) - dk.get('lw', 0)) <= 1 and dk.get('right') == dk.get('vw'),
               "Properties is the left dock's top pane, as wide as the left panel; the drawing runs to the right edge (%s)" % dk)
            ck(dk.get('grip') == 'none' and dk.get('min') == 'none', "docked, the old right edge and minimise give way to the dock's own (%s)" % [dk.get('grip'), dk.get('min')])
            c0 = await canvas_w()
            await safe("()=>window.__a3dSetLeftWidth(380)")
            await page.wait_for_timeout(400)
            w1, c1 = await width(), await canvas_w()
            ck(abs(w1 - 380) <= 1 and abs((c0 - c1) - (380 - dk.get('lw', 242))) < 3,
               "the left panel set to 380 px: Properties is 380 px and the drawing gives up the room (%s, %s)" % (w1, c0 - c1))
            hp = await safe("()=>document.getElementById('a3d-dockprops').getBoundingClientRect().height")
            sp = await safe("()=>{var r=document.getElementById('a3d-docksplit').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}")
            await page.mouse.move(sp[0], sp[1])
            await page.mouse.down()
            await page.mouse.move(sp[0], sp[1] + 40, steps=4)
            await page.mouse.move(sp[0], sp[1] + 90, steps=4)
            await page.mouse.up()
            await page.wait_for_timeout(150)
            hp1 = await safe("()=>document.getElementById('a3d-dockprops').getBoundingClientRect().height")
            ck(hp1 and hp and abs((hp1 - hp) - 90) < 4, "dragging the dock's splitter 90 px down gives Properties 90 px more (%s to %s)" % (hp, hp1))
            await page.wait_for_timeout(300)
            await within(page.reload(), 'reload')
            await page.wait_for_timeout(2300)
            ck(abs((await width()) - 380) <= 1 and abs((await safe("()=>document.getElementById('a3d-dockprops').getBoundingClientRect().height")) - hp1) < 3,
               "its width and its share of the dock are remembered across a reload")
            sp = await safe("()=>{var r=document.getElementById('a3d-docksplit').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}")
            await page.mouse.dblclick(sp[0], sp[1])
            await page.wait_for_timeout(150)
            ck(abs((await safe("()=>+localStorage.getItem('a3dDockSplit')")) - 0.45) < 0.001, "a double click on the splitter puts the share back to 45%")
            await safe("()=>window.__a3dSetLeftWidth(null)")

            print("\n-- 4. turned off and on: View > User Interface")
            hd = await safe("()=>document.querySelector('#a3d-right .a3d-palhd').textContent.trim()")
            await page.click('#a3d-ribbon [data-ribui]')
            await page.click('.a3d-uimenu [data-uiitem="props"]')
            await page.wait_for_timeout(150)
            st = await safe("()=>[getComputedStyle(document.getElementById('a3d-dockprops')).display,Math.round(document.querySelector('#a3d-leftpanel .a3d-tree').getBoundingClientRect().height)]")
            ck('Properties' in hd and st and st[0] == 'none' and st[1] > 600, "Properties off: the Project Browser takes the dock; the header said Properties (%s)" % st)
            await page.wait_for_timeout(300)
            await within(page.reload(), 'reload')
            await page.wait_for_timeout(2300)
            ck(await safe("()=>getComputedStyle(document.getElementById('a3d-dockprops')).display") == 'none', "off is remembered across a reload")
            await page.click('#a3d-ribbon [data-ribui]')
            await page.click('.a3d-uimenu [data-uiitem="props"]')
            await page.wait_for_timeout(150)
            ck(await safe("()=>getComputedStyle(document.getElementById('a3d-dockprops')).display") != 'none' and await safe("()=>getComputedStyle(document.getElementById('a3d-propsbody')).display") != 'none',
               "and the same item brings it back")
            await safe("(i)=>{window.__a3dSelectFor([i]);window.__a3dRefreshProps();}", cid)

            print("\n-- 5. long lists")
            await safe("()=>{for(var i=0;i<20;i++)window.__a3dSketch('poly',[[i*3,40],[i*3+1,40],[i*3+1,41]]);window.__a3dSelectFor([]);window.__a3dSetPropTab('project');window.__a3dRefreshProps();}")
            await page.wait_for_timeout(150)
            n0 = await safe("()=>document.querySelectorAll('#a3d-propsbody [data-histchanges] [data-histkey]').length")
            btn = await safe("()=>{var b=document.querySelector('#a3d-propsbody [data-histact=\"all\"]');return b?b.textContent:null;}")
            ck(n0 == 12 and btn and btn.startswith('Show all '), "a long list shows twelve, then Show all (%s, %s)" % (n0, btn))
            await page.click('#a3d-propsbody [data-histact="all"]')
            await page.wait_for_timeout(120)
            n1 = await safe("()=>document.querySelectorAll('#a3d-propsbody [data-histchanges] [data-histkey]').length")
            ck(n1 and n1 > 12 and str(n1) in btn, "Show all shows them all (%s)" % n1)

            # a narrow screen keeps its own layout
            await safe("()=>window.__a3dRightSetWidth(380)")
            ck(await safe("()=>document.getElementById('a3d-right').style.width") == '380px', "a width saved on a wide screen")
            await page.set_viewport_size({'width': 800, 'height': 900})
            await page.wait_for_timeout(200)
            ck(await safe("()=>document.getElementById('a3d-right').style.width") == '', "on a narrow screen the remembered width is not forced on the drawer")
            print("\n-- 6. a phone and a tablet")
            for nm, w, h in (('phone', 390, 844), ('tablet', 820, 1180)):
                c2 = await browser.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=(w < 700))
                p2 = await c2.new_page()
                p2.on('pageerror', lambda e: errs.append(str(e)))
                await within(p2.goto('file://' + str(HTML)), 'goto ' + nm)
                await p2.wait_for_timeout(2300)
                await p2.evaluate("()=>{window.__a3dColumnAt([10,10],0,0.4,0.4,3);var s=window.__a3dState().objs;window.__a3dSelectFor([s[s.length-1].id]);window.__a3dRefreshProps();}")
                closed = await p2.evaluate("()=>getComputedStyle(document.getElementById('a3d-right')).display")
                await p2.click('.a3d-rdrawerbtn')
                await p2.wait_for_timeout(300)
                r = await p2.evaluate("()=>{var e=document.getElementById('a3d-right'),b=e.getBoundingClientRect(),g=document.querySelector('#a3d-right .a3d-rgrip');return {l:b.left,t:b.top,w:b.width,h:b.height,r:b.right,bt:b.bottom,grip:getComputedStyle(g).display,bar:getComputedStyle(document.querySelector('#a3d-right .a3d-rsheetbar')).display};}")
                ih = await p2.evaluate("()=>[].map.call(document.querySelectorAll('#a3d-right .a3d-pval input[type=number],#a3d-right .a3d-pval select'),function(e){return Math.round(e.getBoundingClientRect().height);}).filter(function(x){return x>0;})")
                if nm == 'phone':
                    ck(closed == 'none' and abs(r['l']) < 1 and abs(r['w'] - w) < 1 and abs(r['bt'] - h) < 1 and abs(r['h'] - 0.62 * h) < 2 and r['bar'] == 'flex',
                       "phone: Properties opens as a sheet the width of the screen, 62%% of its height, with a grab bar (%s)" % r)
                    await p2.click('#a3d-right .a3d-rsheetbar')
                    await p2.wait_for_timeout(300)
                    hh = await p2.evaluate("()=>document.getElementById('a3d-right').getBoundingClientRect().height")
                    ck(abs(hh - 0.92 * h) < 2, "the grab bar raises it to 92%% (%s)" % hh)
                else:
                    ck(closed == 'none' and abs(r['w'] - 340) < 1 and abs(r['r'] - w) < 1 and r['bar'] == 'none', "tablet: a 340 px drawer from the right (%s)" % r)
                ck(r['grip'] == 'none', "%s: no resize edge" % nm)
                ck(ih and min(ih) >= 36, "%s: inputs a finger can hit, 36 px (%s)" % (nm, sorted(set(ih))))
                await p2.click('#a3d-rminbtn')
                await p2.wait_for_timeout(200)
                st = await p2.evaluate("()=>[getComputedStyle(document.getElementById('a3d-right')).display,document.body.classList.contains('a3d-rmin')]")
                ck(st == ['none', False], "%s: the panel's arrow closes it, not minimise it (%s)" % (nm, st))
                await c2.close()
            ck(not errs, "no page errors (%s)" % errs[:3])
        except Stalled as e:
            ck(False, "the harness stalled at: %s" % e)
        except Exception:
            traceback.print_exc()
            ck(False, "the suite ran to its end")
        await browser.close()
    print("\n%d/%d checks passed" % (ck.n - len(ck.bad), ck.n))
    print("RESULT: " + ("PASS" if not ck.bad else "FAIL"))
    return 0 if not ck.bad else 1


if __name__ == '__main__':
    sys.exit(asyncio.run(run()))
