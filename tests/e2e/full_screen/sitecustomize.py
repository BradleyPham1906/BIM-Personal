"""V377: the browser suites from before the clean screen start on the full one (every tool in view), as they were written.

Python loads this by itself when its folder is on PYTHONPATH; run_all.py puts it there. A suite that sets the
screen itself keeps what it set.
"""
SET_FULL = ("try{if(!localStorage.getItem('a3dScreen'))"
            "localStorage.setItem('a3dScreen','{\"mode\":\"full\"}');}catch(e){}")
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
