// Tiện ích giao diện dùng chung: header, icon, đăng nhập/phân quyền, loading, badge tình trạng...
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- Icon Lucide (nhúng sẵn trong icons.js) ---------- */
  function icon(name, size) {
    var paths = (window.TS_ICONS || {})[name] || '';
    var s = size || 20;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'), parseInt(el.getAttribute('data-icon-size') || '20', 10));
    });
  }

  /* ---------- Tình trạng cố định ---------- */
  var STATUSES = ['Đang sử dụng', 'Hư hỏng', 'Hư hỏng chờ thanh lý', 'Chờ thanh lý', 'Đã thanh lý', 'Không sử dụng'];

  function statusClass(tt) {
    var t = String(tt || '').toLowerCase();
    if (t.indexOf('đang sử dụng') !== -1) return 'st-ok';
    if (t.indexOf('thanh lý') !== -1) return 'st-warn';
    if (t.indexOf('hư hỏng') !== -1 || t.indexOf('hỏng') !== -1) return 'st-bad';
    return 'st-gray';
  }

  function statusBadge(tt) {
    if (!tt) return '';
    return '<span class="badge ' + statusClass(tt) + '">' + esc(tt) + '</span>';
  }

  function detailUrl(ma) {
    return 'asset.html?id=' + encodeURIComponent(ma);
  }

  /** Link tuyệt đối tới trang chi tiết — nội dung mã QR trên tem. */
  function absoluteDetailUrl(ma) {
    var u = new URL('asset.html', document.baseURI);
    u.search = '?id=' + encodeURIComponent(ma);
    return u.href;
  }

  /* ---------- Đăng nhập / phiên ---------- */
  function currentUser() {
    try {
      var raw = sessionStorage.getItem('ts_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function token() {
    try { return sessionStorage.getItem('ts_token') || ''; } catch (e) { return ''; }
  }
  function setSession(tok, user) {
    try {
      sessionStorage.setItem('ts_token', tok);
      sessionStorage.setItem('ts_user', JSON.stringify(user));
    } catch (e) { /* bỏ qua */ }
  }
  function clearSession() {
    try {
      sessionStorage.removeItem('ts_token');
      sessionStorage.removeItem('ts_user');
    } catch (e) { /* bỏ qua */ }
  }
  function isAdmin() {
    var u = currentUser();
    return !!u && u.role === 'admin';
  }
  function loginUrl(returnTo) {
    var back = returnTo || (location.pathname.split('/').pop() || 'index.html') + location.search;
    return 'login.html?return=' + encodeURIComponent(back);
  }
  async function logout() {
    var t = token();
    clearSession();
    try { sessionStorage.removeItem('ts_pin'); } catch (e) { /* bỏ qua */ }
    if (t && window.TSApi && window.TSApi.hasApi()) {
      try { await window.TSApi.apiPost('logout', { token: t }); } catch (e) { /* bỏ qua */ }
    }
    location.href = 'index.html';
  }
  /** Vẽ khu vực tài khoản trên header theo trạng thái đăng nhập. */
  function applyAuthUI() {
    var u = currentUser();
    // Tài khoản User không thấy tab Cài đặt (Admin và khách chưa đăng nhập vẫn thấy)
    var navSettings = document.querySelector('nav.main-nav a[data-nav="settings"]');
    if (navSettings) navSettings.style.display = (u && u.role === 'admin') ? '' : 'none';
    var area = document.getElementById('user-area');
    if (!area) return;
    if (u) {
      area.innerHTML =
        '<span class="user-chip">' + icon('user-round', 17) + '<span class="uname">' + esc(u.displayName || u.username) + '</span>' +
        '<span class="role">' + (u.role === 'admin' ? 'Admin' : 'User') + '</span></span>' +
        '<button type="button" class="btn ghost small" id="btn-logout">' + icon('log-out', 16) + 'Đăng xuất</button>';
      var btn = document.getElementById('btn-logout');
      if (btn) btn.addEventListener('click', logout);
    } else {
      area.innerHTML = '<a class="btn ghost small" href="' + esc(loginUrl()) + '">' + icon('log-in', 16) + 'Đăng nhập</a>';
    }
  }

  /* ---------- Loading ---------- */
  var loadCount = 0, loadTimer = null, loadShown = false, loadMsg = 'Đang xử lý...';
  function ensureLoadingEl() {
    var el = document.getElementById('ts-loading');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ts-loading';
      el.innerHTML = '<div class="box"><div class="spin"></div><div class="txt" id="ts-loading-txt">Đang xử lý...</div></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  var loading = {
    begin: function (msg) {
      if (msg) loadMsg = msg;
      loadCount++;
      if (!loadShown && !loadTimer) {
        loadTimer = setTimeout(function () {
          loadTimer = null;
          loadShown = true;
          var el = ensureLoadingEl();
          document.getElementById('ts-loading-txt').textContent = loadMsg;
          el.classList.add('show');
        }, 250);
      } else if (loadShown) {
        var txt = document.getElementById('ts-loading-txt');
        if (txt) txt.textContent = loadMsg;
      }
    },
    setMsg: function (msg) {
      loadMsg = msg;
      if (loadShown) {
        var txt = document.getElementById('ts-loading-txt');
        if (txt) txt.textContent = msg;
      }
    },
    end: function () {
      loadCount = Math.max(0, loadCount - 1);
      if (loadCount === 0) {
        if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
        if (loadShown) {
          loadShown = false;
          var el = document.getElementById('ts-loading');
          if (el) el.classList.remove('show');
        }
        loadMsg = 'Đang xử lý...';
      }
    }
  };
  /** Đánh dấu nút đang xử lý: khoá nút + hiện vòng xoay trong nút. */
  function btnBusy(btn, busy) {
    if (!btn) return;
    if (busy) {
      if (btn.dataset.origHtml === undefined) btn.dataset.origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span>' + (btn.dataset.busyText || 'Đang xử lý...');
    } else {
      btn.disabled = false;
      if (btn.dataset.origHtml !== undefined) btn.innerHTML = btn.dataset.origHtml;
    }
  }

  /* ---------- Meta / shell ---------- */
  var metaCache = null;
  async function loadMeta(force) {
    if (metaCache && !force) return metaCache;
    try {
      var raw = sessionStorage.getItem('ts_meta');
      if (raw && !force) {
        var parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed._ts < 5 * 60 * 1000) { metaCache = parsed; return parsed; }
      }
    } catch (e) { /* bỏ qua */ }
    var meta = await window.TSApi.apiGet('meta');
    if (meta && meta.ok) {
      meta._ts = Date.now();
      metaCache = meta;
      try { sessionStorage.setItem('ts_meta', JSON.stringify(meta)); } catch (e) { /* bỏ qua */ }
    }
    return meta;
  }

  /** Điền tên đơn vị vào header + hiện cảnh báo nếu chưa cấu hình API. */
  async function renderShell() {
    var warn = document.getElementById('api-warning');
    if (!window.TSApi.hasApi()) {
      if (warn) warn.style.display = 'block';
      return null;
    }
    if (warn) warn.style.display = 'none';
    try {
      var meta = await loadMeta();
      if (meta && meta.ok && meta.config) {
        var unit = meta.config.TenDonVi || '';
        document.querySelectorAll('[data-unit]').forEach(function (el) {
          if (unit && unit.indexOf('[') !== 0) el.textContent = unit;
        });
        document.querySelectorAll('[data-subline]').forEach(function (el) {
          el.textContent = meta.config.DongDauTem || el.textContent;
        });
      }
      return meta;
    } catch (e) {
      if (warn) {
        warn.style.display = 'block';
        warn.innerHTML = 'Không tải được dữ liệu từ Apps Script. Kiểm tra URL trong <a href="settings.html">Cài đặt</a>. (' + esc(e.message) + ')';
      }
      return null;
    }
  }

  function markActiveNav() {
    var page = document.body.getAttribute('data-page') || '';
    document.querySelectorAll('nav.main-nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') === page) a.classList.add('active');
    });
  }

  /**
   * Chưa đăng nhập -> chuyển sang trang Đăng nhập (đăng nhập xong quay lại đúng trang).
   * Trang Cài đặt chỉ dành cho admin đã đăng nhập: user thường bị đưa về trang Tài sản.
   * Ngoại lệ công khai: trang chi tiết tài sản (đích quét QR trên tem — xem, không kiểm kê)
   * và trang Đăng nhập (nơi tạo admin lần đầu / khôi phục mật khẩu admin bằng PIN).
   */
  var PUBLIC_PAGES = { asset: true, login: true };
  function authGuard() {
    var page = document.body.getAttribute('data-page') || '';
    if (PUBLIC_PAGES[page]) return false;
    var u = currentUser();
    if (u && (page !== 'settings' || u.role === 'admin')) return false;
    if (u) { location.replace('index.html'); return true; }
    var here = (location.pathname.split('/').pop() || 'index.html') + location.search;
    location.replace('login.html?return=' + encodeURIComponent(here));
    return true;
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (authGuard()) return;
    hydrateIcons();
    markActiveNav();
    applyAuthUI();
    renderShell();
  });

  window.TS = {
    esc: esc,
    icon: icon,
    hydrateIcons: hydrateIcons,
    STATUSES: STATUSES,
    statusClass: statusClass,
    statusBadge: statusBadge,
    detailUrl: detailUrl,
    absoluteDetailUrl: absoluteDetailUrl,
    loadMeta: loadMeta,
    renderShell: renderShell,
    loading: loading,
    btnBusy: btnBusy,
    auth: {
      currentUser: currentUser,
      token: token,
      setSession: setSession,
      clearSession: clearSession,
      isAdmin: isAdmin,
      loginUrl: loginUrl,
      logout: logout,
      applyUI: applyAuthUI
    }
  };
})();
