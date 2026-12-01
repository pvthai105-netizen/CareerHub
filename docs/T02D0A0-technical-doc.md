# CareerHub - Tài liệu Kỹ thuật Dự án

## 1. Tổng quan dự án

**CareerHub** là nền tảng kết nối sinh viên và nhà tuyển dụng, hỗ trợ quy trình tìm việc - ứng tuyển - tuyển dụng toàn diện.

### 1.1 Mục tiêu
- Cung cấp sàn việc làm cho sinh viên tìm kiếm cơ hội thực tập/việc làm
- Hỗ trợ nhà tuyển dụng đăng tin, quản lý hồ sơ ứng viên, duyệt hồ sơ
- Hệ thống thông báo real-time cho các sự kiện quan trọng
- Tích hợp AI hỗ trợ phân tích CV, tìm việc thông minh

### 1.2 Phạm vi chức năng chính

| Module | Chức năng chính | Người dùng |
|--------|-----------------|------------|
| **Auth** | Đăng ký, đăng nhập, JWT token, phân quyền (student/employer/admin) | Tất cả |
| **Jobs** | CRUD tin tuyển dụng, tìm kiếm, lọc, lưu việc | Student, Employer |
| **Applications** | Nộp CV, thư giới thiệu, rút đơn, duyệt hồ sơ, cập nhật trạng thái | Student, Employer |
| **Notifications** | Thông báo đơn mới, thay đổi trạng thái, rút đơn, đếm chưa đọc, phân trang | Student, Employer |
| **Profiles** | Hồ sơ sinh viên (kỹ năng, học vấn, CV), hồ sơ công ty, upload logo | Student, Employer |
| **Saved Jobs** | Lưu/bỏ lưu tin tuyển dụng, xem danh sách đã lưu | Student |
| **Admin** | Quản lý người dùng (khóa/mở khóa), duyệt/ẩn tin tuyển dụng | Admin |
| **AI Assistant** | Phân tích CV, tìm việc theo kỹ năng, chatbot tư vấn | Student |

---

## 2. Kiến trúc hệ thống

### 2.1 Technology Stack

| Layer | Công nghệ |
|-------|-----------|
| **Backend** | FastAPI (Python 3.14), SQLAlchemy 2.0, Pydantic v2 |
| **Database** | MySQL (production), SQLite (test) |
| **Authentication** | JWT (PyJWT), Bcrypt hash password |
| **Frontend** | Vanilla HTML/CSS/JS (ES6 modules), Fetch API |
| **AI** | Google Gemini API (google-genai) |
| **Testing** | pytest, SQLite in-memory, FastAPI TestClient |
| **Deployment** | Render (Web Service), Docker-ready |

### 2.2 Cấu trúc thư mục

```
CareerHub/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── config.py               # Cấu hình từ .env
│   │   ├── database.py             # SQLAlchemy engine, session
│   │   ├── deps.py                 # Dependency injection (DB, auth, RBAC)
│   │   ├── security.py             # JWT, password hashing
│   │   ├── models/                 # SQLAlchemy models
│   │   ├── schemas/                # Pydantic schemas (request/response)
│   │   ├── routers/                # API routes
│   │   │   ├── auth.py
│   │   │   ├── job_router.py
│   │   │   ├── application_router.py
│   │   │   ├── notification_router.py
│   │   │   ├── student_router.py
│   │   │   ├── employer_router.py
│   │   │   ├── admin_router.py
│   │   │   ├── admin_job_router.py
│   │   │   ├── save_router.py
│   │   │   ├── cv_analysis_router.py
│   │   │   ├── ai_job_search_router.py
│   │   │   └── chat_router.py
│   │   └── services/               # Business logic
│   │       ├── application_services.py
│   │       ├── job_services.py
│   │       ├── notification_services.py
│   │       ├── student_services.py
│   │       ├── employer_services.py
│   │       ├── admin_services.py
│   │       ├── admin_job_services.py
│   │       ├── save_services.py
│   │       ├── cv_analysis_services.py
│   │       ├── ai_job_search_service.py
│   │       └── chat_service.py
│   ├── tests/                      # Pytest test suite
│   ├── migrations/                 # SQL migrations
│   ├── uploads/                    # File upload storage
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── *.html                      # Pages
│   ├── css/                        # Stylesheets
│   ├── js/                         # ES6 modules
│   │   ├── api.js                  # API client wrapper
│   │   ├── auth-guard.js           # Route protection
│   │   ├── auth.js                 # Auth forms
│   │   ├── my_applications.js
│   │   ├── employer_applications.js
│   │   ├── job_post.js
│   │   ├── saved_jobs.js
│   │   ├── saved_tab.js
│   │   ├── cv_analysis.js
│   │   ├── ai_job_search.js
│   │   ├── chat.js
│   │   ├── profile.js
│   │   ├── employer_profile.js
│   │   ├── company_detail.js
│   │   ├── dashboard.js
│   │   ├── admin.js
│   │   └── ui.js
│   └── uploads/                    # Static uploads
└── docs/
    ├── testing/                    # Test reports
    ├── test-data/                  # Test fixtures
    └── demo/                       # Demo materials (T02D0A0)
```

