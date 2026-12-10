

  /* ================= __acad3dV225: The OpenBridge UI foundation, the pure part =================
     docs/research/research-openbridge.md and docs/work-orders/v225/SPEC.md. Relative luminance and contrast (WCAG 2), the
     levels, a theme for a mode. Each function is a work order, added below as it is built; none uses another file's names. */

  /* WO-01: the relative luminance of '#rrggbb' or 'rrggbb' (WCAG 2); null when it is not one */
  function bimObLum(hex){
    var m=/^#?([0-9a-fA-F]{6})$/.exec(typeof hex==='string'?hex:''),v,c=[],i,x;
    if(!m)return null;
    v=parseInt(m[1],16);
    c[0]=(v>>16)&255;c[1]=(v>>8)&255;c[2]=v&255;
    for(i=0;i<3;i++){x=c[i]/255;c[i]=x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4);}
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
  }

  /* WO-02: the contrast ratio of two colours, (the lighter + 0.05) / (the darker + 0.05); null when either is invalid */
  function bimObContrast(a,b){
    var la=bimObLum(a),lb=bimObLum(b);
    if(la===null||lb===null)return null;
    return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05);
  }

  /* WO-03: whether a ratio meets a level: 'AAA' 7, 'large' 3, else (AA) 4.5 */
  function bimObPasses(ratio,level){
    var need=level==='AAA'?7:level==='large'?3:4.5;
    if(typeof ratio!=='number'||!isFinite(ratio))return false;
    return ratio>=need-1e-9;
  }

  /* WO-04: a theme for a mode: each token's value for it, else its day value */
  function bimObTheme(tokens,mode){
    var out={},k,t;
    for(k in tokens){
      if(!Object.prototype.hasOwnProperty.call(tokens,k))continue;
      t=tokens[k]||{};
      out[k]=Object.prototype.hasOwnProperty.call(t,mode)&&t[mode]!==undefined&&t[mode]!==null?t[mode]:t.day;
    }
    return out;
  }
export { bimObContrast, bimObPasses, bimObTheme };
