

  /* ================= __acad3dV221: Wind around buildings: the lattice Boltzmann reference, the pure part =================
     docs/research/research-wind-lbm.md and docs/work-orders/v221/SPEC.md. A D2Q9 lattice Boltzmann reference: the
     equilibrium, the moments, a collide-and-stream step on a periodic box, the memory a D3Q19 box needs. Each function is a
     work order, added below as it is built; none uses another file's names. */

var BIM_LBM_E = [[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
var BIM_LBM_W = [4/9,1/9,1/9,1/9,1/9,1/36,1/36,1/36,1/36];

function bimLbmEq(rho, ux, uy) {
  var f = [], base = 1 - 1.5 * (ux * ux + uy * uy), i, dot;
  for (i = 0; i < 9; i++) {
    dot = BIM_LBM_E[i][0] * ux + BIM_LBM_E[i][1] * uy;
    f[i] = BIM_LBM_W[i] * rho * (base + 3 * dot + 4.5 * dot * dot);
  }
  return f;
}

function bimLbmMoments(f) {
  var rho = 0, px = 0, py = 0, i;
  for (i = 0; i < 9; i++) {
    rho += f[i];
    px += f[i] * BIM_LBM_E[i][0];
    py += f[i] * BIM_LBM_E[i][1];
  }
  return {rho: rho, ux: rho ? px / rho : 0, uy: rho ? py / rho : 0};
}

function bimLbmStep(F, nx, ny, tau) {
  var out = [], x, y, i, f, m, eq, tx, ty;
  for (i = 0; i < nx * ny; i++) out[i] = new Array(9);
  for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) {
    f = F[y * nx + x];
    m = bimLbmMoments(f);
    eq = bimLbmEq(m.rho, m.ux, m.uy);
    for (i = 0; i < 9; i++) {
      tx = (x + BIM_LBM_E[i][0] + nx) % nx;
      ty = (y + BIM_LBM_E[i][1] + ny) % ny;
      out[ty * nx + tx][i] = f[i] - (f[i] - eq[i]) / tau;
    }
  }
  return out;
}

function bimLbmBytes(n, q, bytes, buffers) {
  return n * n * n * q * bytes * (buffers > 0 ? buffers : 1);
}
