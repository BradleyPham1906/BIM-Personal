

  /* ================= __acad3dV355: Alternatives compared, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v355/SPEC.md. A seeded random generator and shuffle, shared walls, a layout's measures, its arrangement's signature, dominance and the Pareto set. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimAltRng(seed) {
    var a = seed >>> 0;
    return function () {
      var t;
      a = (a + 0x6D2B79F5) >>> 0;
      t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function bimAltShuffle(arr, seed) {
    var result = arr.slice(), random = bimAltRng(seed), i, j, tmp;
    for (i = result.length - 1; i > 0; i--) {
      j = Math.floor(random() * (i + 1));
      tmp = result[i];
      result[i] = result[j];
      result[j] = tmp;
    }
    return result;
  }

  function bimRectShared(p, q) {
    var length = 0;
    if (Math.abs(p.x + p.w - q.x) <= 1e-6 || Math.abs(q.x + q.w - p.x) <= 1e-6) {
      length += Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
    }
    if (Math.abs(p.y + p.h - q.y) <= 1e-6 || Math.abs(q.y + q.h - p.y) <= 1e-6) {
      length += Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x));
    }
    return length;
  }

  function bimAltMetrics(rects, targets, M, values, door) {
    var m = {score: 0, required: 0, met: 0, forbidden: 0, worstAspect: 1, maxAreaError: 0};
    if (!(door > 0)) door = 1;
    rects.forEach(function (r, i) {
      var j, shared, letter;
      m.worstAspect = Math.max(m.worstAspect, r.w / r.h, r.h / r.w);
      if (targets[i] > 0) m.maxAreaError = Math.max(m.maxAreaError, Math.abs(r.w * r.h / targets[i] - 1));
      for (j = i + 1; j < rects.length; j++) {
        shared = bimRectShared(r, rects[j]);
        letter = M[i][j];
        if (letter === 'A') {
          m.required++;
          if (shared >= door) m.met++;
        }
        if (letter === 'X' && shared > 0) m.forbidden++;
        if (shared >= door && Object.prototype.hasOwnProperty.call(values, letter)) m.score += values[letter];
      }
    });
    return m;
  }

  function bimAltSignature(rects, door) {
    var pairs = [], i, j;
    if (!(door > 0)) door = 1;
    for (i = 0; i < rects.length; i++) {
      for (j = i + 1; j < rects.length; j++) {
        if (bimRectShared(rects[i], rects[j]) >= door) pairs.push(i + '-' + j);
      }
    }
    return pairs.join(',');
  }

  function bimAltDominates(a, b, keys, senses) {
    var better = false, k, key;
    for (k = 0; k < keys.length; k++) {
      key = keys[k];
      if (a[key] === b[key]) continue;
      if (senses[k] === 'min' ? a[key] < b[key] : a[key] > b[key]) better = true;
      else return false;
    }
    return better;
  }

  function bimAltPareto(items, keys, senses) {
    var front = [];
    items.forEach(function (item, i) {
      var dominated = items.some(function (other, j) {
        return i !== j && bimAltDominates(other, item, keys, senses);
      });
      if (!dominated) front.push(i);
    });
    return front;
  }
export { bimAltMetrics, bimAltPareto, bimAltRng, bimAltShuffle, bimAltSignature };
