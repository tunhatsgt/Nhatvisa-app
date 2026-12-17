/* Cấu hình Nhật-Visa 4.0 – chỉnh API_URL sau khi triển khai Google Apps Script (Deploy → Web app → URL kết thúc bằng /exec).
   Tệp này công khai: KHÔNG đặt bí mật nào ở đây. */
window.NV_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/ĐIỀN_ID_TRIỂN_KHAI/exec',
  REQUIRE_LOGIN_AT_START: true,     // khóa ứng dụng cho đến khi đăng nhập
  SUPPORT_TEXT: 'Liên hệ quản trị viên để được hỗ trợ.'
};
