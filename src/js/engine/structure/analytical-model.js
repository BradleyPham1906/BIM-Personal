  /* __acad3dV333: what is left of the V125 frame analysis (BimCraft's analysis replaced it): the section of a
     column or beam, which section profiles, their properties and the schedules read. */
  /* A rectangle hy deep along the member's local y and hz wide along its local z. J by the
     Saint-Venant series for a rectangle, a the long side and b the short. */
  function bimRectSection(hy,hz){
    var a=Math.max(hy,hz),b=Math.min(hy,hz);
    return {A:hy*hz,Iz:hz*hy*hy*hy/12,Iy:hy*hz*hz*hz/12,
            J:a*b*b*b*(1/3-0.21*(b/a)*(1-Math.pow(b/a,4)/12))};
  }
  /* __acad3dV126: a member's section -- its type's profile, else the rectangle of its width and depth,
     in its own y (a column's width, a beam's depth) and z */
  function bimMemberSection(o){
    var b=o.bim;
    if(b.section)return b.section;
    return b.type==='column'?{shape:'rect',d:b.width,b:b.depth}:{shape:'rect',d:b.depth,b:b.width};
  }
  function bimIsFrameMember(o){
    return !!(o&&o.t==='solid'&&o.bim&&(o.bim.type==='column'||o.bim.type==='beam'));
  }
export { bimIsFrameMember, bimMemberSection, bimRectSection };
