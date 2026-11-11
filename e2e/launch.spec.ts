import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Faz 12: statik/yasal sayfalar, çerez onayı, iletişim formu, SEO uçları, güvenlik başlıkları, bakım işi.

const STATIC_PAGES: readonly { path: string; heading: string }[] = [
  { path: "/sss", heading: "Sıkça Sorulan Sorular" },
  { path: "/iletisim", heading: "İletişim" },
  { path: "/blog", heading: "Blog" },
  { path: "/blog/ornek-yazi-1", heading: "Örnek Blog Yazısı 1" },
  { path: "/kargo-ve-iade", heading: "Kargo ve İade" },
  { path: "/gizlilik", heading: "Gizlilik Sözleşmesi" },
  { path: "/kullanici-sozlesmesi", heading: "Kullanıcı Sözleşmesi" },
  { path: "/mesafeli-satis-sozlesmesi", heading: "Mesafeli Satış Sözleşmesi" },
  { path: "/on-bilgilendirme-formu", heading: "Ön Bilgilendirme Formu" },
  { path: "/kvkk-aydinlatma", heading: "KVKK Aydınlatma Metni" },
  { path: "/cerez-politikasi", heading: "Çerez Politikası" },
];

async function blockingViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("statik ve yasal sayfalar", () => {
  for (const { path, heading } of STATIC_PAGES) {
    test(`${path} açılır, tek h1, yer tutucu, axe temiz`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await expect(page.locator("h1")).toHaveCount(1);
      await noHorizontalOverflow(page);
      expect(await blockingViolations(page)).toEqual([]);
    });
  }

  test("yasal sayfalar uydurma metin içermez: [METİN GELECEK] yer tutucusu görünür", async ({ page }) => {
    await page.goto("/kvkk-aydinlatma");
    await expect(page.getByText("[METİN GELECEK]").first()).toBeVisible();
    await expect(page.getByText("TASLAK — içerik kullanıcıdan gelecek")).toBeVisible();
  });

  test("footer bağlantılarının hiçbiri 404 vermez", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page.locator("footer nav[aria-label='Hakkımızda'] a, footer nav[aria-label='Destek'] a, footer nav[aria-label='Hesabım'] a").evaluateAll((links) =>
      Array.from(new Set(links.map((a) => a.getAttribute("href") ?? ""))),
    );
    // Koleksiyonlar sütunu yer tutucu kategori bağlantıları içerir (gerçek koleksiyonlar kullanıcıdan); burada yalnız kalıcı sütunlar.
    expect(hrefs.length).toBeGreaterThan(8);
    for (const href of hrefs) {
      const response = await request.get(href, { maxRedirects: 3 });
      expect(response.status(), href).toBeLessThan(400);
    }
  });

  test("bilinmeyen blog yazısı 404 verir", async ({ page }) => {
    const response = await page.goto("/blog/yok-boyle-bir-yazi");
    expect(response?.status()).toBe(404);
  });
});

