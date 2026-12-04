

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
function bimM3Ident(){return[1,0,0,0,1,0,0,0,1]}function bimM3Mul(A,B){var R=[];for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0,s=0;k<3;s+=A[i*3+k]*B[k*3+j]);R.push(s)}}return R}function bimM3T(A){return[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]]}function bimM3MulV(M,V){return[M[0]*V[0]+M[1]*V[1]+M[2]*V[2],M[3]*V[0]+M[4]*V[1]+M[5]*V[2],M[6]*V[0]+M[7]*V[1]+M[8]*V[2]]}function bimM3Det(M){var a=M[0],b=M[1],c=M[2],d=M[3],e=M[4],f=M[5],g=M[6],h=M[7],i=M[8];return a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)}


function bimQMul(a, b) { var ax = a[0], ay = a[1], az = a[2], aw = a[3]; var bx = b[0], by = b[1], bz = b[2], bw = b[3]; return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
  var aw = a[0], ax = a[1], ay = a[2], az = a[3];
  var bw = b[0], bx = b[1], by = b[2], bz = b[3];
  return [aw * bw + ax * bx + ay * by + az * bz, aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw];
}

function bimQConj(q) {
  return [-q[0], -q[1], -q[2], q[3]];
}

function bimQNormalize(q) {
  var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  if (l === 0) return [0, 0, 0, 1];
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

function bimQCanon(q) {
  if (q[3] < 0) return [-q[0], -q[1], -q[2], -q[3]];
  return [q[0], q[1], q[2], q[3]];
}

function bimQFromAxisAngle(axis, angle) { var len = Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2]); if (len === 0) return [0, 0, 0, 1]; var s = Math.sin(angle / 2) / len; return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; }

function bimQToM3(q){var x=q[0],y=q[1],z=q[2],w=q[3];return[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]}
function bimQExp(phi) {
function bimQSlerp(a, b, t) {
  var dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  if (dot < 0) {
    b = [-b[0], -b[1], -b[2], -b[3]];
    dot = -dot;
  }
  if (dot > 0.9995) return bimQNormalize([a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t, a[3] * (1 - t) + b[3] * t]);
  var theta = Math.acos(dot);
  var invSin = 1 / Math.sin(theta);
  return [a[0] * Math.sin((1 - t) * theta) + b[0] * Math.sin(t * theta) * invSin, a[1] * Math.sin((1 - t) * theta) + b[1] * Math.sin(t * theta) * invSin, a[2] * Math.sin((1 - t) * theta) + b[2] * Math.sin(t * theta) * invSin, a[3] * Math.sin((1 - t) * theta) + b[3] * Math.sin(t * theta) * invSin];
}
  var theta = Math.hypot(phi[0], phi[1], phi[2]);
  if (theta < 1e-8) {
    var k = 0.5 - theta * theta / 48;
    return [phi[0] * k, phi[1] * k, phi[2] * k, 1 - theta * theta / 8];
  }
  var st = Math.sin(theta / 2) / theta;
  return [phi[0] * st, phi[1] * st, phi[2] * st, Math.cos(theta / 2)];
}
function bimQLog(q) {
  var n = Math.hypot(q[0], q[1], q[2]);
  if (n < 1e-12) return [0, 0, 0];
  var theta = 2 * Math.atan2(n, q[3]);
  if (theta > Math.PI) theta -= 2 * Math.PI;
  return [q[0] * theta / n, q[1] * theta / n, q[2] * theta / n];
}
function bimM3ToQ(m){var M=m.slice(),t=M[0]+M[4]+M[8],w,x,y,z;if(t>0){var s=Math.sqrt(t+1)*2;w=0.25*s;x=(M[5]-M[7])/s;y=(M[6]-M[2])/s;z=(M[1]-M[3])/s}else if(M[0]>M[4]&&M[0]>M[8]){var s=Math.sqrt(1+M[0]-M[4]-M[8])*2;w=(M[5]-M[7])/s;x=0.25*s;y=(M[1]+M[3])/s;z=(M[2]+M[6])/s}else if(M[4]>M[8]){var s=Math.sqrt(1-M[0]+M[4]-M[8])*2;w=(M[6]-M[2])/s;x=(M[1]+M[3])/s;y=0.25*s;z=(M[7]-M[5])/s}else{var s=Math.sqrt(1-M[0]-M[4]+M[8])*2;w=(M[1]-M[3])/s;x=(M[2]+M[6])/s;y=(M[7]-M[5])/s;z=0.25*s}if(w<0){w=-w;x=-x;y=-y;z=-z}return[x,y,z,w]}
function bimQRotate(q, v) { var sx = q[0], sy = q[1], sz = q[2], sw = q[3]; var vx = v[0], vy = v[1], vz = v[2]; return [(1-2*sy*sy-2*sz*sz)*vx + 2*(sx*sy-sz*sw)*vy + 2*(sx*sz+sy*sw)*vz, 2*(sx*sy+sz*sw)*vx + (1-2*sx*sx-2*sz*sz)*vy + 2*(sy*sz-sx*sw)*vz, 2*(sx*sz-sy*sw)*vx + 2*(sy*sz+sx*sw)*vy + (1-2*sx*sx-2*sy*sy)*vz]; }