---

## 3. Database Schema (Tóm tắt)

### 3.1 Các bảng chính

| Bảng | Mô tả | Khóa chính | Quan hệ quan trọng |
|------|-------|------------|---------------------|
| `users` | Tài khoản (student/employer/admin) | `id` | 1-N profiles, applications, notifications, jobs |
| `student_profiles` | Hồ sơ sinh viên | `user_id` (FK) | N-1 users |
| `employer_profiles` | Hồ sơ công ty | `user_id` (FK) | N-1 users |
| `jobs` | Tin tuyển dụng | `job_id` | N-1 employer, 1-N applications, saved_jobs |
| `applications` | Đơn ứng tuyển | `id` | N-1 job, N-1 student, UNIQUE(job_id, student_id) |
| `notifications` | Thông báo | `id` | N-1 user |
| `saved_jobs` | Việc đã lưu | `id` | N-1 user, N-1 job, UNIQUE(user_id, job_id) |
| `chat_messages` | Tin nhắn chatbot | `id` | N-1 user |

### 3.2 Enum ApplicationStatus

```python
pending → interview → accepted
pending → rejected
interview → rejected
pending → withdrawn (student tự rút)
```

---

## 4. API Endpoints (Tóm tắt)

### 4.1 Auth
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| POST | `/api/auth/register` | Đăng ký | Public |
| POST | `/api/auth/login` | Đăng nhập, trả JWT | Public |
| GET | `/api/auth/me` | Thông tin user hiện tại | Bearer token |

### 4.2 Jobs
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| GET | `/jobs/` | Danh sách việc (phân trang, tìm kiếm, lọc) | Public |
| GET | `/jobs/{job_id}` | Chi tiết tin tuyển dụng | Public |
| POST | `/jobs/` | Tạo tin mới | Employer |
| PUT | `/jobs/{job_id}` | Cập nhật tin | Employer (owner) |
| DELETE | `/jobs/{job_id}` | Xóa tin | Employer (owner) |
| GET | `/jobs/my-jobs` | Tin của employer | Employer |

### 4.3 Applications
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| POST | `/api/jobs/{job_id}/applications` | Nộp đơn (CV + cover letter) | Student |
| GET | `/api/applications/my` | Danh sách đơn của student | Student |
| POST | `/api/applications/{id}/withdraw` | Rút đơn (chỉ pending) | Student |
| GET | `/api/jobs/{job_id}/applications` | Danh sách ứng viên | Employer (owner) |
| PATCH | `/api/jobs/{job_id}/applications/{id}/status` | Cập nhật trạng thái | Employer (owner) |
| GET | `/api/jobs/{job_id}/applications/{id}/cv` | Xem/tải CV | Employer (owner) |

### 4.4 Notifications
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| GET | `/api/notifications/unread-count` | Đếm chưa đọc | User |
| GET | `/api/notifications` | Danh sách (phân trang) | User |
| PATCH | `/api/notifications/{id}/read` | Đánh dấu đã đọc | User |

### 4.5 AI Features
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| POST | `/api/cv/analyze` | Phân tích CV (file upload) | Student |
| POST | `/api/ai/job-search` | Tìm việc theo kỹ năng/mô tả | Student |
| POST | `/api/chat` | Chatbot tư vấn | User |

---

## 5. Frontend Architecture

### 5.1 Route Guard (`auth-guard.js`)
- Kiểm tra `localStorage` token + role
- Tự redirect: chưa đăng nhập → `login.html`, sai role → trang phù hợp
- Render navbar động theo role

