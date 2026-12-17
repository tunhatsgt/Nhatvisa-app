/* AUTO-GENERATED bởi tools/sync_engine.py từ shared/permission-engine.js – KHÔNG sửa tay. */
/**
 * NVPerm – Permission Engine TẬP TRUNG của Nhật-Visa 4.0.
 * NGUỒN DUY NHẤT: file này được tools/sync_engine.py nhúng vào
 *   - backend/04_Permission.gs   (thực thi quyết định thật, tại Backend)
 *   - github/nv-engine.js        (CHỈ để ADMIN xem trước thay đổi; không có giá trị bảo mật)
 *
 * Mô hình tài nguyên (từ rộng đến hẹp):
 *   ALL:*  →  CATEGORY  →  COUNTRY  →  [MODAL_GROUP…]  →  MODAL  →  MODAL_ITEM
 * MODAL_GROUP là tập hợp chéo (nhiều–nhiều) các MODAL tương đồng cấu trúc; với một mục,
 * mọi nhóm chứa modal của nó đều là "tổ tiên" của mục đó.
 *
 * Thứ tự giải quyết (khớp mục V.4 của đặc tả):
 *   0. ADMIN: luôn ALLOW (DENY không áp dụng cho ADMIN).
 *   1-2. Có DENY ở bất kỳ tổ tiên nào (cụ thể hoặc cấp cha) → DENY. ALLOW không bao giờ vượt DENY.
 *   3-4. Có ALLOW cụ thể / kế thừa từ tổ tiên → ALLOW.
 *   5. Mặc định vai trò: PRO → ALLOW; NORMAL → DENY.
 *   6. Vai trò lạ / thiếu → DENY (fail-closed).
 */
