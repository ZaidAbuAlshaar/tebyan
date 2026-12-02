'use strict';
/* Sessions and access (night build §3.2, §3.4, §8; fix plan §2).
   - A session is a random id in an HttpOnly, SameSite=Lax cookie; it holds the role and the language, and ends
     after 2 hours idle. Simulated sign-in: no passwords; the role is chosen on the roles page.
   - On the link, the worker already gives every visitor a cookie and a Durable Object of their own; this code
     then sees that one cookie, so it never sets a second one.
   - config/rbac.json is the access matrix; can() answers for one endpoint, with the reason in the session's
     language when the answer is no. Each role has one workspace (fix plan §2.1): view() gives it as `menu`.
   - Users & roles (fix plan §2.1): the fictional accounts of config/rbac.json; a role change or a deactivation
     changes this session's copy only. */
const crypto = require('crypto');
const rbac = require('../../config/rbac.json');
const network = require('../../config/network.json');
const i18n = { ar: require('../../console/i18n/ar.json'), en: require('../../console/i18n/en.json') };
const { t } = require('../../console/i18n.js');

const COOKIE = 'tebyan_sid';
const IDLE_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 500;
const LANGS = ['ar', 'en'];
const RANK = { '-': 0, V: 1, A: 2 };
// The hospital this Tebyan serves: the `self` entry of config/network.json.
const SELF = network.hospitals.find((h) => h.self) || network.hospitals[0];
const HOSPITAL = Object.freeze({ id: SELF.id, name_ar: SELF.name_ar, name_en: SELF.name_en || 'Hospital ' + SELF.id });
// Roles that belong to this hospital (Civil Defence and the platform team do not).
const HOSPITAL_ROLES = ['icu', 'nursing', 'beds', 'admin'];
const ACCOUNT_ROLES = HOSPITAL_ROLES;

function hospital() { return { id: HOSPITAL.id, name_ar: HOSPITAL.name_ar, name_en: HOSPITAL.name_en }; }
function workspace(role) { return role && rbac.workspaces[role] ? rbac.workspaces[role].slice() : []; }
function deny(status, reason_ar, reason_en) { const e = new Error(reason_en); e.status = status; e.reason_ar = reason_ar; e.reason_en = reason_en; return e; }

