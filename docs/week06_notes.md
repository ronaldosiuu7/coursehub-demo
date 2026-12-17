# Buổi 6 - Docker, Testing, CI

## Môi trường
- OS: Microsoft Windows 11 Home Single Language
- Docker version: Docker version 29.2.1 (Docker Compose v5.0.2) — daemon chưa chạy trên máy local tại thời điểm kiểm tra
- Python / Node version: Python 3.13.7 (`.venv`), Node.js v22.20.0 (CI dùng Python 3.12 và Node 22.12.0)

## Kết quả local
- `pytest backend/tests -q`: PASS (`3 passed in 1.96s` — kiểm tra OpenAPI paths và method POST/DELETE/GET `/sections`)
- `npm test`: PASS (`7/7` tests passed trong `frontend/tests/api.test.mjs`)
- `npm run build`: PASS (`vite build` — `33 modules transformed`, tạo `dist/` trong 650ms)
- `docker compose up --build`: chưa chạy được local do Docker daemon (`dockerDesktopLinuxEngine` pipe) chưa sẵn sàng; CI job `docker` thực hiện `docker compose config -q` và `docker compose build` để kiểm chứng build image Backend và Frontend.

## Một luồng tích hợp đã kiểm tra
- Request: chưa thực hiện kiểm thử tích hợp end-to-end qua Compose local (do Docker daemon chưa chạy).
- HTTP status: chưa thực hiện.
- SQL xác nhận: chưa thực hiện (cần kiểm chứng thêm khi bật Docker Desktop + PostgreSQL trên host).

## Ghi chú kỹ thuật bổ sung
- `pytest.ini`: thêm `python_files = test_*.py` để `pytest backend/tests -q` chỉ thu thập các unit/contract test không phụ thuộc DB (`test_openapi_contract.py`), tránh thu thập nhầm các script kiểm thử DB thật `week04_*_test.py` (vốn chạy riêng bằng `python -m unittest`).
- `frontend/tests/api.test.mjs`: bổ sung bộ test `node --test` mock `globalThis.fetch` cho `api.js` (GET 200, POST JSON, DELETE 204, HTTP 409, HTTP 422 detail array, TypeError mất kết nối, AbortError) để `npm test` chạy được ở cả local và GitHub Actions CI.
- `backend/tests/test_openapi_contract.py`: bổ sung `test_sections_get_method_registered()` (Bài tập 1) xác nhận `GET /sections` có mặt trong OpenAPI schema.
- `git check-ignore -v backend/.env backend/.env.docker frontend/.env.local`: xác nhận cả 3 tệp env đều bị `.gitignore` bỏ qua.

## Debug / AI
- Lỗi gặp phải:
  1. `frontend/package.json` có `"test": "node --test tests/api.test.mjs"` nhưng thư mục `frontend/tests/` chưa tồn tại, và CI workflow thiếu bước `npm test`.
  2. `docker info` báo `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`.
- Bằng chứng đã xem: `Get-ChildItem frontend`, `.github/workflows/ci.yml`, output của `docker info`, `pytest`, `npm test`, `npm run build`.
- Nếu dùng AI: AI hỗ trợ hoàn thiện test `api.test.mjs`, cấu hình `pytest.ini` và cập nhật CI; đã xác minh bằng cách chạy trực tiếp `pytest backend/tests -q`, `npm test`, `npm run build` và `git check-ignore`.

## Pull Request / CI
- PR: cập nhật sau khi tạo PR từ `week06-docker-ci` vào `main`.
- Reviewer: điền sau khi có người review.
- CI run: kiểm chứng sau khi push `week06-docker-ci` (3 jobs: `backend`, `frontend`, `docker`).
