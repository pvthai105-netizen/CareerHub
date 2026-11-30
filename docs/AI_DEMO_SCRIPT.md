# Kịch bản demo các chức năng AI CareerHub

**Thời lượng mục tiêu:** 4–5 phút  
**Phạm vi:** Chat tư vấn nghề nghiệp, tìm việc bằng AI, phân tích CV.

## Chuẩn bị trước buổi demo

- Khởi động backend và mở giao diện tại `http://127.0.0.1:8000`.
- Kiểm tra database có dữ liệu tin tuyển dụng và `GEMINI_API_KEY` đã cấu hình.
- Đăng nhập sẵn bằng tài khoản sinh viên demo; không chiếu mật khẩu hoặc API key.
- Mở sẵn trang Chat, trang Tìm việc bằng AI và trang Phân tích CV.
- Chuẩn bị CV giả lập `docs/test-data/cv-ai-test.docx`.
- Đóng tab cá nhân, tắt thông báo desktop và phóng to trình duyệt để không lộ thông tin ngoài demo.

## Lời dẫn và thao tác

### 0:00–0:25 — Giới thiệu

**Nói:** “Phần của mình là bộ công cụ AI hỗ trợ sinh viên trong ba bước: định hướng nghề nghiệp, tìm cơ hội phù hợp và cải thiện CV. Mình sẽ demo trực tiếp trên tài khoản sinh viên.”

### 0:25–1:35 — Chat tư vấn nghề nghiệp

**Thao tác:** Mở Chat và gửi: “Em nên trình bày dự án Python trong CV thế nào khi chưa có kinh nghiệm làm việc?”

**Nói:** “Trợ lý trả lời theo ngữ cảnh nghề nghiệp và có thể sử dụng các lượt chat gần đây để bám sát cuộc hội thoại. Lịch sử chat được gắn với tài khoản sinh viên.”

**Chờ phản hồi**, cuộn để cho thấy câu trả lời. Không đọc toàn bộ nội dung; chọn một gợi ý cụ thể để nhấn mạnh.

### 1:35–2:45 — Tìm việc bằng AI

**Thao tác:** Mở Tìm việc bằng AI và nhập: “Mình muốn tìm thực tập ngành Công nghệ thông tin ở Hà Nội, biết Python, lương khoảng 5–7 triệu.” Nhấn tìm kiếm.

**Nói:** “Sinh viên mô tả mong muốn bằng câu tự nhiên. Hệ thống trích xuất tiêu chí, đối chiếu với tin đang tuyển và chưa hết hạn, rồi xếp hạng tối đa 10 kết quả. Mỗi tin có phần trăm phù hợp cùng lý do để sinh viên tự đánh giá.”

**Nếu không có kết quả phù hợp:** giải thích dữ liệu tin tuyển dụng hiện có có thể không khớp với tiêu chí; thử bỏ mức lương hoặc đổi địa điểm.

### 2:45–4:00 — Phân tích CV

**Thao tác:** Mở Phân tích CV, tải `docs/test-data/cv-ai-test.docx`, nhấn **Phân tích CV**.

**Nói:** “CV mẫu này hoàn toàn hư cấu. AI trả về tóm tắt, điểm tổng quan, điểm mạnh, phần cần cải thiện, kỹ năng còn thiếu và gợi ý hành động. Đây là phản hồi tham khảo, không thay thế đánh giá của nhà tuyển dụng.”

**Chờ phản hồi**, chỉ giới thiệu một điểm mạnh và một gợi ý. Không cần đọc toàn bộ kết quả.

### 4:00–4:25 — Kết luận

**Nói:** “Ba công cụ hỗ trợ sinh viên đi từ định hướng, đến tìm cơ hội, rồi cải thiện hồ sơ. AI có thể mắc sai sót; người dùng nên kiểm chứng thông tin quan trọng trước khi áp dụng.”

## Quay video dự phòng

1. Quay trước một lượt demo theo đúng thứ tự trên, ở độ phân giải 1920×1080 nếu thiết bị hỗ trợ.
2. Bắt đầu từ trang đã đăng nhập; không ghi hình màn hình cấu hình `.env`, mật khẩu, API key hoặc dữ liệu cá nhân.
3. Chờ mỗi kết quả tải xong rồi mới chuyển trang; nếu AI phản hồi lâu, giữ màn hình chờ hoặc cắt đoạn chờ khi biên tập.
4. Lưu một bản MP4 trong thư mục nộp của nhóm và mở thử file để xác nhận âm thanh/hình ảnh dùng được.
5. Trong buổi demo trực tiếp, nếu API hoặc mạng lỗi, phát video dự phòng và nói rõ đây là bản ghi thao tác thật trên ứng dụng.

## Phương án khi demo trực tiếp gặp lỗi

- **Gemini không phản hồi:** chuyển sang video dự phòng. Với tìm việc, nếu có thông báo dùng từ khóa, mô tả đó là chế độ dự phòng.
- **CV không đọc được:** kiểm tra lại file DOCX mẫu; không dùng PDF scan vì hệ thống chưa có OCR.
- **Không thấy kết quả việc làm:** bỏ bớt tiêu chí trong câu hỏi hoặc trình bày trạng thái rỗng và chuyển tiếp sang CV.
- **Mất đăng nhập:** đăng nhập lại bằng tài khoản demo đã chuẩn bị; không hiển thị thông tin xác thực trên slide/video.
