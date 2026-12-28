"""asks.py -- V417: the app asks in its own box (#a3d-filedlg, ui/ask.js) where it used the browser's. answer_asks(page, heard)
answers each as the checks answered the browser's: heard(message) hears "title text" and returns True for the button, False for
Cancel. A question for a name is given window.__askName when a check has set one. Call it before the page is opened."""
import inspect

_WATCH = """(() => {
  const seen = new WeakSet();
  const look = () => { const d = document.getElementById('a3d-filedlg'); if (!d || seen.has(d) || !d.querySelector('[data-a3dfd="yes"]')) return; seen.add(d);
    window.__heardAsk(d.querySelector('.a3d-filedlg-t').textContent + ' ' + d.querySelector('.a3d-filedlg-x').textContent)
      .then((yes) => { const i = d.querySelector('input'); if (i && window.__askName) i.value = window.__askName; const b = d.querySelector('[data-a3dfd="' + (yes ? 'yes' : 'cancel') + '"]'); if (b) b.click(); }); };
  new MutationObserver(look).observe(document, { childList: true, subtree: true });
})()"""


async def answer_asks(page, heard):
    async def got(message):
        r = heard(message)
        return bool(await r if inspect.isawaitable(r) else r)
    await page.expose_function('__heardAsk', got)
    await page.add_init_script(_WATCH)
