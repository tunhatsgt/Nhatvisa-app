async function runInstaller() {
  const status = document.getElementById("status");
  status.innerHTML = "⏳ Đang tải dữ liệu...";
  
  try {
    // Tải index gốc (đang bị ẩn)
    const html = await fetch("github/index.html").then(r => r.text());
    status.innerHTML = "✅ Tải thành công. Đang khởi chạy...";

    // Tạo DOM ẩn
    const hidden = document.createElement("div");
    hidden.style.display = "none";
    hidden.innerHTML = html;
    document.body.appendChild(hidden);
    // NV4: đường dẫn tương đối trong github/index.html phải được tính theo thư mục github/ (trước đây trỏ sai về gốc site)
    const base = new URL("github/index.html", location.href);
    hidden.querySelectorAll("link[rel=stylesheet]").forEach(l => {
      const href = l.getAttribute("href");
      if (href && !/^https?:/.test(href)) { const n = document.createElement("link"); n.rel = "stylesheet"; n.href = new URL(href, base).href; document.head.appendChild(n); }
    });

    // Chạy toàn bộ <script> bên trong index gốc
    hidden.querySelectorAll("script").forEach(s => {
      if (s.src) {
        const tag = document.createElement("script");
        tag.src = new URL(s.getAttribute("src"), base).href;   // NV4
        document.body.appendChild(tag);
      } else {
        eval(s.innerText);
      }
    });

    status.innerHTML = "✅ Hoàn tất cài đặt!";
  }
  catch (err) {
    status.innerHTML = "❌ Lỗi khi tải hoặc chạy " + err;
  }
}

