"""V377: the browser suites from before the clean screen start on the full one (every tool in view), as they were written.

Python loads this by itself when its folder is on PYTHONPATH; run_all.py puts it there. A suite that sets the
screen itself keeps what it set.
"""
# It answers the app's own question instead of writing the browser's storage first: a script that touches localStorage
# before the page has started can leave the page, after a reload, reading an older copy of it (measured, V378: the app then
# opened an empty project at 15 reloads in 36, and at none in 36 without).
SET_FULL = ("(function(){var get=Storage.prototype.getItem;Storage.prototype.getItem=function(k){"
            "var v=get.apply(this,arguments);return v!==null?v:k==='a3dScreen'?'{\"mode\":\"full\"}':"
            "k==='a3dUserInterface'?'{\"tabs\":true}':v;};})()")   # V389: and the tabs at the bottom, which start hidden
try:
    from playwright._impl._browser import Browser
except ImportError:
    Browser = None

if Browser is not None:
    _new_context = Browser.new_context

    async def new_context(self, *args, **kwargs):
        context = await _new_context(self, *args, **kwargs)
        await context.add_init_script(SET_FULL)
        return context

    Browser.new_context = new_context
