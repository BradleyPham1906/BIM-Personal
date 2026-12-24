

  /* ================= __acad3dV225: The OpenBridge UI foundation, the pure part =================
     docs/research/research-openbridge.md and docs/work-orders/v225/SPEC.md. Relative luminance and contrast (WCAG 2), the
     levels, a theme for a mode. Each function is a work order, added below as it is built; none uses another file's names. */

function bimObLum(hex) {
  if (typeof hex !== 'string' || !/^#?[a-f0-9]{6}$/i.test(hex)) return null;
  var rgb = parseInt(hex.slice(-6), 16);
  function linear(channel) {
    var c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  return 0.2126 * linear(rgb >> 16) + 0.7152 * linear((rgb >> 8) & 255) + 0.0722 * linear(rgb & 255);
}

function bimObContrast(a, b) {
  var x = bimObLum(a), y = bimObLum(b);
  if (x === null || y === null) return null;
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function bimObPasses(ratio, level) {
  var min = level === 'AAA' ? 7 : level === 'large' ? 3 : 4.5;
  return typeof ratio === 'number' && isFinite(ratio) && ratio + 1e-9 >= min;
}

function bimObTheme(tokens, mode) {
  var out = {};
  Object.keys(tokens).forEach(function (key) {
    var token = tokens[key], value = mode === 'dusk' || mode === 'night' ? token[mode] : token.day;
    out[key] = value == null ? token.day : value;
  });
  return out;
}
