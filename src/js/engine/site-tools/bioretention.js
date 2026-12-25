

  /* ================= __acad3dV361: Water quality volume and bioretention, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v361/SPEC.md. New York State's WQv (P Rv A / 12) and the bioretention filter area by edition (2015, 2024). Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimWqv(P, I, A, minP) {
    var p, Rv, acreFeet;
    if (!(P >= 0 && I >= 0 && I <= 100 && A >= 0)) return {error: 'bad input'};
    p = typeof minP === 'number' && isFinite(minP) ? Math.max(P, minP) : P;
    Rv = 0.05 + 0.009 * I;
    acreFeet = p * Rv * A / 12;
    return {P: p, Rv: Rv, acreFeet: acreFeet, cubicFeet: acreFeet * 43560};
  }

  var BIM_NYS_BIO = {
    '2015': {k: 0.5, tf: 2, minP: 0},
    '2024': {k: 1, tf: 2, minP: 1.0, hfMax: 0.5}
  };
  function bimBioArea(wqvCf, df, hf, edition) {
    var rule;
    if (!Object.prototype.hasOwnProperty.call(BIM_NYS_BIO, edition)) return {error: 'unknown edition'};
    if (!(wqvCf >= 0 && df > 0 && hf >= 0)) return {error: 'bad input'};
    rule = BIM_NYS_BIO[edition];
    if (rule.hfMax !== undefined && hf > rule.hfMax + 1e-12) {
      return {error: 'hf above ' + rule.hfMax + ' ft in this edition'};
    }
    return {area: wqvCf * df / (rule.k * (hf + df) * rule.tf), k: rule.k, tf: rule.tf};
  }
export { BIM_NYS_BIO, bimBioArea, bimWqv };
