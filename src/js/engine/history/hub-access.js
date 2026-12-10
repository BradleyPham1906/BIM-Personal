

  /* ================= __acad3dV217: Hub H5, the server's access rules, the pure part =================
     docs/research/research-notion-hub-h5-server.md and docs/work-orders/v217/SPEC.md. Access rules: the role on an element,
     whether it allows an action, what a private check may return, the audit entry. Each function is a work order, added
     below as it is built; none uses another file's names. */
var BIM_SRV_RANK = {viewer: 1, commenter: 2, editor: 3, owner: 4};
var BIM_SRV_NEED = {read: 1, comment: 2, edit: 3, share: 4, delete: 4};

/* audit 2026-12-10, to SPEC 5 WO-01: the highest of the project role and this element's grants (the first match
   was returned, so an element grant could lower an editor to a viewer); only an element denial removes it */
function bimSrvRole(acl, user, elId) {
  var i, u, best = null, br = 0, r;
  for (i = 0; i < (acl || []).length; i += 1) {
    u = acl[i];
    if (!u || u.user !== user) continue;
    var forEl = u.element !== undefined && u.element !== null;
    if (forEl && u.element !== elId) continue;
    if (u.deny) { if (forEl) return null; continue; }
    r = Object.prototype.hasOwnProperty.call(BIM_SRV_RANK, u.role) ? BIM_SRV_RANK[u.role] : 0;
    if (r > br) { br = r; best = u.role; }
  }
  return best;
}

function bimSrvCan(acl, user, elId, action) {
  var need, role, rank;
  if (!Object.prototype.hasOwnProperty.call(BIM_SRV_NEED, action)) return false;
  need = BIM_SRV_NEED[action];
  role = bimSrvRole(acl, user, elId);
  if (role === null) return false;
  rank = BIM_SRV_RANK[role] === undefined ? 0 : BIM_SRV_RANK[role];
  return rank >= need;
}

function bimSrvRedact(result, fields) {
  var i, out = {}, f;
  for (i = 0; i < fields.length; i += 1) {
    f = fields[i];
    if (result && Object.prototype.hasOwnProperty.call(result, f)) out[f] = result[f];
  }
  return out;
}

function bimSrvAudit(user, action, elId, allowed, when) {
  return { at: String(when), user: String(user), action: String(action), element: String(elId), allowed: !!allowed };
}
export { bimSrvAudit, bimSrvCan, bimSrvRole };
