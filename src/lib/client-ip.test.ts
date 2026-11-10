import { describe, expect, it } from "vitest";
import { pickClientIp } from "./client-ip";

const h = (record: Record<string, string>) => ({ get: (name: string) => record[name.toLowerCase()] ?? null });

describe("pickClientIp()", () => {
  it("takes the first x-forwarded-for entry by default", () => {
    expect(pickClientIp(h({ "x-forwarded-for": "85.34.78.112, 10.0.0.1" }))).toBe("85.34.78.112");
  });

  it("reads the configured trusted header", () => {
    const headers = h({ "cf-connecting-ip": "2001:db8::1", "x-forwarded-for": "6.6.6.6" });
    expect(pickClientIp(headers, "cf-connecting-ip")).toBe("2001:db8::1");
  });

  it("returns null for missing or implausible values", () => {
    expect(pickClientIp(h({}))).toBeNull();
    expect(pickClientIp(h({ "x-forwarded-for": "not-an-ip" }))).toBeNull();
    expect(pickClientIp(h({ "x-forwarded-for": "<script>" }))).toBeNull();
    expect(pickClientIp(h({ "x-forwarded-for": "1".repeat(80) }))).toBeNull();
  });
});
