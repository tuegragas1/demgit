# Dự án: Kênh phim hoạt hình Lịch sử – Văn hóa Việt Nam

> Hồ sơ gốc của dự án ("project bible"). Mọi phiên làm việc đọc file này trước,
> và cập nhật lại khi có quyết định mới.

## 1. Mục tiêu

- Kênh **YouTube, TikTok, Facebook, X** đăng phim hoạt hình kể **văn hóa, lịch sử, câu chuyện có thật** của Việt Nam.
- Khán giả chính: **người trẻ**.
- Phát triển thành **một vũ trụ** gồm nhiều câu chuyện, nhân vật và mùa phim liên kết với nhau.

## 2. Yêu cầu chất lượng của chủ dự án

- Màu sắc, hình ảnh, nhân vật **đẹp bằng hoặc hơn nhân vật trong Arcane**.
- Bối cảnh có thể khác Arcane nhưng phải **đẹp gần như vậy**.
- Animation **sắc nét, bắt mắt**.

### Đánh giá thực tế (đã trao đổi với chủ dự án)

| Yếu tố | Mức Arcane? | Cách làm |
|---|---|---|
| Màu, ánh sáng, bố cục khung hình | Gần đạt | AI ảnh, họa sĩ chỉnh, chỉnh màu và dựng |
| Thiết kế nhân vật | Đạt nếu có họa sĩ giỏi | Họa sĩ concept, AI hỗ trợ phác ý |
| Bối cảnh | Gần đạt | AI ảnh, matte painting, parallax 2.5D, Blender |
| Diễn xuất nhân vật (biểu cảm, đánh nhau) | Không đạt với ngân sách cá nhân | Kể chuyện tránh điểm yếu: cử động ít mà chủ đích, clip AI 2–4 giây, dựng nhịp nhanh, âm thanh mạnh |

Tham chiếu: Arcane mùa 1 mất khoảng 6 năm, khoảng 80 triệu USD (theo Variety). Fortiche dùng Maya, texture và hậu cảnh vẽ tay, hiệu ứng 2D vẽ tay "on twos", không dùng mocap.

## 3. Phân vai

- **Chủ dự án:** ý tưởng, kịch bản thô, chọn câu chuyện, duyệt từng bước, đăng bài.
- **Claude:** hoàn thiện kịch bản, bảng phân cảnh, prompt AI cho từng cảnh, dựng cảnh, ánh sáng, camera và hiệu ứng trong Blender (bằng script), hậu kỳ (ghép, phụ đề, âm thanh, chỉnh màu), xuất bản 16:9 và 9:16, caption cho từng nền tảng.
- **Cần thêm:** họa sĩ concept cho nhân vật chính, công cụ AI ảnh, video và giọng đọc.

## 4. Định hướng hình ảnh (đề xuất, chờ chủ dự án chốt)

- **Không sao chép Arcane.** Giữ tinh thần vẽ tay và tương phản mạnh, nhưng mang **bản sắc Việt**:
  - Bảng màu **sơn mài**: đỏ son, vàng ánh kim, đen, nâu cánh gián.
  - Hoa văn **trống đồng Đông Sơn**, nét **tranh lụa**, **gốm men lam** cho chuyển cảnh và khung hình.
- Định dạng sản xuất: **phim điện ảnh 2.5D** (tranh tách lớp kèm camera Blender), **clip AI ngắn** cho cảnh hành động, **hiệu ứng** khói, lửa, bụi, ánh sáng làm trong Blender hoặc bằng code.

## 5. Nền tảng và định dạng

- Bản gốc **16:9** cho YouTube. Bản **9:16** cho Shorts, TikTok, Reels và X. Đặt nhân vật trong vùng an toàn để crop dọc từ bước phân cảnh.
- **3 giây đầu** là cảnh mạnh nhất. Video ngắn làm **trailer** dẫn về video dài.

## 6. Thu hút người trẻ và xây vũ trụ

- Kể qua **nhân vật**, không kể sự kiện khô khan. Ví dụ: Trần Quốc Toản 15–16 tuổi muốn ra trận.
- Nhân vật xuất hiện lại qua nhiều câu chuyện, có **người dẫn chuyện xuyên suốt**, mỗi triều đại là một **mùa**.

## 7. Nguyên tắc nội dung

- **Nội dung gốc.** Không dùng lại phim, hình, nhạc có bản quyền (Arcane, Riot…).
- **Kiểm chứng lịch sử** và ghi nguồn. Nhờ người am hiểu kiểm tra trang phục, vũ khí, kiến trúc theo triều đại. Cẩn trọng với lịch sử cận hiện đại.
- Gắn nhãn nội dung AI theo chính sách từng nền tảng.

## 8. Công cụ

| Việc | Công cụ | Trạng thái |
|---|---|---|
| 3D, camera, hiệu ứng, render | Blender (trên laptop có GPU) | Đang cài, xem `CAI_DAT_LAPTOP.md` |
| Vẽ, chỉnh ảnh | Krita / Photoshop | Chưa chọn |
| Dựng, chỉnh màu | DaVinci Resolve hoặc ffmpeg (Claude) | — |
| AI ảnh / video / giọng | Midjourney, Kling, Veo, Runway, ElevenLabs… | Chưa chọn |

### Ghi chú kỹ thuật

- Thử trên máy cloud (28/10/2026): Blender 5.2.3 LTS chạy được ở chế độ không giao diện. Cycles CPU mất khoảng 18–40 giây mỗi khung hình 720p với cảnh rất đơn giản. EEVEE **không chạy** được (không có GPU). → **Render thật phải làm trên laptop.**
- Kiểm tra laptop: `blender -b --factory-startup -P du-an-phim/scripts/kiem_tra_may.py`
- Cấu hình laptop: _(ghi kết quả kiểm tra máy vào đây)_

## 9. Việc tiếp theo

- [ ] Chủ dự án cài Blender và Claude Code trên laptop (`CAI_DAT_LAPTOP.md`)
- [ ] Chạy kiểm tra máy, ghi cấu hình và tốc độ render vào mục 8
- [ ] Chủ dự án **chọn câu chuyện đầu tiên**
- [ ] Claude chuẩn bị cho **teaser thử nghiệm 60 giây**:
  - [ ] Quy chuẩn phong cách (bảng màu, ánh sáng, chất liệu)
  - [ ] Bản mô tả thiết kế nhân vật (cho họa sĩ hoặc AI)
  - [ ] Kịch bản, bảng phân cảnh, bộ prompt
- [ ] Chọn công cụ AI ảnh, video, giọng đọc
- [ ] Tìm họa sĩ concept

## 10. Nhật ký quyết định

- **27/10/2026:** Chọn hướng nội dung gốc (lịch sử, văn hóa Việt Nam), không làm fan content Riot. Chủ dự án lo ý tưởng và kịch bản, Claude lo sản xuất.
- **28/10/2026:** Chủ dự án sẽ cài Blender trên laptop để Claude thao tác trực tiếp. Bước đầu làm teaser thử 60 giây.
