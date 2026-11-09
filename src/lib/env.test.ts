import { describe, expect, it } from "vitest";
import { parseAuthEnv, parseEnv } from "./env";

const DB = "postgresql://user:pass@localhost:5432/shop";
const SECRET = "x".repeat(32);

describe("parseAuthEnv()", () => {
  it("accepts a secret and defaults the url; Google is optional", () => {
    const env = parseAuthEnv({ BETTER_AUTH_SECRET: SECRET });
    expect(env.BETTER_AUTH_URL).toBe("http://localhost:3000");
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("treats empty strings as unset", () => {
    const env = parseAuthEnv({
      BETTER_AUTH_SECRET: SECRET,
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
    });
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("rejects a short secret without echoing it", () => {
    try {
      parseAuthEnv({ BETTER_AUTH_SECRET: "short-secret" });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toMatch(/BETTER_AUTH_SECRET/);
      expect(String(error)).not.toContain("short-secret");
    }
  });

  it("requires an explicit https BETTER_AUTH_URL in production (localhost allowed)", () => {
    const base = { BETTER_AUTH_SECRET: SECRET, NODE_ENV: "production" };
    expect(() => parseAuthEnv(base)).toThrow(/BETTER_AUTH_URL/);
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "http://shop.example.com" })).toThrow(/BETTER_AUTH_URL/);
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "https://shop.example.com" })).not.toThrow();
    expect(() => parseAuthEnv({ ...base, BETTER_AUTH_URL: "http://localhost:3001" })).not.toThrow();
  });

  it("requires the Google pair together", () => {
    expect(() => parseAuthEnv({ BETTER_AUTH_SECRET: SECRET, GOOGLE_CLIENT_ID: "id" })).toThrow(
      /GOOGLE_CLIENT/,
    );
  });
});

describe("parseEnv()", () => {
  it("accepts a valid environment and defaults the site url", () => {
    const env = parseEnv({ DATABASE_URL: DB });
    expect(env.DATABASE_URL).toBe(DB);
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("accepts the postgres:// scheme", () => {
    expect(() => parseEnv({ DATABASE_URL: "postgres://u:p@h/db" })).not.toThrow();
  });

  it("throws when DATABASE_URL is missing", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects non-postgres urls without echoing the value", () => {
    const secret = "mysql://u:topsecret@h/db";
    try {
      parseEnv({ DATABASE_URL: secret });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toMatch(/DATABASE_URL/);
      expect(String(error)).not.toContain("topsecret");
    }
  });

  it("rejects an invalid site url", () => {
    expect(() => parseEnv({ DATABASE_URL: DB, NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});
