

  /* ================= __acad3dV224: Track E, field work: positions without GPS and step-by-step instructions, the pure part =================
     docs/research/research-field-autonomy.md and docs/work-orders/v224/SPEC.md. Bearings, where two meet, a position from
     several sightings with its spread, the next field step. Each function is a work order, added below as it is built;
     none uses another file's names. */

  /* WO-01: the azimuth from a to b in degrees clockwise from north (plan x east, y north), in [0, 360) */
  function bimFeBearing(a,b){
    var d=Math.atan2(b[0]-a[0],b[1]-a[1])*180/Math.PI;
    if(d<0)d+=360;
    if(d>=360)d-=360;
    return d;
  }

  /* WO-02: where the ray from p1 along az1 meets the ray from p2 along az2 (directions (sin az, cos az)); null when they
     are parallel or the point lies behind either */
  function bimFeIntersect(p1,az1,p2,az2){
    var r=Math.PI/180,d1=[Math.sin(az1*r),Math.cos(az1*r)],d2=[Math.sin(az2*r),Math.cos(az2*r)];
    var cr=d1[0]*d2[1]-d1[1]*d2[0],ex,ey,t1,t2;
    if(Math.abs(cr)<1e-9)return null;
    ex=p2[0]-p1[0];ey=p2[1]-p1[1];
    t1=(ex*d2[1]-ey*d2[0])/cr;
    t2=(ex*d1[1]-ey*d1[0])/cr;
    if(t1<0||t2<0)return null;
    return [p1[0]+t1*d1[0],p1[1]+t1*d1[1]];
  }

  /* WO-03: a position from sightings obs [{from, az}]: each pair's meeting point; null when no pair meets; else
     {p: their mean, spread: the largest distance of one from the mean, pairs: how many met}. target is the point
     sighted, kept for the caller's label */
  function bimFeResect(target,obs){
    var pts=[],i,j,q,sx=0,sy=0,m,sp=0,d;
    obs=obs||[];
    for(i=0;i<obs.length;i++)for(j=i+1;j<obs.length;j++){
      q=bimFeIntersect(obs[i].from,obs[i].az,obs[j].from,obs[j].az);
      if(q)pts.push(q);
    }
    if(!pts.length)return null;
    for(i=0;i<pts.length;i++){sx+=pts[i][0];sy+=pts[i][1];}
    m=[sx/pts.length,sy/pts.length];
    for(i=0;i<pts.length;i++){d=Math.sqrt((pts[i][0]-m[0])*(pts[i][0]-m[0])+(pts[i][1]-m[1])*(pts[i][1]-m[1]));if(d>sp)sp=d;}
    return {p:m,spread:sp,pairs:pts.length};
  }

  /* WO-04: steps [{id, after: [ids]}] in order: {next: the first not done whose prerequisites are all done (null when
     none), blocked: the not-done steps passed over before it} */
  function bimFeNext(steps,done){
    var has={},blocked=[],i,j,s,ok;
    done=done||[];
    for(i=0;i<done.length;i++)has['#'+done[i]]=true;
    for(i=0;i<(steps||[]).length;i++){
      s=steps[i];
      if(has['#'+s.id])continue;
      ok=true;
      for(j=0;j<(s.after||[]).length;j++)if(!has['#'+s.after[j]]){ok=false;break;}
      if(ok)return {next:s.id,blocked:blocked};
      blocked.push(s.id);
    }
    return {next:null,blocked:blocked};
  }
export { bimFeNext, bimFeResect };
