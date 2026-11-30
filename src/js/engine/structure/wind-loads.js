

  /* ================= __acad3dV240: Wind loads from the place, the pure part =================
     docs/research/research-physical-world.md and docs/work-orders/v240/SPEC.md. ASCE 7-22's directional procedure for an enclosed rigid building: Kz, q, the leeward Cp (Ke is given: 1.0 unless the user sets it), storey forces, the four load cases, the approximate frequency. Each function is a work order,
     added below as it is built; none uses another file's names. */
var BIM_WIND_EXP = {B: [7.5, 3280], C: [9.8, 2460], D: [11.5, 1935]}; // alpha, zg in ft

function bimWindKz(z, exp) {
  if (typeof z !== 'number' || !isFinite(z) || typeof exp !== 'string' || !BIM_WIND_EXP[exp]) return NaN;
  if (z < 4.572) z = 4.572;
  var alpha = BIM_WIND_EXP[exp][0];
  var zg_ft = BIM_WIND_EXP[exp][1];
  var zg_m = zg_ft * 0.3048;
  if (z >= zg_m) return 2.41;
  return 2.41 * Math.pow(z / zg_m, 2 / alpha);
}

function bimWindQz(z, exp, V, Kzt, Ke) {
  Kzt = typeof Kzt !== 'number' || !isFinite(Kzt) ? 1 : Kzt;
  Ke = typeof Ke !== 'number' || !isFinite(Ke) ? 1 : Ke;
  return 0.613 * bimWindKz(z, exp) * Kzt * Ke * V * V;
}

function bimWindCpLee(r) {
  if (typeof r !== 'number' || !isFinite(r) || r < 0) return NaN;
  if (r <= 1) return -0.5;
  if (r <= 2) return -0.5 + 0.2 * (r - 1);
  if (r <= 4) return -0.3 + 0.05 * (r - 2);
  return -0.2;
}

/********** __acad3dV240: Wind loads from the place, the pure part ********** docs/research/research-physical-world.md and docs/work-orders/v240/SPEC.md. ASCE 7-22's directional procedure for an enclosed rigid building: Kz, q, the leeward Cp (Ke is given: 1.0 unless the user sets it), storey forces, the four load cases, the approximate frequency. Each function is a work order, added below as it is built; none uses another file's names. */
