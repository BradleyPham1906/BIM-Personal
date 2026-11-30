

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

function bimWindStoreys(o){
  var levels=o.levels,B=o.B,L=o.L,V=o.V,exp=o.exp,
    Kzt=typeof o.Kzt!='number'||!isFinite(o.Kzt)?1:o.Kzt,
    Ke=typeof o.Ke!='number'||!isFinite(o.Ke)?1:o.Ke,
    Kd=typeof o.Kd!='number'||!isFinite(o.Kd)?0.85:o.Kd,
    G=typeof o.G!='number'||!isFinite(o.G)?0.85:o.G;
  if(!Array.isArray(levels)||levels.length===0)return{error:'bad input'};
  if(typeof B!='number'||B<=0||typeof L!='number'||L<=0||typeof V!='number'||V<=0)return{error:'bad input'};
  if(typeof exp!='string'||!BIM_WIND_EXP[exp])return{error:'bad input'};
  for(var i=0;i<levels.length;i++){
    if(typeof levels[i]!='number'||!isFinite(levels[i])||levels[i]<=0)return{error:'levels must rise above 0'};
    if(i>0&&levels[i]<=levels[i-1])return{error:'levels must rise above 0'};
  }
  var topZ=levels[levels.length-1],qh=bimWindQz(topZ,exp,V,Kzt,Ke);
  var cpLee=bimWindCpLee(L/B),pl=qh*Kd*G*cpLee;
  var result=[],totalF=0;
  for(var i=0;i<levels.length;i++){
    var z=levels[i],Kz=bimWindKz(z,exp),qz=bimWindQz(z,exp,V,Kzt,Ke),pw=qz*Kd*G*0.8;
    var lo,hi;
    if(i===0){lo=z/2;hi=levels.length===1?z:(z+levels[i+1])/2}
    else if(i===levels.length-1){lo=(levels[i-1]+z)/2;hi=z}
    else{lo=(levels[i-1]+z)/2;hi=(z+levels[i+1])/2}
    var F=(pw-pl)*B*(hi-lo)/1000;
    result.push({z:z,Kz:qz,qz:qz,pw:pw,pl:pl,lo:lo,hi:hi,F:F});
    totalF+=F;
  }
  return{levels:result,qh:qh,total:totalF};
}

/********** __acad3dV240: Wind loads from the place, the pure part ********** docs/research/research-physical-world.md and docs/work-orders/v240/SPEC.md. ASCE 7-22's directional procedure for an enclosed rigid building: Kz, q, the leeward Cp (Ke is given: 1.0 unless the user sets it), storey forces, the four load cases, the approximate frequency. Each function is a work order, added below as it is built; none uses another file's names. */
function bimWindCases(Fx,Fz,Bx,Bz){var n=Math.max(Fx.length,Fz.length),c=[];for(var i=0;i<n;i++){var f=Fx[i]||0,g=Fz[i]||0;c.push({c1x:f,c1z:g,c2x:0.75*f,c2z:0.75*g,mt2x:0.75*f*0.15*Bx,mt2z:0.75*g*0.15*Bz,c3x:0.75*f,c3z:0.75*g,c4x:0.563*f,c4z:0.563*g,mt4:0.563*(f*0.15*Bx+g*0.15*Bz)})}return c;}

/********** __acad3dV240: Wind loads from the place, the pure part ********** docs/research/research-physical-world.md and docs/work-orders/v240/SPEC.md. ASCE 7-22's directional procedure for an enclosed rigid building: Kz, q, the leeward Cp (Ke is given: 1.0 unless the user sets it), storey forces, the four load cases, the approximate frequency. Each function is a work order, added below as it is built; none uses another file's names. */
function bimWindNa(system, h){
  if(typeof system!=='string'||!isFinite(h)||h<=0)return NaN;
  var hf=h/0.3048;
  if(system==='steel-mrf')return 22.2/Math.pow(hf,0.8);
  if(system==='concrete-mrf')return 43.5/Math.pow(hf,0.9);
  if(system==='other')return 75/hf;
  return NaN;
}

/********** __acad3dV240: Wind loads from the place, the pure part ********** docs/research/research-physical-world.md and docs/work-orders/v240/SPEC.md. ASCE 7-22's directional procedure for an enclosed rigid building: Kz, q, the leeward Cp (Ke is given: 1.0 unless the user sets it), storey forces, the four load cases, the approximate frequency. Each function is a work order, added below as it is built; none uses another file's names. */
