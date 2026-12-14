// Ghép ảnh render + số chú thích + bảng danh sách mua sắm thành 1 ảnh PNG.
// node compose.js <render.png> <markers.json> <anh-ra.png>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ITEMS = {
  1: ['Đèn LED dưới tủ 4000K', 'Sáng đều mặt bàn, hết bóng đổ', '200–500k'],
  2: ['Đèn treo màn hình', 'Chiếu xuống bàn phím, không lóa', '400k–1tr'],
  3: ['Tay đỡ màn hình', 'Màn hình ngang tầm mắt, rộng bàn', '400k–1tr'],
  4: ['Ghế công thái học', 'Tựa lưng, kê tay, chỉnh độ cao', '2–5tr'],
  5: ['Giá đỡ laptop', 'Laptop cao ngang màn hình chính', '150–400k'],
  6: ['Thảm bàn xanh navy', 'Màu nhấn, gom bàn phím và chuột', '150–300k'],
  7: ['Pegboard + cây trầu bà', 'Treo tai nghe, bút, cây lên tường', '300–600k'],
  8: ['Đế sạc tay cầm', 'Tay cầm đứng gọn, luôn đầy pin', '200–700k'],
  9: ['LED tủ kính trưng bày', 'Biến tủ kính thành góc trưng bày', '200–400k'],
  10: ['Kê chân + khay đi dây', 'Giấu ổ cắm, dây dưới mặt bàn', '300–700k'],
};

(async () => {
  const [renderPng, markersJson, out] = process.argv.slice(2);
  const markers = JSON.parse(fs.readFileSync(markersJson, 'utf8')).filter((m) => ITEMS[m.id]);
  const img = 'data:image/png;base64,' + fs.readFileSync(renderPng).toString('base64');
  const RW = 1800, RH = 1350, PW = 660;
  const pins = markers.map((m) => `<div class="pin" style="left:${m.x}px;top:${m.y}px">${m.id}</div>`).join('');
  const rows = Object.entries(ITEMS).map(([id, [name, note, price]]) => `
    <li><span class="n">${id}</span><div class="t"><b>${name}</b><small>${note}</small></div><span class="p">${price}</span></li>`).join('');
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: ${RW + PW}px; height: ${RH}px; display: flex; font-family: Inter, sans-serif; color: #1c2230; background: #f4f5f6; }
    .shot { position: relative; width: ${RW}px; height: ${RH}px; flex: none; }
    .shot img { display: block; width: ${RW}px; height: ${RH}px; }
    .pin { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: #1e2a45; color: #fff;
      font-weight: 700; font-size: 21px; display: grid; place-items: center; box-shadow: 0 0 0 3px #fff, 0 4px 14px rgba(0,0,0,.45); }
    .panel { width: ${PW}px; padding: 56px 52px 44px; display: flex; flex-direction: column; }
    .eyebrow { font-size: 15px; letter-spacing: .16em; font-weight: 600; color: #6b7487; text-transform: uppercase; }
    h1 { font-size: 46px; line-height: 1.1; margin: 10px 0 12px; letter-spacing: -.01em; }
    .sub { font-size: 18px; line-height: 1.5; color: #4e5768; }
    .sw { display: flex; gap: 8px; margin: 18px 0 26px; }
    .sw i { width: 34px; height: 34px; border-radius: 8px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }
    ul { list-style: none; border-top: 1px solid #dde0e5; }
    li { display: flex; align-items: center; gap: 16px; padding: 13px 0; border-bottom: 1px solid #dde0e5; }
    .n { flex: none; width: 34px; height: 34px; border-radius: 50%; background: #1e2a45; color: #fff; font-weight: 700; font-size: 16px; display: grid; place-items: center; }
    .t { flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .t b { font-size: 19px; font-weight: 600; }
    .t small { font-size: 15px; color: #6b7487; }
    .p { font-size: 17px; font-weight: 600; color: #1e2a45; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .total { display: flex; justify-content: space-between; align-items: baseline; padding: 18px 0 0; font-size: 19px; font-weight: 600; }
    .total span:last-child { font-size: 24px; color: #1e2a45; }
    .free { margin-top: 30px; padding: 18px 20px; border-radius: 12px; background: #e6eaf2; display: flex; flex-direction: column; gap: 6px; }
    .free b { font-size: 18px; color: #1e2a45; }
    .free span { font-size: 16px; line-height: 1.5; color: #3f4859; }
    .note { margin-top: auto; font-size: 14.5px; line-height: 1.55; color: #6b7487; }
  </style></head><body>
    <div class="shot"><img src="${img}">${pins}</div>
    <div class="panel">
      <div class="eyebrow">Phương án trang trí</div>
      <h1>Góc làm việc</h1>
      <p class="sub">Giữ tông xám – đen của tủ, thêm một màu nhấn xanh navy. Ưu tiên: gọn dây, đủ sáng, ngồi đúng tư thế.</p>
      <div class="sw"><i style="background:#e2e5e6"></i><i style="background:#bcc1c4"></i><i style="background:#3a3d41"></i><i style="background:#1b1d20"></i><i style="background:#1e2a45"></i><i style="background:#2c6a37"></i></div>
      <ul>${rows}</ul>
      <div class="total"><span>Tổng ước tính (mục 1–10)</span><span>≈ 4,3–10,6 triệu</span></div>
      <div class="free"><b>Làm ngay, không tốn tiền</b><span>Cất áo khỏi ghế · đóng cánh tủ đang mở · dọn thùng carton dưới gầm bàn · gom dây chạy chéo sàn sát chân tường</span></div>
      <p class="note">Ngoài khung hình (xem trong file 3D): nẹp dây sát chân tường, kệ TV thấp cho PS5 và loa, thảm tròn cho bé chơi.<br>Giá chỉ để tham khảo, tùy thương hiệu và nơi bán.</p>
    </div>
  </body></html>`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: RW + PW, height: RH }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out });
  await browser.close();
  console.log('wrote', path.resolve(out));
})();
