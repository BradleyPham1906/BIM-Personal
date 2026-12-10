/* ================= __acad3dV226: Track C, the PennDOT LRFD input writer, the pure part ================
   docs/research/penndot/PENNDOT_INPUT_SPEC.md and docs/work-orders/v226/SPEC.md. PennDOT's LRFD programs' commands:
   meaning by program, the shared core, STLRFD's order. None uses another file's names. Audited 2026-12-10: the tables
   are the research's inventories (PSLRFD's 44, STLRFD's 57 in section order 5.3 to 5.59); the first pass had invented
   names. The field records wait for the manuals' field definitions (the writer, WO-04, is parked). */
var BIM_PD_PS={CFG:'Configuration',TTL:'Title',CTL:'Control',SID:'Structure Identification',GEO:'Geometry',
  CDF:'Computed Distribution Factor',UDF:'User Distribution Factor',URF:'User Defined Reaction Distribution Factor',
  SSI:'Span Specific Information',SPL:'Span Length',SKW:'Skew',MCS:'Concrete Material Properties',
  MCA:'Concrete Material Allowable Properties',MCG:'Concrete Material Properties (All Girders)',
  MPS:'Prestressing Steel Material Properties',CLD:'Concentrated Load',DLD:'Distributed Load',SLL:'Special Live Loading',
  SAL:'Special Axle Load',OVH:'Overhang',BDT:'Beam Detailing',MST:'Mild Steel Material Properties',DES:'Design',
  SST:'Slab Reinforcement Location',BDM:'Beam Dimensions',SCD:'Strand Configuration for Design',
  SCA:'Strand Configuration for Analysis',SCE:'Strand Configuration at Beam End (Draped)',STI:'Stirrup',
  DBS:'Debonded Strands',SLB:'Slab',DIA:'Diaphragm Details',DPL:'Drape Point Location',TND:'Tendon Location',
  PLD:'Pedestrian Live Load',LDF:'Load Factor',GSC:'Girder Stability (Part 1)',GS2:'Girder Stability (Part 2)',
  GS3:'Girder Stability (Part 3)',OIN:'Output of Input Data',OAN:'Output of Analysis Results',
  OSC:'Output of Specification Checking',ORF:'Output of Rating Factors',OSM:'Output Summary'};
/* STLRFD's commands in the manual's section order, 5.3 to 5.59: [code, name] */
var BIM_PD_ST=[['CFG','Configuration'],['TTL','Title'],['CTL','Control'],['SID','Structure Identification'],['GEO','Geometry'],
  ['CDF','Computed Distribution Factor'],['UDF','User Defined Distribution Factor'],['URF','User Defined Reaction Distribution Factor'],
  ['SKW','Skew Angle'],['SPL','Span Length'],['HNG','Hinge Location'],['UDA','User Defined Analysis Points'],['MAT','Material'],
  ['DRB','Design Rolled Beam'],['DP1','Design Plate Girder (Part 1)'],['DP2','Design Plate Girder (Part 2)'],
  ['DPL','Design Plate Location'],['DTS','Design Transverse Stiffener'],['URB','User Defined Rolled Beam'],
  ['ARB','Analysis Rolled Beam'],['ABU','Analysis Built-Up'],['APL','Analysis Plate'],['SHO','Section Hole'],['SLS','Section Loss'],
  ['SLB','Slab'],['SST','Slab Reinforcement Location'],['DPS','Deck Pour Sequence'],['DPC','Deck Pour Concentrated Load'],
  ['DPD','Deck Pour Distributed Load'],['PLD','Pedestrian Live Load'],['LDF','Load Factor'],['CLD','Concentrated Load'],
  ['DLD','Distributed Load'],['WPD','Wind Program Defined'],['WUD','Wind User Defined'],['DOL','Deck Overhang Loads'],
  ['SLL','Special Live Loading'],['SAL','Special Axle Load'],['FTL','Fatigue Life'],['FGV','Fatigue Gross Vehicle'],['FTG','Fatigue'],
  ['BRP','Brace Point'],['CBR','Continuous Brace'],['TST','Transverse Stiffener'],['LST','Longitudinal Stiffener'],
  ['BST','Bearing Stiffener'],['BSD','Bearing Stiffener Design'],['SCS','Shear Connector Stud'],['SCC','Shear Connector Channel'],
  ['FSL','Field Splice Location'],['LAS','Lateral Bending Stress'],['OIN','Output of Input Data'],['OSP','Output of Section Properties'],
  ['ODG','Output of Design Trials'],['OAN','Output of Analysis Results'],['OSC','Output of Specification Checking'],
  ['ORF','Output of Rating Factors']];
function bimPdStIndex(code){
  for(var i=0;i<BIM_PD_ST.length;i++)if(BIM_PD_ST[i][0]===code)return i;
  return -1;
}
/* WO-01: a command's name, read only with its program ('PS' PSLRFD, 'ST' STLRFD); null when the program has no such command */
function bimPdName(program,code){
  var i;
  if(program==='PS')return Object.prototype.hasOwnProperty.call(BIM_PD_PS,code)?BIM_PD_PS[code]:null;
  if(program==='ST'){i=bimPdStIndex(code);return i<0?null:BIM_PD_ST[i][1];}
  return null;
}
/* WO-02: the STLRFD codes PSLRFD also has, sorted (23) */
function bimPdShared(){
  var out=[],i;
  for(i=0;i<BIM_PD_ST.length;i++)if(Object.prototype.hasOwnProperty.call(BIM_PD_PS,BIM_PD_ST[i][0]))out.push(BIM_PD_ST[i][0]);
  return out.sort();
}
/* WO-03: STLRFD commands checked against the manual's section order */
function bimPdStOrder(codes){
  var i,j,k,hi=-1,late=[],seen={};
  if(!codes||typeof codes.length!=='number')return {ok:false,why:'not a list of commands'};
  for(i=0;i<codes.length;i++)if(bimPdStIndex(codes[i])<0)return {ok:false,why:'not an STLRFD command: '+codes[i]};
  for(i=0;i<codes.length;i++){
    k=bimPdStIndex(codes[i]);
    if(k<hi){if(!seen.hasOwnProperty(codes[i])){seen[codes[i]]=1;late.push(codes[i]);}}
    else hi=k;
  }
  j=late.length;
  return j?{ok:false,why:'out of the manual\'s order: '+late.join(', ')}:{ok:true};
}
