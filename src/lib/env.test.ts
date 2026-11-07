import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const DB = "postgresql://user:pass@localhost:5432/shop";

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
