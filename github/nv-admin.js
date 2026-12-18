/* Nhật-Visa 4.0 – Bảng quản trị ADMIN. Giao diện này KHÔNG có giá trị bảo mật: mọi API admin.* đều bị Backend kiểm tra vai trò ADMIN. */
(function () {
  'use strict';
  var NV = window.NV, esc = NV.esc, root, view = 'dash', st = {};
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var ROLE_VN = { ADMIN: 'ADMIN', PRO: 'PRO', NORMAL: 'NORMAL' };
  var ST_VN = { ACTIVE: 'Hoạt động', APPROVED: 'Chờ kích hoạt', PENDING: 'Chờ duyệt', SUSPENDED: 'Bị khóa', EXPIRED: 'Hết hạn', REJECTED: 'Từ chối', DISABLED: 'Vô hiệu hóa', UNUSED: 'Chưa dùng', USED: 'Đã dùng', REVOKED: 'Đã thu hồi' };
  var TYPE_VN = { ALL: 'Toàn bộ', CATEGORY: 'Danh mục', COUNTRY: 'Quốc gia', MODAL_GROUP: 'Nhóm MODAL', MODAL: 'MODAL', MODAL_ITEM: 'Mục' };
  var REASON_VN = { ROLE_ADMIN: 'ADMIN', ROLE_DEFAULT_PRO: 'Mặc định PRO', ADMIN_DENY: 'Bị ADMIN khóa', DIRECT_ALLOW: 'Cấp trực tiếp', INHERITED_ALLOW: 'Kế thừa quyền cấp cha', NO_GRANT: 'Chưa được cấp', NOT_FOUND: '—' };
  function d(s) { if (!s) return '—'; var x = new Date(s); return isNaN(x) ? '—' : x.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }); }
  function tag(v, label) { return '<span class="nv-tag ' + esc(v) + '">' + esc(label || ST_VN[v] || v) + '</span>'; }
  function A(a, p) { NV.busy(true); return NV.call(a, p || {}).then(function (r) { NV.busy(false); return r; }, function (e) { NV.busy(false); if (e.code !== 'FORBIDDEN') NV.toast('⚠️ ' + e.message); throw e; }); }
  function ask(t) { return window.confirm(t); }
  function copyText(t) { try { navigator.clipboard.writeText(t); NV.toast('Đã sao chép'); } catch (e) {} }

  // ---------- Khung ----------
  var STYLE = '#nva{position:fixed;inset:0;z-index:9999;background:#f1f5f9;display:none;flex-direction:column;font:14px system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}#nva.on{display:flex}' +
    '#nva header{background:#1e1b4b;color:#fff;padding:10px 14px;display:flex;gap:10px;align-items:center}#nva header b{font-size:16px;flex:1}#nva nav{display:flex;gap:4px;overflow-x:auto;background:#fff;border-bottom:1px solid #e2e8f0;padding:6px 10px}' +
    '#nva nav button{border:0;background:none;padding:8px 12px;border-radius:8px;cursor:pointer;font:600 13px system-ui;white-space:nowrap;color:#475569}#nva nav button.on{background:#4f46e5;color:#fff}#nvc{flex:1;overflow:auto;padding:14px}' +
    '.nva-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:12px}.nva-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.nva-stat{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px}.nva-stat b{display:block;font-size:24px}.nva-stat span{color:#64748b;font-size:12px}' +
    '#nva table{width:100%;border-collapse:collapse;font-size:13px}#nva th{text-align:left;background:#f8fafc;padding:8px;border-bottom:1px solid #e2e8f0;white-space:nowrap}#nva td{padding:7px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}.nva-scroll{overflow-x:auto}' +
    '#nva input,#nva select,#nva textarea{border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;font:inherit;background:#fff;color:#0f172a}#nva textarea{width:100%;box-sizing:border-box}' +
    '.b{border:0;border-radius:8px;padding:7px 11px;font:600 13px system-ui;cursor:pointer;background:#4f46e5;color:#fff}.b.s{background:#e2e8f0;color:#0f172a}.b.r{background:#dc2626}.b.g{background:#059669}.b.o{background:#d97706}.b:disabled{opacity:.5}.b.sm{padding:4px 8px;font-size:12px}' +
    '.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.tabs{display:flex;gap:4px;flex-wrap:wrap;margin:10px 0;border-bottom:1px solid #e2e8f0}.tabs button{border:0;background:none;padding:8px 12px;cursor:pointer;font:600 13px system-ui;color:#475569;border-bottom:3px solid transparent}.tabs button.on{color:#4f46e5;border-color:#4f46e5}' +
    '.nva-code{font:800 26px ui-monospace,monospace;letter-spacing:4px;background:#ecfdf5;border:2px dashed #059669;border-radius:12px;padding:14px;text-align:center;margin:10px 0}.warn{background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:10px;margin:8px 0}.muted{color:#64748b}' +
    '.tr{display:flex;align-items:center;gap:6px;padding:3px 4px;border-radius:6px}.tr:hover{background:#f8fafc}.tr .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tr .tg{font-size:11px;color:#64748b;white-space:nowrap}.tr.dirty{background:#fefce8}' +
    '.tw{cursor:pointer;width:18px;text-align:center;user-select:none;color:#64748b}.ok{color:#059669;font-weight:700}.no{color:#dc2626;font-weight:700}.pgn{display:flex;gap:6px;align-items:center;margin-top:10px}';
  function build() {
    var s = document.createElement('style'); s.textContent = STYLE; document.head.appendChild(s);
    root = document.createElement('div'); root.id = 'nva';
    root.innerHTML = '<header><b>🛠️ Quản trị Nhật-Visa 4.0</b><button class="b s" data-act="close">✕ Đóng</button></header><nav id="nvn"></nav><div id="nvc"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (b && H[b.dataset.act]) { e.preventDefault(); H[b.dataset.act](b, e); } });
    root.addEventListener('change', function (e) { var b = e.target.closest('[data-chg]'); if (b && H[b.dataset.chg]) H[b.dataset.chg](b, e); });
    root.addEventListener('input', function (e) { var b = e.target.closest('[data-inp]'); if (b && H[b.dataset.inp]) H[b.dataset.inp](b, e); });
  }
  var NAV = [['dash', '📊 Tổng quan'], ['users', '👥 Tài khoản'], ['devreq', '📱 Đổi thiết bị'], ['codes', '🔑 Mã kích hoạt'], ['groups', '🧩 Nhóm MODAL'], ['tmpl', '📋 Mẫu quyền'], ['catalog', '🗂️ Danh mục & nội dung'], ['audit', '📜 Nhật ký'], ['settings', '⚙️ Cấu hình']];
  function nav() { $('#nvn').innerHTML = NAV.map(function (n) { return '<button data-act="go" data-v="' + n[0] + '" class="' + (view === n[0] ? 'on' : '') + '">' + n[1] + '</button>'; }).join(''); }
  function out(h) { $('#nvc').innerHTML = h; }
  function go(v) { view = v; nav(); ({ dash: vDash, users: vUsers, devreq: vDevReq, codes: vCodes, groups: vGroups, tmpl: vTmpl, catalog: vCatalog, audit: vAudit, settings: vSettings })[v](); }

  // ---------- Tổng quan ----------
  async function vDash() {
    var r = await A('admin.dashboard'), c = r.counts;
    var S = [['Tổng tài khoản', c.total], ['Đang hoạt động', c.active], ['Chờ duyệt', c.pending], ['Chờ kích hoạt', c.approved], ['Hết hạn', c.expired], ['Bị khóa', c.suspended + c.disabled], ['PRO', c.pro], ['NORMAL', c.normal], ['ADMIN', c.admin], ['Mã chưa dùng', c.codes_unused], ['Thiết bị hoạt động', c.devices_active], ['Phiên đang mở', c.sessions_active], ['Yêu cầu đổi thiết bị', c.device_requests_pending]];
    out('<div class="nva-grid">' + S.map(function (x) { return '<div class="nva-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div><div class="nva-card" style="margin-top:12px"><b>Hoạt động gần đây</b><div class="nva-scroll"><table><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Tài nguyên</th><th>Kết quả</th></tr>' +
      r.recent.map(function (l) { return '<tr><td>' + d(l.at) + '</td><td>' + esc(l.actor_username) + '</td><td>' + esc(l.action) + '</td><td>' + esc(l.resource_type + ' ' + l.resource_id) + '</td><td>' + tag(l.result === 'OK' ? 'ok' : 'bad', l.result) + '</td></tr>'; }).join('') + '</table></div></div>');
  }

  // ---------- Danh sách tài khoản ----------
  st.u = { q: '', status: '', role: '', sort: 'created_at', dir: 'desc', page: 1 };
  async function vUsers() {
    var q = st.u, r = await A('admin.users.list', { q: q.q, status: q.status, role: q.role, sort: q.sort, dir: q.dir, page: q.page, page_size: 15 });
    var opt = function (o, v) { return Object.keys(o).map(function (k) { return '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>' + o[k] + '</option>'; }).join(''); };
    out('<div class="bar"><input data-inp="uq" placeholder="🔍 Tìm tên, username, email, SĐT…" value="' + esc(q.q) + '" style="flex:1;min-width:180px"><select data-chg="uf" data-k="status"><option value="">Mọi trạng thái</option>' + opt(ST_VN, q.status) + '</select><select data-chg="uf" data-k="role"><option value="">Mọi vai trò</option>' + opt(ROLE_VN, q.role) + '</select>' +
      '<select data-chg="uf" data-k="sort">' + opt({ created_at: 'Mới nhất', full_name: 'Họ tên', username: 'Username', expiry_date: 'Ngày hết hạn', status: 'Trạng thái', role: 'Vai trò' }, q.sort) + '</select><select data-chg="uf" data-k="dir">' + opt({ desc: '↓ Giảm', asc: '↑ Tăng' }, q.dir) + '</select></div>' +
      '<div class="nva-card nva-scroll"><table><tr><th>Họ tên</th><th>Username</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th>Hết hạn</th><th>Thiết bị</th><th></th></tr>' +
      r.rows.map(function (u) { return '<tr><td>' + esc(u.full_name) + '</td><td>' + esc(u.username) + '</td><td>' + esc(u.email) + '</td><td>' + tag(u.role) + '</td><td>' + tag(u.status) + '</td><td>' + (u.expiry_date ? d(u.expiry_date) : '—') + '</td><td>' + u.devices_active + '/' + u.max_devices + '</td><td><button class="b sm" data-act="user" data-id="' + esc(u.user_id) + '">Chi tiết</button></td></tr>'; }).join('') + (r.rows.length ? '' : '<tr><td colspan="8" class="muted">Không có tài khoản phù hợp.</td></tr>') + '</table></div>' +
      '<div class="pgn"><button class="b s sm" data-act="upage" data-d="-1"' + (q.page <= 1 ? ' disabled' : '') + '>‹ Trước</button><span>Trang ' + r.page + ' / ' + Math.max(Math.ceil(r.total / r.page_size), 1) + ' · ' + r.total + ' tài khoản</span><button class="b s sm" data-act="upage" data-d="1"' + (r.page * r.page_size >= r.total ? ' disabled' : '') + '>Sau ›</button></div>');
  }
  var uqT; 

  // ---------- Chi tiết tài khoản ----------
  var cur = { id: null, tab: 'info', data: null };
  async function vUser(id, tab) {
    cur.id = id; cur.tab = tab || cur.tab || 'info'; cur.data = await A('admin.user.get', { user_id: id }); await ensureCat(); var D = cur.data, u = D.user;
    var T = [['info', 'Thông tin chung'], ['role', 'Vai trò'], ['exp', 'Thời hạn'], ['code', 'Mã kích hoạt'], ['dev', 'Thiết bị'], ['ses', 'Phiên đăng nhập'], ['perm', 'Quyền nội dung'], ['hist', 'Lịch sử']];
    out('<div class="bar"><button class="b s" data-act="go" data-v="users">← Danh sách</button><b style="font-size:17px">' + esc(u.full_name) + '</b> ' + tag(u.role) + ' ' + tag(u.status) + '</div><div class="tabs">' + T.map(function (t) { return '<button data-act="utab" data-t="' + t[0] + '" class="' + (cur.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="nvt"></div>');
    ({ info: tInfo, role: tRole, exp: tExp, code: tCode, dev: tDev, ses: tSes, perm: tPerm, hist: tHist })[cur.tab]();
  }
  function tInfo() {
    var u = cur.data.user, f = function (id, l, v, t) { return '<div><label class="muted">' + l + '</label><br><input id="' + id + '" ' + (t ? 'type="' + t + '" ' : '') + 'value="' + esc(v) + '" style="width:100%;box-sizing:border-box"></div>'; };
    var acts = []; if (u.status === 'PENDING') acts.push('<button class="b g" data-act="approve">✔ Duyệt (+ tạo mã)</button><button class="b r" data-act="ust" data-a="reject">✖ Từ chối</button>');
    if (['ACTIVE', 'APPROVED', 'EXPIRED'].indexOf(u.stored_status) >= 0) acts.push('<button class="b o" data-act="ust" data-a="suspend">🔒 Khóa</button>');
    if (u.stored_status === 'SUSPENDED' || u.stored_status === 'DISABLED') acts.push('<button class="b g" data-act="ust" data-a="unsuspend">🔓 Mở khóa</button>');
    if (u.stored_status !== 'DISABLED') acts.push('<button class="b r" data-act="ust" data-a="disable">⛔ Vô hiệu hóa</button>'); acts.push('<button class="b s" data-act="rstpw">🔑 Đặt lại mật khẩu</button>');
    $('#nvt').innerHTML = '<div class="nva-card"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">' + f('i-fn', 'Họ tên', u.full_name) + f('i-em', 'Email', u.email) + f('i-ph', 'Số điện thoại', u.phone) + f('i-co', 'Công ty/đơn vị', u.company) + '</div><label class="muted">Ghi chú</label><textarea id="i-nt" rows="2">' + esc(u.note) + '</textarea>' +
      '<div class="bar" style="margin-top:8px"><button class="b" data-act="isave">💾 Lưu</button>' + acts.join('') + '</div><p class="muted">Username: <b>' + esc(u.username) + '</b> · Tạo: ' + d(u.created_at) + ' · Duyệt: ' + d(u.approved_at) + ' · Kích hoạt: ' + d(u.activated_at) + (u.locked_until && new Date(u.locked_until) > new Date() ? ' · <b class="no">Khóa tạm đến ' + d(u.locked_until) + '</b>' : '') + '</p></div>';
  }
  function tRole() {
    var u = cur.data.user;
    $('#nvt').innerHTML = '<div class="nva-card"><p>Vai trò hiện tại: ' + tag(u.role) + '</p><div class="bar"><select id="rl">' + ['NORMAL', 'PRO', 'ADMIN'].map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select><button class="b" data-act="rsave">Đổi vai trò</button></div>' +
      '<div class="warn"><b>PRO</b>: mặc định xem toàn bộ nội dung nhưng ADMIN có thể khóa bất kỳ phần nào (tab "Quyền nội dung").<br><b>NORMAL</b>: chỉ xem phần được cấp.<br><b>ADMIN</b>: toàn quyền – hãy cân nhắc kỹ.</div></div>';
  }
  function tExp() {
    var u = cur.data.user, left = u.expiry_date ? Math.ceil((new Date(u.expiry_date) - Date.now()) / 86400000) : null;
    $('#nvt').innerHTML = '<div class="nva-card"><p>Bắt đầu: <b>' + d(u.start_date) + '</b> · Hết hạn: <b>' + (u.expiry_date ? d(u.expiry_date) : 'Không giới hạn') + '</b>' + (left !== null ? ' (' + (left >= 0 ? 'còn ' + left + ' ngày' : '<span class="no">đã hết hạn</span>') + ')' : '') + '</p>' +
      (u.activated_at ? '<div class="bar">' + [30, 90, 180, 365].map(function (n) { return '<button class="b s" data-act="renew" data-n="' + n + '">+' + n + ' ngày</button>'; }).join('') + '<input id="rn" type="number" min="1" max="3650" placeholder="Số ngày" style="width:110px"><button class="b" data-act="renew" data-n="custom">Gia hạn tùy chỉnh</button></div><p class="muted">Gia hạn cộng dồn từ ngày hết hạn hiện tại (hoặc từ hôm nay nếu đã hết hạn).</p>' : '<div class="warn">Tài khoản chưa kích hoạt lần đầu – hãy tạo mã ở tab "Mã kích hoạt"; thời hạn tính từ lúc người dùng nhập mã.</div>') + '</div>';
  }
  function tCode() {
    var D = cur.data;
    $('#nvt').innerHTML = '<div class="nva-card"><div class="bar"><b>Tạo mã kích hoạt</b><select id="cd">' + [30, 90, 180, 365].map(function (n) { return '<option value="' + n + '">' + n + ' ngày sử dụng</option>'; }).join('') + '<option value="x">Tùy chỉnh…</option></select><input id="cx" type="number" min="1" max="3650" placeholder="ngày" style="width:90px;display:none"><span class="muted">Mã dùng được trong</span><input id="cv" type="number" min="1" max="90" value="14" style="width:70px"><span class="muted">ngày</span><button class="b g" data-act="mkcode">＋ Tạo mã</button></div><div id="newcode"></div></div>' +
      '<div class="nva-card nva-scroll"><table><tr><th>Tạo lúc</th><th>Hạn dùng mã</th><th>Thời hạn cấp</th><th>Trạng thái</th><th>Dùng lúc</th><th></th></tr>' + D.codes.map(function (c) { return '<tr><td>' + d(c.created_at) + '</td><td>' + d(c.expiry_at) + '</td><td>' + c.duration_days + ' ngày</td><td>' + tag(c.status) + '</td><td>' + d(c.used_at) + '</td><td>' + (c.status === 'UNUSED' ? '<button class="b r sm" data-act="rvcode" data-id="' + esc(c.activation_id) + '">Thu hồi</button>' : '') + '</td></tr>'; }).join('') + (D.codes.length ? '' : '<tr><td colspan="6" class="muted">Chưa có mã.</td></tr>') + '</table></div>';
    $('#cd').onchange = function () { $('#cx').style.display = this.value === 'x' ? '' : 'none'; };
  }
  function showCode(c) { var n = $('#newcode'); if (!n) return; n.innerHTML = '<div class="nva-code">' + esc(c.code) + '</div><div class="warn">⚠️ Mã chỉ hiển thị <b>MỘT LẦN</b> – hệ thống chỉ lưu bản băm. Hãy gửi ngay cho người dùng. Mã dùng đến ' + d(c.code_valid_until) + ' · cấp ' + c.duration_days + ' ngày.</div><button class="b" data-act="cpy" data-v="' + esc(c.code) + '">📋 Sao chép</button>'; }
  function tDev() {
    var D = cur.data, u = D.user;
    var reqs = D.device_requests.filter(function (r) { return r.status === 'PENDING'; });
    $('#nvt').innerHTML = '<div class="nva-card"><div class="bar"><b>Giới hạn thiết bị</b><select id="md">' + [1, 2, 3].map(function (n) { return '<option' + (n === D.devices_max ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><button class="b" data-act="msave">Lưu giới hạn</button><span>Đang dùng <b>' + D.devices_active + '/' + D.devices_max + '</b> · còn trống <b>' + D.devices_free + '</b></span></div>' +
      (D.over_limit ? '<div class="warn">⚠️ Số thiết bị đang hoạt động vượt giới hạn. Hệ thống không tự xóa – hãy thu hồi thiết bị bên dưới. Thiết bị mới chưa đăng ký được cho đến khi hợp lệ.</div>' : '') + '</div>' +
      '<div class="nva-card nva-scroll"><table><tr><th>Thiết bị</th><th>Đăng ký</th><th>Gần nhất</th><th>Trạng thái</th><th></th></tr>' + D.devices.map(function (x) { return '<tr><td>' + esc(x.label) + '<br><span class="muted">' + esc(x.device_id) + '</span></td><td>' + d(x.registered_at) + '</td><td>' + d(x.last_seen_at) + '</td><td>' + tag(x.status) + (x.revoked_at ? '<br><span class="muted">' + d(x.revoked_at) + '</span>' : '') + '</td><td>' + (x.status === 'ACTIVE' ? '<button class="b r sm" data-act="rvdev" data-id="' + esc(x.device_id) + '">Thu hồi</button>' : '') + '</td></tr>'; }).join('') + (D.devices.length ? '' : '<tr><td colspan="5" class="muted">Chưa có thiết bị.</td></tr>') + '</table></div>' +
      (reqs.length ? '<div class="nva-card"><b>Yêu cầu đổi thiết bị đang chờ</b>' + reqs.map(function (r) { return '<div class="warn">📱 <b>' + esc(r.new_device_label) + '</b> – ' + esc(r.reason || 'không nêu lý do') + ' (' + d(r.created_at) + ') <button class="b g sm" data-act="reqgo" data-id="' + esc(r.request_id) + '">Xử lý…</button></div>'; }).join('') + '</div>' : '');
  }
  function tSes() {
    var D = cur.data; $('#nvt').innerHTML = '<div class="bar"><button class="b r" data-act="rvall">Thu hồi TẤT CẢ phiên của tài khoản</button></div><div class="nva-card nva-scroll"><table><tr><th>Tạo</th><th>Hết hạn</th><th>Hoạt động gần nhất</th><th>Loại</th><th>Trạng thái</th><th></th></tr>' + D.sessions.map(function (s) { return '<tr><td>' + d(s.created_at) + '</td><td>' + d(s.expires_at) + '</td><td>' + d(s.last_used_at) + '</td><td>' + (s.remember ? 'Ghi nhớ' : 'Tạm') + '</td><td>' + tag(s.status) + '</td><td>' + (s.status === 'ACTIVE' ? '<button class="b r sm" data-act="rvses" data-id="' + esc(s.session_id) + '">Thu hồi</button> <button class="b s sm" data-act="rvdevses" data-id="' + esc(s.device_id) + '">Cả thiết bị</button>' : '') + '</td></tr>'; }).join('') + (D.sessions.length ? '' : '<tr><td colspan="6" class="muted">Chưa có phiên.</td></tr>') + '</table></div>';
  }
  function tHist() { $('#nvt').innerHTML = '<div class="nva-card nva-scroll">' + auditTable(cur.data.history) + '</div>'; }

  // ---------- Cây phân quyền ----------
  var P = null, keepOpen = null;   // trạng thái cây; keepOpen giữ trạng thái mở/đóng qua các lần lưu
  async function tPerm() {
    $('#nvt').innerHTML = '<p class="muted">Đang tải…</p>';
    var u = cur.data.user, uid = cur.id, r = await A('admin.perm.get', { user_id: uid });
    if (!$('#nvt') || uid !== cur.id || cur.tab !== 'perm') return;     // người dùng đã chuyển màn hình trong lúc tải
    if (u.role === 'ADMIN') { $('#nvt').innerHTML = '<div class="warn">ADMIN luôn có toàn quyền; không áp dụng quyền nội dung.</div>'; return; }
    P = { mode: (P && P.mode) || 'tree', role: u.role, cat: r.catalog, ix: NVPerm.buildIndex(r.catalog), direct: r.direct.map(function (x) { return { resource_type: x.resource_type, resource_id: x.resource_id, permission_effect: x.effect }; }), draft: {}, sel: {}, open: (keepOpen && keepOpen.uid === cur.id) ? keepOpen.o : { 'ALL|*': 1 }, q: '', tmpl: (await A('admin.template.list')).rows, users: null };
    if (!$('#nvt') || uid !== cur.id || cur.tab !== 'perm') return;
    drawPerm();
  }
  function K(t, id) { return t + '|' + id; }
  /** "🇯🇵 Nhật Bản › 💰 2. Hồ sơ tài chính" – luôn ghi rõ mục thuộc nước nào. */
  function itemFull(ix, id) { var it = ix.items[id]; if (!it) return id; var m = ix.modals[it.modal_id] || {}, c = ix.countries[m.country_id] || {}; return ((c.flag || '') + ' ' + (c.name || m.country_id || '?')).trim() + ' › ' + it.title; }
  function fullName(t, id) {
    var ix = P.ix; if (t === 'ALL') return 'TOÀN BỘ nội dung';
    if (t === 'CATEGORY') return 'Khu vực: ' + ((ix.categories[id] || {}).name || id);
    if (t === 'COUNTRY') { var c = ix.countries[id] || {}; return ((c.flag || '') + ' ' + (c.name || id)).trim() + ' (mở hồ sơ cả nước)'; }
    if (t === 'MODAL_GROUP') return 'Nhóm: ' + ((ix.groups[id] || {}).name || id);
    if (t === 'MODAL') { var m = ix.modals[id] || {}, c2 = ix.countries[m.country_id] || {}; return ((c2.flag || '') + ' ' + (c2.name || id)).trim() + ' › toàn bộ hồ sơ'; }
    return itemFull(ix, id);
  }
  /** Đường dẫn "Châu › Nước › Mục" của nút nơi quyền được đặt (ghi trong ngoặc ở phần lý do). */
  function pathOf(t, id) {
    var ix = P.ix, cat = function (cid) { return (ix.categories[cid] || {}).name || cid; }, ctry = function (co) { var c = ix.countries[co] || {}; return ((c.flag || '') + ' ' + (c.name || co)).trim(); };
    if (t === 'ALL') return 'Toàn bộ nội dung';
    if (t === 'CATEGORY') return cat(id);
    if (t === 'COUNTRY') return cat((ix.countries[id] || {}).category_id) + ' › ' + ctry(id);
    if (t === 'MODAL_GROUP') return 'Nhóm MODAL: ' + ((ix.groups[id] || {}).name || id);
    var m = t === 'MODAL' ? ix.modals[id] : ix.modals[(ix.items[id] || {}).modal_id]; m = m || {}; var co = m.country_id;
    return cat((ix.countries[co] || {}).category_id) + ' › ' + ctry(co) + ' › ' + (t === 'MODAL' ? 'toàn bộ hồ sơ' : ((ix.items[id] || {}).title || id));
  }
  /** Lý do hiển thị: "Bị ADMIN khóa (Châu Á › 🇯🇵 Nhật Bản › 💰 2. Hồ sơ tài chính)". */
  function reasonOf(n) {
    var base = REASON_VN[n.reason] || n.reason; if (!n.via) return base;
    if (n.reason === 'INHERITED_ALLOW') base = 'Kế thừa quyền được cấp';
    return base + ' (' + pathOf(n.via.t, n.via.id) + ')';
  }
  /** Danh sách mọi quyền trực tiếp (đã lưu + nháp), mỗi dòng ghi rõ nước › mục. */
  function rulesHtml() {
    var map = {}, pro = P.role === 'PRO';
    P.direct.forEach(function (p) { map[K(p.resource_type, p.resource_id)] = { t: p.resource_type, id: p.resource_id, saved: p.permission_effect, now: p.permission_effect }; });
    Object.keys(P.draft).forEach(function (k) { var i = k.indexOf('|'), o = map[k] || { t: k.slice(0, i), id: k.slice(i + 1), saved: '', now: '' }; o.now = P.draft[k] === 'CLEAR' ? '' : P.draft[k]; o.dirty = true; map[k] = o; });
    var rows = Object.keys(map).map(function (k) { var o = map[k]; o.k = k; o.name = fullName(o.t, o.id); return o; }).filter(function (o) { return o.saved || o.now; });
    rows.sort(function (a, b) { var ea = a.now || a.saved, eb = b.now || b.saved; return ea === eb ? (a.name < b.name ? -1 : 1) : (ea === 'DENY' ? -1 : 1); });
    var nDeny = rows.filter(function (o) { return (o.now || o.saved) === 'DENY'; }).length;
    return '<div class="nva-card"><b>📋 ' + (pro ? 'Nội dung đang bị ADMIN khóa / quyền trực tiếp' : 'Quyền đang được cấp / khóa trực tiếp') + '</b> <span class="muted">(' + rows.length + ' dòng, ' + nDeny + ' khóa)</span>' +
      (rows.length ? rows.map(function (o) {
        var e = o.now || o.saved, state = !o.dirty ? 'đã lưu' : (!o.now ? '<b style="color:#d97706">sẽ gỡ khi lưu</b>' : (!o.saved ? '<b style="color:#d97706">mới – chưa lưu</b>' : '<b style="color:#d97706">đổi – chưa lưu</b>'));
        return '<div class="tr' + (o.dirty ? ' dirty' : '') + '"><span class="nv-tag ' + e + '">' + (e === 'DENY' ? 'KHÓA' : 'CẤP') + '</span><span class="nm" title="' + esc(o.name) + '"><span class="muted">' + esc(TYPE_VN[o.t]) + ':</span> ' + esc(o.name) + '</span><span class="tg">' + state + '</span><button class="b s sm" title="' + (o.saved ? 'Gỡ quyền này' : 'Bỏ thay đổi này') + '" data-act="rulerm" data-k="' + esc(o.k) + '">↩</button></div>';
      }).join('') : '<p class="muted" style="margin:6px 0 0">' + (pro ? 'Chưa khóa gì – tài khoản xem được toàn bộ nội dung.' : 'Chưa cấp quyền nào – tài khoản chưa xem được nội dung.') + '</p>') + '</div>';
  }
  function merged() {
    var m = {}; P.direct.forEach(function (p) { m[K(p.resource_type, p.resource_id)] = p.permission_effect; });
    Object.keys(P.draft).forEach(function (k) { if (P.draft[k] === 'CLEAR') delete m[k]; else m[k] = P.draft[k]; });
    return Object.keys(m).map(function (k) { var i = k.indexOf('|'); return { resource_type: k.slice(0, i), resource_id: k.slice(i + 1), permission_effect: m[k] }; });
  }
  function drawPerm() {
    if (!$('#nvt')) return;
    keepOpen = { uid: cur.id, o: P.open };
    var perms = merged(), ev = NVPerm.evaluate(P.role, perms, P.cat), ix = P.ix, dc = NVPerm.denyCounts(perms), nd = Object.keys(P.draft).length, q = P.q.toLowerCase();
    var directMap = {}; P.direct.forEach(function (p) { directMap[K(p.resource_type, p.resource_id)] = p.permission_effect; });
    function eff(t, id) { var k = K(t, id), dr = P.draft[k], base = directMap[k], v = dr !== undefined ? (dr === 'CLEAR' ? '' : dr) : (base || ''); return { v: v, dirty: dr !== undefined }; }
    function statusOf(n) { return n.allowed ? '<span class="ok">✔ Được xem</span>' : '<span class="no">✖ Bị chặn</span>'; }
    function why(n) { return reasonOf(n); }
    function nameOf(t, id) { if (t === 'ALL') return 'Toàn bộ nội dung'; if (t === 'CATEGORY') return (ix.categories[id] || {}).name || id; if (t === 'COUNTRY') { var c = ix.countries[id] || {}; return (c.flag || '') + ' ' + (c.name || id); } if (t === 'MODAL_GROUP') return (ix.groups[id] || {}).name || id; if (t === 'MODAL') return (ix.modals[id] || {}).title || id; return itemFull(ix, id); }
    function row(t, id, depth, node, kids, extra) {
      var k = K(t, id), e = eff(t, id), isOpen = P.open[k] || (q && kids), label = nameOf(t, id);
      var badge = e.v ? '<span class="nv-tag ' + e.v + '">' + (e.v === 'DENY' ? 'KHÓA' : 'CẤP') + (e.dirty ? '*' : '') + '</span>' : (e.dirty ? '<span class="nv-tag">gỡ*</span>' : '');
      return '<div class="tr' + (e.dirty ? ' dirty' : '') + '" style="padding-left:' + (depth * 18 + 4) + 'px"><input type="checkbox" data-chg="psel" data-k="' + esc(k) + '"' + (P.sel[k] ? ' checked' : '') + '><span class="tw" data-act="ptog" data-k="' + esc(k) + '">' + (kids ? (isOpen ? '▾' : '▸') : '') + '</span><span class="nm" title="' + esc(label) + '">' + esc(label) + '</span>' +
        (extra || '') + badge + '<span class="tg">' + statusOf(node) + ' · ' + esc(why(node)) + '</span>' + (kids ? '<span class="tw" title="Chọn cả nhánh" data-act="pbranch" data-k="' + esc(k) + '">⤵</span>' : '') + '</div>';
    }
    function match(label) { return !q || label.toLowerCase().indexOf(q) >= 0; }
    var html = '';
    var rootEv = NVPerm.decide(P.role, perms, P.cat, 'ALL', '*', ix);
    html += row('ALL', '*', 0, rootEv, true);
    if (P.open['ALL|*'] || q) {
      Object.keys(ix.categories).forEach(function (cid) {
        var cbody = '', cn = ev.categories[cid], cmatch = match(nameOf('CATEGORY', cid));
        (ix.countriesByCat[cid] || []).forEach(function (co) {
          var cc = ev.countries[co], mods = ix.modalsByCountry[co] || [], cm = cmatch || match(nameOf('COUNTRY', co)), sub = '';
          var extra = '<span class="tg">' + (cc.has_modal ? (ev.modals[mods[0]].allowed_items + '/' + ev.modals[mods[0]].total_items + ' mục') : 'chưa có cẩm nang') + '</span>';
          if (P.open[K('COUNTRY', co)] || q) mods.forEach(function (m) {
            var mm = ev.modals[m], its = ix.itemsByModal[m] || [], isub = '', mmatch = cm || match(nameOf('MODAL', m));
            if (P.open[K('MODAL', m)] || q) its.forEach(function (it) { if (mmatch || match(nameOf('MODAL_ITEM', it))) isub += row('MODAL_ITEM', it, 4, ev.items[it], false); });
            if (mmatch || isub) sub += row('MODAL', m, 3, mm.node, its.length > 0) + isub;
          });
          if (cm || sub) cbody += row('COUNTRY', co, 2, Object.assign({}, cc.node, { allowed: cc.allowed }), mods.length > 0, extra) + sub;
        });
        if (cmatch || cbody) html += row('CATEGORY', cid, 1, Object.assign({}, cn.node, { allowed: cn.allowed }), true) + ((P.open[K('CATEGORY', cid)] || q) ? cbody : '');
      });
    }
    var grp = Object.keys(ix.groups).map(function (g) { var e = eff('MODAL_GROUP', g); return '<div class="tr' + (e.dirty ? ' dirty' : '') + '"><input type="checkbox" data-chg="psel" data-k="' + esc(K('MODAL_GROUP', g)) + '"' + (P.sel[K('MODAL_GROUP', g)] ? ' checked' : '') + '><span class="nm">🧩 ' + esc(ix.groups[g].name) + '</span><span class="tg">' + (ix.modalsByGroup[g] || []).length + ' MODAL</span>' + (e.v ? '<span class="nv-tag ' + e.v + '">' + (e.v === 'DENY' ? 'KHÓA' : 'CẤP') + (e.dirty ? '*' : '') + '</span>' : '') + '</div>'; }).join('');
    var nsel = Object.keys(P.sel).filter(function (k) { return P.sel[k]; }).length, pro = P.role === 'PRO';
    var locked = { c: dc.COUNTRY, k: dc.CATEGORY, m: dc.MODAL + dc.MODAL_GROUP, i: dc.MODAL_ITEM };
    $('#nvt').innerHTML = '<div class="nva-card"><b>' + (pro ? 'Quyền PRO' : 'Quyền NORMAL') + '</b>: ' + (pro ? 'mặc định <b>ĐƯỢC XEM toàn bộ nội dung</b>; mọi mục ADMIN khóa (DENY) đều ưu tiên hơn quyền mặc định và PRO không tự mở lại được.' : 'mặc định <b>TỪ CHỐI</b> toàn bộ; chỉ xem phần được cấp (ALLOW). DENY luôn thắng ALLOW.') +
      '<div class="bar" style="margin-top:8px"><span class="nv-tag bad">Danh mục khóa: ' + locked.k + '</span><span class="nv-tag bad">Quốc gia khóa: ' + locked.c + '</span><span class="nv-tag bad">Nhóm/MODAL khóa: ' + locked.m + '</span><span class="nv-tag bad">Mục khóa: ' + locked.i + '</span>' + (dc.ALL ? '<span class="nv-tag bad">KHÓA TOÀN BỘ</span>' : '') + '</div>' +
      '<div class="muted">Chú thích: <span class="nv-tag DENY">KHÓA</span> giới hạn do ADMIN đặt · <span class="nv-tag ALLOW">CẤP</span> quyền cấp trực tiếp · * thay đổi chưa lưu · cột phải: kết quả quyền thực tế (xem trước theo bản nháp).</div></div>' +
      '<div class="bar"><button class="b' + (P.mode === 'matrix' ? ' s' : '') + '" data-act="pmode" data-m="tree">🌳 Dạng cây</button><button class="b' + (P.mode === 'matrix' ? '' : ' s') + '" data-act="pmode" data-m="matrix">🌍 Theo từng nước</button></div>' +
      '<div class="bar"><input data-inp="pq" placeholder="🔍 Tìm quốc gia/MODAL/mục…" value="' + esc(P.q) + '" style="flex:1;min-width:160px"><button class="b s sm" data-act="pexp" data-v="1">Mở rộng tất cả</button><button class="b s sm" data-act="pexp" data-v="0">Thu gọn</button><button class="b s sm" data-act="psall">Chọn tất cả đang hiển thị</button><button class="b s sm" data-act="pclr">Bỏ chọn</button></div>' +
      '<div class="bar"><span class="muted">Đã chọn ' + nsel + ':</span>' + (pro ? '' : '<button class="b g sm" data-act="pop" data-e="ALLOW"' + (nsel ? '' : ' disabled') + '>✅ Cấp quyền</button>') + '<button class="b r sm" data-act="pop" data-e="DENY"' + (nsel ? '' : ' disabled') + '>🔒 Khóa</button><button class="b o sm" data-act="pop" data-e="CLEAR"' + (nsel ? '' : ' disabled') + '>' + (pro ? '🔓 Mở khóa (gỡ giới hạn)' : '↩️ Thu hồi') + '</button>' +
      '<span style="flex:1"></span><button class="b r sm" data-act="pdenyall">🚫 Khóa toàn bộ nội dung</button><button class="b s sm" data-act="ppreview">👁️ Xem trước quyền thực tế</button><button class="b o sm" data-act="preset">♻️ Khôi phục quyền mặc định</button></div>' +
      (P.mode === 'matrix' ? matrixHtml(ev) : '<div class="nva-card" style="padding:6px">' + html + '</div>') + rulesHtml() + '<div class="nva-card"><b>Nhóm MODAL (cấu trúc tương đồng)</b>' + grp + '</div>' +
      '<div class="bar" style="position:sticky;bottom:0;background:#f1f5f9;padding:8px 0"><button class="b g" data-act="psave"' + (nd ? '' : ' disabled') + '>💾 Lưu thay đổi (' + nd + ')</button><button class="b s" data-act="pdiscard"' + (nd ? '' : ' disabled') + '>Hủy nháp</button></div>' +
      '<div class="nva-card"><b>Mẫu phân quyền & sao chép</b><div class="bar" style="margin-top:6px"><select id="tp">' + P.tmpl.map(function (t) { return '<option value="' + esc(t.template_id) + '">' + esc(t.name) + ' (' + t.rules.length + ')</option>'; }).join('') + '</select><select id="tm"><option value="merge">Gộp</option><option value="replace">Thay thế</option></select><button class="b sm" data-act="tapply"' + (P.tmpl.length ? '' : ' disabled') + '>Áp dụng mẫu</button><button class="b s sm" data-act="tsave">Lưu quyền hiện tại thành mẫu…</button></div>' +
      '<div class="bar"><select id="cu"><option value="">— chọn tài khoản nguồn —</option></select><select id="cm"><option value="merge">Gộp</option><option value="replace">Thay thế</option></select><button class="b sm" data-act="ccopy">Sao chép quyền</button></div></div>';
    if (P.mode === 'matrix' && $('#mg')) H.mxgrp();     // nạp danh sách mục của nhóm đang chọn
    if (!P.users) A('admin.users.list', { page_size: 100, sort: 'full_name', dir: 'asc' }).then(function (r) { P.users = r.rows; var s = $('#cu'); if (s) s.innerHTML += r.rows.filter(function (x) { return x.user_id !== cur.id; }).map(function (x) { return '<option value="' + esc(x.user_id) + '">' + esc(x.full_name + ' (' + x.username + ') – ' + x.role) + '</option>'; }).join(''); });
    else { var s = $('#cu'); if (s) s.innerHTML += P.users.filter(function (x) { return x.user_id !== cur.id; }).map(function (x) { return '<option value="' + esc(x.user_id) + '">' + esc(x.full_name + ' (' + x.username + ') – ' + x.role) + '</option>'; }).join(''); }
  }
  // ---------- Chế độ "Theo từng nước": công tắc mở hồ sơ + quyền từng mục ----------
  function nrm(t) { return String(t).replace(/[^\wÀ-ỹ\s]|\d|_/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function effOf(t, id) {
    var k = K(t, id), dr = P.draft[k]; if (dr !== undefined) return dr === 'CLEAR' ? '' : dr;
    for (var i = 0; i < P.direct.length; i++) if (P.direct[i].resource_type === t && P.direct[i].resource_id === id) return P.direct[i].permission_effect; return '';
  }
  function mxSel(t, id, label0) {
    var v = effOf(t, id), pro = P.role === 'PRO', dirty = P.draft[K(t, id)] !== undefined;
    var o = [['', label0]]; if (!pro) o.push(['ALLOW', '✅ Cho phép']); o.push(['DENY', '🔒 Khóa']);
    return '<select data-chg="mxset" data-t="' + t + '" data-id="' + esc(id) + '"' + (dirty ? ' style="background:#fefce8;border-color:#eab308"' : '') + '>' + o.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>';
  }
  function mxWhy(n) { return reasonOf(n); }
  function matrixHtml(ev) {
    var ix = P.ix, q = P.q.toLowerCase(), pro = P.role === 'PRO', h = '';
    var groups = Object.keys(ix.groups).map(function (g) { return { id: g, name: ix.groups[g].name, mods: ix.modalsByGroup[g] || [] }; }).filter(function (g) { return g.mods.length > 1; });
    h += '<div class="warn"><b>Cách dùng:</b> (1) <b>Công tắc nước</b> = quyền mở hồ sơ của cả nước: <i>Khóa</i> → không mở được và chặn mọi mục' + (pro ? '' : '; <i>Cho phép</i> → mở được toàn bộ mục') + '. (2) <b>Từng mục</b> trong hồ sơ có công tắc riêng' + (pro ? ' – khóa riêng từng mục (VD: chỉ khóa Phụ lục) mà vẫn xem các mục còn lại' : ' – để nước ở "Mặc định" rồi chỉ cấp những mục cần thiết (VD: 8 mục chính nhưng không cấp Phụ lục)') + '. <b>Khóa luôn thắng Cho phép.</b> Ô viền vàng = thay đổi chưa lưu.</div>';
    if (groups.length) h += '<div class="nva-card"><b>⚡ Thao tác hàng loạt theo mẫu hồ sơ</b><div class="bar" style="margin-top:6px"><select id="mg" data-chg="mxgrp">' + groups.map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.name) + ' (' + g.mods.length + ' nước: ' + esc(g.mods.join(', ')) + ')</option>'; }).join('') + '</select><select id="mp"></select><select id="me">' + (pro ? '' : '<option value="ALLOW">✅ Cho phép</option>') + '<option value="DENY">🔒 Khóa</option><option value="CLEAR">↩️ Về mặc định</option></select><button class="b sm" data-act="mxbulk">Áp dụng cho cả nhóm</button></div><span class="muted">Ví dụ: chọn nhóm "Chuẩn + Phụ lục", mục "Phụ lục…", 🔒 Khóa → khóa phụ lục của Ý, Tây Ban Nha và Na Uy cùng lúc.</span></div>';
    Object.keys(ix.categories).forEach(function (cat) {
      var rows = '';
      (ix.countriesByCat[cat] || []).forEach(function (co) {
        var C = ix.countries[co], mods = ix.modalsByCountry[co] || [], m = mods[0], its = m ? (ix.itemsByModal[m] || []) : [], label = (C.flag || '') + ' ' + C.name;
        var hit = !q || label.toLowerCase().indexOf(q) >= 0 || co.indexOf(q) >= 0 || its.some(function (i) { return ix.items[i].title.toLowerCase().indexOf(q) >= 0; }); if (!hit) return;
        var cc = ev.countries[co], mm = m ? ev.modals[m] : null, open = !!P.open['MX|' + co] || (!!q && its.length > 0);
        var badge = !cc.allowed ? '<span class="no">✖ Không mở được</span>' : (cc.full ? '<span class="ok">✔ Mở đủ' + (mm ? ' ' + mm.total_items + '/' + mm.total_items : '') + '</span>' : '<span style="color:#d97706;font-weight:700">◐ Mở ' + mm.allowed_items + '/' + mm.total_items + ' mục</span>');
        rows += '<div class="tr' + (P.draft[K('COUNTRY', co)] !== undefined ? ' dirty' : '') + '" style="padding:6px 4px;border-bottom:1px solid #f1f5f9"><span class="tw" data-act="mxtog" data-id="' + esc(co) + '">' + (its.length ? (open ? '▾' : '▸') : '') + '</span><span class="nm"><b>' + esc(label) + '</b></span><span class="tg">' + badge + (m ? '' : ' · chưa có cẩm nang') + '</span>' + mxSel('COUNTRY', co, pro ? 'Mặc định (được mở)' : 'Mặc định (chưa cấp)') + '<button class="b s sm" title="Xóa mọi tùy chỉnh của nước này (nước + các mục)" data-act="mxclear" data-id="' + esc(co) + '">↺</button></div>';
        if (open) its.forEach(function (i) {
          var it = ix.items[i], e = ev.items[i], app = /phụ lục/i.test(it.title);
          rows += '<div class="tr' + (P.draft[K('MODAL_ITEM', i)] !== undefined ? ' dirty' : '') + '" style="padding-left:34px"><span class="nm" title="' + esc(label + ' › ' + it.title) + '"><span class="muted">' + esc(label) + ' ›</span> ' + esc(it.title) + (app ? ' <span class="nv-tag warn">Phụ lục</span>' : '') + '</span><span class="tg">' + (e.allowed ? '<span class="ok">✔</span>' : '<span class="no">✖</span>') + ' ' + esc(mxWhy(e)) + '</span>' + mxSel('MODAL_ITEM', i, 'Mặc định (theo nước)') + '</div>';
        });
      });
      if (rows) h += '<div class="nva-card" style="padding:8px"><b>' + esc(ix.categories[cat].name) + '</b>' + rows + '</div>';
    });
    return h || '<div class="nva-card muted">Không có quốc gia phù hợp.</div>';
  }
  function previewPerm() {
    var perms = merged(), ev = NVPerm.evaluate(P.role, perms, P.cat), ix = P.ix, ok = [], part = [], no = [];
    Object.keys(ix.countries).forEach(function (c) { var x = ev.countries[c], n = (ix.countries[c].flag || '') + ' ' + ix.countries[c].name; if (!x.allowed) no.push(n); else if (!x.full) { var m = ev.modals[(ix.modalsByCountry[c] || [])[0]]; part.push(n + ' (' + m.allowed_items + '/' + m.total_items + ' mục)'); } else ok.push(n); });
    var denied = Object.keys(ev.items).filter(function (i) { return !ev.items[i].allowed; }).length;
    var el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:10003;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    el.innerHTML = '<div class="nva-card" style="max-width:720px;width:100%;max-height:88vh;overflow:auto;margin:0"><b style="font-size:16px">👁️ Quyền thực tế sau khi áp dụng bản nháp</b><p class="muted">' + Object.keys(ev.items).length + ' mục: <b class="ok">' + (Object.keys(ev.items).length - denied) + ' xem được</b> · <b class="no">' + denied + ' bị chặn</b></p>' +
      '<p><b class="ok">✔ Xem đầy đủ (' + ok.length + '):</b> ' + esc(ok.join(', ') || '—') + '</p><p><b style="color:#d97706">◐ Xem một phần (' + part.length + '):</b> ' + esc(part.join(', ') || '—') + '</p><p><b class="no">✖ Không xem được (' + no.length + '):</b> ' + esc(no.join(', ') || '—') + '</p><button class="b" id="pvx">Đóng</button></div>';
    document.body.appendChild(el); el.querySelector('#pvx').onclick = function () { el.remove(); };
  }
  function selected() { return Object.keys(P.sel).filter(function (k) { return P.sel[k]; }).map(function (k) { var i = k.indexOf('|'); return { resource_type: k.slice(0, i), resource_id: k.slice(i + 1) }; }); }
  function setDraft(list, e) {
    var base = {}; P.direct.forEach(function (p) { base[K(p.resource_type, p.resource_id)] = p.permission_effect; });
    list.forEach(function (x) { var k = K(x.resource_type, x.resource_id), v = e; if ((v === 'CLEAR' && !base[k]) || base[k] === v) delete P.draft[k]; else P.draft[k] = v; });
  }

  // ---------- Các màn hình toàn cục ----------
  async function vDevReq() {
    var r = await A('admin.devreq.list', {});
    out('<div class="nva-card nva-scroll"><table><tr><th>Tạo lúc</th><th>Tài khoản</th><th>Thiết bị mới</th><th>Lý do</th><th>Thiết bị đang dùng</th><th>Trạng thái</th><th></th></tr>' + r.rows.map(function (x) { return '<tr><td>' + d(x.created_at) + '</td><td>' + esc(x.full_name) + '<br><span class="muted">' + esc(x.username) + '</span></td><td>' + esc(x.new_device_label) + '</td><td>' + esc(x.reason) + '</td><td>' + x.active_devices.length + '/' + x.max_devices + '</td><td>' + tag(x.status === 'PENDING' ? 'PENDING' : x.status === 'APPROVED' ? 'ACTIVE' : 'REJECTED', x.status === 'PENDING' ? 'Chờ duyệt' : x.status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối') + '</td><td>' + (x.status === 'PENDING' ? '<button class="b sm" data-act="reqgo" data-id="' + esc(x.request_id) + '">Xử lý…</button>' : '') + '</td></tr>'; }).join('') + (r.rows.length ? '' : '<tr><td colspan="7" class="muted">Không có yêu cầu.</td></tr>') + '</table></div>');
    st.reqs = r.rows;
  }
  async function reqDialog(id) {
    var rows = st.reqs || (await A('admin.devreq.list', {})).rows, r = rows.find(function (x) { return x.request_id === id; }); if (!r) return;
    var el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:10003;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    el.innerHTML = '<div class="nva-card" style="max-width:560px;width:100%;margin:0"><b style="font-size:16px">Yêu cầu đổi thiết bị – ' + esc(r.full_name) + '</b><p>Thiết bị mới: <b>' + esc(r.new_device_label) + '</b><br>Lý do: ' + esc(r.reason || '—') + '</p><p>Đang dùng <b>' + r.active_devices.length + '/' + r.max_devices + '</b>. Chọn thiết bị cần <b>thu hồi</b> (bắt buộc nếu đã đủ giới hạn):</p>' +
      r.active_devices.map(function (x) { return '<label style="display:block;margin:4px 0"><input type="checkbox" class="rvd" value="' + esc(x.device_id) + '"' + (x.device_id === r.old_device_id ? ' checked' : '') + '> ' + esc(x.label) + ' <span class="muted">(gần nhất ' + d(x.last_seen_at) + ')</span></label>'; }).join('') + '<input id="rqn" placeholder="Ghi chú quyết định" style="width:100%;box-sizing:border-box;margin:8px 0"><div class="bar"><button class="b g" id="rqa">✔ Duyệt</button><button class="b r" id="rqr">✖ Từ chối</button><button class="b s" id="rqx">Đóng</button></div></div>';
    document.body.appendChild(el); var done = function () { el.remove(); st.reqs = null; (view === 'users' && cur.id && $('#nvt')) ? vUser(cur.id, cur.tab) : go(view); };
    el.querySelector('#rqx').onclick = function () { el.remove(); };
    el.querySelector('#rqa').onclick = function () { var ids = Array.from(el.querySelectorAll('.rvd:checked')).map(function (c) { return c.value; }); A('admin.devreq.decide', { request_id: id, decision: 'APPROVE', revoke_device_ids: ids, note: el.querySelector('#rqn').value }).then(function () { NV.toast('Đã duyệt'); done(); }); };
    el.querySelector('#rqr').onclick = function () { A('admin.devreq.decide', { request_id: id, decision: 'REJECT', note: el.querySelector('#rqn').value }).then(function () { NV.toast('Đã từ chối'); done(); }); };
  }
  st.cs = '';
  async function vCodes() {
    var r = await A('admin.code.list', { status: st.cs });
    out('<div class="bar"><select data-chg="cf"><option value="">Mọi trạng thái</option>' + ['UNUSED', 'USED', 'EXPIRED', 'REVOKED'].map(function (s) { return '<option value="' + s + '"' + (st.cs === s ? ' selected' : '') + '>' + (ST_VN[s] || s) + '</option>'; }).join('') + '</select><span class="muted">Để tạo mã mới: Tài khoản → chi tiết → tab "Mã kích hoạt".</span></div><div class="nva-card nva-scroll"><table><tr><th>Tài khoản</th><th>Tạo lúc</th><th>Hạn dùng mã</th><th>Cấp</th><th>Trạng thái</th><th>Dùng lúc</th><th></th></tr>' +
      r.rows.map(function (c) { return '<tr><td>' + esc(c.full_name) + '<br><span class="muted">' + esc(c.username) + '</span></td><td>' + d(c.created_at) + '</td><td>' + d(c.expiry_at) + '</td><td>' + c.duration_days + ' ngày</td><td>' + tag(c.status) + '</td><td>' + d(c.used_at) + '</td><td>' + (c.status === 'UNUSED' ? '<button class="b r sm" data-act="rvcode2" data-id="' + esc(c.activation_id) + '">Thu hồi</button>' : '') + '</td></tr>'; }).join('') + (r.rows.length ? '' : '<tr><td colspan="7" class="muted">Không có mã.</td></tr>') + '</table></div>');
  }
  async function vGroups() {
    var r = await A('admin.group.list', {}); st.g = r;
    out('<div class="bar"><button class="b g" data-act="gnew">＋ Tạo nhóm</button><span class="muted">Nhóm gom các MODAL có cấu trúc tương đồng. Quyền cấp/khóa ở cấp nhóm áp dụng cho mọi MODAL thành viên (DENY vẫn thắng).</span></div>' + r.groups.map(function (g) {
      return '<div class="nva-card"><div class="bar"><input id="gn-' + esc(g.group_id) + '" value="' + esc(g.name) + '" style="flex:1;min-width:200px;font-weight:700"><button class="b sm" data-act="gsave" data-id="' + esc(g.group_id) + '">💾 Lưu</button><button class="b r sm" data-act="gdel" data-id="' + esc(g.group_id) + '">Xóa nhóm</button></div><p class="muted">' + esc(g.description) + '</p><div style="display:flex;flex-wrap:wrap;gap:4px 14px">' + r.modals.map(function (m) { return '<label><input type="checkbox" class="gm-' + esc(g.group_id) + '" value="' + esc(m.modal_id) + '"' + (g.modal_ids.indexOf(m.modal_id) >= 0 ? ' checked' : '') + '> ' + esc(m.modal_id) + '</label>'; }).join('') + '</div></div>'; }).join(''));
  }
  async function vTmpl() {
    var r = await A('admin.template.list'), cat = (await A('admin.catalog.get')).catalog, ix = NVPerm.buildIndex(cat);
    function nm(t, id) { return t === 'COUNTRY' ? (ix.countries[id] || {}).name || id : t === 'CATEGORY' ? (ix.categories[id] || {}).name || id : t === 'MODAL_GROUP' ? (ix.groups[id] || {}).name || id : id; }
    out('<p class="muted">Mẫu được tạo từ tab "Quyền nội dung" của một tài khoản (nút "Lưu quyền hiện tại thành mẫu").</p>' + r.rows.map(function (t) { return '<div class="nva-card"><div class="bar"><b style="flex:1">' + esc(t.name) + '</b><span class="muted">' + t.rules.length + ' quy tắc · ' + d(t.updated_at) + '</span><button class="b r sm" data-act="tdel" data-id="' + esc(t.template_id) + '">Xóa</button></div><div class="muted">' + t.rules.slice(0, 40).map(function (x) { return (x.effect === 'DENY' ? '🔒' : '✅') + ' ' + TYPE_VN[x.resource_type] + ': ' + esc(nm(x.resource_type, x.resource_id)); }).join(' · ') + (t.rules.length > 40 ? ' …' : '') + '</div></div>'; }).join('') + (r.rows.length ? '' : '<div class="nva-card muted">Chưa có mẫu.</div>'));
  }
  async function vCatalog() {
    var cat = (await A('admin.catalog.get')).catalog; st.cat = cat; st.ix = NVPerm.buildIndex(cat); var ix = NVPerm.buildIndex(cat);
    out('<div class="warn">Sửa tên/thứ tự danh mục, quốc gia, MODAL và nội dung từng mục. Nội dung mới mặc định <b>không</b> mở cho NORMAL; PRO thấy trừ khi bị khóa ở cấp cha. Mọi thay đổi được ghi nhật ký.</div><div class="bar"><button class="b g sm" data-act="cnew" data-k="category">＋ Danh mục</button><button class="b g sm" data-act="cnew" data-k="country">＋ Quốc gia</button><button class="b g sm" data-act="cnew" data-k="modal">＋ MODAL</button><button class="b g sm" data-act="cnew" data-k="item">＋ Mục nội dung</button></div>' +
      cat.categories.map(function (c) { return '<div class="nva-card"><div class="bar"><b style="flex:1">' + esc(c.name) + ' <span class="muted">(' + esc(c.id) + ')</span></b><button class="b s sm" data-act="cedit" data-k="category" data-id="' + esc(c.id) + '">Sửa</button></div>' + (ix.countriesByCat[c.id] || []).map(function (co) { var C = ix.countries[co], ms = ix.modalsByCountry[co] || []; return '<div class="tr"><span class="nm">' + esc((C.flag || '') + ' ' + C.name) + ' <span class="muted">(' + esc(co) + ')' + (C.listed === false ? ' · không hiện ở trang chủ' : '') + '</span></span>' + ms.map(function (m) { return '<span class="tg">' + (ix.itemsByModal[m] || []).length + ' mục</span>'; }).join('') + '<button class="b s sm" data-act="cedit" data-k="country" data-id="' + esc(co) + '">Sửa</button>' + ms.map(function (m) { return '<button class="b s sm" data-act="cmodal" data-id="' + esc(m) + '">Mục…</button>'; }).join('') + '</div>'; }).join('') + '</div>'; }).join(''));
  }
  function form(title, fields, onSave) {
    var el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:10003;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    el.innerHTML = '<div class="nva-card" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;margin:0"><b style="font-size:16px">' + esc(title) + '</b>' + fields.map(function (f) { return '<div style="margin-top:8px"><label class="muted">' + esc(f.l) + '</label><br>' + (f.t === 'area' ? '<textarea data-f="' + f.k + '" rows="12" style="font-family:ui-monospace,monospace;font-size:12px">' + esc(f.v || '') + '</textarea>' : '<input data-f="' + f.k + '" value="' + esc(f.v == null ? '' : f.v) + '"' + (f.ro ? ' readonly' : '') + ' style="width:100%;box-sizing:border-box">') + '</div>'; }).join('') + '<div class="bar" style="margin-top:12px"><button class="b g" id="fs">💾 Lưu</button><button class="b s" id="fx">Hủy</button></div></div>';
    document.body.appendChild(el); el.querySelector('#fx').onclick = function () { el.remove(); };
    el.querySelector('#fs').onclick = function () { var o = {}; el.querySelectorAll('[data-f]').forEach(function (i) { o[i.dataset.f] = i.value; }); onSave(o).then(function () { el.remove(); }); };
  }
  function fr(t) {   // t đã được esc(): thay mã tài nguyên bằng tên dễ đọc "Nước › Mục"
    var ix = st.ix; if (!ix) return t;
    return t.replace(/\b([a-z0-9]+\.s\d{2})\b/g, function (m, id) { return ix.items[id] ? esc(itemFull(ix, id)) + ' (' + m + ')' : m; })
      .replace(/\b(COUNTRY|CATEGORY|MODAL_GROUP|MODAL)([:= ])([a-z0-9_]+)/g, function (m, ty, sep, id) { var n = ty === 'COUNTRY' ? (ix.countries[id] || {}).name : ty === 'CATEGORY' ? (ix.categories[id] || {}).name : ty === 'MODAL_GROUP' ? (ix.groups[id] || {}).name : ((ix.countries[(ix.modals[id] || {}).country_id] || {}).name); return n ? ty + sep + esc(n) + ' (' + id + ')' : m; });
  }
  async function ensureCat() { if (!st.ix) { var c = (await A('admin.catalog.get')).catalog; st.cat = c; st.ix = NVPerm.buildIndex(c); } }
  function auditTable(rows) { return '<table><tr><th>Thời gian</th><th>Người thực hiện</th><th>Đối tượng</th><th>Hành động</th><th>Tài nguyên</th><th>Giá trị cũ → mới</th><th>Kết quả</th></tr>' + rows.map(function (l) { return '<tr><td>' + d(l.at) + '</td><td>' + esc(l.actor_username) + '</td><td>' + esc(l.target_user_id.slice(0, 12)) + '</td><td>' + esc(l.action) + '</td><td>' + fr(esc(l.resource_type + ' ' + l.resource_id)) + '</td><td style="max-width:320px;word-break:break-all">' + fr(esc(l.old_value)) + (l.old_value || l.new_value ? ' → ' : '') + fr(esc(l.new_value)) + (l.detail ? '<br><span class="muted">' + esc(l.detail) + '</span>' : '') + '</td><td>' + tag(l.result === 'OK' ? 'ok' : 'bad', l.result) + '</td></tr>'; }).join('') + (rows.length ? '' : '<tr><td colspan="7" class="muted">Không có bản ghi.</td></tr>') + '</table>'; }
  st.a = { q: '', action: '', result: '', resource_type: '', from: '', to: '' };
  async function vAudit() {
    await ensureCat(); var f = st.a, r = await A('admin.audit.list', { q: f.q, action: f.action, result: f.result, resource_type: f.resource_type, from: f.from ? new Date(f.from).toISOString() : '', to: f.to ? new Date(f.to + 'T23:59:59').toISOString() : '', limit: 300 });
    out('<div class="bar"><input data-inp="aq" placeholder="🔍 Tìm…" value="' + esc(f.q) + '" style="flex:1;min-width:140px"><input data-chg="af" data-k="action" placeholder="Hành động (VD: LOGIN_OK)" value="' + esc(f.action) + '"><select data-chg="af" data-k="resource_type"><option value="">Mọi tài nguyên</option>' + ['USER', 'DEVICE', 'SESSION', 'PERMISSION', 'ACTIVATION_CODE', 'MODAL_GROUP', 'TEMPLATE', 'SETTING'].map(function (x) { return '<option' + (f.resource_type === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select><select data-chg="af" data-k="result"><option value="">Mọi kết quả</option><option' + (f.result === 'OK' ? ' selected' : '') + '>OK</option><option' + (f.result === 'DENIED' ? ' selected' : '') + '>DENIED</option></select>Từ <input type="date" data-chg="af" data-k="from" value="' + esc(f.from) + '"> đến <input type="date" data-chg="af" data-k="to" value="' + esc(f.to) + '"></div><p class="muted">' + r.total + ' bản ghi · ' + esc(r.window) + '</p><div class="nva-card nva-scroll">' + auditTable(r.rows) + '</div>');
  }
  async function vSettings() {
    var r = await A('admin.settings.get'); out('<div class="nva-card nva-scroll"><table><tr><th>Khóa</th><th>Giá trị</th><th>Mô tả</th><th></th></tr>' + r.rows.map(function (s) { return '<tr><td><code>' + esc(s.key) + '</code></td><td><input id="s-' + esc(s.key) + '" value="' + esc(s.value) + '" style="width:110px"></td><td class="muted">' + esc(s.description) + '</td><td><button class="b sm" data-act="sset" data-k="' + esc(s.key) + '">Lưu</button></td></tr>'; }).join('') + '</table></div>');
  }

  // ---------- Xử lý sự kiện ----------
  var H = {
    close: function () { root.classList.remove('on'); }, go: function (b) { go(b.dataset.v); }, user: function (b) { cur.tab = 'info'; vUser(b.dataset.id); }, utab: function (b) { cur.tab = b.dataset.t; vUser(cur.id, cur.tab); },
    upage: function (b) { st.u.page = Math.max(1, st.u.page + Number(b.dataset.d)); vUsers(); }, uf: function (b) { st.u[b.dataset.k] = b.value; st.u.page = 1; vUsers(); },
    uq: function (b) { st.u.q = b.value; st.u.page = 1; clearTimeout(uqT); uqT = setTimeout(function () { vUsers().then(function () { var i = $('[data-inp="uq"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 450); },
    isave: function () { A('admin.user.update', { user_id: cur.id, full_name: $('#i-fn').value, email: $('#i-em').value, phone: $('#i-ph').value, company: $('#i-co').value, note: $('#i-nt').value }).then(function () { NV.toast('Đã lưu'); vUser(cur.id, 'info'); }); },
    approve: function () { var days = prompt('Thời hạn sử dụng sau khi kích hoạt (ngày: 30/90/180/365 hoặc tùy chỉnh):', '30'); if (!days) return; A('admin.user.approve', { user_id: cur.id, issue_code: true, duration_days: Number(days) }).then(function (r) { cur.tab = 'code'; return vUser(cur.id, 'code').then(function () { showCode(r.code); }); }); },
    ust: function (b) { var a = b.dataset.a, t = { reject: 'Từ chối đăng ký này?', suspend: 'Khóa tài khoản? Mọi phiên đăng nhập sẽ bị thu hồi.', disable: 'Vô hiệu hóa tài khoản? Mọi phiên sẽ bị thu hồi.', unsuspend: 'Mở khóa tài khoản?' }[a]; if (ask(t)) A('admin.user.' + a, { user_id: cur.id }).then(function () { vUser(cur.id, 'info'); }); },
    rstpw: function () { var p = prompt('Mật khẩu mới (≥10 ký tự, gồm chữ và số). Mọi phiên của người dùng sẽ bị thu hồi:'); if (p) A('admin.user.reset_password', { user_id: cur.id, new_password: p }).then(function () { NV.toast('Đã đặt lại mật khẩu'); }); },
    rsave: function () { var r = $('#rl').value; if (ask('Đổi vai trò thành ' + r + '?')) A('admin.user.set_role', { user_id: cur.id, role: r }).then(function () { vUser(cur.id, 'role'); }); },
    renew: function (b) { var n = b.dataset.n === 'custom' ? Number($('#rn').value) : Number(b.dataset.n); if (!n) return NV.toast('Nhập số ngày'); if (ask('Gia hạn thêm ' + n + ' ngày?')) A('admin.user.renew', { user_id: cur.id, duration_days: n }).then(function () { vUser(cur.id, 'exp'); }); },
    mkcode: function () { var v = $('#cd').value, days = v === 'x' ? Number($('#cx').value) : Number(v); A('admin.code.create', { user_id: cur.id, duration_days: days, code_valid_days: Number($('#cv').value) }).then(function (r) { vUser(cur.id, 'code').then(function () { showCode(r.code); }); }); },
    cpy: function (b) { copyText(b.dataset.v); }, rvcode: function (b) { if (ask('Thu hồi mã này?')) A('admin.code.revoke', { activation_id: b.dataset.id }).then(function () { vUser(cur.id, 'code'); }); }, rvcode2: function (b) { if (ask('Thu hồi mã này?')) A('admin.code.revoke', { activation_id: b.dataset.id }).then(vCodes); },
    cf: function (b) { st.cs = b.value; vCodes(); },
    msave: function () { var n = Number($('#md').value); A('admin.user.set_max_devices', { user_id: cur.id, max_devices: n }).then(function (r) { if (r.warning) alert(r.warning); vUser(cur.id, 'dev'); }); },
    rvdev: function (b) { if (ask('Thu hồi thiết bị này? Mọi phiên trên thiết bị sẽ mất hiệu lực ngay.')) A('admin.device.revoke', { device_id: b.dataset.id }).then(function () { vUser(cur.id, 'dev'); }); },
    rvses: function (b) { A('admin.session.revoke', { session_id: b.dataset.id }).then(function () { vUser(cur.id, 'ses'); }); }, rvdevses: function (b) { A('admin.session.revoke', { device_id: b.dataset.id }).then(function () { vUser(cur.id, 'ses'); }); },
    rvall: function () { if (ask('Thu hồi TẤT CẢ phiên của tài khoản này?')) A('admin.session.revoke', { user_id: cur.id }).then(function () { vUser(cur.id, 'ses'); }); },
    reqgo: function (b) { reqDialog(b.dataset.id); },
    // cây quyền
    rulerm: function (b) { var k = b.dataset.k, i = k.indexOf('|'), t = k.slice(0, i), id = k.slice(i + 1); if (P.direct.some(function (p) { return p.resource_type === t && p.resource_id === id; })) P.draft[k] = 'CLEAR'; else delete P.draft[k]; drawPerm(); },
    pmode: function (b) { P.mode = b.dataset.m; drawPerm(); },
    mxtog: function (b) { var k = 'MX|' + b.dataset.id; P.open[k] = !P.open[k]; drawPerm(); },
    mxset: function (b) { setDraft([{ resource_type: b.dataset.t, resource_id: b.dataset.id }], b.value); drawPerm(); },
    mxclear: function (b) { var co = b.dataset.id; setDraft(NVPerm.descendants(P.ix, 'COUNTRY', co).concat([{ t: 'COUNTRY', id: co }]).map(function (x) { return { resource_type: x.t, resource_id: x.id }; }), 'CLEAR'); drawPerm(); },
    mxgrp: function () {
      var g = $('#mg').value, mods = P.ix.modalsByGroup[g] || [], first = mods[0], sel = $('#mp'); if (!first) return;
      sel.innerHTML = (P.ix.itemsByModal[first] || []).map(function (i) { var t = P.ix.items[i].title; return '<option value="' + esc(nrm(t)) + '">' + esc(t) + '</option>'; }).join('');
    },
    mxbulk: function () {
      var g = $('#mg').value, key = $('#mp').value, e = $('#me').value, list = [];
      (P.ix.modalsByGroup[g] || []).forEach(function (m) { (P.ix.itemsByModal[m] || []).forEach(function (i) { if (nrm(P.ix.items[i].title) === key) list.push({ resource_type: 'MODAL_ITEM', resource_id: i }); }); });
      if (!list.length) return NV.toast('Không tìm thấy mục tương ứng'); setDraft(list, e); drawPerm(); NV.toast('Đã áp dụng cho ' + list.length + ' mục: ' + list.map(function (x) { return fullName('MODAL_ITEM', x.resource_id).split(' › ')[0]; }).join(', ') + ' (bản nháp – bấm "Lưu thay đổi")');
    },
    ptog: function (b) { var k = b.dataset.k; P.open[k] = !P.open[k]; drawPerm(); },
    psel: function (b) { P.sel[b.dataset.k] = b.checked; drawPerm(); },
    pbranch: function (b) { var k = b.dataset.k, i = k.indexOf('|'); NVPerm.descendants(P.ix, k.slice(0, i), k.slice(i + 1)).forEach(function (x) { P.sel[K(x.t, x.id)] = true; }); drawPerm(); },
    pexp: function (b) { P.open = {}; if (b.dataset.v === '1') { P.open['ALL|*'] = 1; Object.keys(P.ix.categories).forEach(function (c) { P.open[K('CATEGORY', c)] = 1; }); Object.keys(P.ix.countries).forEach(function (c) { P.open[K('COUNTRY', c)] = 1; }); Object.keys(P.ix.modals).forEach(function (c) { P.open[K('MODAL', c)] = 1; }); } else P.open['ALL|*'] = 1; drawPerm(); },
    psall: function () { document.querySelectorAll('#nvt .tr input[data-k]').forEach(function (i) { P.sel[i.dataset.k] = true; }); drawPerm(); }, pclr: function () { P.sel = {}; drawPerm(); },
    pq: function (b) { P.q = b.value; drawPerm(); var i = $('[data-inp="pq"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
    pop: function (b) { var l = selected(); if (!l.length) return; var e = b.dataset.e; if (l.some(function (x) { return x.resource_type === 'ALL'; }) && e === 'ALLOW') return NV.toast('Không có "ALLOW tất cả"'); setDraft(l, e); P.sel = {}; drawPerm(); },
    pdenyall: function () { if (ask('Khóa TOÀN BỘ nội dung của tài khoản này (bản nháp, chưa lưu)?')) { setDraft([{ resource_type: 'ALL', resource_id: '*' }], 'DENY'); drawPerm(); } },
    ppreview: previewPerm, pdiscard: function () { P.draft = {}; drawPerm(); },
    psave: function () { var ops = Object.keys(P.draft).map(function (k) { var i = k.indexOf('|'); return { resource_type: k.slice(0, i), resource_id: k.slice(i + 1), effect: P.draft[k] }; }); if (!ops.length) return; if (!ask('Lưu ' + ops.length + ' thay đổi quyền? Áp dụng ngay ở yêu cầu kế tiếp của người dùng.\n\n' + ops.slice(0, 12).map(function (o) { return (o.effect === 'DENY' ? '🔒 Khóa: ' : o.effect === 'ALLOW' ? '✅ Cấp: ' : '↩ Gỡ: ') + fullName(o.resource_type, o.resource_id); }).join('\n') + (ops.length > 12 ? '\n… và ' + (ops.length - 12) + ' thay đổi khác' : ''))) return; A('admin.perm.apply', { user_id: cur.id, ops: ops }).then(function () { NV.toast('✅ Đã lưu quyền'); vUser(cur.id, 'perm'); }); },
    preset: function () { var sel = selected(); var scope = sel.length === 1 ? sel[0] : null; var t = scope ? 'Gỡ MỌI giới hạn (DENY) trong phạm vi "' + TYPE_VN[scope.resource_type] + ': ' + scope.resource_id + '" và các mục con?' : 'Gỡ TOÀN BỘ giới hạn (DENY) do ADMIN đặt cho tài khoản này, trả về quyền mặc định của vai trò?\n(Chọn đúng 1 nút trên cây trước khi bấm để chỉ khôi phục phạm vi đó.)'; if (ask(t)) A('admin.perm.reset', { user_id: cur.id, confirm: true, scope: scope }).then(function () { NV.toast('Đã khôi phục'); vUser(cur.id, 'perm'); }); },
    tapply: function () { A('admin.template.apply', { user_id: cur.id, template_id: $('#tp').value, mode: $('#tm').value }).then(function () { vUser(cur.id, 'perm'); }); },
    tsave: function () { var n = prompt('Tên mẫu mới (lưu toàn bộ quyền trực tiếp hiện tại, gồm cả bản nháp):'); if (!n) return; var rules = merged().map(function (p) { return { resource_type: p.resource_type, resource_id: p.resource_id, effect: p.permission_effect }; }); if (!rules.length) return NV.toast('Chưa có quyền nào để lưu'); A('admin.template.save', { name: n, rules: rules }).then(function () { NV.toast('Đã lưu mẫu'); vUser(cur.id, 'perm'); }); },
    ccopy: function () { var f = $('#cu').value; if (!f) return; if (ask('Sao chép quyền từ tài khoản đã chọn?')) A('admin.perm.copy', { from_user_id: f, to_user_id: cur.id, mode: $('#cm').value }).then(function () { vUser(cur.id, 'perm'); }); },
    // nhóm / mẫu / danh mục / nhật ký / cấu hình
    gnew: function () { var n = prompt('Tên nhóm mới:'); if (n) A('admin.group.save', { name: n, modal_ids: [] }).then(vGroups); },
    gsave: function (b) { var id = b.dataset.id; A('admin.group.save', { group_id: id, name: $('#gn-' + id).value, modal_ids: Array.from(root.querySelectorAll('.gm-' + id + ':checked')).map(function (c) { return c.value; }) }).then(function () { NV.toast('Đã lưu nhóm'); vGroups(); }); },
    gdel: function (b) { if (ask('Xóa nhóm? Các quyền gắn với nhóm này cũng bị gỡ.')) A('admin.group.delete', { group_id: b.dataset.id }).then(vGroups); },
    tdel: function (b) { if (ask('Xóa mẫu này?')) A('admin.template.delete', { template_id: b.dataset.id }).then(vTmpl); },
    aq: function (b) { st.a.q = b.value; clearTimeout(uqT); uqT = setTimeout(function () { vAudit().then(function () { var i = $('[data-inp="aq"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 450); }, af: function (b) { st.a[b.dataset.k] = b.value; vAudit(); },
    sset: function (b) { A('admin.settings.set', { key: b.dataset.k, value: $('#s-' + b.dataset.k).value }).then(function () { NV.toast('Đã lưu cấu hình'); }); },
    cnew: function (b) { catForm(b.dataset.k, null); }, cedit: function (b) { catForm(b.dataset.k, b.dataset.id); },
    cmodal: async function (b) {
      var mid = b.dataset.id, cat = st.cat, its = cat.items.filter(function (i) { return i.modal_id === mid; });
      var el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:10003;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:14px';
      el.innerHTML = '<div class="nva-card" style="max-width:640px;width:100%;max-height:88vh;overflow:auto;margin:0"><b>Mục của ' + esc(mid) + '</b>' + its.map(function (i) { return '<div class="tr"><span class="nm">' + esc(i.item_id + ' – ' + i.title) + '</span><button class="b s sm" data-it="' + esc(i.item_id) + '">Sửa</button></div>'; }).join('') + '<div class="bar" style="margin-top:8px"><button class="b g sm" id="itn">＋ Thêm mục</button><button class="b s sm" id="itx">Đóng</button></div></div>';
      document.body.appendChild(el); el.querySelector('#itx').onclick = function () { el.remove(); };
      el.querySelector('#itn').onclick = function () { el.remove(); itemForm(mid, null); }; el.querySelectorAll('[data-it]').forEach(function (x) { x.onclick = function () { el.remove(); itemForm(mid, x.dataset.it); }; });
    }
  };
  function catForm(kind, id) {
    var cat = st.cat, ix = NVPerm.buildIndex(cat), o = id ? (kind === 'category' ? ix.categories[id] : kind === 'country' ? ix.countries[id] : ix.modals[id]) : {};
    var F = { category: [{ k: 'id', l: 'ID (a-z0-9_-)', v: id || '', ro: !!id }, { k: 'name', l: 'Tên danh mục', v: o.name }, { k: 'sort_order', l: 'Thứ tự', v: o.sort_order }],
      country: [{ k: 'id', l: 'ID quốc gia', v: id || '', ro: !!id }, { k: 'category_id', l: 'ID danh mục', v: o.category_id }, { k: 'name', l: 'Tên', v: o.name }, { k: 'flag', l: 'Cờ (emoji)', v: o.flag }, { k: 'sort_order', l: 'Thứ tự', v: o.sort_order }],
      modal: [{ k: 'id', l: 'ID MODAL', v: id || '', ro: !!id }, { k: 'country_id', l: 'ID quốc gia', v: o.country_id }, { k: 'title', l: 'Tiêu đề', v: o.title }] };
    form((id ? 'Sửa ' : 'Thêm ') + kind, F[kind], function (v) { v.kind = kind; return A('admin.catalog.save', v).then(function () { NV.toast('Đã lưu'); vCatalog(); }); });
  }
  async function itemForm(mid, itemId) {
    var html = '', it = itemId ? st.cat.items.find(function (i) { return i.item_id === itemId; }) : null;
    if (itemId) { var r = await NV.call('content', { modal_id: mid }); var f = r.items.find(function (x) { return x.item_id === itemId; }); html = f ? f.html : ''; }
    form(itemId ? 'Sửa mục ' + itemId : 'Thêm mục vào ' + mid, [{ k: 'id', l: 'ID mục (VD: ' + mid + '.s09)', v: itemId || '', ro: !!itemId }, { k: 'title', l: 'Tiêu đề', v: it ? it.title : '' }, { k: 'sort_order', l: 'Thứ tự', v: it ? it.sort_order : '' }, { k: 'html', l: 'Nội dung HTML (mục = một thẻ <section class="card">…)', v: html, t: 'area' }],
      function (v) { v.kind = 'item'; v.modal_id = mid; return A('admin.catalog.save', v).then(function () { NV.toast('Đã lưu'); vCatalog(); }); });
  }

  window.NVAdmin = { open: function () { if (!root) build(); root.classList.add('on'); go(view); } };
})();
