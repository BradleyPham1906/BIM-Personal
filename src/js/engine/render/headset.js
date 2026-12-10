  /* ================= __acad3dV274: XR-1, the headset view, the pure part =================
     docs/research/research-devices-xr.md and docs/work-orders/v274/SPEC.md. A cardboard viewer's settings read from its
     QR link, the lenses placed on the screen, each eye's field of view, the head from the motion sensors, re-centring,
     and what the device supports. Each function is a work order, added below as it is built; none uses another file's
     names, except bimHsDistort, used by bimHsEyeTan in this file. */

function bimHsUrlBytes(url) {
  var qs, parts, part, eq, name, value, p, s, t, out, i, j;
  p = null;
  if (typeof url !== 'string') { return null; }
  j = url.indexOf('?');
  if (j < 0) { return null; }
  qs = url.substring(j + 1);
  j = qs.indexOf('#');
  if (j >= 0) { qs = qs.substring(0, j); }
  parts = qs.split('&');
  for (j = 0; j < parts.length; j++) {
    part = parts[j];
    eq = part.indexOf('=');
    if (eq < 0) { name = part; value = ''; } else { name = part.substring(0, eq); value = part.substring(eq + 1); }
    if (name === 'p') { p = value; break; }
  }
  if (p === null || p === '') { return null; }
  s = p.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4 !== 0) { s = s + '='; }
  try { t = atob(s); } catch (e) { return null; }
  out = new Uint8Array(t.length);
  for (i = 0; i < t.length; i++) { out[i] = t.charCodeAt(i); }
  return out;
}

function bimHsProfileDecode(bytes) {
  var ERR = { error: 'the viewer settings could not be read' }, P = { vendor: '', model: '', sl: 0.039, il: 0.064, fov: [60, 60, 60, 60], valign: 'bottom', tl: 0.035, k: [0.34, 0.55], button: 'magnet' }, fov = [], k = [], len, i, key, shift, b, field, wire, value, n, start, j, v;
  if (bytes === null || bytes.length === 0) { return ERR; }
  len = bytes.length; i = 0;
  while (i < len) {
    key = 0; shift = 0;
    while (true) { if (i >= len) { return ERR; } b = bytes[i]; i = i + 1; key = key + ((b & 0x7f) << shift); if ((b & 0x80) === 0) { break; } shift = shift + 7; }
    field = Math.floor(key / 8); wire = key & 7;
    if (wire === 3 || wire === 4 || wire === 6 || wire === 7) { return ERR; }
    if (wire === 0) {
      value = 0; shift = 0;
      while (true) { if (i >= len) { return ERR; } b = bytes[i]; i = i + 1; value = value + ((b & 0x7f) << shift); if ((b & 0x80) === 0) { break; } shift = shift + 7; }
      if (field === 11 && value >= 0 && value <= 2) { P.valign = ['bottom', 'center', 'top'][value]; }
      else if (field === 12 && value >= 0 && value <= 3) { P.button = ['none', 'magnet', 'touch', 'indirect'][value]; }
    } else if (wire === 1) { i = i + 8; if (i > len) { return ERR; } }
    else if (wire === 2) {
      n = 0; shift = 0;
      while (true) { if (i >= len) { return ERR; } b = bytes[i]; i = i + 1; n = n + ((b & 0x7f) << shift); if ((b & 0x80) === 0) { break; } shift = shift + 7; }
      start = i; i = i + n; if (i > len) { return ERR; }
      if (field === 1 || field === 2) { v = ''; for (j = start; j < i; j++) { v = v + String.fromCharCode(bytes[j]); } if (field === 1) { P.vendor = v; } else { P.model = v; } }
      else if (field === 5 || field === 7) { j = start; while (j < i) { v = new DataView(new Uint8Array([bytes[j], bytes[j + 1], bytes[j + 2], bytes[j + 3]]).buffer).getFloat32(0, true); j = j + 4; v = Math.round(v * 1000000) / 1000000; if (field === 5) { fov.push(v); } else { k.push(v); } } if (j !== i) { return ERR; } }
    } else if (wire === 5) {
      if (i + 4 > len) { return ERR; }
      v = new DataView(new Uint8Array([bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]]).buffer).getFloat32(0, true);
      i = i + 4; v = Math.round(v * 1000000) / 1000000;
      if (field === 3) { P.sl = v; } else if (field === 4) { P.il = v; } else if (field === 6) { P.tl = v; } else if (field === 7) { k.push(v); }
    }
  }
  if (fov.length === 4) { P.fov = fov; }
  if (k.length >= 1) { P.k = k; }
  return P;
}

