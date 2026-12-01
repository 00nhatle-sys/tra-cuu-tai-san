// Lớp gọi API Apps Script dùng chung cho mọi trang.
(function () {
  function apiUrl() {
    var u = '';
    try { u = localStorage.getItem('ts_api_url') || ''; } catch (e) { /* bỏ qua */ }
    if (!u && window.APP_CONFIG) u = window.APP_CONFIG.API_URL || '';
    return String(u).trim();
  }

  function hasApi() {
    return apiUrl().indexOf('script.google.com') !== -1;
  }

  function setApiUrl(u) {
    try {
      if (u) localStorage.setItem('ts_api_url', String(u).trim());
      else localStorage.removeItem('ts_api_url');
    } catch (e) { /* bỏ qua */ }
  }

  function sessionToken() {
    try { return sessionStorage.getItem('ts_token') || ''; } catch (e) { return ''; }
  }

  // Thao tác ghi quan trọng -> overlay toàn màn hình chờ xử lý.
  // Các lệnh đọc/tải dữ liệu -> chỉ chạy thanh tiến trình mảnh, không khoá trang.
  var OVERLAY_ACTIONS = {
    login: true, confirmInventory: true, updateAsset: true, markPrinted: true,
    importData: true, saveCatalogs: true, renameCatalogItem: true, saveUser: true,
    bootstrapAdmin: true, resetPasswordWithPin: true, changePassword: true, saveConfig: true
  };

  async function request(url, options, action) {
    var ld = window.TS && window.TS.loading;
    var overlay = !!OVERLAY_ACTIONS[action];
    if (ld) { if (overlay) ld.begin(); else ld.barBegin(); }
    function done() { if (ld) { if (overlay) ld.end(); else ld.barEnd(); } }
    var res;
    try {
      res = await fetch(url, options);
    } catch (e) {
      done();
      throw new Error('Không kết nối được tới máy chủ dữ liệu. Kiểm tra mạng và thử lại.');
    }
    var text = await res.text();
    done();
    var data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('Máy chủ dữ liệu trả về dữ liệu không hợp lệ. Kiểm tra lại URL Apps Script trong trang Cài đặt (phải là URL Web App /exec và đã deploy dạng Anyone).');
    }
    // Phiên hết hạn: xoá phiên phía trình duyệt để giao diện chuyển về trạng thái chưa đăng nhập
    if (data && data.error === 'SESSION_EXPIRED' && window.TS && window.TS.auth) {
      window.TS.auth.clearSession();
      window.TS.auth.applyUI();
    }
    return data;
  }

  async function apiGet(action, params) {
    if (!hasApi()) throw new Error('Chưa cấu hình URL Apps Script. Vào trang Cài đặt để nhập URL Web App.');
    var qs = new URLSearchParams();
    qs.set('action', action);
    if (params) Object.keys(params).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') qs.set(k, params[k]);
    });
    return request(apiUrl() + '?' + qs.toString(), { method: 'GET' }, action);
  }

  async function apiPost(action, body) {
    if (!hasApi()) throw new Error('Chưa cấu hình URL Apps Script. Vào trang Cài đặt để nhập URL Web App.');
    var payload = Object.assign({ action: action }, body || {});
    // Tự đính kèm token đăng nhập (nếu có) cho mọi thao tác ghi
    if (payload.token === undefined) {
      var t = sessionToken();
      if (t) payload.token = t;
    }
    // text/plain để tránh CORS preflight với Apps Script
    return request(apiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }, action);
  }

  window.TSApi = { apiUrl: apiUrl, hasApi: hasApi, setApiUrl: setApiUrl, apiGet: apiGet, apiPost: apiPost };
})();
