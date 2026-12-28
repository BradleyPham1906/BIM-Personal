#!/usr/bin/env python3
"""bim_phase166d_properties_width_browser_tests.py -- V166d: Properties' width by one press, and its
edge a window splitter.

V166b gave the left panel a width button beside its collapse: WCAG 2.2's 2.5.7 (Dragging Movements)
asks that what a drag does can be done by a single pointer without dragging, and 2.5.8 (Target Size)
excepts a small target when an equivalent control is 24 px. Properties' own edge (V147) had only the
drag and the minimise. Measured in the browser:
  AMENDED FOR V322: on a computer Properties is the left dock's top pane; parts 1 to 4 now measure the dock's
  splitter (its share of the dock) as they measured Properties' edge and button before:
  (was) 1. THE BUTTON, in Properties' header beside the minimise: 30 px; each press widens Properties a step
     -- 240, 320, 400, 480, 560 -- and from the widest back to 240; kept, and the drawing gives up or
     takes the room; its label says where the next press goes; hidden while Properties is minimised;
     the same muted grey as the minimise on both themes; remembered across a reload.
  2. WITHIN WHAT THE SCREEN ALLOWS: the drawing keeps 320 px beside the left panel at its narrowest
     (the left panel gives way to Properties, V166b): on a 1100 px screen the steps stop at 484; the
     drag, End and a width kept on a wider screen stop there too, and the kept width comes back when
     the screen does; mid-drag the left panel gives way as Properties grows.
  3. THE EDGE FROM THE KEYBOARD, the W3C's window splitter: a focusable separator, vertical, controlling
     Properties, named by its header's "Properties", its width its value within what the screen
     allows; the splitter moves the way the arrow points, so Left widens Properties (16 px, Shift 64);
     Home and End; Enter minimises it and puts the focus on the minimise button, whose Enter brings it
     back; the model's keys are left alone while it has the focus.
  4. ANY POINTER: a mouse; a finger on a tablet on its side (CDP touch events), with a 12 px edge it
     can see and a 36 px button; a cancelled drag puts the width back.
  5. WHERE PROPERTIES IS A DRAWER OR A SHEET -- an upright tablet, a phone either way, a window 1024
     px wide or less or 500 px high or less -- no button and no edge; the code's test for "docked" is
     the stylesheet's own query and agrees with the layout at each boundary; the arrow closes the
     drawer or sheet (it shrank them to a 42 px strip where the screen was wider than 900 px) and the
     computer's width is not forced on them.
  6. THE SHELL'S AUDIT reaches Properties' chrome (not its body), counts a focusable edge as a
     control, and knows the button.

The harness never waits without a bound (V123).
"""
import asyncio, json, pathlib, re, sys, traceback
from playwright.async_api import async_playwright

HTML = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else \
    pathlib.Path(__file__).resolve().parents[2] / 'canvas_v10.html'

RAIL, LEFT_MIN, KEEP, R_MIN, R_MAX = 54, 242, 320, 240, 560


def rmax(w):
    """Properties' widest on a screen w px wide, worked out here: the drawing keeps 320 px beside the
    rail and the left panel at its narrowest."""
    return max(R_MIN, min(R_MAX, w - RAIL - LEFT_MIN - KEEP))


