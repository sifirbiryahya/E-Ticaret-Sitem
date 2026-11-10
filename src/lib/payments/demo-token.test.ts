import { describe, expect, it } from "vitest";
import { createDemoToken, readDemoToken } from "./demo-token";

const SECRET = "x".repeat(40);
const session = { orderNumber: "TR-100001", priceMinor: 124990, fail: false };

describe("demo token", () => {
  it("imzalı token geri okunur", () => {
    expect(readDemoToken(createDemoToken(session, SECRET), SECRET)).toEqual(session);
    expect(readDemoToken(createDemoToken({ ...session, fail: true }, SECRET), SECRET)?.fail).toBe(true);
  });

  it("callback şemasına uyar (yalnız [A-Za-z0-9_.-], ≤ 200)", () => {
    const token = createDemoToken(session, SECRET);
    expect(token).toMatch(/^[A-Za-z0-9_.-]+$/);
    expect(token.length).toBeLessThanOrEqual(200);
  });

  it("başka anahtarla imzalanmış ya da kurcalanmış token reddedilir", () => {
    const token = createDemoToken(session, SECRET);
    expect(readDemoToken(token, "y".repeat(40))).toBeNull();
    const [head, sig] = token.split(".");
    // Tutarı değiştirmek imzayı bozar.
    const forgedPayload = Buffer.from(JSON.stringify({ n: "TR-100001", p: 1, f: 0 })).toString("base64url");
    expect(readDemoToken(`demo_${forgedPayload}.${sig}`, SECRET)).toBeNull();
    expect(readDemoToken(`${head}.${sig.slice(0, -2)}AA`, SECRET)).toBeNull();
  });

  it("biçim dışı değerler null döner", () => {
    for (const bad of ["", "demo_", "demo_abc", "fake_abc.def", "demo_.sig", "x".repeat(300)]) {
      expect(readDemoToken(bad, SECRET)).toBeNull();
    }
  });
});
