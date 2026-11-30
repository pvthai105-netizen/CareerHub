# Hướng dẫn sử dụng các chức năng AI của CareerHub

Tài liệu dành cho sinh viên và người trình diễn sản phẩm. Ba chức năng AI yêu cầu tài khoản sinh viên đã đăng nhập.

## 1. Trò chuyện với trợ lý nghề nghiệp

1. Đăng nhập bằng tài khoản sinh viên.
2. Mở **Trợ lý AI → Trò chuyện** hoặc truy cập `/chat.html`.
3. Chọn câu hỏi gợi ý hoặc nhập câu hỏi về CV, kỹ năng, thực tập, phỏng vấn hay kế hoạch tìm việc.
4. Nhấn **Gửi**. Tin nhắn và phản hồi được lưu vào lịch sử của tài khoản; các lượt gần đây được dùng làm ngữ cảnh cho cuộc trò chuyện.

Ví dụ: “Em nên trình bày dự án Python trong CV thế nào khi chưa có kinh nghiệm làm việc?”

## 2. Tìm việc bằng AI

1. Mở **Trợ lý AI → Tìm việc bằng AI** hoặc `/ai_job_search.html`.
2. Mô tả công việc mong muốn bằng ngôn ngữ tự nhiên. Có thể nêu ngành, địa điểm, mức lương, hình thức làm việc và kỹ năng.
3. Nhấn **Tìm việc phù hợp**.
4. Xem tối đa 10 tin đang tuyển, phần trăm phù hợp và lý do khớp/chưa khớp.

Ví dụ: “Mình muốn tìm thực tập ngành Công nghệ thông tin ở Hà Nội, biết Python, lương khoảng 5–7 triệu.” Kết quả phụ thuộc vào các tin đang hoạt động và chưa hết hạn trong dữ liệu CareerHub. Nếu không trích xuất được tiêu chí bằng AI, hệ thống thử phân tích bằng từ khóa.

## 3. Phân tích CV

1. Mở **Trợ lý AI → Phân tích CV** hoặc `/cv_analysis.html`.
2. Chọn tệp PDF hoặc DOCX có dung lượng không quá 5 MB.
3. Nhấn **Phân tích CV** và chờ kết quả.
4. Đọc phần tóm tắt, điểm tổng quan, điểm mạnh, điểm cần cải thiện, kỹ năng còn thiếu và gợi ý.

PDF cần có văn bản có thể chọn. PDF scan dạng ảnh chưa được hỗ trợ OCR. Tệp và kết quả chỉ được lưu sau khi phân tích thành công; kết quả được gắn với tài khoản sinh viên. Giao diện hiện chưa có chức năng xem lại danh sách các lần phân tích cũ.

## Điều kiện và xử lý sự cố

- Backend cần chạy và kết nối được cơ sở dữ liệu. Để chạy giao diện local, xem phần **Chạy dự án** trong README.
- Chat và phân tích CV cần cấu hình `GEMINI_API_KEY` trong `backend/.env`. Tìm việc bằng AI có thể dùng phân tích từ khóa khi Gemini không khả dụng.
- **401:** đăng nhập lại.
- **403:** dùng tài khoản sinh viên.
- **400/413:** kiểm tra định dạng, tính hợp lệ và giới hạn 5 MB của CV.
- **422 khi phân tích CV:** tệp có thể rỗng hoặc không trích xuất được văn bản, như PDF scan.
- **502/503:** dịch vụ AI đang lỗi hoặc chưa được cấu hình; thử lại sau hoặc kiểm tra API key.

Không tải lên CV chứa thông tin nhạy cảm khi chưa cần thiết. Nội dung dùng cho chat và phân tích CV được gửi tới Gemini; AI có thể sai, nên hãy kiểm chứng lời khuyên trước khi áp dụng.

## API dành cho người tích hợp

| Tính năng | Endpoint | Nội dung chính |
|---|---|---|
| Chat | `POST /api/chat` | Gửi `{ "message": "..." }` |
| Lịch sử chat | `GET /api/chat/history` | Lịch sử của sinh viên đang đăng nhập |
| Tìm việc AI | `POST /api/jobs/ai-search` | Gửi `{ "query": "..." }` |
| Phân tích CV | `POST /api/students/me/cv-analyses` | Gửi tệp multipart với tên trường `file` |

Các endpoint trên yêu cầu `Authorization: Bearer <token>` của tài khoản sinh viên.
