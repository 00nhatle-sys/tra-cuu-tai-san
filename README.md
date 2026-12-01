# Web tra cứu tài sản cố định

Web tĩnh (HTML/CSS/JS thuần, không cần build) chạy trên GitHub Pages, dữ liệu lấy từ Google Sheet thông qua Apps Script Web App. Giao diện theo phong cách Materially/Material Design (bảng màu MUI, font Roboto tự host nhúng trong `assets/css/fonts.css`): trên desktop dùng sidebar trái + thanh trên màu trắng, trên di động có thanh điều hướng dưới đáy. Icon Lucide nhúng sẵn trong `assets/js/icons.js`.

## Đăng nhập & phân quyền

- **Chưa đăng nhập**: chỉ tra cứu và quét QR xem thông tin tài sản.
- **User**: xác nhận kiểm kê, sửa thông tin tài sản, nhập dữ liệu từ Excel, tạo tem + đánh dấu đã in.
- **Admin**: toàn quyền — thêm user, quản lý danh mục, lưu cấu hình hệ thống, quản lý tài khoản.

Mặc định chưa đăng nhập sẽ được chuyển tới trang Đăng nhập khi mở các trang Tài sản / Quét QR / Tạo tem / Danh mục / Biên bản (đăng nhập xong quay lại đúng trang). Trang Cài đặt chỉ mở cho tài khoản admin đã đăng nhập (user thường bị đưa về trang Tài sản; tab Cài đặt cũng chỉ hiện với admin). Việc tạo tài khoản admin đầu tiên thực hiện ngay tại trang Đăng nhập (cũng vẫn có trong trang Cài đặt). Riêng trang chi tiết tài sản khi quét mã QR trên tem vẫn xem công khai (chỉ xem, không kiểm kê). Tài khoản đầu tiên (admin) được tạo bằng PIN quản trị (tham số `PINQuanTri` trong sheet `CAU_HINH`). Mật khẩu lưu dạng băm SHA-256 + muối trong sheet `NGUOI_DUNG`; phiên đăng nhập (sheet `_PHIEN`) có hạn 12 giờ. Quên mật khẩu admin: quản trị viên xử lý trực tiếp trên Google Sheet — hệ thống không còn chức năng khôi phục mật khẩu bằng PIN; cách gọn nhất là xoá toàn bộ các dòng tài khoản trong sheet `NGUOI_DUNG` rồi tạo lại tài khoản admin đầu tiên bằng PIN tại trang Đăng nhập, sau đó tạo lại các tài khoản user (dữ liệu tài sản không bị ảnh hưởng). Các thao tác ghi vẫn chấp nhận PIN thay token (tương thích ngược).

## Các trang

- `index.html` — Tra cứu tài sản theo tên / mã / số thẻ, lọc theo bộ phận và tình trạng (trên desktop hiện dạng bảng); phía dưới có mục **nhập dữ liệu tài sản từ file Excel** vào Google Sheet (3 chế độ: thêm mới / thêm + cập nhật / thay thế toàn bộ, cần đăng nhập).
- `asset.html?id=<Mã tài sản>` — Chi tiết tài sản (trang đích khi quét QR trên tem). Chỉ hiện thông tin cơ bản, **không có nguyên giá**. Khi đã đăng nhập: có thẻ **Kiểm kê tài sản** (chọn người kiểm kê từ danh mục, ghi Ngày kiểm kê = hôm nay vào Sheet) và form **Sửa thông tin tài sản** (không sửa được Mã tài sản và Nguyên giá). Trên di động, trang này chỉ hiện thông tin chi tiết và thẻ kiểm kê.
- `scan.html` — Quét QR bằng camera điện thoại ngay trong web.
- `labels.html` — Chọn tài sản, tạo và in tem A4 (2 mẫu: Lớn 95×55mm — 10 tem/trang; Vừa 63×40mm — 21 tem/trang), đánh dấu đã in về Google Sheet (cần đăng nhập).
- `catalogs.html` — Danh mục **Bộ phận sử dụng** và **Người kiểm kê** (lưu trong sheet `DANH_MUC`): thêm mới, đổi tên (bộ phận đổi tên sẽ đổi đồng bộ vào dữ liệu tài sản), ngừng dùng. Admin sửa, user chỉ xem. Tình trạng tài sản là danh sách cố định trong code, không qua danh mục.
- `report.html` — Lập và in **Biên bản kiểm kê thực tế TSCĐ (Biểu 01/KKTT)**, khổ A4 ngang, bảng tự co vừa trang in (cần đăng nhập): chọn 1 hoặc nhiều bộ phận, lọc danh sách theo tình trạng / trạng thái kiểm kê / từ khóa rồi tích chọn từng tài sản đưa vào biên bản (mặc định chọn tất cả trừ Đã thanh lý); Đơn vị kiểm kê lấy từ tên đơn vị trong Cài đặt, cột Hiện trạng sử dụng/quản lý lấy Tình trạng tài sản, cột Theo kiểm kê = 1 khi tài sản đã có Ngày kiểm kê (chưa có thì Thiếu = 1), Ghi chú lấy từ dữ liệu tài sản. Backend có action riêng `inventoryReport` (bắt buộc đăng nhập, không trả Nguyên giá).
- `login.html` — Đăng nhập user/pass; đăng nhập xong tự quay lại trang trước đó.
- `settings.html` — Tài khoản của tôi (đổi mật khẩu), quản lý tài khoản (admin), tạo admin đầu tiên, cấu hình URL Apps Script (lưu tại trình duyệt) và thông tin đơn vị / hiển thị công khai (lưu vào Google Sheet, cần admin hoặc PIN).

Mọi thao tác phải chờ máy chủ đều có nút bấm tự khoá kèm vòng xoay, tránh bấm trùng. Hiển thị chờ gồm 2 tầng: thao tác ghi quan trọng (đăng nhập, lưu, nhập liệu...) hiện lớp phủ loading (vòng xoay + mô tả) khi phải chờ quá 800ms và giữ tối thiểu 500ms để không chớp tắt; các lệnh đọc/tải dữ liệu chỉ chạy thanh tiến trình mảnh phía trên màn hình, không khoá thao tác, và danh sách đang xem giữ nguyên kết quả cũ (mờ nhẹ) trong lúc tải dữ liệu mới. Dữ liệu cấu hình/danh mục (meta) được lưu đệm trong phiên làm việc nên chuyển trang không phải tải lại.

## Cấu hình

Dán URL Web App Apps Script vào `config.js` (`API_URL`) trước khi upload, hoặc nhập trong trang Cài đặt trên từng máy.

Xem file `HUONG-DAN-TRIEN-KHAI.md` (đi kèm bộ code) để biết các bước triển khai đầy đủ: tạo Google Sheet → dán Apps Script → deploy Web App → bật GitHub Pages → kiểm thử.
