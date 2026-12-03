

  /* ================= __acad3dV277a: The math core, layer 1: vectors, rotations and tensors, the pure part =================
     docs/research/research-tensors-rotations.md and docs/work-orders/v277a/SPEC.md. vec3; 3x3 matrices row-major; unit
     quaternions [x, y, z, w] with Hamilton's algebra; the exponential map; angles about the displayed axes; a column-major 4x4
     placement; symmetric tensors in Mandel's six components; principal values by cyclic Jacobi; isotropic and orthotropic
     elasticity. Units: base SI. Each function is a work order, added below as it is built; none uses another file's names. */



function bimV3Add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function bimV3Sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function bimV3Scale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function bimV3Dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function bimV3Cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function bimV3Len(a) { return Math.sqrt(bimV3Dot(a, a)); }
function bimV3Norm(a) { var l=bimV3Len(a); return l===0? [0,0,0]: bimV3Scale(a, 1/l); }
