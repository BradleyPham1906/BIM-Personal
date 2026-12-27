import { A3DR_ICONS } from './touch-input.js';

/* tool-icons.js -- V405 (docs/work-orders/v405/SPEC.md): the toolbar's icons the ribbon has none for, on its grid: 24 by 24, one line of 1.6, round ends, no fill, the
   colour of the text. Drawn for this app. bimTgIcon(name) gives one of these, or the ribbon's own (touch-input.js). */
var BIM_TG_ICONS={
  select:'<path d="M6 3.5l12 9.2-5.6.7-2.9 5.6z"/>',
  pan:'<path d="M12 3.5v17M3.5 12h17M9.8 5.7L12 3.5l2.2 2.2M9.8 18.3l2.2 2.2 2.2-2.2M5.7 9.8L3.5 12l2.2 2.2M18.3 9.8l2.2 2.2-2.2 2.2"/>',
  lots:'<path d="M3.5 6l17-2.5v17l-17-2.5z"/><path d="M9.5 5.1v13.8M15 4.3v8.2M9.5 12.2l11 .4"/>',
  split:'<path d="M4 4.5h16v15H4z"/><path d="M12 2.5v19" stroke-dasharray="3 2.4"/>',
  zoning:'<path d="M3 20.5h18"/><path d="M6 20.5V11h12v9.5"/><path d="M4 11V4.5h16V11" stroke-dasharray="2.6 2.2"/>',
  survey:'<path d="M12 9.5l-5.5 11M12 9.5l5.5 11M12 9.5v11"/><rect x="8.5" y="3.5" width="7" height="6" rx="1"/><path d="M15.5 6.5h3"/>',
  area:'<path d="M5 6.5l12-2 2.5 12.5-13 2z"/><path d="M8.5 15.5l7-7M8 11l3.2-3.2M13 16l3-3"/>',
  mass:'<path d="M3.5 20.5V11l6-2.5v12M9.5 8.5l5 2.5v9.5"/><path d="M14.5 6l0-2.5 6 2.5v14.5h-17"/><path d="M14.5 6v5"/>',
  homes:'<path d="M3.5 11.5L9 6.5l5.5 5v9h-11z"/><path d="M12 9l3.5-3.5 5 5v10h-6"/><path d="M7.5 20.5v-4.5h3v4.5"/>',
  mixed:'<path d="M5.5 20.5v-17h13v17"/><path d="M3 20.5h18M4 14.5h16"/><path d="M9 7h2M13 7h2M9 10.5h2M13 10.5h2M12 14.5v6"/>',
  industrial:'<path d="M3.5 20.5V9.5l5.5 3.5V9.5l5.5 3.5V9.5l6 3.5v7.5z"/><path d="M8 20.5v-3.5h4v3.5"/>',
  cost:'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5.5c0 1.7 3.1 3 7 3s7-1.3 7-3V6.5M5 12v5.5c0 1.7 3.1 3 7 3s7-1.3 7-3V12"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/>',
  solar:'<path d="M3 20.5l3-9h12l3 9z"/><path d="M4.5 16h15M10 11.5l-1 9M14 11.5l1 9"/><path d="M8.5 7a3.5 3.5 0 0 1 7 0M12 1.5v0M5.5 4.5l1 .7M18.5 4.5l-1 .7"/>',
  shadow:'<path d="M4 16.5V6l5-2.5 4 2v11z"/><path d="M4 16.5l4.5 4h12.5l-8-4"/>',
  rain:'<path d="M7 13.5a3.8 3.8 0 0 1 .3-7.5 5 5 0 0 1 9.5 1 3.3 3.3 0 0 1 .2 6.5z"/><path d="M8.5 16.5l-1 3.5M12.5 16.5l-1 3.5M16.5 16.5l-1 3.5"/>',
  traffic:'<path d="M4 16.5v-4l2-5.5h12l2 5.5v4z"/><path d="M4.5 12h15"/><path d="M6 16.5v2.5M18 16.5v2.5"/><path d="M7.5 14.3h1M15.5 14.3h1"/>',
  options:'<rect x="3.5" y="4.5" width="7" height="15" rx="1"/><rect x="13.5" y="4.5" width="7" height="15" rx="1" stroke-dasharray="2.6 2.2"/>',
  present:'<path d="M3 4h18M4.5 4v11h15V4M12 15v3M8 21l4-3 4 3"/><path d="M8 11.5l2.5-3 2 2 3.5-3.5"/>',
  rendered:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 4.2a8.5 8.5 0 0 1-10 11.9"/><path d="M8.3 7.5a5 5 0 0 0-1.3 2"/>',
  print:'<path d="M7 9V3.5h10V9"/><path d="M7 17H4V9h16v8h-3"/><path d="M7 14h10v6.5H7z"/>',
  landxml:'<path d="M3 18l5-5 4 3 9-8"/><path d="M12 3v6.5M9.3 7L12 9.7 14.7 7"/><path d="M3 21h18"/>',
  cutfill:'<path d="M3 9c4-5 7-5 9 1s5 7 9 3"/><path d="M3 12h18" stroke-dasharray="2.6 2.2"/><path d="M6 17v3.5M4.3 18.7h3.4M16.3 18.7h3.4"/>',
  slopes:'<path d="M3 19.5h18L21 6z"/><path d="M8.5 19.5a6 6 0 0 0-1-3.2"/>',
  spot:'<path d="M9 13.5l6 6M15 13.5l-6 6"/><path d="M12 16.5V4.5h8M12 8.5h5"/>',
  surveycheck:'<path d="M9 8.5l-5 12M9 8.5l3 7M9 8.5v7"/><rect x="5.5" y="3" width="7" height="5.5" rx="1"/><path d="M13.5 17.5l2.5 2.5 5-5.5"/>',
  duct:'<path d="M3.5 8.5h9.5a3 3 0 0 1 3 3v9M3.5 15h6v5.5"/><path d="M3.5 6.5v10.5M7.5 20.5h10.5"/>',
  pipe:'<path d="M5.5 9h7a2.5 2.5 0 0 1 2.5 2.5v7M5.5 14h4.5v4.5"/><path d="M3 7.5h2.5v8H3zM8.5 18.5h8V21h-8z"/>',
  electrical:'<path d="M13 3L5.5 13.5h5.5L10 21l8-11h-6z"/>',
  equipment:'<rect x="3.5" y="6" width="17" height="12.5" rx="1"/><circle cx="9.5" cy="12.2" r="3.5"/><path d="M9.5 8.7v7M6 12.2h7M16 9.5h2M16 12.2h2M16 15h2"/>',
  workflow:'<path d="M4 6l1.5 1.5L8 4.7M4 12.3l1.5 1.5L8 11M4 18.6l1.5 1.5L8 17.3M11.5 6.5h9M11.5 12.7h9M11.5 19h9"/>',
  issue:'<path d="M3.5 11.5L20.5 4l-4.5 16-4.5-6.5z"/><path d="M11.5 13.5l9-9.5"/>',
  more:'<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>',
  all:'<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><path d="M16.8 13.5v6.5M13.5 16.8h6.5"/>',
  ways:'<path d="M7.5 10l4.5 4.5L16.5 10"/>'
};
function bimTgIcon(name){
  var h=BIM_TG_ICONS.hasOwnProperty(name)?'<svg viewBox="0 0 24 24" fill="none">'+BIM_TG_ICONS[name]+'</svg>':A3DR_ICONS[name]||'';
  return h.replace('<svg ','<svg aria-hidden="true" ');
}
export { bimTgIcon };
