# CourseHub Week 07 - Release Candidate

## Spec / Implementation
- Branch / PR / reviewer / commit: `week07-release-candidate` (tạo từ `week06-docker-ci`, PR mở vào `week06-docker-ci`; reviewer và commit hash cập nhật sau khi review).
- Feature, AC1..AC6 (PASS/FAIL):
  - AC1 (Không tham số giữ nguyên kết quả/thứ tự): PASS (xác nhận qua `filter_sections` unit test và giữ nguyên SQL `ORDER BY v.class_id ASC`).
  - AC2 (`available_only=true` loại lớp `remaining <= 0`): PASS (unit test + SQL `v.remaining > 0`).
  - AC3 (`course_code` không phân biệt hoa/thường, trim khoảng trắng): PASS (unit test + `UPPER(v.course_code) = :course_code` trong `main.py`).
  - AC4 (Kết quả rỗng trả `[]` và `200`): PASS (unit test `test_empty_result_is_valid`, không ném 404).
  - AC5 (Không sửa POST/DELETE/transaction/409/schema): PASS (diff chỉ chạm `list_sections` trong `backend/app/main.py`).
  - AC6 (React checkbox gửi `available_only` lên API): PASS (đã có sẵn trong `frontend/src/App.jsx` ở `loadSections`, không lọc local ở `rows`).
- Diff quan trọng và cách tự kiểm chứng:
  - Tạo `backend/app/section_filters.py` và `backend/tests/test_section_filters.py` (8 unit test).
  - Chỉnh `list_sections` trong `backend/app/main.py`: chuẩn hóa `UPPER(v.course_code)` + gọi `filter_sections(...)`.
  - Bổ sung `test_sections_filter_query_params_registered` trong `backend/tests/test_openapi_contract.py`.
  - Thêm `scripts/smoke_release.py` (read-only GET `/api/health` và `/api/sections?available_only=true`).

## Testing
- `pytest backend/tests -q`: PASS (`12 passed in 1.04s`: 4 test OpenAPI contract + 8 unit test `section_filters`).
- `python -m compileall -q backend scripts`: PASS (exit 0).
- `npm test` / `npm run build` (trong `frontend/`): PASS (`7/7` tests passed trong `tests/api.test.mjs`; `vite build` thành công 33 modules trong 570ms).
- Compose / smoke script (`scripts/smoke_release.py`): chưa chạy end-to-end local vì Docker daemon (`dockerDesktopLinuxEngine`) chưa sẵn sàng trên máy; CI job `docker` kiểm tra `docker compose config -q` và `docker compose build`.
- Regression 201/204/404/409 và SQL: chưa thực hiện trực tiếp trên DB local trong lượt này (tránh ghi dữ liệu tự động vào DB đang học; cần tự kiểm tra thủ công sau khi bật Docker Desktop + PostgreSQL host).

## AI / Security
- Đề xuất AI đã sử dụng và test xác minh: dùng `filter_sections` tách logic thuần Python + bộ 8 unit test không cần DB + `UPPER(v.course_code)` trong SQL; xác minh bằng `pytest backend/tests -q` (12 passed) và kiểm tra OpenAPI schema params.
- Đề xuất AI từ chối và vì sao: không sửa đổi các route `POST /enrollments`, `DELETE /enrollments/...`, không bỏ row lock `FOR UPDATE`, không hard-code dữ liệu giả vào API/Frontend, và không bật `allow_origins=["*"]`.
- Demo có auth? read-only? dữ liệu có phải giả không?: Chưa có authentication/authorization; không cài `demo_guard.py` (chỉ là phần mở rộng không bắt buộc); không public lên Internet.

## Release / Demo
- URL local: `http://127.0.0.1:8080` (qua Nginx Compose) và `http://127.0.0.1:8000/docs` (FastAPI) khi Docker Desktop + PostgreSQL host chạy.
- Public URL (nếu có): Không (không triển khai public demo).
- Known issues / giới hạn / lệnh dựng lại:
  - Chưa tag `v0.7.0-rc1` trên Git vì PR chưa merge vào `main`.
  - Lệnh dựng lại local: tạo `backend/.env.docker` từ `backend/.env.docker.example`, chạy `docker compose up --build`, sau đó chạy `python scripts/smoke_release.py`.

---

## Release Notes nháp (`CourseHub v0.7.0-rc1`)
```markdown
# CourseHub v0.7.0-rc1

## New
- Optional filtering helper (`filter_sections`) and case-insensitive `course_code` filtering for `GET /sections`.
- OpenAPI contract check for `available_only` and `course_code` query parameters.
- Read-only smoke test script (`scripts/smoke_release.py`).

## Verified
- Backend unit & contract tests: 12 passed (`pytest backend/tests -q`).
- Frontend test/build: PASS (7/7 `node --test`, `vite build` PASS).
- Docker Compose smoke: NOT RUN locally (Docker daemon unavailable); CI builds images.
- Regression HTTP 201/204/404/409: NOT RUN in this pass (manual verification pending with local PostgreSQL + Docker).

## Limitations
- PostgreSQL for classroom demo remains on host in local mode.
- No authentication/authorization: do not publish real data.
- Release tag `v0.7.0-rc1` not created yet (pending PR review and merge into `main`).
```
