# Cài đặt laptop để Claude thao tác Blender trực tiếp

Làm theo thứ tự. Hướng dẫn viết cho **Windows**, ghi chú cho macOS ở cuối mỗi bước.

## Cấu hình khuyến nghị

- Card **NVIDIA RTX**, VRAM từ **8GB** (tốt nhất 12GB trở lên). Card AMD và chip Apple M-series cũng chạy được.
- RAM **16GB** (tốt nhất 32GB), ổ SSD còn trống từ 50GB.
- Cập nhật **driver card màn hình** mới nhất (NVIDIA: driver Studio hoặc Game Ready).

## Bước 1 – Cài Blender

1. Tải bản **LTS** mới nhất: https://www.blender.org/download/lts/
2. Cài theo mặc định. Đường dẫn thường là `C:\Program Files\Blender Foundation\Blender 5.x\blender.exe`
   - macOS: kéo vào Applications → `/Applications/Blender.app/Contents/MacOS/Blender`

## Bước 2 – Cài Git và lấy dự án

1. Cài Git: https://git-scm.com/download/win (macOS: chạy `git --version`, máy sẽ tự đề nghị cài)
2. Mở **PowerShell** (macOS: Terminal) và chạy:
   ```
   git clone -b du-an-phim https://github.com/tuegragas1/demgit.git
   cd demgit
   ```
   Nếu được hỏi đăng nhập thì đăng nhập GitHub (tài khoản `tuegragas1`).

## Bước 3 – Cài Claude Code (chọn một cách)

**Cách A – Ứng dụng Claude Desktop (dễ nhất):**
1. Tải tại https://claude.ai/download, cài đặt và đăng nhập.
2. Mở tab **Code**, chọn thư mục `demgit` vừa tải về.

**Cách B – Dòng lệnh:**
1. PowerShell: `irm https://claude.ai/install.ps1 | iex`
   (macOS: `curl -fsSL https://claude.ai/install.sh | bash`)
2. Trong thư mục `demgit`, chạy một trong hai lệnh:
   - `claude`: làm việc ngay trên laptop
   - `claude remote-control`: điều khiển từ app Claude Code trên điện thoại, còn máy làm việc vẫn là laptop

## Bước 4 – Tin nhắn đầu tiên gửi cho Claude trên laptop

> Đọc CLAUDE.md và du-an-phim/DU_AN.md, sau đó chạy kiểm tra máy với Blender và ghi kết quả vào DU_AN.md.

Claude sẽ tìm `blender.exe`, chạy `du-an-phim/scripts/kiem_tra_may.py`, rồi báo GPU nào được dùng và mất bao lâu để render một khung hình.

Lưu ý: phiên trên laptop là một phiên mới, không thấy được cuộc trò chuyện trên cloud. Toàn bộ bối cảnh đã được ghi trong `DU_AN.md`, nên hãy giữ file này luôn cập nhật.
