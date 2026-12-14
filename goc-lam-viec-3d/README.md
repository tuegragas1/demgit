# Góc làm việc – phương án trang trí 3D

Mô hình 3D phương án trang trí lại góc làm việc (bàn liền tủ, tủ kính khung đen), dựng theo ảnh chụp phòng.

## Các file

| File | Là gì | Mở bằng gì |
|---|---|---|
| `goc-lam-viec-chu-thich.png` | Ảnh render có đánh số + danh sách mua sắm, giá tham khảo | Mọi trình xem ảnh |
| `goc-lam-viec-render.png` | Ảnh render không chú thích | Mọi trình xem ảnh |
| `goc-lam-viec-3d.html` | Mô hình 3D xem trực tiếp: xoay, phóng to, đổi góc nhìn, bật/tắt đèn LED | Chrome, Safari, Edge (không cần cài gì) |
| `goc-lam-viec.glb` | File 3D chuẩn glTF | Blender, ứng dụng 3D Viewer trên Windows, hoặc các trang xem file GLB trực tuyến |
| `goc-lam-viec.usdz` | File 3D cho iPhone/iPad | Mở trong app Tệp (Files), chọn chế độ AR để đặt mô hình ngay trong phòng |

## Kích thước giả định

Kích thước được ước lượng từ ảnh nên có thể lệch so với thực tế:

- Phòng: 3,8 × 4,2 m, trần cao 2,85 m
- Bàn: dài 1,9 m, sâu 60 cm, mặt bàn cao 78 cm
- Tủ kính khung đen: cách mặt bàn 62 cm
- Màn hình 27 inch, TV 50 inch

## Danh sách thay đổi (số khớp với ảnh chú thích)

1. Đèn LED dưới tủ 4000K
2. Đèn treo màn hình
3. Tay đỡ màn hình kẹp bàn
4. Ghế công thái học
5. Giá đỡ laptop
6. Thảm bàn xanh navy
7. Pegboard + kệ nhỏ + cây trầu bà, móc tai nghe
8. Đế sạc tay cầm
9. LED trong tủ kính trưng bày
10. Kê chân + khay đi dây dưới bàn
11. Nẹp dây sát chân tường (thay dây chạy chéo sàn)
12. Kệ TV thấp cho máy chơi game và loa
13. Thảm tròn cho bé chơi

## Mã nguồn (`src/`)

- `scene.js`: dựng toàn bộ mô hình bằng three.js
- `viewer.js`, `viewer.html`, `build.mjs`: đóng gói trình xem 3D thành 1 file HTML
- `render.py`, `denoise.py`: render ảnh bằng Blender Cycles, khử nhiễu bằng Intel Open Image Denoise
- `compose.js`: ghép ảnh render với số chú thích và bảng danh sách