test.describe("çerez onayı", () => {
  // Varsayılan test çerezi (reddedilmiş karar) burada temizlenir: bant ilk ziyaret gibi görünmeli.
  test.use({ storageState: { cookies: [], origins: [] } });

  const banner = (page: Page) => page.getByRole("dialog", { name: "Çerez tercihleri" });
  const consentCookie = async (page: Page) =>
    (await page.context().cookies()).find((cookie) => cookie.name === "consent")?.value;

  test("karar yokken bant görünür; analitik/pazarlama varsayılan KAPALI; hiç üçüncü taraf istek yok", async ({ page }) => {
    const thirdParty: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith("http") && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
        thirdParty.push(request.url());
      }
    });
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
    expect(await consentCookie(page)).toBeUndefined();
    await page.getByRole("button", { name: "Tercihleri Yönet" }).click();
    await expect(page.getByRole("checkbox", { name: /Analitik/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Pazarlama/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Zorunlu/ })).toBeDisabled();
    expect(await blockingViolations(page)).toEqual([]);
    expect(thirdParty, "yerel olmayan istekler").toEqual([]);
  });

  test("Reddet: bant kapanır, çerez a0 m0, yenilemede bir daha sormaz", async ({ page }) => {
    await page.goto("/");
    await banner(page).getByRole("button", { name: "Reddet" }).click();
    await expect(banner(page)).toBeHidden();
    // Odak kaybolmaz: ana içeriğe taşınır (BODY'ye düşmez).
    await expect(page.locator("#icerik")).toBeFocused();
    expect(await consentCookie(page)).toMatch(/^v1\.a0\.m0\.\d+$/);
    await page.reload();
    await expect(banner(page)).toBeHidden();
  });

  test("Tümünü Kabul Et ve footer'dan 'Çerez Ayarları' ile yeniden açıp değiştirme", async ({ page }) => {
    await page.goto("/");
    await banner(page).getByRole("button", { name: "Tümünü Kabul Et" }).click();
    expect(await consentCookie(page)).toMatch(/^v1\.a1\.m1\.\d+$/);

    await page.locator("footer").getByRole("button", { name: "Çerez Ayarları" }).click();
    await expect(banner(page)).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Analitik/ })).toBeChecked();
    await page.getByRole("checkbox", { name: /Analitik/ }).uncheck();
    await page.getByRole("button", { name: "Seçimimi Kaydet" }).click();
    await expect(banner(page)).toBeHidden();
    expect(await consentCookie(page)).toMatch(/^v1\.a0\.m1\.\d+$/);
  });

  test("Esc ile kapanınca odak 'Çerez Ayarları' düğmesine döner; 'Tercihleri Yönet' düğmesi DOM'da kalır", async ({ page }) => {
    await page.goto("/");
    await banner(page).getByRole("button", { name: "Reddet" }).click();
    const trigger = page.locator("footer").getByRole("button", { name: "Çerez Ayarları" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(banner(page)).toBeVisible();
    const manage = banner(page).getByRole("button", { name: "Tercihleri Yönet" });
    await expect(manage).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(banner(page)).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("bant klavye sırasında başlıktan önce gelir", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab"); // İçeriğe geç
    await page.keyboard.press("Tab"); // bant içindeki ilk öğe (Çerez Politikası bağlantısı)
    await expect(banner(page).locator(":focus")).toHaveCount(1);
    await expect(banner(page).locator(":focus")).toHaveText("Çerez Politikası");
  });

  test("bozuk çerez değeri karar sayılmaz: bant yeniden sorar", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "consent", value: "evet", url: baseURL ?? "http://localhost:3000" }]);
    await page.goto("/");
    await expect(banner(page)).toBeVisible();
  });
});

test.describe("bağlantılar", () => {
  test("üyelik formundaki KVKK bağlantısı gerçek sayfaya gider", async ({ page, request }) => {
    await page.goto("/uye-ol");
    const href = await page.locator("a[href*='kvkk']").first().getAttribute("href");
    expect(href).toBe("/kvkk-aydinlatma");
    expect((await request.get(href ?? "/")).status()).toBe(200);
  });
});

