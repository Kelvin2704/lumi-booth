# LUMI BOOTH — Website Photobooth (Sẵn sàng nâng cấp thành App)

Ứng dụng web photobooth tối ưu trải nghiệm cho giới trẻ (Gen Z), lấy cảm hứng từ các studio chụp ảnh Hàn Quốc & xu hướng tại Việt Nam (**Life4Cut**, **Haru Film**, **Photoism**, **Tờ báo in Newspaper**, **Y2K Chrome**, **Retro 35mm**).

## Tính năng hiện tại (MVP v1)
1. **Khám phá 6 phong cách Photobooth thịnh hành**: Xem minh họa thực tế, mẹo tạo dáng và áp dụng nhanh chỉ với 1 chạm.
2. **Chọn số lượng ảnh & bố cục (5 kiểu)**:
   - `1 ảnh` (Poster / Bìa báo / Polaroid)
   - `2 ảnh` (1×2 Couple Strip)
   - `4 ảnh Dọc` (1×4 Life4Cut Classic — hỗ trợ xuất **bản in đôi 2 dải**)
   - `4 ảnh Lưới` (2×2 Grid)
   - `6 ảnh Story` (2×3 Grid)
3. **12+ Frame thiết kế & 6 bộ lọc màu phim**: Render bằng HTML5 Canvas ở độ phân giải cao (tới 2× print-ready), tùy chỉnh dòng chữ/tiêu đề báo và ngày chụp.
4. **3 chế độ chụp linh hoạt**:
   - **Camera thật** (`getUserMedia`, đếm ngược 3s/5s/chụp ngay, lật gương, đổi cam trước/sau, đèn flash + âm thanh màn trập).
   - **Studio Demo** (chụp thử đầy đủ luồng không cần webcam).
   - **Tải ảnh từ máy** (ghép ảnh có sẵn vào frame).
5. **Tải ảnh PNG chất lượng cao & Chia sẻ nhanh** (Web Share API trên di động).

## Chạy thử tại máy (Local)
Chỉ cần mở bằng bất kỳ static server nào:
```bash
cd photobooth-web
npx serve .
# hoặc:
python3 -m http.server 8080
```
*(Lưu ý: Trình duyệt yêu cầu `localhost` hoặc `HTTPS` để cấp quyền truy cập Camera.)*

## Lộ trình nâng cấp lên Mobile App (iOS / Android)
Dự án đã tách rõ dữ liệu (`js/data.js`), bộ ghép ảnh Canvas (`js/composer.js`), điều khiển Camera (`js/camera.js`) và tích hợp sẵn **PWA (`manifest.json` + `sw.js`)**:
- **Cách nhanh nhất (Capacitor)**: Đóng gói trực tiếp thư mục `photobooth-web/` bằng `@capacitor/core` + `@capacitor/camera` + `@capacitor/filesystem` để xuất app iOS/Android dùng chung 100% UI & bộ render Canvas.
- **Mở rộng tính năng giai đoạn 2**: Sticker kéo-thả, khung Idol/Collab PNG trong suốt, quay clip Boomerang/GIF 4 giây kèm mã QR tải ảnh, tài khoản lưu album.