function bimHsDistort(k, t) {
  var r, p, i;
  r = t;
  p = 1;
  for (i = 0; i < k.length; i++) {
    p = p * t * t;
    r = r + k[i] * t * p;
  }
  return r;
}

function bimHsLayout(P, S) {
  var mpp, dx, bezel, tb, y;
  mpp = 0.0254 / S.ppi;
  dx = P.il / 2 / mpp;
  bezel = typeof S.bezel === 'number' ? S.bezel : 0.004;
  tb = (P.tl - bezel) / mpp;
  y = P.valign === 'bottom' ? tb : P.valign === 'center' ? S.h / 2 : S.h - tb;
  return { mpp: mpp, lensL: [S.w / 2 - dx, y], lensR: [S.w / 2 + dx, y] };
}

function bimHsEyeTan(P, S, L, eye) {
  var c, halfW, x0, x1, dl, dr, db, dt, fov;
  c = eye === 'left' ? L.lensL : L.lensR;
  halfW = S.w / 2;
  x0 = eye === 'left' ? 0 : halfW;
  x1 = eye === 'left' ? halfW : S.w;
  dl = (c[0] - x0) * L.mpp;
  dr = (x1 - c[0]) * L.mpp;
  db = c[1] * L.mpp;
  dt = (S.h - c[1]) * L.mpp;
  fov = P.fov;
  return {
    left: Math.min(eye === 'left' ? Math.tan(fov[0] * Math.PI / 180) : Math.tan(fov[1] * Math.PI / 180), bimHsDistort(P.k, dl / P.sl)),
    right: Math.min(eye === 'left' ? Math.tan(fov[1] * Math.PI / 180) : Math.tan(fov[0] * Math.PI / 180), bimHsDistort(P.k, dr / P.sl)),
    bottom: Math.min(Math.tan(fov[2] * Math.PI / 180), bimHsDistort(P.k, db / P.sl)),
    top: Math.min(Math.tan(fov[3] * Math.PI / 180), bimHsDistort(P.k, dt / P.sl))
  };
}

function bimHsHeadQuat(alpha, beta, gamma, screenDeg) {
  var c1, s1, c2, s2, c3, s3, q, o, turn;
  if (alpha === null || alpha === undefined || beta === null || beta === undefined || gamma === null || gamma === undefined) {
    return null;
  }
  function product(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  c1 = Math.cos(beta * Math.PI / 360);
  s1 = Math.sin(beta * Math.PI / 360);
  c2 = Math.cos(alpha * Math.PI / 360);
  s2 = Math.sin(alpha * Math.PI / 360);
  c3 = Math.cos(-gamma * Math.PI / 360);
  s3 = Math.sin(-gamma * Math.PI / 360);
  q = product([s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3], [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  o = -(screenDeg || 0) * Math.PI / 360;
  turn = [0, 0, Math.sin(o), Math.cos(o)];
  return product(q, turn);
}

function bimHsYaw(q) {
  var fx, fz;
  fx = -2 * (q[0] * q[2] + q[3] * q[1]);
  fz = -(1 - 2 * (q[0] * q[0] + q[1] * q[1]));
  if (Math.abs(fx) < 1e-9 && Math.abs(fz) < 1e-9) { return 0; }
  return Math.atan2(-fx, -fz);
}

function bimHsRecentre(q, yaw) {
  var s, c, x, y, z, w;
  s = Math.sin(-yaw / 2);
  c = Math.cos(-yaw / 2);
  x = q[0];
  y = q[1];
  z = q[2];
  w = q[3];
  return [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y];
}

function bimHsSupport(env) {
  var notes;
  notes = [];
  if (!env.secure) { notes.push('Open the app over https to use the headset.'); }
  if (!env.webgl2) { notes.push('This browser cannot draw the headset view (no WebGL 2).'); }
  if (!env.motion) { notes.push('This device has no motion sensors the page can read; drag to look around.'); }
  if (!env.standalone) { notes.push('Add the app to your Home Screen for a full-screen headset view.'); }
  return { ok: env.secure && env.webgl2, notes: notes };
}
export {
  bimHsEyeTan, bimHsHeadQuat, bimHsLayout, bimHsProfileDecode, bimHsRecentre, bimHsSupport, bimHsUrlBytes,
  bimHsYaw
};
