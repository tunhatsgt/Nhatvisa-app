// PWA Installer – xử lý cài đặt cho mọi nền tảng (Chrome/Edge/Android, iOS Safari, macOS…)
(function () {
  'use strict';

  var deferredPrompt = null;

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true;
  }

  // Đã cài đặt và đang chạy như app -> không cần làm gì thêm
  if (isStandalone()) {
    console.log('✅ PWA đang chạy ở chế độ ứng dụng');
    return;
  }

  var platform = detectPlatform();
  var installButton = null;

  // ---------- Service Worker (đặt ở gốc repo: ../service-worker.js) ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('../service-worker.js')
        .then(function (registration) {
          console.log('✅ Service Worker registered:', registration.scope);
          registration.addEventListener('updatefound', function () {
            var worker = registration.installing;
            if (!worker) return;
            worker.addEventListener('statechange', function () {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateNotification();
              }
            });
          });
        })
        .catch(function (error) {
          console.error('❌ Service Worker registration failed:', error);
        });
    });
  }

  // ---------- Sự kiện cài đặt ----------
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
  });

  window.addEventListener('appinstalled', function () {
    hideInstallButton();
    deferredPrompt = null;
    showSuccessMessage();
  });

  // Trình duyệt không bắn beforeinstallprompt (iOS Safari, Firefox…) -> vẫn hiện nút hướng dẫn
  window.addEventListener('load', function () {
    setTimeout(function () {
      if (!deferredPrompt && !isStandalone()) showInstallButton();
    }, 2000);
  });

  // ---------- Nút cài đặt nổi (đặt bên TRÁI để không đè nút trợ lý AI bên phải) ----------
  function createInstallButton() {
    var button = document.createElement('button');
    button.id = 'pwa-install-btn';
    button.type = 'button';
    button.setAttribute('aria-label', 'Cài đặt ứng dụng');
    button.innerHTML = '<span style="margin-right:.5rem">📲</span><span>Cài đặt ứng dụng</span>';

    Object.assign(button.style, {
      position: 'fixed',
      left: '1rem',
      bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
      padding: '0.75rem 1.25rem',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '2rem',
      fontSize: '15px',
      fontWeight: '600',
      cursor: 'pointer',
      boxShadow: '0 8px 24px rgba(102, 126, 234, 0.4)',
      zIndex: '9999',
      display: 'none',
      alignItems: 'center',
      fontFamily: 'Inter, system-ui, sans-serif'
    });

    button.addEventListener('click', handleInstallClick);
    document.body.appendChild(button);

    var style = document.createElement('style');
    style.textContent =
      '#pwa-install-btn{transition:transform .2s ease,box-shadow .2s ease}' +
      '#pwa-install-btn:hover{transform:scale(1.06);box-shadow:0 12px 32px rgba(102,126,234,.5)}' +
      '@keyframes pwaFadeIn{from{opacity:0}to{opacity:1}}' +
      '@keyframes pwaSlideUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}';
    document.head.appendChild(style);
    return button;
  }

  function showInstallButton() {
    if (!installButton) installButton = createInstallButton();
    installButton.style.display = 'flex';
  }

  function hideInstallButton() {
    if (installButton) installButton.style.display = 'none';
  }

  function handleInstallClick() {
    if (!deferredPrompt) {
      showPlatformInstructions(detectPlatform());
      return;
    }
    var promptEvent = deferredPrompt;
    deferredPrompt = null;
    promptEvent.prompt();
    promptEvent.userChoice.then(function (choice) {
      if (choice.outcome === 'accepted') hideInstallButton();
    });
  }

  // ---------- Nhận diện nền tảng ----------
  function detectPlatform() {
    var ua = navigator.userAgent.toLowerCase();
    // iPadOS 13+ giả danh Mac
    if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/android/.test(ua)) return 'android';
    if (/windows/.test(ua)) return 'windows';
    if (/mac/.test(ua)) return 'macos';
    return 'desktop';
  }

  // ---------- Hướng dẫn theo nền tảng ----------
  function showPlatformInstructions(p) {
    var instructions = {
      ios:
        '<strong>📱 Cài đặt trên iOS (iPhone/iPad):</strong><br><br>' +
        '1. Mở trang này bằng <strong>Safari</strong><br>' +
        '2. Nhấn nút <strong>Chia sẻ</strong> ⬆️ (ở dưới cùng)<br>' +
        '3. Cuộn xuống → chọn <strong>"Thêm vào Màn hình chính"</strong><br>' +
        '4. Nhấn <strong>"Thêm"</strong> → Hoàn tất!<br><br>' +
        'Icon sẽ xuất hiện trên màn hình chính giống app thật.',
      android:
        '<strong>📱 Cài đặt trên Android:</strong><br><br>' +
        '1. Mở <strong>Menu</strong> (⋮) góc trên bên phải<br>' +
        '2. Chọn <strong>"Cài đặt ứng dụng"</strong> hoặc <strong>"Thêm vào màn hình chính"</strong><br><br>' +
        'App sẽ cài như ứng dụng thật, không cần Google Play!',
      windows:
        '<strong>💻 Cài đặt trên Windows:</strong><br><br>' +
        '1. Nhấn biểu tượng <strong>⊕ Cài đặt</strong> trên thanh địa chỉ<br>' +
        '2. Hoặc Menu (⋮) → <strong>"Cài đặt Nhật-Visa..."</strong><br>' +
        '3. Nhấn <strong>"Cài đặt"</strong>',
      macos:
        '<strong>💻 Cài đặt trên Mac:</strong><br><br>' +
        '<strong>Chrome/Edge:</strong> nhấn biểu tượng <strong>⊕ Cài đặt</strong> trên thanh địa chỉ<br>' +
        '<strong>Safari:</strong> File → <strong>Thêm vào Dock</strong>',
      desktop:
        '<strong>💻 Cài đặt trên máy tính:</strong><br><br>' +
        '1. Nhấn biểu tượng <strong>⊕ Cài đặt</strong> trên thanh địa chỉ<br>' +
        '2. Hoặc vào Menu trình duyệt → <strong>"Cài đặt"</strong>'
    };
    showModal(instructions[p] || instructions.desktop);
  }

  function showModal(content) {
    var overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:10000;display:flex;' +
      'align-items:center;justify-content:center;padding:1rem;animation:pwaFadeIn .3s';
    overlay.innerHTML =
      '<div role="dialog" aria-modal="true" style="background:#fff;border-radius:1rem;max-width:500px;width:100%;' +
      'padding:2rem;box-shadow:0 20px 60px rgba(0,0,0,.3);position:relative;animation:pwaSlideUp .3s">' +
      '<button type="button" data-close aria-label="Đóng" style="position:absolute;top:1rem;right:1rem;background:none;' +
      'border:none;font-size:1.5rem;cursor:pointer;color:#666;width:32px;height:32px">×</button>' +
      '<div style="font-size:1.25rem;font-weight:700;margin-bottom:1.5rem;color:#4f46e5">Hướng dẫn cài đặt</div>' +
      '<div style="line-height:1.8;color:#374151">' + content + '</div>' +
      '<button type="button" data-close style="margin-top:1.5rem;width:100%;padding:.75rem;' +
      'background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#fff;border:none;border-radius:.5rem;' +
      'font-weight:600;cursor:pointer">Đã hiểu</button></div>';
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.hasAttribute('data-close')) overlay.remove();
    });
    document.body.appendChild(overlay);
  }

  function showSuccessMessage() {
    var box = document.createElement('div');
    box.textContent = '✅ Đã cài đặt thành công!';
    box.style.cssText =
      'position:fixed;top:2rem;right:2rem;background:#10b981;color:#fff;padding:1rem 1.5rem;' +
      'border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.2);z-index:10001';
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3000);
  }

  function showUpdateNotification() {
    var box = document.createElement('div');
    box.style.cssText =
      'position:fixed;bottom:2rem;left:50%;transform:translateX(-50%);background:#4f46e5;color:#fff;' +
      'padding:1rem 1.5rem;border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.2);z-index:10001;' +
      'display:flex;gap:1rem;align-items:center';
    box.innerHTML = '<span>🔄 Có phiên bản mới!</span>' +
      '<button type="button" style="background:#fff;color:#4f46e5;border:none;padding:.5rem 1rem;' +
      'border-radius:.25rem;font-weight:600;cursor:pointer">Cập nhật</button>';
    box.querySelector('button').addEventListener('click', function () { location.reload(); });
    document.body.appendChild(box);
  }
})();
