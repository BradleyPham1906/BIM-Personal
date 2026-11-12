

  /* ================= __acad3dV175c: one paper space, the pure part =================
     docs/research/research-one-paper-space.md (the owner's D1 to D8, 2026-11-12) and docs/work-orders/v175c/SPEC.md.
     Every page of the set, a drawing sheet or a board, is a Layout: numbered in one series (A101, A102 ...), with a
     tab beside Model. This file holds the functions that need nothing of the page or the model: the next number,
     a number made good, a layout's label, the tabs' list, and the numbers used twice. Each is a work order in
     docs/work-orders/v175c/TASKS.md, added below as it is built. */


/* WO-01 bimLyNextNumber: the next layout number in one prefix's series. */
function bimLyNextNumber(numbers, prefix) {
  var best, i, m, n, re;
  if (!(numbers instanceof Array)) {
    return prefix + '101';
  }
  re = new RegExp('^' + prefix + '(\\d+)$', 'i');
  best = null;
  for (i = 0; i < numbers.length; i++) {
    if (typeof numbers[i] !== 'string') {
      continue;
    }
    m = numbers[i].replace(/^\s+|\s+$/g, '').match(re);
    if (m) {
      n = Number(m[1]);
      if (best === null || n > best) {
        best = n;
      }
    }
  }
  if (best === null || best < 101) {
    return prefix + '101';
  }
  return prefix + (best + 1);
}


/* WO-02 bimLyNumberValid: a layout number made good, or empty. */
function bimLyNumberValid(s) {
  var r;
  if (typeof s !== 'string') {
    return '';
  }
  s = s.replace(/\s+/g, ' ');
  s = s.replace(/^\s+|\s+$/g, '');
  if (s === '' || !/^[A-Za-z0-9 ._-]+$/.test(s)) {
    return '';
  }
  return s.slice(0, 12);
}


/* WO-03 bimLyLabel: a layout's tab label from its number and name. */
function bimLyLabel(number, name) {
  var n, m;
  n = number == null ? '' : String(number).replace(/^\s+|\s+$/g, '');
  m = name == null ? '' : String(name).replace(/^\s+|\s+$/g, '');
  if (n !== '' && m !== '') {
    return n + ' - ' + m;
  }
  if (n !== '') {
    return n;
  }
  if (m !== '') {
    return m;
  }
  return 'Layout';
}


/* WO-04 bimLyTabs: the tab list for all layouts, one tab per entry. */
function bimLyTabs(entries, activeId) {
  var out, i, e;
  if (!(entries instanceof Array)) {
    return [];
  }
  out = [];
  for (i = 0; i < entries.length; i++) {
    e = entries[i];
    out.push({ id: e.id, t: e.t, label: bimLyLabel(e.num, e.name), on: e.id === activeId });
  }
  return out;
}


/* WO-05 bimLyDupNumbers: the layout numbers used more than once. */
function bimLyDupNumbers(entries) {
  var out, i, e, n, key, counts, first;
  if (!(entries instanceof Array)) {
    return [];
  }
  out = [];
  counts = {};
  first = {};
  for (i = 0; i < entries.length; i++) {
    e = entries[i];
    if (e == null) {
      continue;
    }
    n = e.num;
    if (n == null) {
      continue;
    }
    n = String(n).replace(/^\s+|\s+$/g, '');
    if (n === '') {
      continue;
    }
    key = n.toLowerCase();
    if (first[key] === undefined) {
      first[key] = n;
    }
    counts[key] = (counts[key] || 0) + 1;
    if (counts[key] === 2) {
      out.push(first[key]);
    }
  }
  return out;
}
