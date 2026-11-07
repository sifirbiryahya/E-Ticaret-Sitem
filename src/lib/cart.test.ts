import { describe, expect, it } from "vitest";
import { addLine, countItems, MAX_LINE_QTY } from "./cart";

describe("addLine", () => {
  it("yeni varyantı satır olarak ekler", () => {
    expect(addLine([], "v1")).toEqual([{ variantId: "v1", qty: 1 }]);
  });

  it("aynı varyantın adedini birleştirir", () => {
    const lines = addLine([{ variantId: "v1", qty: 2 }], "v1", 3);
    expect(lines).toEqual([{ variantId: "v1", qty: 5 }]);
  });

  it("üst sınırda kırpar", () => {
    const lines = addLine([{ variantId: "v1", qty: MAX_LINE_QTY - 1 }], "v1", 5);
    expect(lines[0].qty).toBe(MAX_LINE_QTY);
  });

  it("girdiyi değiştirmez", () => {
    const input = [{ variantId: "v1", qty: 1 }];
    addLine(input, "v1");
    expect(input).toEqual([{ variantId: "v1", qty: 1 }]);
  });

  it("geçersiz adet ve boş id için RangeError fırlatır", () => {
    expect(() => addLine([], "v1", 0)).toThrow(RangeError);
    expect(() => addLine([], "v1", 1.5)).toThrow(RangeError);
    expect(() => addLine([], "")).toThrow(RangeError);
  });
});

describe("countItems", () => {
  it("adetleri toplar", () => {
    expect(countItems([])).toBe(0);
    expect(
      countItems([
        { variantId: "a", qty: 2 },
        { variantId: "b", qty: 3 },
      ]),
    ).toBe(5);
  });
});
