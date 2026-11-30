# CareerHub - Kịch bản Demo (T02D0A0)

## Thông tin chung
- **Dự án**: CareerHub - Sàn việc làm sinh viên
- **Thời lượng demo**: ~10-12 phút
- **Môi trường**: Local (Live Server + FastAPI) hoặc Render production
- **Ngày demo**: 2026-11-30

---

## Chuẩn bị trước demo

### 1. Khởi động Backend
```powershell
cd C:\Users\ADMIN\Documents\OJT\CareerHub\backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```
✅ Kiểm tra: http://127.0.0.1:8000/api/health → `{"status":"ok"}`

### 2. Khởi động Frontend (Live Server)
- Mở VS Code → Extension "Live Server"
- Right-click `frontend/index.html` → "Open with Live Server"
- Mặc định chạy tại `http://127.0.0.1:5500`
✅ CORS đã cấu hình cho port 5500

### 3. Dữ liệu demo (Seed)
```powershell
cd backend
python seed.py
```
Tạo sẵn:
- Admin: `admin@careerhub.com` / `admin123`
- Employer: `employer@demo.com` / `demo123` (Công ty: TechCorp)
- Student: `student@demo.com` / `demo123` (Hồ sơ: Nguyễn Văn A, CNTT)
- Jobs: 3-5 tin tuyển dụng ACTIVE

---

## Kịch bản chi tiết

### Phần 1: Giới thiệu & Landing Page (1 phút)
**Mục tiêu**: Thấy được landing page, điều hướng, responsive

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 1.1 | Mở `http://127.0.0.1:5500` | Hiện `index.html`: Hero, features, CTA buttons |
| 1.2 | Click "Đăng nhập" (navbar) | Chuyển `login.html` |
| 1.3 | Click "Đăng ký" | Chuyển `register.html` |
| 1.3 | Resize browser < 760px | Navbar collapse, layout responsive |

**Talking points**: "CareerHub dùng vanilla JS, CSS Grid/Flexbox, responsive mobile-first. Không framework nặng → load nhanh, dễ maintain."

---

### Phần 2: Auth & Phân quyền (2 phút)
**Mục tiêu**: Đăng ký/đăng nhập, JWT, route guard, redirect theo role

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 2.1 | Vào `register.html`, đăng ký Student | Thành công → redirect `profile.html`, token lưu localStorage |
| 2.2 | Logout → Login lại `student@demo.com` | Thành công → redirect `home.html` |
| 2.3 | Thử truy cập `admin.html` (student) | Block → redirect `home.html` (auth-guard) |
| 2.4 | Login `employer@demo.com` | Redirect `job_post.html` |
| 2.5 | Login `admin@careerhub.com` | Redirect `admin.html` |

**Talking points**: "JWT stateless, payload chứa `sub`, `role`, `exp`. Middleware `require_roles` bảo vệ mọi endpoint. Frontend `auth-guard.js` chạy trước render, zero-flash redirect."

---

### Phần 3: Student Flow - Tìm việc & Ứng tuyển (3 phút)
**Mục tiêu**: Luồng chính: tìm việc → xem chi tiết → lưu → ứng tuyển → theo dõi

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 3.1 | Tại `home.html`: Tìm "Python", lọc "INTERNSHIP", "Hà Nội" | Danh sách lọc real-time, pagination |
| 3.2 | Click "Lưu" trên 1 tin | Icon tim chuyển đầy, toast "Đã lưu" |
| 3.3 | Click tab "Đã lưu" | Hiện tin vừa lưu, có nút "Bỏ lưu" |
| 3.4 | Click "Xem chi tiết" → `company_detail.html` | Hiện JD, công ty, nút "Ứng tuyển ngay" |
| 3.5 | Click "Ứng tuyển ngay" → `my_applications.html?job_id=...` | Form ứng tuyển: job auto-select |
| 3.6 | Chọn file CV (.pdf/.docx ≤5MB), nhập cover letter | Validate client-side: extension, size |
| 3.7 | Submit → Toast "Hồ sơ đã được gửi thành công" | Bảng "Đơn đã gửi" cập nhật: status "Chờ" |
| 3.8 | Click "Rút đơn" (chỉ khi pending) | Confirm → status "Đã rút", Employer nhận notif |

**Talking points**: "Validation CV cả client (extension, size) và server (MIME, magic bytes, content). Unique constraint DB ngăn duplicate apply. Polling 5s + visibilitychange auto-refresh status."

---