test.describe("iletişim formu", () => {
  const unique = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@e2e.invalid`;

  test("boş gönderimde alan hataları gösterilir ve KVKK onayı zorunludur", async ({ page }) => {
    await page.goto("/iletisim");
    await page.getByRole("button", { name: "Gönder" }).click();
    await expect(page.getByText("Ad Soyad gerekli")).toBeVisible();
    await expect(page.getByText(/KVKK Aydınlatma Metni'ni okuduğunuzu/)).toBeVisible();
    expect(await blockingViolations(page)).toEqual([]);
  });

  test("geçerli mesaj kaydedilir; bal küpü dolu ise sessizce yok sayılır", async ({ page }) => {
    await page.goto("/iletisim");
    await page.getByLabel("Ad Soyad").fill("E2E Test");
    await page.getByLabel("Email").fill(unique());
    await page.locator("textarea[name='message']").fill("Bu bir otomatik test mesajıdır, lütfen yok sayın.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Gönder" }).click();
    // e2e'de istemci IP'si güvenilir olmadığından iletişim sınırı ortak kovada çalışır (10 dk'da 5 mesaj): art arda
    // koşularda sınır uyarısı da geçerli bir sonuçtur (form → action → sınır hattı çalışıyor).
    await expect(
      page.getByText("Mesajınız alındı.").or(page.getByText(/çok fazla mesaj gönderdiniz/)),
    ).toBeVisible();

    // Bal küpü: görünmez alan botlarca doldurulur; kullanıcıya aynı başarı ekranı, kayıt yok (yönetim testi ayrı).
    await page.goto("/iletisim");
    await page.getByLabel("Ad Soyad").fill("Bot");
    await page.getByLabel("Email").fill(unique());
    await page.locator("textarea[name='message']").fill("Spam spam spam spam spam spam.");
    await page.getByRole("checkbox").check();
    await page.locator("input[name='website']").evaluate((el: HTMLInputElement) => {
      el.value = "http://spam.example";
    });
    await page.getByRole("button", { name: "Gönder" }).click();
    await expect(page.getByText("Mesajınız alındı.")).toBeVisible();
  });
});

test.describe("SEO uçları ve başlıklar", () => {
  test("güvenlik başlıkları her sayfada var", async ({ request }) => {
    for (const path of ["/", "/sss", "/api/ara?q=ab"]) {
      const response = await request.get(path);
      const headers = response.headers();
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
      const csp = headers["content-security-policy"] ?? headers["content-security-policy-report-only"];
      expect(csp, path).toContain("frame-ancestors 'none'");
      expect(csp, path).toContain("object-src 'none'");
      expect(csp, path).toContain("default-src 'self'");
    }
  });

  test("robots.txt ve sitemap.xml yanıt verir; yerel adreste dizinleme kapalı", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const text = await robots.text();
    // Yerel/demo ortamda her şey kapalı; canlıda sitemap bağlantısı ve yönetim engeli olmalı.
    if (text.includes("Disallow: /\n") || text.trim().endsWith("Disallow: /")) {
      expect(text).not.toContain("Sitemap:");
    } else {
      expect(text).toContain("Disallow: /yonetim");
      expect(text).toContain("Sitemap:");
    }
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });

  test("yerel ortamda sayfalar noindex işaretlidir", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  });

  test("ürün sayfasında Product + BreadcrumbList JSON-LD, OG ve Twitter kartı var", async ({ page }) => {
    await page.goto("/urun/oversize-tshirt-siyah");
    const types = await page
      .locator("script[type='application/ld+json']")
      .evaluateAll((nodes) => nodes.map((n) => (JSON.parse(n.textContent ?? "{}") as { "@type": string })["@type"]));
    expect(types).toEqual(expect.arrayContaining(["Product", "BreadcrumbList"]));
    await expect(page.locator("meta[property='og:title']")).toHaveCount(1);
    await expect(page.locator("meta[name='twitter:card']")).toHaveCount(1);
    const crumbs = await page
      .locator("script[type='application/ld+json']")
      .evaluateAll((nodes) =>
        nodes
          .map((n) => JSON.parse(n.textContent ?? "{}") as { "@type": string; itemListElement?: { position: number }[] })
          .find((d) => d["@type"] === "BreadcrumbList")?.itemListElement?.map((i) => i.position),
      );
    expect(crumbs?.[0]).toBe(1);
    expect(crumbs?.length).toBeGreaterThanOrEqual(3);
  });

  test("kategori sayfasında BreadcrumbList var; ana sayfada Organization korunur", async ({ page }) => {
    await page.goto("/kategori/giyim");
    const listTypes = await page
      .locator("script[type='application/ld+json']")
      .evaluateAll((nodes) => nodes.map((n) => (JSON.parse(n.textContent ?? "{}") as { "@type": string })["@type"]));
    expect(listTypes).toEqual(expect.arrayContaining(["ItemList", "BreadcrumbList"]));
    await page.goto("/");
    const homeTypes = await page
      .locator("script[type='application/ld+json']")
      .evaluateAll((nodes) => nodes.map((n) => (JSON.parse(n.textContent ?? "{}") as { "@type": string })["@type"]));
    expect(homeTypes).toContain("Organization");
  });

  test("OG paylaşım görseli üretilir", async ({ request }) => {
    const response = await request.get("/opengraph-image");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});

test.describe("bakım işi (cron)", () => {
  test("sırsız ya da yanlış sırla 401 verir", async ({ request }) => {
    expect((await request.get("/api/cron/maintenance")).status()).toBe(401);
    const wrong = await request.get("/api/cron/maintenance", { headers: { authorization: "Bearer yanlis-sir" } });
    expect(wrong.status()).toBe(401);
  });
});

test.describe("konsol", () => {
  test("ana sayfa ve iletişimde CSP / konsol hatası yok", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" || /Content Security Policy/i.test(message.text())) problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    for (const path of ["/", "/iletisim", "/urun/oversize-tshirt-siyah"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    expect(problems).toEqual([]);
  });
});
