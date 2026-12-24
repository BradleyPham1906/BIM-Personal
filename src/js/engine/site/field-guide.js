

  /* ================= __acad3dV224: Track E, field work: positions without GPS and step-by-step instructions, the pure part =================
     docs/research/research-field-autonomy.md and docs/work-orders/v224/SPEC.md. Bearings, where two meet, a position from
     several sightings with its spread, the next field step. Each function is a work order, added below as it is built;
     none uses another file's names. */

function bimFeBearing(a, b) {
  var az = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
  return (az + 360) % 360;
}

function bimFeIntersect(p1, az1, p2, az2) {
  var a = az1 * Math.PI / 180, b = az2 * Math.PI / 180;
  var ax = Math.sin(a), ay = Math.cos(a), bx = Math.sin(b), by = Math.cos(b);
  var det = ax * by - ay * bx, dx = p2[0] - p1[0], dy = p2[1] - p1[1], t, u;
  if (Math.abs(det) < 1e-9) return null;
  t = (dx * by - dy * bx) / det;
  u = (dx * ay - dy * ax) / det;
  if (t < -1e-12 || u < -1e-12) return null;
  return [p1[0] + t * ax, p1[1] + t * ay];
}

function bimFeResect(target, obs) {
  var hits = [], i, j, p, x = 0, y = 0, max2 = 0, dx, dy;
  for (i = 0; i < obs.length; i++) for (j = i + 1; j < obs.length; j++) {
    p = bimFeIntersect(obs[i].from, obs[i].az, obs[j].from, obs[j].az);
    if (p) { hits.push(p); x += p[0]; y += p[1]; }
  }
  if (!hits.length) return null;
  x /= hits.length; y /= hits.length;
  for (i = 0; i < hits.length; i++) {
    dx = hits[i][0] - x; dy = hits[i][1] - y;
    max2 = Math.max(max2, dx * dx + dy * dy);
  }
  return {p: [x, y], spread: Math.sqrt(max2), pairs: hits.length};
}

function bimFeNext(steps, done) {
  var complete = Object.create(null), blocked = [], i, step;
  for (i = 0; i < done.length; i++) complete[done[i]] = true;
  for (i = 0; i < steps.length; i++) {
    step = steps[i];
    if (complete[step.id]) continue;
    if ((step.after || []).every(function (id) { return complete[id]; })) {
      return {next: step.id, blocked: blocked};
    }
    blocked.push(step.id);
  }
  return {next: null, blocked: blocked};
}
