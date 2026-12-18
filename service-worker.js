// Nhật-Visa PWA Service Worker
// Đặt ở GỐC repo để scope phủ cả trang cài đặt (/) lẫn ứng dụng (/github/).
// Khi thêm/đổi sticker hoặc icon: tăng VERSION và cập nhật ASSETS bên dưới.
const VERSION = 'v4.0.1';   // 4.0: đổi tên cache -> bản cache 3.x (chứa toàn bộ nội dung cũ) bị xóa khi activate
const CORE_CACHE = `nhat-visa-core-${VERSION}`;
const ASSET_CACHE = `nhat-visa-assets-${VERSION}`;
const RUNTIME_CACHE = `nhat-visa-runtime-${VERSION}`;

// Bắt buộc phải có để cài đặt thành công
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './github/index.html',
  './github/pwa-installer.js',
  './github/nv-config.js',
  './github/nv-engine.js',
  './github/nv-auth.js',
  './github/nv-auth.css'
];

// Ảnh: tải nền, lỗi 1 file không làm hỏng cả quá trình cài đặt
const ASSETS = [
  "./github/nv-admin.js",
  "./github/lib/jszip.min.js",
  "./github/lib/docx-preview.min.js",
  "./github/forms/australia.docx",
  "./github/forms/canada.docx",
  "./github/forms/egypt.docx",
  "./github/forms/hongkong.docx",
  "./github/forms/india.docx",
  "./github/forms/japan.docx",
  "./github/forms/schengen.docx",
  "./github/forms/southafrica.doc",
  "./github/forms/southkorea.docx",
  "./github/forms/taiwan.doc",
  "./github/forms/uk.docx",
  "./github/forms/usa.docx",
  "./github/bandoy.jpg",
  "./github/icons/apple-touch-icon.png",
  "./github/icons/icon-128x128.png",
  "./github/icons/icon-144x144.png",
  "./github/icons/icon-152x152.png",
  "./github/icons/icon-192x192.png",
  "./github/icons/icon-384x384.png",
  "./github/icons/icon-512x512.png",
  "./github/icons/icon-72x72.png",
  "./github/icons/icon-96x96.png",
  "./github/stickers/continents/africa.png",
  "./github/stickers/continents/americas.png",
  "./github/stickers/continents/antarctica.png",
  "./github/stickers/continents/asia.png",
  "./github/stickers/continents/europe.png",
  "./github/stickers/continents/oceania.png",
  "./github/stickers/continents/trip.png",
  "./github/stickers/albania.png",
  "./github/stickers/argentina.png",
  "./github/stickers/australia.png",
  "./github/stickers/austria.png",
  "./github/stickers/azerbaijan.png",
  "./github/stickers/belgium.png",
  "./github/stickers/bhutan.png",
  "./github/stickers/bolivia.png",
  "./github/stickers/brazil.png",
  "./github/stickers/brunei.png",
  "./github/stickers/bulgaria.png",
  "./github/stickers/cambodia.png",
  "./github/stickers/canada.png",
  "./github/stickers/chile.png",
  "./github/stickers/china.png",
  "./github/stickers/colombia.png",
  "./github/stickers/croatia.png",
  "./github/stickers/cuba.png",
  "./github/stickers/czechia.png",
  "./github/stickers/denmark.png",
  "./github/stickers/dominicanrepublic.png",
  "./github/stickers/ecuador.png",
  "./github/stickers/egypt.png",
  "./github/stickers/ethiopia.png",
  "./github/stickers/fiji.png",
  "./github/stickers/finland.png",
  "./github/stickers/france.png",
  "./github/stickers/georgia.png",
  "./github/stickers/germany.png",
  "./github/stickers/greece.png",
  "./github/stickers/hongkong.png",
  "./github/stickers/hungary.png",
  "./github/stickers/iceland.png",
  "./github/stickers/india.png",
  "./github/stickers/indonesia.png",
  "./github/stickers/iran.png",
  "./github/stickers/ireland.png",
  "./github/stickers/italy.png",
  "./github/stickers/jamaica.png",
  "./github/stickers/japan.png",
  "./github/stickers/jordan.png",
  "./github/stickers/kenya.png",
  "./github/stickers/laos.png",
  "./github/stickers/luxembourg.png",
  "./github/stickers/madagascar.png",
  "./github/stickers/malaysia.png",
  "./github/stickers/maldives.png",
  "./github/stickers/mexico.png",
  "./github/stickers/monaco.png",
  "./github/stickers/mongolia.png",
  "./github/stickers/morocco.png",
  "./github/stickers/myanmar.png",
  "./github/stickers/nepal.png",
  "./github/stickers/netherlands.png",
  "./github/stickers/newzealand.png",
  "./github/stickers/northkorea.png",
  "./github/stickers/norway.png",
  "./github/stickers/pakistan.png",
  "./github/stickers/panama.png",
  "./github/stickers/peru.png",
  "./github/stickers/philippines.png",
  "./github/stickers/png.png",
  "./github/stickers/poland.png",
  "./github/stickers/portugal.png",
  "./github/stickers/qatar.png",
  "./github/stickers/romania.png",
  "./github/stickers/russia.png",
  "./github/stickers/saudiarabia.png",
  "./github/stickers/singapore.png",
  "./github/stickers/southafrica.png",
  "./github/stickers/southkorea.png",
  "./github/stickers/spain.png",
  "./github/stickers/srilanka.png",
  "./github/stickers/sweden.png",
  "./github/stickers/switzerland.png",
  "./github/stickers/taiwan.png",
  "./github/stickers/thailand.png",
  "./github/stickers/timorleste.png",
  "./github/stickers/turkey.png",
  "./github/stickers/uae.png",
  "./github/stickers/uk.png",
  "./github/stickers/ukraine.png",
  "./github/stickers/usa.png",
  "./github/stickers/venezuela.png",
  "./github/stickers/vietnam.png",
  "./github/stickers/world.png"
];

