import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { getSupabaseConfig, normalizeSupabaseUrl } from "./config";

describe("normalizeSupabaseUrl", () => {
  it("bỏ hậu tố /rest/v1/ bị dán nhầm", () => {
    assert.equal(
      normalizeSupabaseUrl("https://abc.supabase.co/rest/v1/"),
      "https://abc.supabase.co",
    );
  });

  it("bỏ khoảng trắng và dấu / ở cuối", () => {
    assert.equal(
      normalizeSupabaseUrl("  https://abc.supabase.co//  "),
      "https://abc.supabase.co",
    );
  });

  it("giữ nguyên URL đã đúng", () => {
    assert.equal(
      normalizeSupabaseUrl("https://abc.supabase.co"),
      "https://abc.supabase.co",
    );
  });
});

describe("getSupabaseConfig", () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it("báo lỗi khi thiếu biến môi trường", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    assert.throws(() => getSupabaseConfig(), /NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("trả về URL đã chuẩn hoá và key đã trim", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co/rest/v1/";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = " key ";
    assert.deepEqual(getSupabaseConfig(), {
      url: "https://abc.supabase.co",
      key: "key",
    });
  });
});