### Phần 4: Employer Flow - Quản lý ứng viên (2 phút)
**Mục tiêu**: Xem danh sách, cập nhật trạng thái, xem/tải CV, nhận notif

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 4.1 | Login employer → `employer_applications.html` | Dropdown chọn job, filter status |
| 4.2 | Chọn job có ứng viên | Bảng: Tên, email, phone, cover letter, CV buttons, status badge, dropdown cập nhật |
| 4.3 | Click "Xem CV" | Mở tab mới PDF/DOCX inline |
| 4.4 | Click "Tải CV" | Download file đúng tên `CV-application-{id}.pdf` |
| 4.5 | Chọn status "Phỏng vấn" → "Cập nhật" | Toast success, bảng reload, Student nhận notif real-time |
| 4.6 | Chuyển "Đã nhận" / "Từ chối" | Tuân theo state machine: pending→interview→accepted/rejected |

**Talking points**: "Employer chỉ xem job của mình (`_get_employer_job` check owner). Status transitions enforce business rules. Notification tạo sync trong transaction DB."

---

### Phần 5: Thông báo Real-time (1 phút)
**Mục tiêu**: Notification system cho cả 2 bên

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 5.1 | Student: Mở `home.html` → icon chuông (nếu có) / check notif API | Số chưa đọc > 0 sau khi employer đổi status |
| 5.2 | Employer: Sau khi student apply → notif "Có đơn ứng tuyển mới" | Đã đọc/đánh dấu đọc, phân trang |
| 5.3 | Student: Rút đơn → Employer nhận "Ứng viên đã rút đơn" | Tương tự |

**Talking points**: "Notification sync trong cùng DB transaction với action chính. API: unread-count, list (cursor pagination), mark-read. Không dùng WebSocket (scope MVP) → polling nhẹ."

---

### Phần 6: AI Features (2 phút)
**Mục tiêu**: Demo 2 tính năng AI cốt lõi

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 6.1 | `cv_analysis.html`: Upload CV PDF → "Phân tích" | Kết quả: Skills extracted, Job matches, Suggestions, ATS score |
| 6.2 | `ai_job_search.html`: Nhập "Python, FastAPI, 2 năm kinh nghiệm, Hà Nội" | Danh sách job gợi ý với match score, reasoning |
| 6.3 | `chat.html`: Hỏi "Cách viết CV cho Fresher IT?" | Trả lời streaming, có context career advice |

**Talking points**: "Gemini 3.5 Flash Lite. Prompt engineering: structured output (JSON) cho CV analysis, semantic search cho job search. Token usage tối ưu."

---

### Phần 7: Admin & Quản trị (1 phút)
**Mục tiêu**: Admin dashboard

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 7.1 | Login admin → `admin.html` | Tab Users: search, paginate, khóa/mở khóa |
| 7.2 | Tab Jobs: filter DRAFT, click "Duyệt" | Job → ACTIVE, xuất hiện public |
| 7.3 | Click "Ẩn" trên job ACTIVE | Job → PAUSED, biến khỏi public list |
| 7.4 | Thử tự khóa tài khoản admin | BLOCKED 400 "Admin không thể tự khóa" |

---

### Phần 8: Hồ sơ & Settings (1 phút)
**Mục tiêu**: Profile management

| Bước | Thao tác | Kết quả mong đợi |
|------|----------|------------------|
| 8.1 | Student: `profile.html` → edit thông tin, thêm skill tags | Live preview cập nhật, F5 vẫn giữ dữ liệu |
| 8.2 | Employer: `employer_profile.html` → upload logo | Progress bar, preview, validate type/size |

---

## Checklist nhanh trước khi demo

- [ ] Backend chạy `uvicorn` port 8000
- [ ] Live Server chạy port 5500
- [ ] Seed data đã chạy (`python seed.py`)
- [ ] 3 tài khoản demo: admin, employer, student
- [ ] File CV test (.pdf, .docx) sẵn sàng trong máy
- [ ] Mở DevTools Console để show network/API calls nếu cần
- [ ] Chuẩn bị nước, mic test

---

## FAQ / Xử lý sự cố demo

| Vấn đề | Giải pháp nhanh |
|--------|-----------------|
| CORS error | Kiểm tra Live Server port 5500, backend `main.py` origins |
| 401 Unauthorized | Clear localStorage, login lại |
| CV upload fail | Kiểm tra file ≤5MB, .pdf/.docx, không password protected |
| AI không trả lời | Kiểm tra `GEMINI_API_KEY` trong `.env`, quota |
| DB locked | Restart uvicorn, SQLite file lock (dev only) |

---

## Kết thúc Demo

1. Tóm tắt 3 giá trị cốt lõi: **Đơn giản - Nhanh - AI-powered**
2. Tech highlights: FastAPI + Vanilla JS + SQLAlchemy + Gemini
3. Q&A

---

*Kịch bản T02D0A0 | Tạo: 2026-11-30 | Dành cho demo nội bộ/nghiệp vụ*