### 5.2 API Client (`api.js`)
- Base URL tự động: `http://127.0.0.1:8000` (Live Server port 5500) hoặc relative (production)
- Tự attach `Authorization: Bearer <token>`
- Xử lý lỗi 401 (clear token), parse `detail` từ FastAPI
- Helper: `api.get/post/put/patch/delete`

### 5.3 Pages chính
| File | Role | Mô tả |
|------|------|-------|
| `index.html` | Public | Landing page |
| `login.html` / `register.html` | Public | Auth forms |
| `home.html` | Student | Trang chủ, tìm việc, saved jobs tab |
| `job_post.html` | Employer | CRUD tin tuyển dụng |
| `my_applications.html` | Student | Nộp đơn, xem đơn, rút đơn |
| `employer_applications.html` | Employer | Xem ứng viên, cập nhật trạng thái, xem CV |
| `profile.html` | Student | Hồ sơ cá nhân, kỹ năng, upload CV |
| `employer_profile.html` | Employer | Hồ sơ công ty, upload logo |
| `company_detail.html` | Public | Xem công ty, việc làm đang tuyển |
| `admin.html` | Admin | Quản lý user, duyệt tin |
| `cv_analysis.html` | Student | Upload CV, xem phân tích AI |
| `ai_job_search.html` | Student | Tìm việc thông minh |
| `chat.html` | User | Chatbot AI |

---

## 6. Testing Strategy

### 6.1 Test Structure
```
backend/tests/
├── conftest.py              # Shared fixtures (DB, users, jobs)
├── test_applications_api.py # 22 tests - Applications module
├── test_notifications_api.py # 14 tests - Notifications module
├── test_T02D066_full_flow.py # 18 tests - Integration flow
├── test_profiles_api.py     # 20 tests - Profiles
├── test_ai_job_search.py    # AI job search tests
├── test_cv_analysis.py      # CV analysis tests
├── test_api_auth.py         # Auth tests
├── test_api_jobs.py         # Jobs CRUD tests
├── test_api_rbac.py         # RBAC tests
├── test_api_security.py     # Security tests
└── test_api_upload.py       # Upload tests
```

### 6.2 Chạy test
```powershell
cd backend
.venv\Scripts\python.exe -m pytest tests/test_applications_api.py tests/test_notifications_api.py -v
# Hoặc chạy all:
.venv\Scripts\python.exe -m pytest -q
```

### 6.3 Test Database
- SQLite in-memory (`sqlite://`), không phụ thuộc MySQL
- Fixtures tự tạo user, job, application, notification
- Monkeypatch upload directory

---

## 7. Deployment

### 7.1 Environment Variables (`.env`)
```env
DATABASE_URL=mysql+pymysql://user:pass@host:3306/db
SECRET_KEY=strong-secret-key
ACCESS_TOKEN_EXPIRE_MINUTES=60
GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 7.2 Run Production
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Frontend (static files served by FastAPI)
# Đã mount tại / trong main.py
```

### 7.3 Render Deployment
- Build command: `pip install -r backend/requirements.txt`
- Start command: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
- Static files tự phục vụ qua FastAPI `StaticFiles`

---

## 8. Bảo mật & Best Practices

| Vấn đề | Giải pháp |
|--------|-----------|
| **Password** | Bcrypt hash (cost=12), không log plaintext |
| **JWT** | HS256, expire 60min, secret từ env |
| **SQL Injection** | SQLAlchemy ORM, parameterized queries |
| **File Upload** | Validate extension, MIME, magic bytes, size limit (5MB CV, 2MB logo) |
| **Path Traversal** | `resolve()` + check parent directory |
| **RBAC** | Dependency `require_roles([...])` trên mọi route |
| **CORS** | Chỉ cho phép origin dev (127.0.0.1:5500) |
| **Unique Constraint** | DB-level `UNIQUE(job_id, student_id)` + service check |

---

## 9. Tài liệu tham khảo

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [SQLAlchemy 2.0](https://docs.sqlalchemy.org/en/20/)
- [Pydantic v2](https://docs.pydantic.dev/latest/)
- [Google Gemini API](https://ai.google.dev/)
- [Render Deploy](https://render.com/docs)

---

*Tài liệu tạo ngày: 2026-11-30 | Task: T02D0A0 | Phiên bản: 1.0*