// CDN bên ngoài mà ứng dụng cần để hiển thị đúng khi offline
const CDN_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const core = await caches.open(CORE_CACHE);
    await core.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })));

    const assets = await caches.open(ASSET_CACHE);
    await Promise.allSettled(ASSETS.map((u) => assets.add(new Request(u, { cache: 'reload' }))));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([CORE_CACHE, ASSET_CACHE, RUNTIME_CACHE]);
    const names = await caches.keys();
    await Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

const isImage = (req) => req.destination === 'image' || /\.(png|jpe?g|webp|svg|ico)$/i.test(new URL(req.url).pathname);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // CDN (Tailwind, Google Fonts): stale-while-revalidate, chấp nhận cả response "opaque"
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Điều hướng trang: ưu tiên mạng (nhận bản mới), mất mạng thì dùng bản đã lưu
  if (req.mode === 'navigate') {
    event.respondWith(networkFirstPage(req));
    return;
  }

  // Ảnh sticker/icon: ưu tiên cache (nhanh, chạy offline)
  if (isImage(req)) {
    event.respondWith(cacheFirst(req));
    return;
  }

  // File tĩnh còn lại (js, json…)
  event.respondWith(staleWhileRevalidate(req));
});

async function networkFirstPage(req) {
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CORE_CACHE).then((c) => c.put(req, copy));
    }
    return res;
  } catch (err) {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    const path = new URL(req.url).pathname;
    const fallback = path.includes('/github/') ? './github/index.html' : './index.html';
    return (await caches.match(fallback)) || Response.error();
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(ASSET_CACHE).then((c) => c.put(req, copy));
    }
    return res;
  } catch (err) {
    return Response.error(); // để thẻ <img> kích hoạt onerror và dùng hình dự phòng
  }
}

async function staleWhileRevalidate(req) {
  const cached = await caches.match(req);
  const network = fetch(req)
    .then((res) => {
      // res.ok = false với response opaque (status 0) nên kiểm tra riêng
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })
    .catch(() => null);
  if (cached) { network.catch(() => {}); return cached; }
  return (await network) || Response.error();
}

// Thông báo đẩy (tuỳ chọn)
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'Có thông tin visa mới!',
    icon: './github/icons/icon-192x192.png',
    badge: './github/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    tag: 'visa-notification',
    actions: [{ action: 'open', title: 'Xem ngay' }, { action: 'close', title: 'Đóng' }]
  };
  event.waitUntil(self.registration.showNotification('Nhật-Visa', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'close') return;
  event.waitUntil(self.clients.openWindow(new URL('./github/index.html', self.registration.scope).href));
});

self.addEventListener('message', (event) => {
  const action = event.data && event.data.action;
  // NV4: khi đăng xuất / đổi tài khoản / thu hồi phiên -> xóa bộ nhớ đệm runtime (không bao giờ lưu dữ liệu bảo vệ, đây chỉ là lớp phòng thủ thêm)
  if (event.data && event.data.type === 'NV_CLEAR') event.waitUntil(caches.delete(RUNTIME_CACHE));
  if (action === 'skipWaiting') self.skipWaiting();
  if (action === 'clearCache') {
    event.waitUntil(caches.keys().then((n) => Promise.all(n.map((k) => caches.delete(k)))));
  }
});
