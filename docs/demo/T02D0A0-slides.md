# CareerHub - Slide Deck Nội dung (T02D0A0)

> **Hướng dẫn**: Copy nội dung từng slide vào PowerPoint/Google Slides. Mỗi slide có tiêu đề, bullet points, và ghi chú speaker notes.

---

## Slide 1: Title Slide
**Tiêu đề**: CareerHub — Sàn việc làm sinh viên thông minh
**Phụ đề**: Demo sản phẩm & Kiến trúc kỹ thuật
**Thông tin**: Nhóm phát triển | Ngày: 30/11/2026 | Phiên bản MVP

---

## Slide 2: Vấn đề & Giải pháp
**Tiêu đề**: Tại sao CareerHub?
**Nội dung**:
- **Vấn đề**:
  - Sinh viên: Tìm việc phân mảnh, CV không tối ưu, không biết kỹ năng gaps
  - Nhà tuyển dụng: Quản lý hồ sơ thủ công, thiếu công cụ screening
  - Hệ thống hiện có: Phức tạp, đắt, không có AI hỗ trợ
- **Giải pháp CareerHub**:
  - One-stop platform: Tìm việc → Ứng tuyển → Theo dõi → AI assist
  - Validation tự động CV (format, size, content)
  - AI phân tích CV, gợi ý việc, chatbot tư vấn
  - Realtime notification, state machine ứng tuyển chặt chẽ

**Speaker notes**: "CareerHub giải quyết 3 pain points chính: tìm việc hiệu quả, ứng tuyển chuẩn, AI hỗ trợ decision making."

---

## Slide 3: Tech Stack Overview
**Tiêu đề**: Công nghệ sử dụng
**Nội dung**:
| Layer | Stack | Lý do chọn |
|-------|-------|------------|
| **Backend** | FastAPI + Python 3.14 | Async, auto-docs, type-safe, performance |
| **ORM** | SQLAlchemy 2.0 + Pydantic v2 | Modern, validation, migration-ready |
| **Auth** | JWT (HS256) + Bcrypt | Stateless, scalable, secure |
| **Database** | MySQL (prod) / SQLite (test) | ACID, relational, familiar |
| **Frontend** | Vanilla HTML/CSS/JS (ES6) | Zero-dep, fast load, full control |
| **AI** | Google Gemini 3.5 Flash Lite | Cost-effective, structured output, streaming |
| **Deploy** | Render + Docker-ready | Free tier, auto-deploy, HTTPS |

**Speaker notes**: "Stack tối giản, không over-engineering. FastAPI cho API-first, Vanilla JS cho frontend lightweight. Gemini API cho AI features với chi phí thấp."

---

## Slide 4: Kiến trúc hệ thống
**Tiêu đề**: System Architecture
**Nội dung**: (Vẽ diagram hoặc bullet)
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Frontend   │────▶│  Backend    │────▶│  Database   │
│  (Static)   │     │  (FastAPI)  │     │  (MySQL)    │
└─────────────┘     └─────────────┘     └─────────────┘
       ▲                  │                    ▲
       │                  ▼                    │
       │         ┌─────────────┐               │
       └────────▶│  Gemini AI  │───────────────┘
                 │  (External) │
                 └─────────────┘
