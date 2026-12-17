# Feature Spec - Buổi 7: Bộ lọc GET /sections của CourseHub

## 1. Yêu cầu nghiệp vụ
Người dùng muốn chọn “Chỉ hiện lớp còn chỗ” (`available_only=true`) hoặc lọc theo mã học phần (`course_code`). Khi không truyền tham số, API `GET /sections` phải giữ nguyên hành vi và thứ tự như trước để Frontend và các bài kiểm thử Buổi 5–6 tiếp tục chạy bình thường.

| Request | Mong đợi |
|---|---|
| `GET /sections` | Danh sách và thứ tự như trước khi sửa; trả HTTP `200`. |
| `GET /sections?available_only=true` | Chỉ các dòng `remaining > 0`; HTTP `200`, có thể trả `[]`. |
| `GET /sections?course_code=INT2204` | Chỉ lớp của học phần `INT2204`; chấp nhận chữ thường/khoảng trắng đầu cuối; HTTP `200`. |
| `GET /sections?course_code=INT2204&available_only=true` | Cả hai điều kiện cùng thỏa; không thay đổi tên trường trả về. |
| `GET /sections?course_code=INT9999` | Không có lớp phù hợp: trả HTTP `200` và `[]`, không tự đổi thành `404`. |

## 2. Acceptance Criteria (AC1–AC6)
- **AC1 – Không tham số**: Kết quả cũ và thứ tự hiển thị (`ORDER BY v.class_id ASC`) được giữ nguyên.
- **AC2 – `available_only=true`**: Không còn lớp có `remaining <= 0`.
- **AC3 – `course_code`**: Lọc đúng học phần, không phân biệt chữ hoa/thường, loại khoảng trắng ở đầu/cuối; giá trị rỗng hoặc toàn khoảng trắng coi như không lọc.
- **AC4 – Kết quả rỗng**: Trả `[]` và HTTP `200`, không biến thành lỗi `404`.
- **AC5 – Bảo toàn phạm vi**: Không thay đổi bảng, view, dữ liệu, `POST /enrollments`, `DELETE /enrollments`, cơ chế transaction/`FOR UPDATE` hay HTTP `409`.
- **AC6 – Kết nối React**: Checkbox “Chỉ hiện lớp còn chỗ” trong `frontend/src/App.jsx` tạo request có query parameter `available_only` tới API và nhận dữ liệu từ server thay vì chỉ lọc mảng state tại client.

## 3. Ví dụ Input → Expected Output (Unit test, không phải SQL seed)
```text
INPUT:
  WEB-01 (INT2204, remaining=0)
  WEB-02 (INT2204, remaining=2)
  DM-01  (INT2205, remaining=1)

1. Không tham số                      -> [WEB-01, WEB-02, DM-01]
2. available_only=True                -> [WEB-02, DM-01]
3. course_code=" int2204 "            -> [WEB-01, WEB-02]
4. course_code="INT2204", available_only=True -> [WEB-02]
5. course_code="INT9999"              -> []
```

## 4. Ghi chú kiến trúc và hiện trạng mã nguồn
- **SQL WHERE + bind parameters**: Đã được triển khai từ Buổi 5 trong `backend/app/main.py` (`list_sections` hỗ trợ `available_only`, `course_code`, `q`, `skip`, `limit`). Ở Buổi 7, điều kiện `course_code` được cập nhật thành `UPPER(v.course_code) = :course_code` với `course_code.strip().upper()` để đáp ứng đầy đủ AC3.
- **Helper thuần Python (`backend/app/section_filters.py`)**: Bổ sung `filter_sections(...)` làm lớp contract/lọc thuần Python không phụ thuộc DB (idempotent khi áp dụng sau truy vấn SQL), giúp kiểm thử logic lọc độc lập bằng unit test (`backend/tests/test_section_filters.py`).
- **Frontend (`frontend/src/App.jsx`)**: Đã gọi `/sections?available_only=...` trong `useEffect` (`loadSections`) với `onlyAvailable` nằm trong dependency array và đã bỏ lọc `onlyAvailable` cục bộ tại `rows`, nên đáp ứng AC6 mà không cần sửa đổi thêm.
