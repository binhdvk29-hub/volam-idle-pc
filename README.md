# Võ Lâm Idle Manager (PC Windows `.exe`)

Ứng dụng Desktop Windows độc lập bằng **Electron** để quản lý đa tài khoản (1–8 tab) và chạy **AutoPilot v622** cho webgame `https://volam-idle.duckdns.org/`.

## Tính năng chính
- **Cách ly phiên hoàn toàn**: mỗi tab chạy trên `<webview partition="persist:tab_0">` → `persist:tab_7`, tách biệt Cookie `volam_session` (`HttpOnly`) và `localStorage`, loại bỏ lỗi `409 Database đã thay đổi`.
- **Quản lý đa tab**: 1–8 tab, chia lưới `1 Tab` / `2×2` / `4 Cột`, khóa `30/60 FPS`, chế độ hiển thị `Đầy đủ` / `Gọn` / `Ẩn bản đồ` / `Siêu nhẹ`.
- **Quản lý tài khoản JSON**: lưu & nạp file JSON tài khoản (kèm chọn Ô nhân vật 1–3), tự động xử lý kẹt tải `#appLoading`, đăng nhập `#accountGate` (tự dừng khi gặp cảnh báo sai mật khẩu / quá nhiều lần tránh HTTP 429), chọn nhân vật `#csel` và mở khóa trùng tab `#tabLockBox`.
- **AutoPilot v622 & Stealth Mode**: đọc trực tiếp trạng thái từ `localStorage` (`jxidle`, `jxidle_2`, `jxidle_3`) + DOM HUD, ẩn modal khi thao tác, tự đóng modal/panel sau 12 giây không chạm chuột/phím, hỗ trợ đủ 39 bản đồ luyện công và phân loại `MELEE` / `RANGED` cho kỹ năng 90/150.
- **Tự động cập nhật**: kiểm tra & tải bản `.exe` mới từ GitHub Releases (`binhdvk29-hub/volam-idle-pc`).

## Chạy thử & Build trên Windows (PowerShell)
```powershell
npm install
npm start
```

Build file `.exe` trực tiếp trên máy:
```powershell
npm run dist
```

Phát hành tự động qua GitHub Actions (`windows-latest`):
```powershell
git tag v1.0.0; git push origin v1.0.0
```
