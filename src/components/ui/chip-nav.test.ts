import { describe, expect, it } from "vitest";
import { nextEnabledIndex } from "./chip-nav";

const T = true;
const F = false;

describe("nextEnabledIndex()", () => {
  it("moves to the next/previous enabled chip", () => {
    expect(nextEnabledIndex([T, T, T], 0, "next")).toBe(1);
    expect(nextEnabledIndex([T, T, T], 2, "prev")).toBe(1);
  });

  it("skips sold-out chips", () => {
    expect(nextEnabledIndex([T, F, F, T], 0, "next")).toBe(3);
    expect(nextEnabledIndex([T, F, F, T], 3, "prev")).toBe(0);
  });

  it("wraps around at the ends", () => {
    expect(nextEnabledIndex([T, T, T], 2, "next")).toBe(0);
    expect(nextEnabledIndex([T, T, T], 0, "prev")).toBe(2);
    expect(nextEnabledIndex([T, F, T, F], 2, "next")).toBe(0);
  });

  it("jumps to the first/last enabled chip", () => {
    expect(nextEnabledIndex([F, T, T, F], 2, "first")).toBe(1);
    expect(nextEnabledIndex([F, T, T, F], 1, "last")).toBe(2);
  });

  it("starts from the edge when nothing is focused yet", () => {
    expect(nextEnabledIndex([T, T], -1, "next")).toBe(0);
    expect(nextEnabledIndex([T, T], -1, "prev")).toBe(1);
  });

  it("stays put when nothing is enabled or the list is empty", () => {
    expect(nextEnabledIndex([F, F], 1, "next")).toBe(1);
    expect(nextEnabledIndex([], 0, "next")).toBe(0);
  });

  it("stays on the only enabled chip", () => {
    expect(nextEnabledIndex([F, T, F], 1, "next")).toBe(1);
    expect(nextEnabledIndex([F, T, F], 1, "prev")).toBe(1);
  });
});
