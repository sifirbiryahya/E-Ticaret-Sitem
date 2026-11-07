import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn()", () => {
  it("keeps custom font-size tokens when a text color follows", () => {
    expect(cn("text-13 font-bold text-header")).toBe("text-13 font-bold text-header");
    expect(cn("text-11", "text-fg")).toBe("text-11 text-fg");
  });

  it("lets a later font size override an earlier one", () => {
    expect(cn("text-sm", "text-15")).toBe("text-15");
    expect(cn("text-13", "text-lg")).toBe("text-lg");
  });

  it("still merges ordinary conflicting utilities", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-fg", "text-danger")).toBe("text-danger");
  });
});
