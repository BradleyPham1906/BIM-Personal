import { bimV3Dot, bimV3Norm } from '../math/math.js';
import { A3D, SCALE } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { TYPES, camVecs, faceNormal, mergePrm, meshMinY, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset, bimSyncStatusHint, bimWorldElev, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimEndSketch } from '../drawing/command-ending.js';
import { bimIsPoint, bimSketchOutline } from '../drawing/point-node.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { bimTypeNameOf } from '../bim/type-instance-params.js';
import { bimPointInPoly } from '../bim/rooms.js';
import { bimLayerPickable, bimLayerShown } from '../layers/layer-rules.js';
import { bimObjTypeLabel } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { bimPointSegDist, inPoly } from '../render/viewcube.js';
import {
  A3D_GIZ, bimFaceWorldPts, bimPointInFace, bimRayHitObject, bimScreenRay
} from '../gizmo/transform-gizmo.js';
import { A3D_MODKEY } from '../ui/shortcuts.js';
import { bimLuDraw } from '../gizmo/line-up-run.js';
import { bimHtDraw, bimHtNearest } from '../gizmo/heights-run.js';
import { bimRhDraw, bimRhMoved } from '../gizmo/roof-handle.js';
import {
  A3D_CLICKBOX_T, bimCloseGizmoMenu, bimCloseValueBox, bimFmtLen, bimPickGizmo, setA3D_CLICKBOX_T
} from '../gizmo/gizmo-handles.js';
import { bimFaceValueBox, bimPushHeld, bimPushReadout } from './push-pull.js';
import { bimGraphRoomSourceId } from '../bim/dependency-graph.js';
import { bimIsRegionDep } from '../bim/region-dependents.js';
import { BIM_BULGE_EPS, bimBulgeArc, bimBulgeAt } from '../drawing/arc-storage.js';
import { bimProjectOntoBulged } from '../drawing/curve-break.js';
import { bimWallLength } from '../views/schedules.js';
import { bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { bimSheetOnScreen } from '../sheets/present.js';
import { cvXY, drag, refreshTree } from '../sheets/presentation-panel.js';
import { bimCsInset } from '../ui/clean-screen.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV123: FACES -- PUSH AND PULL =================

     SketchUp's Push/Pull, Rhino's sub-object gumball, AutoCAD's PRESSPULL and Revit's shape handles
     all take ONE face of an object and move it along its own normal while the object follows. What
     "follows" means is the OBJECT's decision, never the mesh's: a box stays a parametric box with one
     face moved, a wall's top is its height and its ends its length, a column's top its height, a
     closed sketch becomes a solid, and a solid made only of faces moves the face and stretches its
     neighbours. A face whose size belongs to something else -- a wall's thickness to its type -- says
     so, and where it is set, instead of moving.

     A3D.face holds only WHICH face: the object's id, the face's key, its outward normal and a point
     on it. The outline, the arrow and the size are read from the object on every call
     (bimFaceCurrent), as the gizmo reads its centre -- never kept from the moment the face was taken
     -- and the face lets go by itself when the selection changes, a tool starts, or the face is
     gone. */
  var A3D_PUSH={min:0.01,edge:7,arm:74,pick:10,crease:25,listMax:200};
  /* A primitive's faces, as its own parameters: [parameter, the parameter's sign as the face moves
     out, whether the opposite face stays put (the position then follows by half the move), the
     size's name, the size's sign as the face moves out]. A face not listed is not pushed. */
  var BIM_PUSH_PRM={
    box:{'x+':['Length',1,1,'Length',1],'x-':['Length',1,1,'Length',1],'y+':['Height',1,1,'Height',1],
         'y-':['Height',1,1,'Height',1],'z+':['Width',1,1,'Width',1],'z-':['Width',1,1,'Width',1]},
    cyl:{'y+':['Height',1,1,'Height',1],'y-':['Height',1,1,'Height',1],curved:['Radius',1,0,'Radius',1]},
    cone:{'y+':['Height',1,1,'Height',1],'y-':['Height',1,1,'Height',1]},
    tube:{'y+':['Height',1,1,'Height',1],'y-':['Height',1,1,'Height',1],outer:['OuterRadius',1,0,'Outer radius',1],
          inner:['InnerRadius',-1,0,'Inner radius',-1]},
    prism:{'y+':['Height',1,1,'Height',1],'y-':['Height',1,1,'Height',1]},
    wedge:{'y+':['Ymax',1,1,'Height',1],'y-':['Ymin',-1,1,'Height',1]},
    sphere:{sphere:['Radius',1,0,'Radius',1]}
  };
  var BIM_FACE_NAMES={'y+':'Top','y-':'Bottom','x+':'Side','x-':'Side','z+':'Side','z-':'Side',curved:'Curved side',side:'Side',
    outer:'Outer side',inner:'Inner side',sphere:'Surface',top:'Top',bottom:'Bottom',start:'Start',end:'End',
    region:'Region',solid:'Face',other:'Face',opening:'Opening face'};   /* __acad3dV123: opening */
  function bimNormalOk(N){return !!(N&&isFinite(N[0])&&isFinite(N[1])&&isFinite(N[2])&&(N[0]*N[0]+N[1]*N[1]+N[2]*N[2])>0.5);}
  function bimFaceCentroid(pts){
    var c=[0,0,0],i;
    for(i=0;i<pts.length;i++){c[0]+=pts[i][0];c[1]+=pts[i][1];c[2]+=pts[i][2];}
    return [c[0]/pts.length,c[1]/pts.length,c[2]/pts.length];
  }
  /* What kind of thing a face belongs to -- the only question the rest of this section asks of
     the object before its face. */
  function bimFaceObjKind(o){
    if(!o)return null;
    if(o.t==='sketch')return (o.closed!==false&&o.pts&&o.pts.length>=3&&!bimIsPoint(o))?'sketch':null;
    if(o.bim){
      if(o.bim.type==='wall')return 'wall';
      if(o.bim.type==='column')return 'column';
      return 'bim';
    }
    if(o.t==='opening')return 'bim';
    if(!o.mesh&&o.prm&&TYPES[o.t])return 'prm';
    var m=meshOf(o);
    return (m&&m.f&&m.f.length)?'solid':null;
  }
  /* What follows an object: anything made from it (a room, floor, roof, hatch) or bounded by it. */
  function bimFollowersOf(id){
    return A3D.objs.filter(function(o){
      if(o.id===id)return false;
      if(bimGraphRoomSourceId(o)===id)return true;
      return !!(bimIsRegionDep(o)&&o.region&&(o.region.members||[]).indexOf(id)>=0);
    });
  }
  /* An open wall's end: the end point, the direction out of the wall there, and whether the segment
     it ends is straight. */
  function bimWallEndInfo(o,which){
    var b=o.bim;
    if(!b||b.closed||!b.centerline||b.centerline.length<2)return null;
    var cl=b.centerline,n=cl.length,q=bimObjOffset(o);
    var i0=which==='start'?0:n-1,i1=which==='start'?1:n-2,seg=which==='start'?0:n-2;
    var P=cl[i0],Q=cl[i1],dx=P[0]-Q[0],dz=P[1]-Q[1],L=Math.sqrt(dx*dx+dz*dz);
    if(L<1e-9)return null;
    return {i:i0,j:i1,seg:seg,L:L,N:[dx/L,0,dz/L],P:[P[0]+q[0],(b.baseY||0)+q[1],P[1]+q[2]],
            straight:Math.abs(bimBulgeAt(b.bulges,seg))<=BIM_BULGE_EPS};
  }
  /* a wall's end cap: upright, with every corner within the wall's thickness of the end point */
  function bimWallCapAt(o,pts,e){
    var r=(o.bim.thickness||0)+1e-3,i;
    for(i=0;i<pts.length;i++){
      var dx=pts[i][0]-e.P[0],dz=pts[i][2]-e.P[2];
      if(dx*dx+dz*dz>r*r)return false;
    }
    return true;
  }
  /* __acad3dV123: the direction of a wall's line in plan nearest a world point -- along the segment,
     or along the arc's tangent there. Null when the wall has no line. */
  function bimWallTangentAt(o,c){
    var b=o.bim,cl=b&&b.centerline;
    if(!cl||cl.length<2)return null;
    var q=bimObjOffset(o),pr=bimProjectOntoBulged(cl,b.bulges,!!b.closed,[c[0]-q[0],c[2]-q[2]]);
    if(!pr)return null;
    var A=cl[pr.seg],B=cl[(pr.seg+1)%cl.length],arc=bimBulgeArc(A,B,bimBulgeAt(b.bulges,pr.seg));
    var t=arc?[-(pr.pt[1]-arc.center[1]),pr.pt[0]-arc.center[0]]:[B[0]-A[0],B[1]-A[1]];
    var L=Math.sqrt(t[0]*t[0]+t[1]*t[1]);
    return L>1e-12?[t[0]/L,t[1]/L]:null;
  }
  /* WHICH FACE a mesh face is, for its object: the key the rest of the section speaks of. */
  function bimFaceKeyOf(o,m,fi){
    var kind=bimFaceObjKind(o);
    if(kind==='solid')return 'solid';
    var pts=bimFaceWorldPts(o,m,fi),N=faceNormal(pts),c=bimFaceCentroid(pts);
    if(!bimNormalOk(N))return 'other';
    var up=Math.abs(N[1])>0.999,upright=Math.abs(N[1])<1e-3,q=bimObjOffset(o);
    if(kind==='prm'){
      /* a primitive's mesh is centred on its position */
      if(up)return c[1]>q[1]?'y+':'y-';
      if(o.t==='sphere')return 'sphere';
      if(o.t==='box'){
        if(Math.abs(N[0])>0.999)return c[0]>q[0]?'x+':'x-';
        if(Math.abs(N[2])>0.999)return c[2]>q[2]?'z+':'z-';
        return 'other';
      }
      if(upright&&(o.t==='cyl'||o.t==='tube')){
        var rx=c[0]-q[0],rz=c[2]-q[2],rl=Math.sqrt(rx*rx+rz*rz);
        if(rl>1e-9&&Math.abs(N[0]*rx+N[2]*rz)/rl>0.9){
          if(o.t==='cyl')return 'curved';
          var p=mergePrm(o.t,o.prm);
          return rl>(p.OuterRadius+p.InnerRadius)/2*SCALE?'outer':'inner';
        }
      }
      return 'other';
    }
    if(kind==='wall'){
      /* __acad3dV123: the top and the bottom are where the wall's top and bottom are -- a door's head
         is above half height and a window's sill below it, and both are the opening's. An upright
         face across the wall's line that is not an end is a jamb, the opening's too. */
      var b=o.bim,yb=(b.baseY||0)+q[1],yt=yb+(b.height||0);
      if(up){
        if(Math.abs(c[1]-yt)<1e-3)return 'top';
        if(Math.abs(c[1]-yb)<1e-3)return 'bottom';
        return 'opening';
      }
      if(upright){
        var e0=bimWallEndInfo(o,'start'),e1=bimWallEndInfo(o,'end');
        if(e0&&bimWallCapAt(o,pts,e0))return 'start';
        if(e1&&bimWallCapAt(o,pts,e1))return 'end';
        var tg=bimWallTangentAt(o,c);
        if(tg&&Math.abs(N[0]*tg[0]+N[2]*tg[1])>0.7)return 'opening';
      }
      return 'side';
    }
    if(kind==='column'||kind==='bim'){
      var bb=objBBox(o),mid=bb?(bb.mn[1]+bb.mx[1])/2:q[1];
      if(up)return c[1]>mid?'top':'bottom';
      return 'side';
    }
    return 'other';
  }
  /* a primitive parameter's name, as Properties shows it and a pushed face reads it out */
  var BIM_PRM_LABELS={cone:{Radius1:'Bottom radius',Radius2:'Top radius'},torus:{Radius1:'Ring radius',Radius2:'Tube radius'},
    ellipsoid:{Radius1:'Vertical radius',Radius2:'Horizontal radius'},tube:{OuterRadius:'Outer radius',InnerRadius:'Inner radius'}};
  function bimPrmLabel(t,param){return (BIM_PRM_LABELS[t]&&BIM_PRM_LABELS[t][param])||param;}
  /* __acad3dV123: the height of a primitive's base -- its mesh is centred on its position, so the
     position is its middle. Null for anything else, whose mesh stands on its own base. */
  function bimPrimBase(o){
    if(!o||o.mesh||!o.prm||!TYPES[o.t])return null;
    var m=meshOf(o);
    if(!m||!m.v||!m.v.length)return null;
    return ((o.pos&&o.pos[1])||0)+meshMinY(m);
  }
  function bimPrmDim(o,param){
    var p=mergePrm(o.t,o.prm);
    if(param==='Ymax'||param==='Ymin')return (p.Ymax-p.Ymin)*SCALE;
    return p[param]*SCALE;
  }
  /* A primitive face that does not push says which of its parameters it follows. */
  function bimFaceWhyPrm(o,key){
    var nm=(TYPES[o.t]&&TYPES[o.t].n)||'This shape';
    if(o.t==='cone')return 'A cone\'s side follows its two radii and its height - set them in Properties';
    if(o.t==='prism')return 'A prism\'s sides move together - set its Circumradius in Properties';
    if(o.t==='wedge')return 'A wedge\'s sloping sides follow its limits - set them in Properties';
    if(o.t==='cyl')return 'The cut face of a part cylinder follows its Angle - set it in Properties';
    if(o.t==='torus'||o.t==='ellipsoid')return 'A '+nm.toLowerCase()+' has no flat face to push - set its radii in Properties';
    return 'This face follows the '+nm.toLowerCase()+'\'s parameters - set them in Properties';
  }
  /* The parity of a ray's crossings of the object's faces, from origin along dir, skipping one face. */
  function bimRayCrossings(o,m,org,dir,skip){
    var n=0,i;
    for(i=0;i<m.f.length;i++){
      if(i===skip||!m.f[i]||m.f[i].length<3)continue;
      var pts=bimFaceWorldPts(o,m,i),Nf=faceNormal(pts);
      if(!bimNormalOk(Nf))continue;
      var dn=bimV3Dot(dir,Nf);
      if(Math.abs(dn)<1e-12)continue;
      var t=(bimV3Dot(pts[0],Nf)-bimV3Dot(org,Nf))/dn;
      if(!(t>1e-7))continue;
      if(bimPointInFace([org[0]+dir[0]*t,org[1]+dir[1]*t,org[2]+dir[2]*t],pts,Nf))n++;
    }
    return n;
  }
  /* The last mesh's edges, by the positions of their ends -- an imported mesh repeats its corners per
     face, so indices alone do not say which faces meet. */
  var A3D_TOPO={m:null,em:null,open:false};
  function bimPosKey(p){return Math.round(p[0]*1e4)+','+Math.round(p[1]*1e4)+','+Math.round(p[2]*1e4);}
  function bimEdgeKey(a,b){
    var ka=bimPosKey(a),kb=bimPosKey(b);
    if(ka===kb)return null;
    return ka<kb?ka+'|'+kb:kb+'|'+ka;
  }
  function bimMeshTopo(m){
    if(A3D_TOPO.m===m)return A3D_TOPO;
    var em={},i,k,fc,open=false;
    for(i=0;i<m.f.length;i++){
      fc=m.f[i];
      if(!fc)continue;
      for(k=0;k<fc.length;k++){
        var ek=bimEdgeKey(m.v[fc[k]],m.v[fc[(k+1)%fc.length]]);
        if(ek)(em[ek]||(em[ek]=[])).push(i);
      }
    }
    for(k in em)if(em.hasOwnProperty(k)&&em[k].length<2){open=true;break;}
    A3D_TOPO={m:m,em:em,open:open};
    return A3D_TOPO;
  }
  /* The OUTWARD normal of a solid's face. The order of a face's corners says nothing an imported
     mesh keeps, so it is found by the parity of a ray's crossings from just outside the face, on two
     slightly different rays; an open mesh has no inside, and its face points at the viewer. */
  function bimSolidOutward(o,m,fi,N,P){
    var V=camVecs(A3D.cam),toCam=A3D.flat?V.d:[V.eye[0]-P[0],V.eye[1]-P[1],V.eye[2]-P[2]];
    var facing=bimV3Dot(N,toCam)>=0?N.slice():[-N[0],-N[1],-N[2]];
    if(bimMeshTopo(m).open)return facing;
    var jit=[[0.0123,0.0071,-0.0097],[-0.0089,0.0113,0.0061]],votes=0,i;
    var org=[P[0]+N[0]*1e-4,P[1]+N[1]*1e-4,P[2]+N[2]*1e-4];
    for(i=0;i<2;i++){
      var d=bimV3Norm([N[0]+jit[i][0],N[1]+jit[i][1],N[2]+jit[i][2]]);
      votes+=(bimRayCrossings(o,m,org,d,fi)%2===0)?1:-1;
    }
    if(votes>0)return N.slice();
    if(votes<0)return [-N[0],-N[1],-N[2]];
    return facing;
  }
  /* The flat region a solid's face belongs to: every face on its plane that meets it edge to edge. */
  function bimMeshCoplanar(o,m,s,N){
    var em=bimMeshTopo(m).em,seen={},out=[],stack=[s],k,i;
    var off=bimV3Dot(N,bimFaceWorldPts(o,m,s)[0]);
    seen[s]=1;
    while(stack.length){
      var cur=stack.pop(),fc=m.f[cur];
      out.push(cur);
      for(k=0;k<fc.length;k++){
        var nb=em[bimEdgeKey(m.v[fc[k]],m.v[fc[(k+1)%fc.length]])]||[];
        for(i=0;i<nb.length;i++){
          var j=nb[i];
          if(seen[j])continue;
          var pts=bimFaceWorldPts(o,m,j),n=faceNormal(pts);
          if(bimNormalOk(n)&&Math.abs(bimV3Dot(n,N))>0.99996&&Math.abs(bimV3Dot(N,pts[0])-off)<5e-4){seen[j]=1;stack.push(j);}
        }
      }
    }
    return out;
  }
  /* A region is part of a curved surface when a neighbour across its outline turns by less than
     A3D_PUSH.crease degrees: a facet of a tessellated cylinder is not a face to push on its own. */
  function bimRegionSmooth(o,m,fis,N){
    var em=bimMeshTopo(m).em,inR={},i,j,k,cosC=Math.cos(A3D_PUSH.crease*Math.PI/180);
    for(i=0;i<fis.length;i++)inR[fis[i]]=1;
    for(i=0;i<fis.length;i++){
      var fc=m.f[fis[i]];
      for(k=0;k<fc.length;k++){
        var nb=em[bimEdgeKey(m.v[fc[k]],m.v[fc[(k+1)%fc.length]])]||[];
        for(j=0;j<nb.length;j++){
          if(inR[nb[j]])continue;
          var n=faceNormal(bimFaceWorldPts(o,m,nb[j]));
          if(bimNormalOk(n)&&Math.abs(bimV3Dot(n,N))>cosC)return true;
        }
      }
    }
    return false;
  }
  /* the solid face on the plane (N through seed) that holds the seed, or the nearest on that plane */
  function bimSolidSeedFace(o,m,seed,N){
    var i,best=-1,bd=1e18;
    for(i=0;i<m.f.length;i++){
      if(!m.f[i]||m.f[i].length<3)continue;
      var pts=bimFaceWorldPts(o,m,i),n=faceNormal(pts);
      if(!bimNormalOk(n)||Math.abs(bimV3Dot(n,N))<0.99996)continue;
      if(Math.abs(bimV3Dot(N,pts[0])-bimV3Dot(N,seed))>5e-4)continue;
      if(bimPointInFace(seed,pts,n))return i;
      var c=bimFaceCentroid(pts),dd=(c[0]-seed[0])*(c[0]-seed[0])+(c[1]-seed[1])*(c[1]-seed[1])+(c[2]-seed[2])*(c[2]-seed[2]);
      if(dd<bd){bd=dd;best=i;}
    }
    return best;
  }
  /* WHAT A FACE IS for its object -- whether it moves, what its size is called and how big it is, its
     outward normal, and when it does not move, why. ctx is where it was taken: the point, the face
     of the mesh, its normal as found; or A3D.face itself, whose normal is already outward. */
  function bimFaceDescribe(o,key,ctx){
    ctx=ctx||{};
    var kind=bimFaceObjKind(o),f={id:o.id,key:key,kindOf:kind,ok:false,why:'',name:BIM_FACE_NAMES[key]||'Face',
      dimName:null,dim:null,N:null};
    var q=bimObjOffset(o),tn;
    if(kind==='sketch'){
      f.kind='sketch';f.N=[0,1,0];f.dimName='Height';
      var on=o.on?objById(o.on):null;
      f.on=(on&&on.t!=='sketch')?on.id:null;
      /* a pull turns the sketch into a solid and the sketch is gone -- so a sketch that a room, a
         floor or a region is made from is not pulled out from under it */
      var fol=bimFollowersOf(o.id);
      if(fol.length)f.why=fol[0].name+(fol.length>1?' and '+(fol.length-1)+' more follow':' follows')+
        ' this sketch - pulling it into a solid would take it away; copy it (Ctrl+D) and pull the copy';
      else f.ok=true;
    }else if(kind==='prm'){
      var ent=(BIM_PUSH_PRM[o.t]||{})[key];
      var AX={'y+':[0,1,0],'y-':[0,-1,0],'x+':[1,0,0],'x-':[-1,0,0],'z+':[0,0,1],'z-':[0,0,-1]};
      if(AX[key])f.N=AX[key].slice();
      else if(key==='curved'||key==='outer'||key==='inner'||key==='sphere'){
        var P=ctx.seed||ctx.P||[q[0]+1,q[1],q[2]];
        var dir=ctx.dir?ctx.dir.slice():(key==='sphere'?bimV3Norm([P[0]-q[0],P[1]-q[1],P[2]-q[2]]):bimV3Norm([P[0]-q[0],0,P[2]-q[2]]));
        f.dir=dir;f.hy=(ctx.hy!==undefined&&ctx.hy!==null)?ctx.hy:P[1];
        f.N=key==='inner'?[-dir[0],-dir[1],-dir[2]]:dir.slice();
      }else f.N=bimNormalOk(ctx.N)?ctx.N.slice():[0,1,0];
      if(ent){
        f.ok=true;f.kind='prm';f.param=ent[0];f.psign=ent[1];f.oneSided=!!ent[2];f.dimName=ent[3];f.dsign=ent[4];
        f.dim=bimPrmDim(o,f.param);
      }else f.why=bimFaceWhyPrm(o,key);
    }else if(kind==='wall'){
      var b=o.bim;
      tn=bimTypeNameOf(o);
      if(key==='top')f.N=[0,1,0];
      else if(key==='bottom')f.N=[0,-1,0];
      else if(key==='start'||key==='end'){f.end=bimWallEndInfo(o,key);f.N=f.end?f.end.N.slice():[1,0,0];}
      else f.N=bimNormalOk(ctx.N)?ctx.N.slice():[1,0,0];
      if(!b.centerline)f.why='An imported wall has no parametric shape to push or pull';
      else if(key==='top'){f.ok=true;f.kind='wallTop';f.dimName='Height';f.dim=b.height;}
      else if(key==='start'||key==='end'){
        if(b.closed)f.why='A closed wall has no ends';
        else if(!f.end)f.why='This end has no length to pull';
        else if(!f.end.straight)f.why='The end of a curved wall is lengthened with its grip, or LENGTHEN';
        else{f.ok=true;f.kind='wallEnd';f.dimName='Length';f.dim=bimWallLength(b.centerline,b.closed,b.bulges);}
      }
      else if(key==='bottom')f.why='A wall stands on its level - its base is not pulled';
      else if(key==='opening')f.why='This face is an opening\'s - select the door or window to size or move it';   /* __acad3dV123 */
      else f.why='A wall\'s thickness comes from its type'+(tn?' ('+tn+')':'')+' - choose another type, or Edit Type, in Properties';
    }else if(kind==='column'){
      tn=bimTypeNameOf(o);
      f.N=key==='top'?[0,1,0]:(key==='bottom'?[0,-1,0]:(bimNormalOk(ctx.N)?ctx.N.slice():[1,0,0]));
      if(key==='top'){f.ok=true;f.kind='colTop';f.dimName='Height';f.dim=o.bim.height;}
      else if(key==='bottom')f.why='A column stands on its level - its base is not pulled';
      else f.why='A column\'s width and depth come from its type'+(tn?' ('+tn+')':'')+' - choose another type, or Edit Type, in Properties';
    }else if(kind==='bim'){
      tn=bimTypeNameOf(o);
      f.N=key==='top'?[0,1,0]:(key==='bottom'?[0,-1,0]:(bimNormalOk(ctx.N)?ctx.N.slice():[1,0,0]));
      var bt=o.bim?o.bim.type:o.t;
      if(bt==='familyInstance')f.why='An asset keeps its own shape - move it, or turn it with the ring';
      else if(bt==='floor'){
        if(key==='top')f.why='A floor\'s top is its level - set the level in Properties';
        else if(key==='bottom')f.why='A floor\'s thickness comes from its type'+(tn?' ('+tn+')':'')+' - choose another type, or Edit Type, in Properties';
        else f.why='A floor\'s outline comes from what it was made from - change that, or draw the floor again';
      }
      else f.why=bimObjTypeLabel(o)+' is sized in Properties - its faces are not pushed or pulled';
    }else if(kind==='solid'){
      var m=meshOf(o);
      f.kind='solid';
      var seed=ctx.seed||ctx.P;
      if(!m||!seed||!bimNormalOk(ctx.N))return null;
      if(ctx.outward)f.N=ctx.N.slice();
      else{
        var fi=(ctx.fi!==undefined)?ctx.fi:bimSolidSeedFace(o,m,seed,ctx.N);
        if(fi<0)return null;
        f.N=bimSolidOutward(o,m,fi,ctx.N,seed);
      }
      f.seed=seed.slice();
      var sf=bimSolidSeedFace(o,m,f.seed,f.N);
      if(sf<0)return null;
      f.fis=bimMeshCoplanar(o,m,sf,f.N);
      if(bimRegionSmooth(o,m,f.fis,f.N))f.why='This face is part of a curved surface - it is not pushed on its own';
      else f.ok=true;
    }else return null;
    if(f.ok&&bimIsLocked(o)){f.ok=false;f.why=o.name+' is pinned - unpin it in Properties to change it';}
    return f;
  }
  /* The drawn face: its polygons in the world, their outline, and the point its arrow stands on. */
  function bimRegionBoundary(polys){
    var cnt={},seg={},out=[],i,k,e;
    for(i=0;i<polys.length;i++){
      var pl=polys[i];
      for(k=0;k<pl.length;k++){
        var ek=bimEdgeKey(pl[k],pl[(k+1)%pl.length]);
        if(!ek)continue;
        cnt[ek]=(cnt[ek]||0)+1;
        seg[ek]=[pl[k],pl[(k+1)%pl.length]];
      }
    }
    for(e in cnt)if(cnt.hasOwnProperty(e)&&cnt[e]===1)out.push(seg[e]);
    return out;
  }
  function bimRegionCentre(polys){
    var c=[0,0,0],wsum=0,i;
    for(i=0;i<polys.length;i++){
      var pl=polys[i],n=[0,0,0],k;
      for(k=0;k<pl.length;k++){
        var p=pl[k],q=pl[(k+1)%pl.length];
        n[0]+=(p[1]-q[1])*(p[2]+q[2]);n[1]+=(p[2]-q[2])*(p[0]+q[0]);n[2]+=(p[0]-q[0])*(p[1]+q[1]);
      }
      var a=Math.sqrt(bimV3Dot(n,n))/2||1e-12,cc=bimFaceCentroid(pl);
      c[0]+=cc[0]*a;c[1]+=cc[1]*a;c[2]+=cc[2]*a;wsum+=a;
    }
    return [c[0]/wsum,c[1]/wsum,c[2]/wsum];
  }
  function bimFaceRegion(o,f){
    var polys=[],fis=[],i,C;
    if(f.kindOf==='sketch'){
      var q=bimObjOffset(o),y=(o.y||0)+q[1];
      var ring=bimSketchOutline(o).map(function(p){return [p[0]+q[0],y,p[1]+q[2]];});
      if(ring.length<3)return null;
      polys=[ring];
      return {polys:polys,edges:bimRegionBoundary(polys),C:bimRegionCentre(polys),fis:[]};
    }
    var m=meshOf(o);
    if(!m||!m.f)return null;
    if(f.kindOf==='solid')fis=f.fis||[];
    else for(i=0;i<m.f.length;i++)if(m.f[i]&&m.f[i].length>=3&&bimFaceKeyOf(o,m,i)===f.key)fis.push(i);
    if(!fis.length)return null;
    for(i=0;i<fis.length;i++)polys.push(bimFaceWorldPts(o,m,fis[i]));
    if(f.dir&&f.kind==='prm'){
      /* a curved face's arrow stands where the face was taken, on the surface as it is now */
      var qq=bimObjOffset(o),R=f.dim;
      C=(f.key==='sphere')?[qq[0]+f.dir[0]*R,qq[1]+f.dir[1]*R,qq[2]+f.dir[2]*R]:[qq[0]+f.dir[0]*R,f.hy,qq[2]+f.dir[2]*R];
    }else C=bimRegionCentre(polys);
    return {polys:polys,edges:bimRegionBoundary(polys),C:C,fis:fis};
  }
  /* THE FACE BEING WORKED, read from the object now -- or null, and the face let go, when the
     selection has moved on, a tool is running, or the face is not there any more. */
  function bimFaceCurrent(){
    var F=A3D.face;
    if(!F)return null;
    var o=objById(F.id);
    if(!o||A3D.sel!==F.id||(A3D.selSet&&A3D.selSet.length>1)||A3D.sk||A3D.conPick||!bimLayerShown(o)){
      A3D.face=null;return null;
    }
    var f=null,region=null;
    try{
      f=bimFaceDescribe(o,F.key,F);
      region=f?bimFaceRegion(o,f):null;
    }catch(eF){console.warn('[BIM] The face being worked could not be read',eF);}
    if(!f||!region){A3D.face=null;return null;}
    return {o:o,f:f,region:region};
  }
  /* TAKING A FACE. The object is selected, the face remembered by its key, its outward normal and a
     point on it; the gizmo steps aside (bimGizmoVisible) and the grips with it. */
  function bimFaceEnter(pk){
    var f=bimFaceTake(pk);
    if(!f){a3dToast('That face could not be read');return null;}
    refreshTree();paint();
    return f;
  }
  function bimFaceTake(pk){   /* __acad3dV381: with nothing drawn again, for the height handle: the building is chosen already */
    var o=pk.o,f=bimFaceDescribe(o,pk.key,pk);
    if(!f)return null;
    A3D.sel=o.id;A3D.selSet=[o.id];A3D.sel2=null;A3D.selGrid=null;
    A3D.face={id:o.id,key:pk.key,N:f.N.slice(),outward:true,
              seed:(f.seed||pk.P||null),dir:f.dir||null,hy:(f.hy!==undefined?f.hy:null),fi:pk.fi};
    if(!A3D.face.seed){var rg=bimFaceRegion(o,f);A3D.face.seed=rg?rg.C.slice():[0,0,0];}
    A3D.facePick=false;
    bimCloseGizmoMenu();
    A3D.gizHover=null;A3D.gizHoverName=null;A3D.gizHoverHint=null;
    return f;
  }
  function bimFaceExit(){
    if(!A3D.face)return false;
    A3D.face=null;
    bimCloseValueBox();
    refreshProps();paint();
    return true;
  }
  /* In a plan a box's sides are seen edge-on, as its outline: a click within A3D_PUSH.edge pixels of
     one takes that side -- the way a plan is worked -- rather than the top the ray meets. */
  function bimFaceEdgeOn(x,y,best){
    var V=camVecs(A3D.cam),W=cvW(),H=cvH(),r=bimScreenRay(x,y),cands=[],i,j,u,v;
    if(best&&best.sketch)return null;
    if(best){
      if(Math.abs(bimV3Dot(best.N,r.d))<0.98)return null;
      cands.push(best.o);
    }
    var so=objById(A3D.sel),sk=so?bimFaceObjKind(so):null;
    if(so&&sk&&sk!=='sketch'&&cands.indexOf(so)<0&&bimLayerShown(so))cands.push(so);
    var pick=null,pd=A3D_PUSH.edge;
    for(i=0;i<cands.length;i++){
      var o=cands[i],m=meshOf(o);
      if(!m||!m.f)continue;
      for(j=0;j<m.f.length;j++){
        if(!m.f[j]||m.f[j].length<3)continue;
        var pts=bimFaceWorldPts(o,m,j),n=faceNormal(pts);
        if(!bimNormalOk(n)||Math.abs(bimV3Dot(n,r.d))>0.02)continue;
        var sp=pts.map(function(p){return toScreen(p,V,W,H);}),a=0,b=0,dmax=-1;
        for(u=0;u<sp.length;u++)for(v=u+1;v<sp.length;v++){
          var dd=(sp[u][0]-sp[v][0])*(sp[u][0]-sp[v][0])+(sp[u][1]-sp[v][1])*(sp[u][1]-sp[v][1]);
          if(dd>dmax){dmax=dd;a=u;b=v;}
        }
        var d=bimPointSegDist(x,y,sp[a][0],sp[a][1],sp[b][0],sp[b][1]);
        if(d<pd){pd=d;pick={o:o,fi:j,t:0,P:bimFaceCentroid(pts),N:n};}
      }
    }
    return pick;
  }
  /* The face under the cursor, of anything that can be picked: the nearest solid face the cursor's
     ray meets, unless a closed sketch lies in front of it or on it -- a rectangle drawn on a box's
     top is taken before the top -- or, in a plan, an outline the cursor is on. */
  function bimFacePickAt(x,y){
    var r=bimScreenRay(x,y),best=null,i;
    for(i=0;i<A3D.objs.length;i++){
      var o=A3D.objs[i],k=bimFaceObjKind(o);
      if(!k||k==='sketch'||!bimLayerShown(o)||!bimLayerPickable(o)||!bimObjectVisibleOnLevel(o))continue;
      var h=bimRayHitObject(o,x,y);
      if(h&&(!best||h.t<best.t))best={o:o,fi:h.fi,t:h.t,P:h.P,N:h.N};
    }
    for(i=0;i<A3D.objs.length;i++){
      var s=A3D.objs[i];
      if(bimFaceObjKind(s)!=='sketch'||!bimLayerShown(s)||!bimLayerPickable(s)||!bimObjectVisibleOnLevel(s))continue;
      if(Math.abs(r.d[1])<1e-9)continue;
      var sy=bimWorldElev(s,s.y),t=(sy-r.o[1])/r.d[1];
      if(!(t>0)||(best&&t>best.t+1e-4))continue;
      /* lying ON the solid's face, a sketch is taken first only if it was drawn on that solid: a
         floor's own outline sketch lies on the floor's top, and the floor is what is meant there */
      if(best&&!best.sketch&&Math.abs(t-best.t)<=1e-4&&s.on!==best.o.id)continue;
      var P=[r.o[0]+r.d[0]*t,sy,r.o[2]+r.d[2]*t],sq=bimObjOffset(s);
      if(!bimPointInPoly([P[0]-sq[0],P[2]-sq[2]],bimSketchOutline(s)))continue;
      best={o:s,sketch:true,t:t,P:P,N:[0,1,0]};
    }
    var eo=bimFaceEdgeOn(x,y,best);
    if(eo)best=eo;
    if(!best)return null;
    if(best.sketch)return {o:best.o,key:'region',P:best.P,N:[0,1,0]};
    return {o:best.o,fi:best.fi,key:bimFaceKeyOf(best.o,meshOf(best.o),best.fi),P:best.P,N:best.N};
  }
  /* Every face of an object that moves, in the object's own order -- what Tab steps through. */
  function bimFaceList(o){
    var kind=bimFaceObjKind(o),out=[],m,i,k;
    if(kind==='sketch')return [{o:o,key:'region',P:null,N:[0,1,0]}];
    m=meshOf(o);
    if(!kind||!m||!m.f)return out;
    if(kind==='solid'){
      var seen={};
      for(i=0;i<m.f.length&&out.length<A3D_PUSH.listMax;i++){
        if(seen[i]||!m.f[i]||m.f[i].length<3)continue;
        var pts=bimFaceWorldPts(o,m,i),n=faceNormal(pts);
        if(!bimNormalOk(n))continue;
        var fis=bimMeshCoplanar(o,m,i,n);
        for(k=0;k<fis.length;k++)seen[fis[k]]=1;
        if(bimRegionSmooth(o,m,fis,n))continue;
        out.push({o:o,fi:i,key:'solid',P:bimFaceCentroid(pts),N:n,fis:fis});
      }
      return out;
    }
    var keys={};
    for(i=0;i<m.f.length;i++){
      if(!m.f[i]||m.f[i].length<3)continue;
      var key=bimFaceKeyOf(o,m,i);
      if(keys[key])continue;
      keys[key]=1;
      var p2=bimFaceWorldPts(o,m,i),c2=bimFaceCentroid(p2),n2=faceNormal(p2);
      var d=bimFaceDescribe(o,key,{P:c2,N:n2,fi:i});
      if(d&&d.ok)out.push({o:o,fi:i,key:key,P:c2,N:n2});
    }
    return out;
  }
  function bimFaceSame(pk,cur){
    if(pk.key!==cur.f.key)return false;
    if(cur.f.kindOf!=='solid')return true;
    return !!(cur.region.fis&&cur.region.fis.indexOf(pk.fi)>=0);
  }
  function bimFaceStep(dir){
    var cur=bimFaceCurrent();
    if(!cur)return false;
    var list=bimFaceList(cur.o),at=-1,i;
    if(!list.length){a3dToast(cur.o.name+' has no face that pushes or pulls');return false;}
    for(i=0;i<list.length;i++)if(bimFaceSame(list[i],cur)){at=i;break;}
    var nx=list[at<0?(dir>0?0:list.length-1):((at+dir+list.length)%list.length)];
    bimFaceEnter(nx);
    return true;
  }
  /* The keys a held face listens to. The handler, the key claim, the status bar and the shortcut
     sheet all read this table. */
  var A3D_FACE_KEYS=[
    {act:'next',keys:['Tab'],shift:false,say:['Tab'],label:'Next face of the object'},
    {act:'prev',keys:['Tab'],shift:true,say:['Shift+Tab'],label:'Previous face'},
    {act:'type',keys:['0','1','2','3','4','5','6','7','8','9','.','-'],say:['0-9'],label:'Type the face\'s size, or how far to move it'},
    {act:'back',keys:['Escape'],say:['Esc'],label:'Let go of the face, back to the whole object'}
  ];
  function bimFaceKeyFor(ev){
    var i;
    for(i=0;i<A3D_FACE_KEYS.length;i++){
      var k=A3D_FACE_KEYS[i];
      if(k.keys.indexOf(ev.key)<0)continue;
      if(k.shift!==undefined&&k.shift!==!!ev.shiftKey)continue;
      return k;
    }
    return null;
  }
  function bimFaceKeyWords(act){
    var i;
    for(i=0;i<A3D_FACE_KEYS.length;i++)if(A3D_FACE_KEYS[i].act===act)return A3D_FACE_KEYS[i].say.join(', ');
    return '';
  }
  function bimFaceKeyRun(k,ev){
    if(k.act==='next')return bimFaceStep(1);
    if(k.act==='prev')return bimFaceStep(-1);
    if(k.act==='back')return bimFaceExit();
    if(k.act==='type')return bimFaceValueBox(ev.key);
    return false;
  }
  /* How a face is taken, for the shortcut sheet -- the gestures bimFaceDblClick, onDown and the
     PRESSPULL command read. */
  var A3D_FACE_GESTURES=[
    {say:['Double-click'],label:'Take the face under the cursor to push or pull it'},
    {say:[A3D_MODKEY+'+Shift+click'],label:'Take a face, as Rhino picks a sub-object'},
    {say:['PRESSPULL'],label:'The command: click a face to take it'}
  ];
  /* The arrow along a face's outward normal, as screen geometry: A3D_PUSH.arm pixels long, and
     dropped when the normal points at the camera -- the arrows' own rule for an axis seen end-on.
     sx, sy are pixels per world unit along it: the push drag's contract. */
  function bimFaceArrow(f,rg,V,W,H){
    var C=rg.C,N=f.N;
    var s0=toScreen(C,V,W,H),s1=toScreen([C[0]+N[0],C[1]+N[1],C[2]+N[2]],V,W,H);
    var sr=toScreen([C[0]+V.r[0],C[1]+V.r[1],C[2]+V.r[2]],V,W,H);
    var sx=s1[0]-s0[0],sy=s1[1]-s0[1],px=Math.sqrt(sx*sx+sy*sy);
    var pr=Math.sqrt((sr[0]-s0[0])*(sr[0]-s0[0])+(sr[1]-s0[1])*(sr[1]-s0[1]));
    if(!isFinite(px)||!isFinite(s0[0])||!(px>=A3D_GIZ.edgeOn*pr)||px<1e-6)return null;
    var L=A3D_PUSH.arm/px,tip=toScreen([C[0]+N[0]*L,C[1]+N[1]*L,C[2]+N[2]*L],V,W,H);
    return {x0:s0[0],y0:s0[1],x1:tip[0],y1:tip[1],sx:sx,sy:sy,len2:sx*sx+sy*sy};
  }
  /* The read-out beside the face: its name and its size, or that it does not move. */
  function bimFaceReadout(cur){
    var f=cur.f;
    if(!f.ok)return f.name.toUpperCase()+'  -  DOES NOT MOVE';
    if(f.kind==='sketch')return 'REGION  PULL IT INTO A SOLID';
    return f.name.toUpperCase()+'  '+(f.dimName&&f.dim!==null?(f.dimName.toUpperCase()+' '+bimFmtLen(f.dim)):'PUSH / PULL');
  }
  function bimDrawFaceMode(ctx,V,W,H,cur){
    A3D.faceDraw=null;
    if(!cur)return;
    var f=cur.f,rg=cur.region,ok=f.ok,i,j,scr=[];
    var gold='#ffd479',grey='#8b98a8',hot=!!(A3D.faceHover||(drag&&drag.pp));
    ctx.save();
    ctx.globalAlpha=ok?(hot?0.40:0.28):0.22;
    ctx.fillStyle=ok?gold:grey;
    for(i=0;i<rg.polys.length;i++){
      var sp=rg.polys[i].map(function(p){return toScreen(p,V,W,H);});
      scr.push(sp);
      ctx.beginPath();ctx.moveTo(sp[0][0],sp[0][1]);
      for(j=1;j<sp.length;j++)ctx.lineTo(sp[j][0],sp[j][1]);
      ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.lineWidth=2;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.strokeStyle='rgba(13,17,23,0.85)';ctx.lineWidth=4;
    ctx.beginPath();
    for(i=0;i<rg.edges.length;i++){
      var ea=toScreen(rg.edges[i][0],V,W,H),eb=toScreen(rg.edges[i][1],V,W,H);
      ctx.moveTo(ea[0],ea[1]);ctx.lineTo(eb[0],eb[1]);
    }
    ctx.stroke();
    ctx.strokeStyle=ok?gold:grey;ctx.lineWidth=2;
    ctx.stroke();
    var held=drag&&drag.pp?bimPushHeld(drag):null;   /* __acad3dV380: what it is level with */
    if(held)bimHtDraw(ctx,V,W,H,held.S,drag.snapAt,drag.snapAt&&bimHtNearest(rg.edges,[0,0,0],drag.snapAt));
    var ar=ok?bimFaceArrow(f,rg,V,W,H):null,c=toScreen(rg.C,V,W,H),rh=ar&&drag&&drag.pp&&drag.roof?bimRhMoved(drag.roof,c):null;
    if(rh){bimRhDraw(ctx,rh,true);ar={x0:ar.x0,y0:ar.y0,x1:rh.x,y1:rh.y,sx:ar.sx,sy:ar.sy,len2:ar.len2};}   /* __acad3dV381: the handle stays under the pointer */
    else if(ar){
      var ux=ar.x1-ar.x0,uy=ar.y1-ar.y0,L=Math.sqrt(ux*ux+uy*uy)||1,hd=A3D_GIZ.head,w=5.6;
      ux/=L;uy/=L;
      ctx.strokeStyle='rgba(13,17,23,0.85)';ctx.lineWidth=5.2;
      ctx.beginPath();ctx.moveTo(ar.x0,ar.y0);ctx.lineTo(ar.x1-ux*hd,ar.y1-uy*hd);ctx.stroke();
      ctx.strokeStyle=hot?'#fff3cf':gold;ctx.lineWidth=hot?3.6:2.8;
      ctx.beginPath();ctx.moveTo(ar.x0,ar.y0);ctx.lineTo(ar.x1-ux*hd,ar.y1-uy*hd);ctx.stroke();
      ctx.fillStyle=hot?'#fff3cf':gold;
      ctx.beginPath();ctx.moveTo(ar.x1,ar.y1);
      ctx.lineTo(ar.x1-ux*hd-uy*w,ar.y1-uy*hd+ux*w);ctx.lineTo(ar.x1-ux*hd+uy*w,ar.y1-uy*hd-ux*w);
      ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(ar.x0,ar.y0,4.2,0,Math.PI*2);ctx.fill();
    }else if(ok&&isFinite(c[0])){
      /* the face points at the viewer: a dot to click, where the arrow would stand */
      ctx.fillStyle=gold;ctx.strokeStyle='#0d1117';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.arc(c[0],c[1],5.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    var txt=(drag&&drag.pp&&drag.f)?bimPushReadout(drag):bimFaceReadout(cur);
    ctx.font='600 12px "Segoe UI",Inter,system-ui,sans-serif';
    var tw=ctx.measureText(txt).width,bx=(ar?ar.x1:c[0])+14,by=(ar?ar.y1:c[1])-26;
    bx=Math.max(4,Math.min(bx,W-tw-24));by=Math.max(4,Math.min(by,H-28));
    if(rh&&(W<600||ar.x1+tw+34>W-bimCsInset())){bx=Math.max(4,Math.min(c[0]-tw/2-8,W-tw-20));by=c[1]+16;}   /* __acad3dV381: no room beside it, on a phone: under the middle of the roof */
    if(held&&held.D)bimLuDraw(ctx,V,W,H,[bx,by,tw+16,20],held.D);   /* __acad3dV382: the lines and the equal gaps that hold a side */
    ctx.fillStyle='rgba(13,17,23,0.88)';ctx.strokeStyle=ok?gold:grey;ctx.lineWidth=1;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(bx,by,tw+16,20,4);else ctx.rect(bx,by,tw+16,20);
    ctx.fill();ctx.stroke();
    ctx.fillStyle='#e6edf3';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText(txt,bx+8,by+10);
    ctx.restore();
    A3D.faceDraw={scr:scr,arrow:ar,c:[c[0],c[1]],text:txt};
  }
  /* What of the held face is under the cursor: its arrow (or the dot standing for it), the face, or
     nothing -- read from what the last paint drew, like every other handle. */
  function bimFaceHitAt(x,y){
    var fd=A3D.faceDraw,i;
    if(!fd||!A3D.face)return null;
    if(fd.arrow&&bimPointSegDist(x,y,fd.arrow.x0,fd.arrow.y0,fd.arrow.x1,fd.arrow.y1)<=A3D_PUSH.pick)return 'arrow';
    if(!fd.arrow&&Math.abs(x-fd.c[0])<=A3D_PUSH.pick&&Math.abs(y-fd.c[1])<=A3D_PUSH.pick)return 'arrow';
    for(i=0;i<fd.scr.length;i++)if(inPoly(x,y,fd.scr[i]))return 'face';
    return null;
  }
  /* The status bar while a face is held: what it is, what it takes, and the keys -- from the tables. */
  function bimFaceHint(cur){
    var f=cur.f,o=cur.o,what=f.name+' of '+o.name,keys=bimFaceKeyWords('next')+' for another face, '+bimFaceKeyWords('back')+' for the whole object';
    if(!f.ok)return what+': '+f.why+'.  '+keys;
    var size=(f.dimName&&f.dim!==null)?(' ('+f.dimName+' '+bimFmtLen(f.dim)+')'):'';
    return what+size+': drag the arrow or the face to push or pull it, or click it to type '+
      (f.dimName?('the '+f.dimName.toLowerCase()):'how far')+'.  '+keys;
  }
  /* Taking a face by double-click. Two clicks on a gizmo handle are two clicks on a handle, so a
     click's value box waiting to open is let go here and the face under the handle taken. */
  function bimFaceDblClick(ev){
    try{
      if(!A3D.on||A3D.sk||A3D.conPick||A3D.zoomWindow||bimSheetOnScreen()||ev.button!==0)return;
      var gz=bimPickGizmo.apply(null,cvXY(ev));
      if(gz&&gz.kind==='storeys')return;   /* __acad3dV388: two quick presses on the bar are two storeys */
      if(A3D_CLICKBOX_T){clearTimeout(A3D_CLICKBOX_T);setA3D_CLICKBOX_T(null);}
      bimCloseValueBox();
      var xy=cvXY(ev),pk=bimFacePickAt(xy[0],xy[1]);
      if(!pk)return;
      bimFaceEnter(pk);
      ev.preventDefault();
    }catch(eD){
      console.warn('[BIM] The face under the cursor could not be taken',eD);
      a3dToast('That face could not be taken - see the console');
    }
  }
  /* PRESSPULL: the next click on a face takes it, as AutoCAD's command does. */
  function bimPressPullCommand(){
    if(bimSheetOnScreen()){a3dToast('PRESSPULL works in a model view');return false;}
    if(A3D.sk)bimEndSketch();
    A3D.facePick=true;
    bimSyncStatusHint();
    a3dToast('PRESSPULL: click a face to push or pull it (Esc to cancel)');
    return true;
  }
export {
  A3D_FACE_GESTURES, A3D_FACE_KEYS, A3D_PUSH, bimDrawFaceMode, bimFaceArrow, bimFaceCentroid, bimFaceCurrent,
  bimFaceDblClick, bimFaceDescribe, bimFaceEnter, bimFaceExit, bimFaceHint, bimFaceHitAt, bimFaceKeyFor,
  bimFaceKeyOf, bimFaceKeyRun, bimFaceList, bimFaceObjKind, bimFacePickAt, bimFaceRegion, bimFaceTake,
  bimNormalOk, bimPosKey, bimPressPullCommand, bimPrimBase, bimPrmDim, bimPrmLabel, bimWallEndInfo
};