function createSessions({ cloud = false } = {}) {
  const map = new Map();

  function sidOf(req) {
    const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=([0-9a-f]{32})(?:;|$)').exec((req.headers && req.headers.cookie) || '');
    return m ? m[1] : null;
  }
  function cookie(sid) {
    return COOKIE + '=' + sid + '; Path=/; Max-Age=' + (IDLE_MS / 1000) + '; HttpOnly; SameSite=Lax' + (cloud ? '; Secure' : '');
  }
  // The caller's session, made on first sight. res gets the cookie only when this server chose the id.
  function get(req, res) {
    const now = Date.now();
    let sid = sidOf(req);
    let s = sid ? map.get(sid) : null;
    if (s && now - s.seen > IDLE_MS) { map.delete(sid); s = null; }
    if (!s) {
      if (!sid) { sid = crypto.randomBytes(16).toString('hex'); if (res && !res.headersSent) res.setHeader('Set-Cookie', cookie(sid)); }
      s = { sid, role: null, lang: 'ar', seen: now, users: null };
      map.set(sid, s);
      if (map.size > MAX_SESSIONS) map.delete(map.keys().next().value);
    } else if (res && !res.headersSent && !cloud) res.setHeader('Set-Cookie', cookie(sid));   // slide the 2 hours
    s.seen = now;
    return s;
  }

  function access(role, page) { return role && rbac.pages[page] ? rbac.pages[page][role] || '-' : '-'; }
  function acts(role) { return Object.keys(rbac.acts).filter((a) => rbac.acts[a].includes(role)); }

  // What the console needs to draw this role's frame: its menu (home first), every page it may open and what it may
  // do there, the hospital, and the account. `sections` stays for the older shell.
  function view(s, extra) {
    const role = s.role;
    const sections = role ? rbac.sections.map((x) => ({ id: x.id, pages: x.pages.filter((p) => access(role, p) !== '-') })).filter((x) => x.pages.length) : [];
    const pages = {};
    if (role) {
      workspace(role).forEach((p) => { pages[p] = access(role, p); });
      Object.keys(rbac.pages).forEach((p) => { if (!(p in pages) && access(role, p) !== '-') pages[p] = access(role, p); });
    }
    return Object.assign({
      signed_in: !!role, role, lang: s.lang, home: role ? rbac.homes[role] : null,
      menu: workspace(role),
      hospital: hospital(),
      account: role ? { role, hospital: HOSPITAL_ROLES.includes(role) ? hospital() : null } : null,
      sections, pages, acts: role ? acts(role) : [],
      // the roles page cards list each role's real menu (fix plan §2.1: the cards and the matrix say the same thing)
      roles: rbac.roles.map((r) => ({ id: r, home: rbac.homes[r], menu: workspace(r) })),
      // the Users & roles page renders the matrix itself (§3.4); only the roles that may open that page get it
      matrix: role && access(role, 'users') !== '-' ? rbac.pages : null
    }, extra || {});
  }

  function reason(s, key, vars) {
    const pick = (lang) => t(i18n[lang], key, vars ? vars(lang) : {});
    return { reason: pick(s.lang), reason_ar: pick('ar'), reason_en: pick('en') };
  }

  // May this session call METHOD PATH? Open routes always; the others by the matrix (and the act, where one is named).
  function can(s, method, path) {
    const key = method + ' ' + path;
    const rule = rbac.endpoints[key];
    if (!rule) return { ok: true };
    if (!s.role) return Object.assign({ ok: false }, reason(s, 'rbac.signin'));
    const have = access(s.role, rule.page);
    const okRank = RANK[have] >= RANK[rule.need];
    const okAct = !rule.act || rbac.acts[rule.act].includes(s.role);
    if (okRank && okAct) return { ok: true };
    const actKey = 'act.' + (rule.act || rule.page);
    return Object.assign({ ok: false }, reason(s, 'rbac.denied', (lang) => ({
      role: t(i18n[lang], 'role.' + s.role + '.name'), act: t(i18n[lang], actKey), page: t(i18n[lang], 'page.' + rule.page + '.name')
    })));
  }
  // Is METHOD PATH an endpoint of the matrix (built or not)? A refused role gets 403 even before the route exists.
  function guarded(method, path) { return Object.prototype.hasOwnProperty.call(rbac.endpoints, method + ' ' + path); }

  function signin(s, role) {
    if (!rbac.roles.includes(role)) return false;
    s.role = role;
    return true;
  }
  function signout(s) { s.role = null; }
  function setLang(s, lang) { if (!LANGS.includes(lang)) return false; s.lang = lang; return true; }

  // ---- Users & roles: this session's copy of the fictional accounts (ids only, no names) ----
  function accounts(s) {
    if (!s.users) s.users = rbac.accounts.map((a) => ({ id: a.id, role: a.role, hospital: a.hospital, status: a.status, changed: false }));
    return s.users;
  }
  // The accounts an admin sees: this hospital's only.
  function users(s) { return accounts(s).filter((a) => a.hospital === HOSPITAL.id).map((a) => Object.assign({}, a)); }
  function findUser(s, id) {
    const u = typeof id === 'string' ? accounts(s).find((a) => a.id === id && a.hospital === HOSPITAL.id) : null;
    if (!u) throw deny(404, 'لا يوجد حساب بهذا الرقم.', 'There is no account with this ID.');
    return u;
  }
  function lastAdmin(s, u) { return u.role === 'admin' && u.status === 'active' && accounts(s).filter((a) => a.role === 'admin' && a.status === 'active').length === 1; }
  function setUserRole(s, id, role) {
    const u = findUser(s, id);
    if (!ACCOUNT_ROLES.includes(role)) throw deny(400, 'لا يمكن منح هذا الدور من هنا.', 'This role cannot be given here.');
    if (u.role === role) return { user: Object.assign({}, u), from: role };
    if (lastAdmin(s, u)) throw deny(409, 'يبقى في المستشفى أدمن نشط واحد على الأقل.', 'The hospital keeps at least one active admin.');
    const from = u.role;
    u.role = role; u.changed = true;
    return { user: Object.assign({}, u), from };
  }
  function setUserActive(s, id, active) {
    const u = findUser(s, id);
    if (typeof active !== 'boolean') throw deny(400, 'قيمة التفعيل يجب أن تكون نعم أو لا.', 'active must be true or false.');
    const status = active ? 'active' : 'inactive';
    if (u.status === status) return { user: Object.assign({}, u) };
    if (!active && lastAdmin(s, u)) throw deny(409, 'يبقى في المستشفى أدمن نشط واحد على الأقل.', 'The hospital keeps at least one active admin.');
    u.status = status; u.changed = true;
    return { user: Object.assign({}, u) };
  }

  return { get, view, can, guarded, signin, signout, setLang, access, reason, users, setUserRole, setUserActive, size: () => map.size };
}

module.exports = { createSessions, COOKIE, IDLE_MS, HOSPITAL, hospital, workspace };
