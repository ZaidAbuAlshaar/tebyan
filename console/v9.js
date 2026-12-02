'use strict';
/* v9 (3/12): features first, roles behind the scenes.
   The visitor picks what they want to see (tonight's forecast, an ambulance call, a what-if, the network), never a
   role. Each page belongs to the one role that can open it; opening a page of another role signs in as that role
   first (the same switch the demo bar and story mode use), so every rule the server keeps still holds.
   MAIN = the four features, in the order the top bar shows them; MORE = everything else, grouped, out of the way.
   Words come from i18n (v9.*, page.<id>.name), never from here. */
(function (root) {
  var MAIN = [
    { id: 'tonight', role: 'icu', icon: 'bed-double', key: 'tonight' },
    { id: 'ems-new', role: 'ems', icon: 'siren', key: 'ems' },
    { id: 'whatif', role: 'nursing', icon: 'rows-3', key: 'whatif' },
    { id: 'network', role: 'beds', icon: 'hospital', key: 'network' }
  ];
  var MORE = [
    { key: 'decide', pages: [['requests', 'nursing'], ['incoming', 'icu'], ['transfers', 'beds']] },
    { key: 'ahead', pages: [['hours72', 'icu'], ['risk', 'nursing'], ['capacity', 'beds']] },
    { key: 'reports', pages: [['briefing', 'icu'], ['ledger', 'nursing'], ['ems-sent', 'ems']] },
    { key: 'setup', pages: [['units', 'admin'], ['planning', 'admin'], ['users', 'admin'], ['audit', 'admin'],
      ['health', 'super'], ['hakeem', 'super'], ['assumptions', 'super']] }
  ];
  var ROLE = {};
  MAIN.forEach(function (f) { ROLE[f.id] = f.role; });
  MORE.forEach(function (g) { g.pages.forEach(function (p) { ROLE[p[0]] = p[1]; }); });
  ROLE.myrequests = 'icu';
  ROLE.hospitals = 'super';

  // The role that opens a page: this session's own role when it already can, else the page's owner.
  function roleOf(page, ses) {
    if (ses && ses.pages && ses.pages[page]) return ses.role;
    return ROLE[page] || null;
  }
  // Which main feature a page sits under (for the top bar's current mark): itself, or none (a «more» page).
  function mainOf(page) { return MAIN.some(function (f) { return f.id === page; }) ? page : null; }

  root.TebyanV9 = { MAIN: MAIN, MORE: MORE, roleOf: roleOf, mainOf: mainOf, known: function (p) { return !!ROLE[p]; } };
})(this);
