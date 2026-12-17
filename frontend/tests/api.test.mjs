import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/api.js";

const originalFetch = globalThis.fetch;

function mockFetch(impl) {
  globalThis.fetch = impl;
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("GET 200 trả về JSON và gọi đúng URL mặc định", async () => {
  let calledUrl;
  let calledOptions;
  const payload = [{ class_id: "WEB-01", course_code: "INT2204" }];

  mockFetch(async (url, options) => {
    calledUrl = url;
    calledOptions = options;
    return {
      status: 200,
      ok: true,
      text: async () => JSON.stringify(payload),
    };
  });

  const data = await api("/sections");
  assert.equal(calledUrl, "http://127.0.0.1:8000/sections");
  assert.equal(calledOptions.method, "GET");
  assert.deepEqual(data, payload);
});

test("POST gửi body JSON và header Content-Type", async () => {
  let calledOptions;
  const body = { student_id: "22000004", class_section_id: "WEB-01" };
  const created = { message: "OK", ...body };

  mockFetch(async (_url, options) => {
    calledOptions = options;
    return {
      status: 201,
      ok: true,
      text: async () => JSON.stringify(created),
    };
  });

  const data = await api("/enrollments", { method: "POST", body });
  assert.equal(calledOptions.method, "POST");
  assert.equal(calledOptions.headers["Content-Type"], "application/json");
  assert.equal(calledOptions.body, JSON.stringify(body));
  assert.deepEqual(data, created);
});

test("DELETE 204 trả về null", async () => {
  mockFetch(async () => ({
    status: 204,
    ok: true,
    text: async () => "",
  }));

  const data = await api("/enrollments/22000004/WEB-01", { method: "DELETE" });
  assert.equal(data, null);
});

test("HTTP 409 với detail chuỗi ném Error chứa status và detail", async () => {
  mockFetch(async () => ({
    status: 409,
    ok: false,
    text: async () => JSON.stringify({ detail: "Lop hoc phan da het cho" }),
  }));

  await assert.rejects(
    () => api("/enrollments", { method: "POST", body: {} }),
    (err) => {
      assert.equal(err.status, 409);
      assert.match(err.message, /HTTP 409/);
      assert.match(err.message, /Lop hoc phan da het cho/);
      return true;
    },
  );
});

test("HTTP 422 với detail dạng mảng nối các msg", async () => {
  mockFetch(async () => ({
    status: 422,
    ok: false,
    text: async () =>
      JSON.stringify({
        detail: [{ msg: "Field required" }, { msg: "Invalid format" }],
      }),
  }));

  await assert.rejects(
    () => api("/enrollments", { method: "POST", body: {} }),
    (err) => {
      assert.equal(err.status, 422);
      assert.match(err.message, /HTTP 422: Field required; Invalid format/);
      return true;
    },
  );
});

test("Fetch lỗi mạng TypeError báo thông báo kết nối API", async () => {
  mockFetch(async () => {
    throw new TypeError("Failed to fetch");
  });

  await assert.rejects(
    () => api("/sections"),
    (err) => {
      assert.match(err.message, /^Không nhận được phản hồi API/);
      return true;
    },
  );
});

test("Fetch bị AbortError giữ nguyên lỗi AbortError", async () => {
  const abortError = new Error("The operation was aborted");
  abortError.name = "AbortError";

  mockFetch(async () => {
    throw abortError;
  });

  await assert.rejects(
    () => api("/sections"),
    (err) => {
      assert.equal(err.name, "AbortError");
      return true;
    },
  );
});
