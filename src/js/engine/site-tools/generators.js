

  /* ================= __acad3dV213: Generators: massing, the pure part =================
     docs/research/research-later-generators.md and docs/work-orders/v213/SPEC.md. The achievable area and its plates,
     storeys in a height. Parking and lots were dropped (the owner, 2026-12-08): CivilCraft's Parking lot does them. Each function is a work order,
     added below as it is built; none uses another file's names. */

function bimGenAchievable(lot, far, cov, levels) {
  var plateCap = lot * cov;
  var capacity = plateCap * levels;
  var farLimit = lot * far;
  var achievable = capacity < farLimit ? capacity : farLimit;
  var plates = [];
  var left = achievable;
  var i;
  for (i = 0; i < levels; i += 1) {
    plates.push(left < plateCap ? left : plateCap);
    left -= plates[i];
  }
  return { plateCap: plateCap, capacity: capacity, farLimit: farLimit, achievable: achievable, plates: plates };
}

function bimGenStoreys(h, ftf) {
  if (!(ftf > 0)) {
    ftf = 3.5;
  }
  if (!(h > 0)) {
    return { storeys: 0, top: 0 };
  }
  var storeys = Math.floor(h / ftf + 1e-9);
  return { storeys: storeys, top: storeys * ftf };
}
export { bimGenAchievable, bimGenStoreys };