var NVPerm = (function () {
  'use strict';
  var ROOT = { t: 'ALL', id: '*' };
  var TYPES = ['ALL', 'CATEGORY', 'COUNTRY', 'MODAL_GROUP', 'MODAL', 'MODAL_ITEM'];

  function k(t, id) { return t + '|' + id; }
  function push(o, key, v) { (o[key] = o[key] || []).push(v); }

  function buildIndex(cat) {
    var ix = { categories: {}, countries: {}, modals: {}, items: {}, groups: {},
               countriesByCat: {}, modalsByCountry: {}, itemsByModal: {}, groupsByModal: {}, modalsByGroup: {} };
    (cat.categories || []).forEach(function (c) { ix.categories[c.id] = c; });
    (cat.countries || []).forEach(function (c) { ix.countries[c.id] = c; push(ix.countriesByCat, c.category_id, c.id); });
    (cat.modals || []).forEach(function (m) { ix.modals[m.modal_id] = m; push(ix.modalsByCountry, m.country_id, m.modal_id); });
    (cat.items || []).forEach(function (i) { ix.items[i.item_id] = i; push(ix.itemsByModal, i.modal_id, i.item_id); });
    (cat.groups || []).forEach(function (g) { ix.groups[g.group_id] = g; });
    (cat.group_members || []).forEach(function (g) {
      if (ix.groups[g.group_id] && ix.modals[g.modal_id]) { push(ix.groupsByModal, g.modal_id, g.group_id); push(ix.modalsByGroup, g.group_id, g.modal_id); }
    });
    return ix;
  }

  /** Chuỗi tổ tiên (rộng → hẹp), gồm cả chính nút. null nếu tài nguyên không tồn tại. */
  function chain(ix, type, id) {
    var out = [ROOT], m, c, i;
    switch (type) {
      case 'ALL': return id === '*' ? [ROOT] : null;
      case 'CATEGORY': if (!ix.categories[id]) return null; out.push({ t: 'CATEGORY', id: id }); return out;
      case 'MODAL_GROUP': if (!ix.groups[id]) return null; out.push({ t: 'MODAL_GROUP', id: id }); return out;
      case 'COUNTRY': c = ix.countries[id]; if (!c) return null;
        out.push({ t: 'CATEGORY', id: c.category_id }, { t: 'COUNTRY', id: id }); return out;
      case 'MODAL': case 'MODAL_ITEM':
        if (type === 'MODAL_ITEM') { i = ix.items[id]; if (!i) return null; m = ix.modals[i.modal_id]; } else { m = ix.modals[id]; }
        if (!m) return null; c = ix.countries[m.country_id]; if (!c) return null;
        out.push({ t: 'CATEGORY', id: c.category_id }, { t: 'COUNTRY', id: c.id });
        (ix.groupsByModal[m.modal_id] || []).forEach(function (g) { out.push({ t: 'MODAL_GROUP', id: g }); });
        out.push({ t: 'MODAL', id: m.modal_id });
        if (type === 'MODAL_ITEM') out.push({ t: 'MODAL_ITEM', id: id });
        return out;
    }
    return null;
  }

  /** Map quyền trực tiếp: key → 'ALLOW' | 'DENY' (DENY luôn thắng nếu trùng tài nguyên). */
  function permMap(perms) {
    var pm = {};
    (perms || []).forEach(function (p) {
      var e = String(p.permission_effect || p.effect || '').toUpperCase();
      if (e !== 'ALLOW' && e !== 'DENY') return;
      var key = k(p.resource_type, p.resource_id);
      if (pm[key] === 'DENY') return;
      if (p.resource_type === 'ALL' && e === 'ALLOW') return;      // không có "ALLOW tất cả"
      pm[key] = e;
    });
    return pm;
  }

  function evalChain(role, pm, ch) {
    if (role === 'ADMIN') return { allowed: true, reason: 'ROLE_ADMIN', via: null, inherited: false };
    var last = ch.length - 1, n, j;
    for (j = last; j >= 0; j--) {
      n = ch[j];
      if (pm[k(n.t, n.id)] === 'DENY') return { allowed: false, reason: 'ADMIN_DENY', via: n, inherited: j !== last };
    }
    for (j = last; j >= 0; j--) {
      n = ch[j];
      if (n.t !== 'ALL' && pm[k(n.t, n.id)] === 'ALLOW')
        return { allowed: true, reason: j === last ? 'DIRECT_ALLOW' : 'INHERITED_ALLOW', via: n, inherited: j !== last };
    }
    if (role === 'PRO') return { allowed: true, reason: 'ROLE_DEFAULT_PRO', via: null, inherited: false };
    return { allowed: false, reason: 'NO_GRANT', via: null, inherited: false };
  }

  /** Quyết định cho MỘT tài nguyên. */
  function decide(role, perms, catalog, type, id, _ix, _pm) {
    var ix = _ix || buildIndex(catalog), pm = _pm || permMap(perms), ch = chain(ix, type, id);
    if (!ch) return { allowed: false, reason: 'NOT_FOUND', via: null, inherited: false };
    return evalChain(role, pm, ch);
  }

  /** Đánh giá TOÀN CÂY – dùng cho manifest người dùng, xem trước của ADMIN và kiểm thử. */
  function evaluate(role, perms, catalog) {
    var ix = buildIndex(catalog), pm = permMap(perms);
    var res = { role: role, categories: {}, countries: {}, modals: {}, items: {}, groups: {} };
    Object.keys(ix.items).forEach(function (id) { res.items[id] = evalChain(role, pm, chain(ix, 'MODAL_ITEM', id)); });
    Object.keys(ix.modals).forEach(function (id) {
      var its = ix.itemsByModal[id] || [], n = 0;
      its.forEach(function (i) { if (res.items[i].allowed) n++; });
      res.modals[id] = { node: evalChain(role, pm, chain(ix, 'MODAL', id)), allowed: n > 0, allowed_items: n, total_items: its.length };
    });
    Object.keys(ix.countries).forEach(function (id) {
      var ms = ix.modalsByCountry[id] || [], node = evalChain(role, pm, chain(ix, 'COUNTRY', id)), any = false, all = ms.length > 0;
      ms.forEach(function (m) { if (res.modals[m].allowed) any = true; if (res.modals[m].allowed_items !== res.modals[m].total_items) all = false; });
      res.countries[id] = { node: node, has_modal: ms.length > 0,
        allowed: ms.length ? any : node.allowed, full: ms.length ? all : node.allowed };
    });
    Object.keys(ix.categories).forEach(function (id) {
      var cs = ix.countriesByCat[id] || [], any = false;
      cs.forEach(function (c) { if (res.countries[c].allowed) any = true; });
      res.categories[id] = { node: evalChain(role, pm, chain(ix, 'CATEGORY', id)), allowed: any };
    });
    Object.keys(ix.groups).forEach(function (id) {
      var ms = ix.modalsByGroup[id] || [], n = 0;
      ms.forEach(function (m) { if (res.modals[m].allowed_items === res.modals[m].total_items && res.modals[m].total_items) n++; });
      res.groups[id] = { members: ms.length, fully_allowed_members: n };
    });
    return res;
  }

  /** Thống kê số nội dung đang bị ADMIN khóa trực tiếp (DENY) theo loại – dùng cho tab "Quyền PRO". */
  function denyCounts(perms) {
    var c = { ALL: 0, CATEGORY: 0, COUNTRY: 0, MODAL_GROUP: 0, MODAL: 0, MODAL_ITEM: 0 };
    (perms || []).forEach(function (p) {
      if (String(p.permission_effect || p.effect).toUpperCase() === 'DENY' && c.hasOwnProperty(p.resource_type)) c[p.resource_type]++;
    });
    return c;
  }

  /** Mọi hậu duệ (kể cả chính nó) của một tài nguyên – dùng cho "khôi phục theo phạm vi". */
  function descendants(ix, type, id) {
    var out = [{ t: type, id: id }];
    function addModal(m) { out.push({ t: 'MODAL', id: m }); (ix.itemsByModal[m] || []).forEach(function (i) { out.push({ t: 'MODAL_ITEM', id: i }); }); }
    function addCountry(c) { out.push({ t: 'COUNTRY', id: c }); (ix.modalsByCountry[c] || []).forEach(addModal); }
    if (type === 'ALL') { out = [ROOT]; Object.keys(ix.categories).forEach(function (c) { descendants(ix, 'CATEGORY', c).forEach(function (x) { out.push(x); }); }); Object.keys(ix.groups).forEach(function (g) { out.push({ t: 'MODAL_GROUP', id: g }); }); }
    else if (type === 'CATEGORY') (ix.countriesByCat[id] || []).forEach(addCountry);
    else if (type === 'COUNTRY') (ix.modalsByCountry[id] || []).forEach(addModal);
    else if (type === 'MODAL_GROUP') (ix.modalsByGroup[id] || []).forEach(addModal);
    else if (type === 'MODAL') (ix.itemsByModal[id] || []).forEach(function (i) { out.push({ t: 'MODAL_ITEM', id: i }); });
    return out;
  }

  var api = { TYPES: TYPES, buildIndex: buildIndex, chain: chain, permMap: permMap, decide: decide,
              evaluate: evaluate, denyCounts: denyCounts, descendants: descendants };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  return api;
})();
