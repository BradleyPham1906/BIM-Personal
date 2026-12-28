/* V414: a group of Properties, open: on the clean screen each is a line until it is pressed */
export async function openGroup(p, key) {
  const h = p.locator('#a3d-propsbody [data-a3dpgrp="' + key + '"]');
  if ((await h.count()) && (await h.getAttribute('aria-expanded')) !== 'true') { await h.click(); await p.waitForTimeout(300); }
}
