import { describe, expect, it } from "vitest";
import { htmlToText, sanitizeDescription } from "./sanitize";

describe("sanitizeDescription", () => {
  it("boş girdide boş string döner", () => {
    expect(sanitizeDescription(null)).toBe("");
    expect(sanitizeDescription(undefined)).toBe("");
    expect(sanitizeDescription("")).toBe("");
  });

  it("script ve olay işleyicilerini atar", () => {
    const out = sanitizeDescription('<p onclick="x()">Merhaba<script>alert(1)</script><img src=x onerror=alert(1)></p>');
    expect(out).toBe("<p>Merhaba</p>");
  });

  it("inline style'ı atar", () => {
    expect(sanitizeDescription('<span style="color:red">a</span>')).toBe("<span>a</span>");
  });

  it("yalnızca accent ve warn sınıflarına izin verir", () => {
    const out = sanitizeDescription('<span class="accent evil">a</span><p class="warn">b</p><p class="x">c</p>');
    expect(out).toBe('<span class="accent">a</span><p class="warn">b</p><p>c</p>');
  });

  it("javascript: şemasını atar, güvenli bağlantıda rel zorlar", () => {
    expect(sanitizeDescription('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
    const out = sanitizeDescription('<a href="https://example.com" target="_blank">x</a>');
    expect(out).toContain('href="https://example.com"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it("liste ve vurgu etiketlerini korur", () => {
    const html = "<ul><li><strong>Kumaş:</strong> pamuk</li></ul>";
    expect(sanitizeDescription(html)).toBe(html);
  });
});

describe("htmlToText", () => {
  it("etiketleri atar, boşlukları sadeleştirir, varlıkları çözer", () => {
    const html = ["<p>Pamuk &amp; keten</p>", "<ul><li>Siyah</li></ul><script>x()</script>"].join("\n");
    expect(htmlToText(html)).toBe("Pamuk & keten Siyah");
    expect(htmlToText(null)).toBe("");
  });
});