```
**Key points**:
- Frontend served by FastAPI `StaticFiles` (single origin, no CORS prod)
- API-first: mọi UI gọi qua REST API
- AI services tách biệt: `cv_analysis`, `ai_job_search`, `chat`
- Uploads lưu local filesystem (MVP), ready S3

**Speaker notes**: "Monorepo frontend+backend, deploy đơn giản. Static files mount tại `/`, API tại `/api/*`."

---

## Slide 5: Database Design (Core)
**Tiêu đề**: Database Schema - Core Entities
**Nội dung**: (ERD simplified)
```
users (id, email, hashed_password, role, is_locked)
    │
    ├─▶ student_profiles (user_id, full_name, skills[], desired_job_type, cv_path...)
    ├─▶ employer_profiles (user_id, company_name, logo_url, is_verified...)
    │
jobs (job_id, employer_id, title, description, location, job_type, deadline, status)
    │
    ├─▶ applications (id, job_id, student_id, status, cv_file_path, cover_letter, applied_at)
    │       └─ UNIQUE(job_id, student_id)  ← prevent duplicate apply
    │
    ├─▶ saved_jobs (id, user_id, job_id, saved_at)
    │       └─ UNIQUE(user_id, job_id)
    │
notifications (id, user_id, title, message, is_read, created_at)
chat_messages (id, user_id, role, content, created_at)
```

**Application Status Machine**:
```
pending ──▶ interview ──▶ accepted
   │           │
   ▼           ▼
rejected    rejected
   │
   ▼
withdrawn (student only)
```

**Speaker notes**: "Normalized schema, FK constraints, unique constraints ở DB level. Enum status trong Python + DB. State machine enforce ở service layer."

---

## Slide 6: Module Authentication & RBAC
**Tiêu đề**: Auth & Phân quyền
**Nội dung**:
- **Endpoints**:
  - `POST /api/auth/register` — role: student/employer (admin chỉ seeding)
  - `POST /api/auth/login` — trả `access_token` (JWT, 60min)
  - `GET /api/auth/me` — validate token, trả user object
- **RBAC Middleware** (`deps.py`):
  - `get_current_user` — decode JWT, load user
  - `require_roles([Role.student, Role.employer])` — dependency injection
  - `require_admin` — guard admin routes
- **Frontend Guard** (`auth-guard.js`):
  - Check `localStorage.token` + `role` trước render
  - Redirect: no token → login, wrong role → appropriate page
  - Dynamic navbar render theo role

**Speaker notes**: "Stateless JWT, không session server. Role check ở cả backend (dependency) và frontend (guard) - defense in depth."

---

## Slide 7: Module Jobs & Applications (Core Flow)
**Tiêu đề**: Tin tuyển dụng & Ứng tuyển - Luồng chính
**Nội dung**:
### Jobs
- CRUD đầy đủ: Employer tạo/sửa/xóa, Admin duyệt/ẩn
- Public list: search (title, company), filter (location, type, salary), pagination
- Status: DRAFT → ACTIVE (admin approve) → PAUSED (admin hide/expired)

### Applications
| Action | Actor | API | Validation |
|--------|-------|-----|------------|
| Nộp đơn | Student | `POST /api/jobs/{id}/applications` | CV: PDF/DOCX ≤5MB, MIME + magic bytes, unique(job,student) |
| Xem đơn | Student | `GET /api/applications/my` | Owner only |
| Rút đơn | Student | `POST /api/applications/{id}/withdraw` | Chỉ status=pending |
| Xem ứng viên | Employer | `GET /api/jobs/{id}/applications` | Job owner only, filter status |
| Cập nhật status | Employer | `PATCH /api/jobs/{id}/applications/{aid}/status` | State machine enforce |
| Xem/Tải CV | Employer | `GET /api/jobs/{id}/applications/{aid}/cv` | FileResponse, inline/download |

**Speaker notes**: "Validation CV 3 lớp: client (ext/size), router (read bytes), service (MIME/magic bytes/content). Duplicate apply chặn ở DB unique + service check. State machine: pending→interview→accepted/rejected."

---

## Slide 8: Module Notifications
**Tiêu đề**: Hệ thống Thông báo
**Nội dung**:
- **Trigger events**:
  1. Student apply → Employer notif: "Có đơn ứng tuyển mới"
  2. Employer change status → Student notif: "Trạng thái chuyển từ X sang Y"
  3. Student withdraw → Employer notif: "Ứng viên đã rút đơn"
- **API**:
  - `GET /api/notifications/unread-count` — badge count
  - `GET /api/notifications?limit=&offset=` — cursor pagination, newest first
  - `PATCH /api/notifications/{id}/read` — idempotent
- **Implementation**: Tạo notification trong **cùng DB transaction** với action chính → atomic, không mất notif
- **Real-time**: Polling 5s + `visibilitychange` (MVP), ready WebSocket upgrade

**Speaker notes**: "Transactional notification đảm bảo consistency. API thiết kế RESTful, pagination chuẩn. Không dùng WebSocket ở MVP để đơn giản."

---

## Slide 9: Module Profiles & Saved Jobs
**Tiêu đề**: Hồ sơ & Lưu việc
**Nội dung**:
### Student Profile (`/api/students/me`)
- Auto-create on first GET
- Fields: full_name, university, major, phone (+84 format), bio, skills[], desired_job_type, avatar_url
- Validation: phone regex, max_length, enum job_type
- Frontend: Live preview, skill tags (add/remove, dedupe case-insensitive), progress bar

### Employer Profile (`/api/employers/me`)
- Auto-create: company_name, tax_code, address, phone, website, description, logo_url
- Logo upload: PNG/JPG/WEBP ≤2MB, validate magic bytes (PNG: 89 50 4E 47, JPEG: FF D8 FF, WEBP: RIFF...WEBP)
- Public view: `GET /api/employers/{id}` + `GET /api/employers/{id}/jobs` (no auth required)

### Saved Jobs
- `POST /api/saved-jobs` (job_id) — toggle save/unsave
- `GET /api/saved-jobs` — paginated list với job details
- `DELETE /api/saved-jobs/{job_id}` — unsave
- Unique constraint: (user_id, job_id)

**Speaker notes**: "Profile auto-create giảm friction. Logo upload validate magic bytes chống spoof. Saved jobs UX: toggle button, tab tích hợp ở home.html."

---

## Slide 10: Admin Module
**Tiêu đề**: Quản trị hệ thống
**Nội dung**:
### User Management (`/api/admin/users`)
- List: search email, filter role, paginate (limit 1-100)
- Detail: GET by id
- Lock/Unlock: `PATCH /api/admin/users/{id}/lock` {is_locked: bool}
- **Protection**: Admin không tự khóa chính mình (check `current_user.id == target.id`)

### Job Moderation (`/api/admin/jobs`)
- List: filter status (DRAFT, ACTIVE, PAUSED), paginate
- Approve: `POST /api/admin/jobs/{id}/approve` → DRAFT → ACTIVE
  - **Validation**: Reject nếu `job.deadline < today()` (400)
- Hide: `POST /api/admin/jobs/{id}/hide` → ACTIVE → PAUSED
- Detail: full job + company info

**Speaker notes**: "Admin chỉ duyệt tin còn hạn. Lock user ngay lập tức chặn login (check `is_locked` trong `get_current_user`)."

---

## Slide 11: AI Features - CV Analysis
**Tiêu đề**: AI Phân tích CV
**Nội dung**:
### Endpoint: `POST /api/cv/analyze`
- Input: `multipart/form-data` file (PDF/DOCX ≤5MB)
- Process:
  1. Extract text (pdfminer / python-docx)
  2. Prompt Gemini: structured output JSON
  3. Parse & validate response
- Output:
```json
{
  "skills": ["Python", "FastAPI", "SQL", "Git"],
  "experience_years": 2,
  "job_matches": [
    {"title": "Backend Developer", "match_score": 85, "reasoning": "..."}
  ],
  "suggestions": ["Thêm project thực tế", "Chứng chỉ AWS"],
  "ats_score": 78
}
```
- Frontend (`cv_analysis.html`): Upload drag-drop, loading spinner, results card layout

**Speaker notes**: "Gemini prompt yêu cầu JSON strict. Extract text server-side, chỉ gửi text đến AI (token saving). ATS score heuristic dựa trên keyword matching."

---

## Slide 12: AI Features - Job Search & Chat
**Tiêu đề**: AI Tìm việc & Chatbot
**Nội dung**:
### AI Job Search (`POST /api/ai/job-search`)
- Input: `{"query": "Python, FastAPI, 2 năm, Hà Nội", "limit": 10}`
- Process: Semantic embedding (Gemini) → match với job descriptions → rerank
- Output: Jobs + `match_score` + `reasoning` (why match)
- Frontend: Natural language input, result cards với progress bar match%

### Chatbot (`POST /api/chat`)
- Input: `{"message": "...", "history": [...]}`
- System prompt: Career advisor persona
- Streaming response (Server-Sent Events hoặc chunked JSON)
- Context: Có thể truy cập profile user (nếu logged in)
- Frontend: `chat.html` — bubble UI, typing indicator, markdown render

**Speaker notes**: "Job search dùng semantic similarity thay vì keyword. Chatbot streaming UX tốt hơn. Cả 2 dùng cùng Gemini model, prompt engineering khác nhau."

---

## Slide 13: Frontend Architecture Highlights
**Tiêu đề**: Frontend - Vanilla JS Architecture
**Nội dung**:
### Core Modules
- `api.js` — Singleton API client, auto base URL, Bearer token, error parsing
- `auth-guard.js` — IIFE, chạy ngay khi load, guard routes, render navbar
- `ui.js` — Shared utilities: toast, modal, loading, escapeHtml, formatDate

### Page Scripts (ES6 Modules)
- Mỗi page 1 file JS: `my_applications.js`, `employer_applications.js`, `job_post.js`, `cv_analysis.js`, `ai_job_search.js`, `chat.js`, `profile.js`, `dashboard.js`, `admin.js`
- Pattern: `DOMContentLoaded` → init → event listeners → API calls
- State management: local variables, không global state lib

### CSS Architecture
- `style.css` — Design system: variables, reset, utilities, components
- Page-specific: `my_applications.css`, `employer_applications.css`, `cv_analysis.css`, `ai_job_search.css`, `dashboard.css`, `admin.css`
- Mobile-first, CSS Grid/Flexbox, custom properties (theming ready)

**Speaker notes**: "Zero framework, zero build step. ES6 modules native. CSS custom properties cho theming. Dễ onboard dev mới."

---

## Slide 14: Testing & Quality Assurance
**Tiêu đề**: Testing Strategy
**Nội dung**:
### Test Suite (54+ tests passing)
| File | Scope | Count |
|------|-------|-------|
| `test_applications_api.py` | Applications CRUD, validation, state machine | 22 |
| `test_notifications_api.py` | Notifications, pagination, RBAC | 14 |
| `test_T02D066_full_flow.py` | Integration flow apply→status→notif | 18 |
| `test_profiles_api.py` | Student/Employer profiles, upload | 20 |
| `test_ai_job_search.py` | AI job search | 8 |
| `test_cv_analysis.py` | CV analysis | 12 |
| `test_api_auth.py` | Auth register/login/me | 12 |
| `test_api_jobs.py` | Jobs CRUD, search, filter | 15 |
| `test_api_rbac.py` | Role-based access control | 10 |

### Test Infrastructure
- **DB**: SQLite in-memory (`sqlite://`), isolated per test
- **Fixtures**: `conftest.py` — users, jobs, monkeypatch upload dir
- **No MySQL dependency** — CI/CD ready
- **Run**: `.venv\Scripts\python.exe -m pytest -q`

**Speaker notes**: "Tách test unit (service) và integration (API). Test T02D066 đo timing notification (<1ms). Không mock external AI (test riêng)."

---

## Slide 15: Deployment & Operations
**Tiêu đề**: Triển khai & Vận hành
**Nội dung**:
### Environment (`.env`)
```env
DATABASE_URL=mysql+pymysql://user:pass@host:3306/careerhub
SECRET_KEY=super-secret-32-chars-min
ACCESS_TOKEN_EXPIRE_MINUTES=60
GEMINI_API_KEY=xxx
GEMINI_MODEL=gemini-3.5-flash-lite
```

### Render Deployment
- **Build**: `pip install -r backend/requirements.txt`
- **Start**: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
- **Static files**: FastAPI `StaticFiles` mount tại `/`
- **Health check**: `GET /api/health`

### Monitoring & Logs
- Structured logging (Python `logging`)
- Error tracking: FastAPI exception handlers → JSON error response
- Render logs: stdout/stderr

### Backup & Recovery
- MySQL automated backup (Render managed)
- Uploads: persistent disk hoặc S3 (production)

**Speaker notes**: "Single service deploy (backend+frontend). Env vars quản lý secret. SQLite dev, MySQL prod. Ready cho horizontal scaling (stateless)."

---

## Slide 16: Security Checklist
**Tiêu đề**: Bảo mật
**Nội dung**:
| Threat | Mitigation |
|--------|------------|
| SQL Injection | SQLAlchemy ORM, parameterized queries |
| XSS | `escapeHtml` utility, `innerText` thay `innerHTML`, CSP ready |
| CSRF | Stateless JWT (no cookies), SameSite=Lax default |
| File Upload | Extension + MIME + Magic bytes + Size limit (5MB/2MB) |
| Path Traversal | `resolve()` + parent check, safe filename (uuid) |
| Auth Bypass | JWT verify + `is_locked` check + RBAC dependency |
| Password Leak | Bcrypt cost=12, never log, never return in API |
| Rate Limit | TODO: SlowAPI / Redis (future) |
| Secrets | `.env` gitignored, `.env.example` committed |

**Speaker notes**: "Defense in depth: validation cả client & server. File upload 3-layer check. JWT stateless tránh CSRF. Ready cho rate limiting khi scale."

---

## Slide 17: Roadmap & Next Steps
**Tiêu đề**: Lộ trình phát triển
**Nội dung**:
### Phase 1 (Current - MVP) ✅
- Auth, Jobs, Applications, Notifications, Profiles, Saved Jobs, Admin
- AI: CV Analysis, Job Search, Chatbot
- Testing, Deploy Render

### Phase 2 (Q1 2027)
- WebSocket real-time notifications
- Email notifications (SendGrid/SES)
- Advanced search: Elasticsearch/Meilisearch
- Employer: Interview scheduling, Calendar sync
- Student: Application timeline, Document management

### Phase 3 (Q2 2027)
- Mobile app (React Native / Flutter)
- AI: Resume builder, Cover letter generator
- Analytics dashboard (Employer/Admin)
- Multi-language (EN/VI)
- Payment integration (Premium features)

### Technical Debt
- Rate limiting, API versioning
- CI/CD pipeline (GitHub Actions)
- E2E tests (Playwright)
- Observability (OpenTelemetry, Sentry)

**Speaker notes**: "MVP complete. Phase 2 focus real-time & search. Phase 3 mobile & monetization. Tech debt tracked riêng."

---

## Slide 18: Demo Live (Transition)
**Tiêu đề**: 🎬 Demo Trực tiếp
**Nội dung**:
- Mở `http://127.0.0.1:5500`
- Flow: Student → Employer → Admin → AI
- Xem code: `backend/app/`, `frontend/js/`

**Speaker notes**: "Chuyển sang browser demo theo kịch bản T02D0A0-demo-script.md"

---

## Slide 19: Q&A
**Tiêu đề**: Câu hỏi & Thảo luận
**Nội dung**:
- Liên hệ: [Email/Slack/GitHub]
- Repo: `github.com/pvthai105-netizen/CareerHub`
- Docs: `docs/T02D0A0-technical-doc.md`
- Demo script: `docs/demo/T02D0A0-demo-script.md`

---

## Slide 20: Cảm ơn
**Tiêu đề**: Cảm ơn!
**Nội dung**:
**CareerHub** — Kết nối tài năng, Tạo ra cơ hội
**Tech Stack**: FastAPI • SQLAlchemy • Vanilla JS • Gemini AI
**Deploy**: Render • MySQL • HTTPS

---

*Slide deck T02D0A0 | Tạo: 2026-11-30 | 20 slides | Dành cho demo nội bộ*