def steps_from(w, mx):
    """The widths a run of presses goes through from w, by the rule V166b set for the left panel."""
    out = []
    for _ in range(7):
        nx = next((s for s in (240, 320, 400, 480, 560) if s > w and s <= mx), None)
        w = nx if nx is not None else (mx if w < mx else R_MIN)
        out.append(w)
    return out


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
        errs, warns = [], []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: warns.append(m.text) if m.type == 'warning' and '[BIM]' in m.text else None)
        await within(page.goto('file://' + str(HTML)), 'goto')
        await page.wait_for_timeout(2300)

        async def safe(js, arg=None, pg=None):
            p = pg or page
            try:
                return await within(p.evaluate(js, arg) if arg is not None else p.evaluate(js), 'evaluate ' + js[:50])
            except Stalled:
                raise
            except Exception as e:
                print('      (evaluate failed: %s)' % str(e)[:200])
                return None

        has = await safe("()=>window.__acad3dV166d")
        ck(bool(has) and 'rightstep' in has and 'rightedgekeys' in has and 'rightdocked' in has and 'auditproperties' in has,
           "__acad3dV166d marker is present (%s)" % (has or '')[:60])
        if not has:
            print("\n%d/%d checks passed\nRESULT: FAIL" % (ck.n - len(ck.bad), ck.n))
            await browser.close()
            return 1

        async def rp(pg=None):
            return await safe("()=>window.__a3dRightPanel()", pg=pg) or {}

        async def geo(pg=None):
            # Properties, its edge, its button, the drawing between the panels, and what is kept; the left
            # panel's width eases over 0.18 s, so it is read once that has settled (V84)
            try:
                await (pg or page).wait_for_function("()=>{var p=document.getElementById('a3d-leftpanel');return !p||!p.getAnimations||p.getAnimations().length===0;}", timeout=4000)
            except Exception:
                print('      (the left panel was still moving after 4 s)')
            return await safe("""()=>{var r=document.getElementById('a3d-right'),rr=r.getBoundingClientRect(),a=document.getElementById('acad3d').getBoundingClientRect(),
              g=r.querySelector('.a3d-rgrip'),gr=g?g.getBoundingClientRect():{left:0,right:0,width:0},b=r.querySelector('[data-rpwidth]'),br=b?b.getBoundingClientRect():{left:0,right:0,width:0,height:0},
              m=document.getElementById('a3d-rminbtn'),mr=m?m.getBoundingClientRect():{left:0},c=document.querySelector('#a3d-viewport canvas')||document.querySelector('#acad3d canvas'),
              lp=document.getElementById('a3d-leftpanel');
              return {w:Math.round(rr.width),rl:Math.round(rr.left),draw:Math.round(rr.left-a.left),al:Math.round(a.left),lw:lp?Math.round(lp.getBoundingClientRect().width):null,
                cw:c?Math.round(c.getBoundingClientRect().width):null,store:localStorage.getItem('acad3dRightPanel'),
                gl:gr.left,gw:gr.width,gd:g?getComputedStyle(g).display:null,now:g?g.getAttribute('aria-valuenow'):null,vmin:g?g.getAttribute('aria-valuemin'):null,vmax:g?g.getAttribute('aria-valuemax'):null,
                bd:b?getComputedStyle(b).display:null,bw:Math.round(br.width),bh:Math.round(br.height),bl:br.left,br:br.right,ml:mr.left,
                label:b?b.getAttribute('aria-label'):null,title:b?b.title:null,min:document.body.classList.contains('a3d-rmin'),pos:getComputedStyle(r).position,rd:getComputedStyle(r).display};}""", pg=pg) or {}

        def kept(g):
            # the width kept in this browser, from Properties' own record
            try:
                return json.loads(g.get('store') or '{}').get('w')
            except ValueError:
                return 'unreadable'

        async def press(pg=None, n=1):
            p = pg or page
            for _ in range(n):
                await safe("()=>{var b=document.querySelector('#a3d-right [data-rpwidth]');if(b)b.click();}", pg=p)
                await p.wait_for_timeout(250)

        try:
            # ---------------------------------------------------------------------------------
            # AMENDED FOR V322 (the owner, 2026-11-29, Revit's frame): on a computer Properties is the left dock's
            # top pane, so its width is the left panel's (V166b: its button, edge and keys) and what is sized on its
            # own is its share of the dock, by the splitter between it and the Project Browser. Parts 1 to 4 hold
            # the splitter to what V166d held Properties' edge to: a single-pointer alternative to the drag (WCAG
            # 2.2 2.5.7), the W3C's window splitter from the keyboard, the model's keys left alone, any pointer.
            async def share(pg=None):
                return await safe("""()=>{var g=document.getElementById('a3d-docksplit'),d=document.getElementById('a3d-dockprops');
                  return {f:+localStorage.getItem('a3dDockSplit')||null,now:g.getAttribute('aria-valuenow'),h:Math.round(d.getBoundingClientRect().height),
                    role:g.getAttribute('role'),or:g.getAttribute('aria-orientation'),ctl:g.getAttribute('aria-controls'),name:g.getAttribute('aria-label'),
                    tab:g.tabIndex,vmin:g.getAttribute('aria-valuemin'),vmax:g.getAttribute('aria-valuemax'),bg:getComputedStyle(g).backgroundColor};}""", pg=pg) or {}

            async def sp_at(pg=None):
                return await safe("()=>{var r=document.getElementById('a3d-docksplit').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}", pg=pg)

            print("\n-- 1. the dock's splitter, a window splitter")
            await safe("()=>{localStorage.removeItem('a3dDockSplit');window.__a3dSetLeftWidth(null);window.dispatchEvent(new Event('resize'));}")
            await page.wait_for_timeout(300)
            s0 = await share()
            ck(s0.get('role') == 'separator' and s0.get('or') == 'horizontal' and s0.get('ctl') == 'a3d-dockprops' and s0.get('name') and s0.get('tab') == 0
               and s0.get('now') == '45' and s0.get('vmin') == '15' and s0.get('vmax') == '85',
               "a focusable horizontal separator controlling Properties, named, its share its value: 45 of 15 to 85 (%s)" % s0)

            print("\n-- 2. a press without a drag, the alternative to dragging")
            seen = []
            for k in range(4):
                c = await sp_at()
                await page.mouse.click(c[0], c[1])
                await page.wait_for_timeout(450)
                seen.append((await share()).get('now'))
            ck(seen == ['60', '30', '45', '60'], "each press gives Properties the next share: 60, 30, 45, 60, kept (%s)" % seen)
            hs = [await share()]
            c = await sp_at()
            await page.mouse.dblclick(c[0], c[1])
            await page.wait_for_timeout(450)
            ck((await share()).get('now') == '45', "a double click puts it back to 45, the press before it not counted")

            print("\n-- 3. from the keyboard")
            await safe("()=>document.getElementById('a3d-docksplit').focus()")
            ks = []
            for key in ('ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'Home', 'Enter'):
                await page.keyboard.press(key)
                await page.wait_for_timeout(80)
                ks.append((await share()).get('now'))
            ck(ks == ['50', '55', '50', '85', '15', '30'], "Down gives Properties 5 more, Up 5 less, End the most, Home the least, Enter the next step (%s)" % ks)
            fb = (await share()).get('bg')
            ck(fb == 'rgb(37, 99, 201)',   # AMENDED FOR V403: the named accent
               "focused from the keyboard, the splitter shows it (%s)" % fb)
            leak = await safe("""()=>{var n=0,f=function(){n++;};document.addEventListener('keydown',f);var g=document.getElementById('a3d-docksplit');
              ['w','f','Delete','ArrowLeft'].forEach(function(k){g.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));});document.removeEventListener('keydown',f);return n;}""")
            ck(leak == 0, "the keys are the splitter's: none reaches the model's shortcuts (%s)" % leak)
            await safe("()=>document.getElementById('a3d-docksplit').blur()")

            print("\n-- 4. any pointer")
            c = await sp_at()
            h0 = (await share()).get('h')
            await page.mouse.move(c[0], c[1])
            await page.mouse.down()
            await page.mouse.move(c[0], c[1] + 60, steps=5)
            await page.mouse.up()
            await page.wait_for_timeout(450)
            h1 = (await share()).get('h')
            ck(h0 and h1 and abs((h1 - h0) - 60) < 4, "a mouse drags it 60 px down: Properties 60 px taller, no press step after the drag (%s to %s)" % (h0, h1))
            c2 = await browser.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
            p2 = await c2.new_page()
            p2.on('pageerror', lambda e: errs.append(str(e)))
            await within(p2.goto('file://' + str(HTML)), 'goto tablet on its side')
            await p2.wait_for_timeout(2300)
            await p2.evaluate("()=>{localStorage.removeItem('a3dDockSplit');window.dispatchEvent(new Event('resize'));}")
            await p2.wait_for_timeout(200)
            t = await sp_at(p2)
            await p2.touchscreen.tap(t[0], t[1])
            await p2.wait_for_timeout(450)
            ck((await share(p2)).get('now') == '60', "a finger on a tablet on its side: a tap gives the next share (%s)" % (await share(p2)).get('now'))
            await c2.close()
            await safe("()=>{localStorage.removeItem('a3dDockSplit');window.dispatchEvent(new Event('resize'));}")

            print("\n-- 5. where Properties is a drawer or a sheet")
            mr = await safe("""()=>{var out=[];[].forEach.call(document.styleSheets,function(s){var rs;try{rs=s.cssRules;}catch(e){return;}
              [].forEach.call(rs,function(r){if(r.type!==4)return;[].forEach.call(r.cssRules,function(q){if(q.selectorText&&q.selectorText.indexOf('.a3d-rpwbtn')>=0&&q.style.display==='none'&&q.selectorText.indexOf('.a3d-rgrip')>=0)out.push(r.conditionText||r.media.mediaText);});});});return out;}""") or []
            mq = (await rp()).get('mq') or ''
            ck(len(mr) == 1 and re.sub(r'\s', '', mr[0]) == re.sub(r'\s', '', mq) and mq,
               "one rule hides the edge and the button, and its query is the code's own (%s, %s)" % (mr, mq))
            await safe("()=>window.__a3dRightSetWidth(400)")
            sizes = ((1500, 950), (1025, 700), (1024, 700), (1300, 501), (1300, 500), (1000, 800), (932, 430), (844, 390), (820, 1180), (390, 844), (1180, 820))
            agree, rows = True, []
            for (vw, vh) in sizes:
                await page.set_viewport_size({'width': vw, 'height': vh})
                await page.wait_for_timeout(250)
                await safe("()=>{var r=document.getElementById('a3d-right');if(getComputedStyle(r).position==='absolute'||getComputedStyle(r).position==='fixed')r.classList.add('open');}")
                await page.wait_for_timeout(120)
                s, g = await rp(), await geo()
                docked = g.get('pos') not in ('absolute', 'fixed')
                want = vw > 1024 and vh > 500
                indock = await safe("()=>document.getElementById('a3d-dockprops').contains(document.getElementById('a3d-right'))")
                # AMENDED FOR V322: where it was docked at the right it is now in the left dock, as wide as the left
                # panel, with neither the old button nor the old edge; the 400 kept is not forced on it there either
                ok = (s.get('docked') is docked is want and bool(indock) is want and g.get('bd') == 'none' and g.get('gd') == 'none'
                      and (g.get('w') == g.get('lw') if want else g.get('w') != 400))
                if not ok:
                    rows.append((vw, vh, docked, s.get('docked'), g.get('bd'), g.get('gd'), g.get('w')))
                agree = agree and ok
                await safe("()=>document.getElementById('a3d-right').classList.remove('open')")
            ck(agree, "in the left dock only over 1024 px wide and 500 high, the code agreeing with the layout at %d sizes; no old button or edge anywhere; the 400 kept is not forced on the dock, a drawer or a sheet (%s)"
               % (len(sizes), rows[:3] or 'all agree'))
            await page.set_viewport_size({'width': 1500, 'height': 950})
            await page.wait_for_timeout(300)
            await safe("()=>window.__a3dRightSetWidth(null)")
            for nm, vw, vh, tch in (('a window 1000 by 800', 1000, 800, False), ('a phone on its side wider than 900', 932, 430, True), ('a short window', 1280, 480, False),
                                    ('an upright tablet', 820, 1180, True), ('a phone', 390, 844, True)):
                c3 = await browser.new_context(viewport={'width': vw, 'height': vh}, has_touch=tch, is_mobile=tch and vw < 700)
                p3 = await c3.new_page()
                p3.on('pageerror', lambda e: errs.append(str(e)))
                await within(p3.goto('file://' + str(HTML)), 'goto ' + nm)
                await p3.wait_for_timeout(2300)
                await p3.evaluate("()=>{window.__a3dColumnAt([10,10],0,0.4,0.4,3);var s=window.__a3dState().objs;window.__a3dSelectFor([s[s.length-1].id]);window.__a3dRefreshProps();}")
                await p3.evaluate("()=>{var b=document.querySelector('.a3d-rdrawerbtn');if(b&&getComputedStyle(b).display!=='none')b.click();else document.getElementById('a3d-right').classList.add('open');}")
                await p3.wait_for_timeout(300)
                o = await geo(p3)
                await p3.evaluate("()=>document.getElementById('a3d-rminbtn').click()")
                await p3.wait_for_timeout(300)
                c = await geo(p3)
                ck(o.get('rd') != 'none' and o.get('pos') in ('absolute', 'fixed') and o.get('bd') == 'none' and o.get('gd') == 'none'
                   and c.get('rd') == 'none' and c.get('min') is False and (c.get('store') or '{}').find('"min":true') < 0,
                   "%s: Properties opens as a drawer or sheet with no button and no edge, and its arrow closes it rather than minimise it (%s)"
                   % (nm, [o.get('pos'), o.get('bd'), o.get('gd'), c.get('rd'), c.get('min'), c.get('w')]))
                await c3.close()

            # ---------------------------------------------------------------------------------
            print("\n-- 6. the shell's audit")
            au = await safe("()=>window.__a3dShellAudit()") or {}
            ck(au.get('ok') is True and not au.get('unclaimed'), "the shell's audit knows Properties' chrome and the dock's splitter (%s)" % au.get('unclaimed'))
            inj = await safe("""()=>{var h=document.querySelector('#a3d-right .a3d-palhd'),b=document.createElement('button'),s=document.createElement('div'),f=document.createElement('button');
              b.textContent='Stray';b.className='a3d-stray1';h.appendChild(b);var a1=window.__a3dShellAudit();b.remove();
              s.setAttribute('role','separator');s.tabIndex=0;s.className='a3d-stray2';s.style.cssText='display:block;width:6px;height:20px';h.appendChild(s);var a2=window.__a3dShellAudit();s.remove();
              f.textContent='Field';f.className='a3d-stray3';document.getElementById('a3d-propsbody').appendChild(f);var a3=window.__a3dShellAudit();f.remove();
              var cls=function(a){return (a.unclaimed||[]).map(function(u){return u.cls;});};return [a1.ok,cls(a1),a2.ok,cls(a2),a3.ok,cls(a3)];}""") or []
            ck(len(inj) == 6 and inj[0] is False and 'a3d-stray1' in inj[1], "it reaches Properties' header: a stray button there is reported (%s)" % inj[:2])
            ck(len(inj) == 6 and inj[2] is False and 'a3d-stray2' in inj[3], "a focusable edge counts as a control: a stray one is reported (%s)" % inj[2:4])
            ck(len(inj) == 6 and inj[4] is True and not inj[5], "Properties' body is not the shell's: a button there is left to its own phase (%s)" % inj[4:])

            ck(not errs, "no page errors (%s)" % errs[:3])
            ck(not warns, "nothing went wrong quietly: no [BIM] warnings (%s)" % warns[:3])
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
