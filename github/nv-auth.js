/* Nhật-Visa 4.0 – Frontend: tài khoản, thiết bị, phiên, tải nội dung theo quyền.
   Mọi quyết định bảo mật nằm ở Backend; mã này chỉ hiển thị và chuyển yêu cầu đã ký. */
(function () {
  'use strict';
  var CFG = window.NV_CONFIG || {}, SKEY = 'nv.session', ENC = new TextEncoder();
  var NV = window.NV = { me: null, session: null, skew: 0 };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  NV.esc = esc;
  var b64u = function (buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var hex = function (buf) { return Array.from(new Uint8Array(buf)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); };
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64u(a); }

  // ---------- Khóa thiết bị: RSA-2048 không thể xuất, lưu trong IndexedDB ----------
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open('nv-device', 1); r.onupgradeneeded = function () { r.result.createObjectStore('keys'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function idbGet(db) { return new Promise(function (res) { var t = db.transaction('keys').objectStore('keys').get('rsa'); t.onsuccess = function () { res(t.result || null); }; t.onerror = function () { res(null); }; }); }
  function idbPut(db, v) { return new Promise(function (res, rej) { var t = db.transaction('keys', 'readwrite'); t.objectStore('keys').put(v, 'rsa'); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }
  var keyP = null;
  function deviceKey() {
    if (keyP) return keyP;
    keyP = (async function () {
      if (!window.crypto || !crypto.subtle || !window.indexedDB) throw new Error('Trình duyệt không hỗ trợ Web Crypto/IndexedDB (cần HTTPS).');
      var db = await idb(), rec = await idbGet(db); if (rec) return rec;
      var kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, false, ['sign', 'verify']);
      var j = await crypto.subtle.exportKey('jwk', kp.publicKey); rec = { privateKey: kp.privateKey, jwk: { e: j.e, kty: 'RSA', n: j.n } };
      await idbPut(db, rec); return rec;
    })();
    keyP.catch(function () { keyP = null; }); return keyP;
  }
  function guessLabel() {
    var u = navigator.userAgent, os = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Thiết bị';
    var br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Trình duyệt'; return br + ' trên ' + os;
  }

  // ---------- Lưu phiên ----------
  function saveSession(s, remember) { NV.session = s; try { localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); (remember ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(s)); } catch (e) {} }
  function loadSession() { try { var v = localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function dropSession() { NV.session = null; try { localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); } catch (e) {} }

  // ---------- Gọi API (phong bì có chữ ký) ----------
  var FATAL = { SESSION_INVALID: 1, SESSION_REVOKED: 1, SESSION_EXPIRED: 1, DEVICE_REVOKED: 1, ACCOUNT_SUSPENDED: 1, ACCOUNT_DISABLED: 1, ACCOUNT_EXPIRED: 1, ACCOUNT_REJECTED: 1, BAD_SIGNATURE: 1, AUTH_REQUIRED: 1 };
  async function call(action, payload, mode, retry) {
    mode = mode || 'session';
    if (!CFG.API_URL || /ĐIỀN_ID/.test(CFG.API_URL)) throw mkErr('NOT_CONFIGURED', 'Chưa cấu hình API_URL trong github/nv-config.js.');
    var key = await deviceKey(), p = JSON.stringify(payload || {}), env = { v: 1, action: action, ts: String(Math.floor(Date.now() / 1000) + NV.skew), nonce: rnd(18), payload: p };
    if (mode === 'session') { if (!NV.session) throw mkErr('AUTH_REQUIRED', 'Cần đăng nhập.'); env.sid = NV.session.sid; env.tok = NV.session.token; }
    if (mode === 'login') env.pk = key.jwk;
    if (mode !== 'none') {
      var canon = ['NVv1', env.action, env.ts, env.nonce, mode === 'session' ? env.sid : '', hex(await crypto.subtle.digest('SHA-256', ENC.encode(p)))].join('\n');
      env.sig = b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key.privateKey, ENC.encode(canon)));
    }
    var r;
    try { var resp = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(env), redirect: 'follow' }); r = await resp.json(); }
    catch (e) { throw mkErr('NETWORK', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
    if (r.server_time) NV.skew = r.server_time - Math.floor(Date.now() / 1000);
    if (r.ok) return r.data;
    if (r.code === 'TIME_SKEW' && !retry) return call(action, payload, mode, true);
    if (mode === 'session' && FATAL[r.code]) forceLogout(r.message);
    throw mkErr(r.code, r.message, r.extra);
  }
  function mkErr(code, message, extra) { var e = new Error(message); e.code = code; e.extra = extra; return e; }
  NV.call = function (a, p) { return call(a, p, 'session'); };

  // ---------- Dọn dữ liệu cục bộ ----------
  function wipeProtected() {
    document.querySelectorAll('.modal-body[data-nv-protected]').forEach(function (b) { b.innerHTML = ''; });
    document.querySelectorAll('.modal.active').forEach(function (m) { m.classList.remove('active'); }); document.body.style.overflow = 'auto';
    try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'NV_CLEAR' }); } catch (e) {}
    if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { if (/runtime/.test(k)) caches.delete(k); }); });
  }
  function forceLogout(msg) { dropSession(); NV.me = null; wipeProtected(); paintCards(); fab(); gate(CFG.REQUIRE_LOGIN_AT_START !== false); showLogin(msg || 'Phiên đăng nhập đã kết thúc.', 'err'); }
  NV.forceLogout = forceLogout;

  // ---------- Giao diện nền ----------
  var ov, busyEl, toastEl, fabEl;
  function mount() {
    ov = document.createElement('div'); ov.id = 'nv-overlay'; document.body.appendChild(ov);
    busyEl = document.createElement('div'); busyEl.id = 'nv-busy'; busyEl.innerHTML = '<span>⏳ Đang xử lý…</span>'; document.body.appendChild(busyEl);
    toastEl = document.createElement('div'); toastEl.id = 'nv-toast'; document.body.appendChild(toastEl);
    fabEl = document.createElement('button'); fabEl.id = 'nv-fab'; fabEl.onclick = function () { NV.me ? showAccount() : showLogin(); }; document.body.appendChild(fabEl); fab();
  }
  function fab() { if (!fabEl) return; fabEl.textContent = NV.me ? '👤 ' + (NV.me.user.full_name || NV.me.user.username) : '🔐 Đăng nhập'; }
  function busy(on) { busyEl.classList.toggle('on', !!on); }
  var tt; function toast(m) { toastEl.textContent = m; toastEl.style.display = 'block'; clearTimeout(tt); tt = setTimeout(function () { toastEl.style.display = 'none'; }, 3500); }
  NV.toast = toast; NV.busy = busy;
  function open(html, wide) { ov.innerHTML = '<div class="nv-box' + (wide ? ' wide' : '') + '">' + html + '</div>'; ov.classList.add('on'); }
  function close() { ov.classList.remove('on'); ov.innerHTML = ''; }
  NV.closeOverlay = close;
  function msg(el, text, kind) { el.className = 'nv-msg on ' + (kind || 'err'); el.textContent = text; }
  function gate(on) { document.body.classList.toggle('nv-gated', !!on); }
  function field(id, label, type, extra) { return '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" ' + (extra || '') + '>'; }

  async function act(btn, box, fn) {
    btn.disabled = true; var t = btn.textContent; btn.textContent = 'Đang xử lý…';
    try { await fn(); } catch (e) { msg(box, e.message || 'Có lỗi xảy ra.', 'err'); box.dataset.code = e.code || ''; box.__err = e; } finally { btn.disabled = false; btn.textContent = t; }
  }

  // ---------- Đăng nhập ----------
  function showLogin(note, kind, prefill) {
    prefill = prefill || {};
    open('<h2>🇯🇵 Nhật-Visa 4.0</h2><p class="nv-sub">Đăng nhập để xem cẩm nang visa</p><div id="nv-m" class="nv-msg"></div>' +
      field('nv-id', 'Username hoặc email', 'text', 'autocomplete="username" autocapitalize="none"') + field('nv-pw', 'Mật khẩu', 'password', 'autocomplete="current-password"') +
      field('nv-dl', 'Tên thiết bị (tuỳ chọn)', 'text', 'maxlength="60"') +
      '<label class="nv-chk"><input id="nv-rem" type="checkbox"> Ghi nhớ đăng nhập trên thiết bị này</label>' +
      '<button class="nv-btn" id="nv-go">Đăng nhập</button><div id="nv-more"></div>' +
      '<p style="text-align:center;margin:10px 0 0"><button class="nv-link" id="nv-reg">Tạo tài khoản mới</button></p>' +
      '<p class="nv-sub" style="text-align:center;font-size:12px;margin-top:6px">Quên mật khẩu? ' + esc(CFG.SUPPORT_TEXT || '') + '</p>');
    var m = $('#nv-m'); if (note) msg(m, note, kind || 'info');
    $('#nv-id').value = prefill.identifier || ''; $('#nv-dl').value = guessLabel(); if (prefill.identifier) $('#nv-pw').focus(); else $('#nv-id').focus();
    var go = $('#nv-go');
    var submit = function () { act(go, m, async function () {
      var ident = $('#nv-id').value.trim(), pw = $('#nv-pw').value; if (!ident || !pw) throw mkErr('V', 'Vui lòng nhập đầy đủ thông tin.');
      var rem = $('#nv-rem').checked, r = await call('login', { identifier: ident, password: pw, remember: rem, device_label: $('#nv-dl').value }, 'login');
      saveSession(r.session, rem); NV.me = r.me; $('#nv-pw').value = ''; afterAuth();
    }).then(function () {
      var e = m.__err; m.__err = null; if (e && e.extra && e.extra.can_request_change) { $('#nv-more').innerHTML = '<button class="nv-btn sec" id="nv-chg">📱 Gửi yêu cầu đổi thiết bị</button>'; $('#nv-chg').onclick = function () { showDeviceChange($('#nv-id').value.trim()); }; }
    }); };
    go.onclick = submit; $('#nv-pw').onkeydown = function (e) { if (e.key === 'Enter') submit(); }; $('#nv-reg').onclick = showRegister;
  }
  function showRegister() {
    open('<h2>Tạo tài khoản</h2><p class="nv-sub">Tài khoản cần được ADMIN duyệt và kích hoạt trước khi sử dụng.</p><div id="nv-m" class="nv-msg"></div>' +
      field('r-fn', 'Họ tên *', 'text', 'maxlength="100"') + '<div class="nv-row"><div>' + field('r-un', 'Username *', 'text', 'maxlength="32" autocapitalize="none" autocomplete="username"') + '</div><div>' + field('r-ph', 'Số điện thoại *', 'tel', 'maxlength="20"') + '</div></div>' +
      field('r-em', 'Email *', 'email', 'autocomplete="email"') + '<div class="nv-row"><div>' + field('r-p1', 'Mật khẩu * (≥10 ký tự, có chữ và số)', 'password', 'autocomplete="new-password"') + '</div><div>' + field('r-p2', 'Xác nhận mật khẩu *', 'password', 'autocomplete="new-password"') + '</div></div>' +
      field('r-co', 'Công ty / đơn vị', 'text', 'maxlength="120"') + '<label for="r-nt">Ghi chú</label><textarea id="r-nt" rows="2" maxlength="500"></textarea>' +
      '<button class="nv-btn" id="r-go">Gửi đăng ký</button><button class="nv-btn sec" id="r-back">← Quay lại đăng nhập</button>');
    var m = $('#nv-m'); $('#r-back').onclick = function () { showLogin(); };
    $('#r-go').onclick = function () { act($('#r-go'), m, async function () {
      var r = await call('register', { full_name: $('#r-fn').value, username: $('#r-un').value, email: $('#r-em').value, phone: $('#r-ph').value, password: $('#r-p1').value, password_confirm: $('#r-p2').value, company: $('#r-co').value, note: $('#r-nt').value }, 'none');
      showLogin(r.message, 'ok', { identifier: $('#r-un').value });
    }); };
  }
  function showDeviceChange(ident) {
    open('<h2>Yêu cầu đổi thiết bị</h2><p class="nv-sub">Thiết bị này chưa được đăng ký và tài khoản đã đủ số thiết bị. ADMIN sẽ chọn thiết bị cần thu hồi rồi duyệt yêu cầu.</p><div id="nv-m" class="nv-msg"></div>' +
      field('d-id', 'Username hoặc email', 'text') + field('d-pw', 'Mật khẩu', 'password') + field('d-dl', 'Tên thiết bị mới', 'text', 'maxlength="60"') + '<label for="d-rs">Lý do</label><textarea id="d-rs" rows="2" maxlength="300" placeholder="Ví dụ: đổi điện thoại mới"></textarea>' +
      '<button class="nv-btn" id="d-go">Gửi yêu cầu</button><button class="nv-btn sec" id="d-back">← Quay lại</button>');
    $('#d-id').value = ident || ''; $('#d-dl').value = guessLabel(); var m = $('#nv-m'); $('#d-back').onclick = function () { showLogin(); };
    $('#d-go').onclick = function () { act($('#d-go'), m, async function () {
      var r = await call('request_device_change', { identifier: $('#d-id').value, password: $('#d-pw').value, device_label: $('#d-dl').value, reason: $('#d-rs').value }, 'login'); showLogin(r.message, 'ok', { identifier: $('#d-id').value });
    }); };
  }

  // ---------- Kích hoạt ----------
  function showActivate() {
    open('<h2>🔑 Kích hoạt tài khoản</h2><p class="nv-sub">Xin chào <b>' + esc(NV.me.user.full_name) + '</b>. Tài khoản đã được duyệt – nhập mã kích hoạt 12 ký tự do ADMIN cấp.</p><div id="nv-m" class="nv-msg"></div>' +
      field('a-cd', 'Mã kích hoạt', 'text', 'maxlength="20" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:2px;font-size:18px;text-align:center"') +
      '<button class="nv-btn" id="a-go">Kích hoạt</button><button class="nv-btn sec" id="a-out">Đăng xuất</button>');
    var m = $('#nv-m'); $('#a-out').onclick = logout;
    $('#a-go').onclick = function () { act($('#a-go'), m, async function () { var r = await call('activate', { code: $('#a-cd').value }); NV.me = r.me; afterAuth(true); }); };
  }

  // ---------- Tài khoản ----------
  function dateVN(s) { if (!s) return '—'; var d = new Date(s); return isNaN(d) ? '—' : d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
  var ST = { ACTIVE: 'Đang hoạt động', APPROVED: 'Chờ kích hoạt', PENDING: 'Chờ duyệt', SUSPENDED: 'Bị khóa', EXPIRED: 'Hết hạn', REJECTED: 'Bị từ chối', DISABLED: 'Vô hiệu hóa' };
  async function showAccount() {
    try { NV.me = await call('me', {}); } catch (e) { if (!NV.me) return; }
    var me = NV.me, u = me.user, left = u.expiry_date ? Math.ceil((new Date(u.expiry_date) - Date.now()) / 86400000) : null;
    var devs = me.devices.map(function (d) { return '<div class="nv-dev"><b>' + esc(d.label) + '</b>' + (d.current ? ' <span class="nv-tag ok">thiết bị này</span>' : '') + ' <span class="nv-tag ' + d.status + '">' + (d.status === 'ACTIVE' ? 'Đang dùng' : 'Đã thu hồi') + '</span><br><span style="color:#64748b">Đăng ký: ' + dateVN(d.registered_at) + ' · Gần nhất: ' + dateVN(d.last_seen_at) + '</span></div>'; }).join('');
    open('<h2>👤 Tài khoản</h2><div id="nv-m" class="nv-msg"></div><dl class="nv-kv">' +
      '<dt>Họ tên</dt><dd>' + esc(u.full_name) + '</dd><dt>Username</dt><dd>' + esc(u.username) + '</dd><dt>Email</dt><dd>' + esc(u.email) + '</dd><dt>Vai trò</dt><dd><span class="nv-tag ' + u.role + '">' + u.role + '</span></dd>' +
      '<dt>Trạng thái</dt><dd><span class="nv-tag ' + u.status + '">' + esc(ST[u.status] || u.status) + '</span></dd><dt>Ngày hết hạn</dt><dd>' + (u.expiry_date ? dateVN(u.expiry_date) + (left !== null ? ' (còn ' + Math.max(left, 0) + ' ngày)' : '') : 'Không giới hạn') + '</dd>' +
      '<dt>Giới hạn thiết bị</dt><dd>' + me.devices_max + '</dd><dt>Đang sử dụng</dt><dd>' + me.devices_active + ' / ' + me.devices_max + ' (còn trống ' + me.devices_free + ')</dd>' +
      '<dt>Phiên hiện tại</dt><dd>' + (me.session.remember ? 'Ghi nhớ đăng nhập' : 'Phiên tạm') + ' · hết hạn ' + dateVN(me.session.expires_at) + '</dd></dl>' +
      '<b style="font-size:14px">Thiết bị</b>' + devs + (u.role !== 'ADMIN' ? '<p class="nv-sub" style="margin-top:12px">' + (u.role === 'PRO' ? 'Bạn có quyền xem toàn bộ nội dung, trừ các phần ADMIN đã khóa (hiển thị 🔒).' : 'Bạn chỉ xem được các phần ADMIN đã cấp (hiển thị khác 🔒).') + '</p>' : '') +
      (u.role === 'ADMIN' ? '<button class="nv-btn" id="ac-adm">🛠️ Mở bảng quản trị</button>' : '') + '<button class="nv-btn sec" id="ac-pw">🔒 Đổi mật khẩu</button><button class="nv-btn sec" id="ac-x">Đóng</button><button class="nv-btn bad" id="ac-out">Đăng xuất</button>', true);
    $('#ac-x').onclick = close; $('#ac-out').onclick = logout; $('#ac-pw').onclick = showChangePw; if ($('#ac-adm')) $('#ac-adm').onclick = function () { close(); NV.openAdmin(); };
  }
  function showChangePw() {
    open('<h2>Đổi mật khẩu</h2><p class="nv-sub">Các phiên khác của bạn sẽ bị đăng xuất.</p><div id="nv-m" class="nv-msg"></div>' + field('p0', 'Mật khẩu hiện tại', 'password') + field('p1', 'Mật khẩu mới (≥10 ký tự, có chữ và số)', 'password') + field('p2', 'Xác nhận mật khẩu mới', 'password') + '<button class="nv-btn" id="p-go">Đổi mật khẩu</button><button class="nv-btn sec" id="p-x">Quay lại</button>');
    var m = $('#nv-m'); $('#p-x').onclick = showAccount;
    $('#p-go').onclick = function () { act($('#p-go'), m, async function () { await call('change_password', { old_password: $('#p0').value, new_password: $('#p1').value, new_password_confirm: $('#p2').value }); toast('Đã đổi mật khẩu'); showAccount(); }); };
  }
  async function logout() { busy(true); try { await call('logout', {}); } catch (e) {} busy(false); forceLogout('Bạn đã đăng xuất.'); }
  NV.logout = logout;

  // ---------- Sau khi xác thực ----------
  function afterAuth(activated) {
    fab(); gate(false);
    if (NV.me.user.status === 'APPROVED') return showActivate();
    close(); paintCards(); if (activated) toast('✅ Kích hoạt thành công');
  }
  function paintCards() {
    var acc = NV.me && NV.me.access;
    document.querySelectorAll('.country-card').forEach(function (c) {
      var m = /openModal\('(\w+)'\)/.exec(c.getAttribute('onclick') || ''); if (!m) return;
      c.classList.remove('nv-locked', 'nv-partial'); if (!acc) return;
      var a = acc.countries[m[1]]; if (!a || !a.allowed) c.classList.add('nv-locked'); else if (!a.full) c.classList.add('nv-partial');
    });
  }
  async function refreshMe() { try { NV.me = await call('me', {}); paintCards(); fab(); } catch (e) {} }

  // ---------- Nội dung bảo vệ ----------
  function bindContent(body) {   // tái tạo các liên kết mà mã gốc 3.1 gắn lúc tải trang (nội dung nay được chèn sau)
    body.querySelectorAll('input[id$="-search"]').forEach(function (inp) {
      var m = inp.id.match(/^([a-z0-9]+)-([a-z]+)-search$/); if (!m) return;
      inp.addEventListener('input', function () { var kw = inp.value.toLowerCase(); body.querySelectorAll('[data-country="' + m[1] + '"][data-group="' + m[2] + '"]').forEach(function (it) { it.style.display = (kw === '' || it.textContent.toLowerCase().includes(kw)) ? '' : 'none'; }); });
    });
    body.querySelectorAll('select[id$="-filter"]').forEach(function (sel) {
      var m = sel.id.match(/^([a-z0-9]+)-([a-z]+)-filter$/); if (!m) return; var country = m[1], group = m[2];
      sel.addEventListener('change', function () { window.filterItems(country, group); });
      var first = body.querySelector('[data-country="' + country + '"][data-group="' + group + '"]');
      if (first && !document.getElementById(country + '-' + group + '-hint')) {
        var grid = first.parentElement, hint = document.createElement('p'); hint.id = country + '-' + group + '-hint';
        hint.className = 'text-sm text-gray-500 italic bg-gray-50 border border-dashed border-gray-300 rounded-lg p-4 text-center';
        hint.textContent = 'Hãy chọn trường hợp của bạn ở trên để xem hồ sơ cần chuẩn bị, hoặc bấm "Hiện tất cả".'; grid.parentElement.insertBefore(hint, grid);
      }
      window.filterItems(country, group);
    });
  }
  function render(body, r) {
    var html = r.prefix_html + r.items.map(function (it) {
      return it.allowed ? it.html : '<section class="card nv-locked-card"><h3 class="section-title">🔒 ' + esc(it.title.replace(/^[^\wÀ-ỹ]+/u, '')) + '</h3><p>Mục này không nằm trong quyền truy cập của tài khoản của bạn.</p></section>';
    }).join('') + r.suffix_html;
    body.innerHTML = html;
    if (window.NV_DECORATE) window.NV_DECORATE(body.closest('.modal-content') || body);
    bindContent(body);
  }
  var origOpen = null;
  function wrapOpenModal() {
    origOpen = window.openModal;
    window.openModal = async function (country) {
      if (!NV.me) return showLogin('Vui lòng đăng nhập để xem nội dung.', 'info');
      if (NV.me.user.status === 'APPROVED') return showActivate();
      var body = document.querySelector('.modal-body[data-nv-protected="' + country + '"]');
      if (!body) {                                           // quốc gia chưa có cẩm nang: chỉ kiểm tra quyền cấp quốc gia
        await refreshMe(); var a = NV.me && NV.me.access && NV.me.access.countries[country];
        if (!a || !a.allowed) return toast('🔒 Bạn chưa có quyền xem mục này.'); return origOpen(country);
      }
      busy(true);
      try { render(body, await call('content', { modal_id: country })); }
      catch (e) { busy(false); body.innerHTML = ''; if (e.code === 'FORBIDDEN_CONTENT') { toast('🔒 Bạn không có quyền xem nội dung này.'); refreshMe(); } else if (!FATAL[e.code]) toast('⚠️ ' + e.message); return; }
      busy(false); origOpen(country);
    };
    var origClose = window.closeModal;
    if (origClose) window.closeModal = function (country) { origClose.apply(this, arguments); var b = document.querySelector('.modal-body[data-nv-protected="' + country + '"]'); if (b) b.innerHTML = ''; };   // không giữ nội dung trong DOM khi đã đóng
    var aiT = window.toggleAIChat;
    if (aiT) window.toggleAIChat = function () { if (!NV.me || NV.me.user.status !== 'ACTIVE') return showLogin('Vui lòng đăng nhập để dùng trợ lý.', 'info'); return aiT.apply(this, arguments); };
  }

  NV.openAdmin = function () {
    if (window.NVAdmin) return window.NVAdmin.open();
    busy(true); var s = document.createElement('script'); s.src = './nv-admin.js'; s.onload = function () { busy(false); window.NVAdmin.open(); }; s.onerror = function () { busy(false); toast('Không tải được bảng quản trị.'); }; document.head.appendChild(s);
  };

  // ---------- Khởi động ----------
  async function start() {
    mount(); wrapOpenModal();
    var s = loadSession();
    if (s) { NV.session = s; busy(true); try { NV.me = await call('me', {}); busy(false); afterAuth(); } catch (e) { busy(false); if (!FATAL[e.code]) { NV.session = null; showLogin(e.message, 'err'); } } }
    else if (CFG.REQUIRE_LOGIN_AT_START !== false) { gate(true); showLogin(); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && NV.me) refreshMe(); });
    setInterval(function () { if (NV.me && !document.hidden) refreshMe(); }, 300000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
