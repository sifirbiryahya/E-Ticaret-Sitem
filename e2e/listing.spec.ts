import { expect, test, type Page } from "@playwright/test";

const cards = (page: Page) => page.locator("main article");

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Giyim (sidebar)", () => {
  test("renders h1, sort menu, cards without horizontal overflow", async ({ page }) => {
    await page.goto("/kategori/giyim");
    await expect(page.getByRole("heading", { level: 1, name: "Giyim" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Sırala/ })).toBeVisible();
    await expect(cards(page).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("filter chip updates the URL, share-URL gives the same result, clear resets", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "masaüstü filtre sütunu; mobil alt sayfa ayrı test");
    await page.goto("/kategori/giyim");
    const before = await cards(page).count();

    const sizeS = page.getByRole("button", { name: /^S \(/ });
    await sizeS.click();
    await expect(page).toHaveURL(/beden=S(&|$)/);
    await expect(sizeS).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => cards(page).count()).toBeLessThan(before);
    const filtered = await cards(page).count();

    // Paylaşılan URL: temiz yükleme aynı sonucu ve seçili çipi verir.
    await page.goto(page.url());
    await expect(cards(page)).toHaveCount(filtered);
    await expect(page.getByRole("button", { name: /^S \(/ })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Filtreleri temizle" }).click();
    await expect(page).not.toHaveURL(/beden=/);
    await expect(cards(page)).toHaveCount(before);
  });

  test("mobile: Filtrele opens a bottom sheet and applies a filter", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "yalnız <1024");
    await page.goto("/kategori/giyim");
    await expect(page.getByRole("complementary", { name: "Filtreler" })).toBeHidden();
    await page.getByRole("button", { name: /^Filtrele/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filtrele" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: /^Siyah \(/ }).click();
    await expect(page).toHaveURL(/renk=siyah/);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });

  test("unknown color/size combination shows the empty state with a working clear link", async ({
    page,
  }) => {
    await page.goto("/kategori/giyim?beden=ZZZ");
    await expect(page.getByText("Bu filtrelerle ürün bulunamadı.")).toBeVisible();
    await page.getByRole("link", { name: "Filtreleri temizle" }).click();
    await expect(cards(page).first()).toBeVisible();
  });

  test("filtered URLs are noindex with a clean canonical", async ({ page }) => {
    await page.goto("/kategori/giyim?beden=S");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/kategori\/giyim$/);

    // Temiz URL: sayfa kendi `noindex,follow` işareti koymaz. Yerel/demo ortamda kök layout her sayfayı
    // `noindex,nofollow` işaretler (Faz 12); canlıda hiç robots meta olmaz.
    await page.goto("/kategori/giyim");
    const robots = page.locator('meta[name="robots"]');
    if ((await robots.count()) > 0) {
      await expect(robots).toHaveAttribute("content", /^noindex, nofollow$/);
    }
    // ItemList + BreadcrumbList
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2);
  });
});

test.describe("infinite scroll", () => {
  test("loads the next page once, without duplicate products, and keeps ?sayfa on back", async ({
    page,
  }) => {
    await page.goto("/kategori/giyim");
    await expect(cards(page)).toHaveCount(24);

    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/urunler")) requests.push(request.url());
    });

    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await expect.poll(() => cards(page).count()).toBeGreaterThan(24);
    await expect(page).toHaveURL(/sayfa=2/);

    const hrefs = await cards(page).locator("h3 a").evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(requests).toHaveLength(1);

    // Aynı URL'yi yeniden aç (geri tuşu eşdeğeri): sunucu 2 sayfayı birden basar.
    const total = hrefs.length;
    await page.goto(page.url());
    await expect(cards(page)).toHaveCount(total);
  });
});

test.describe("Takı (wide)", () => {
  test("no filter column, 4 columns fit at 1138 without overflow, sold-out card is marked", async ({
    page,
  }, testInfo) => {
    await page.goto("/kategori/taki");
    await expect(page.getByRole("heading", { level: 1, name: "Takı" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Filtreler" })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await expect(page.getByText("Tükendi").first()).toBeVisible();

    if (testInfo.project.name === "laptop") {
      const xs = await cards(page).evaluateAll((nodes) =>
        nodes.slice(0, 5).map((node) => Math.round(node.getBoundingClientRect().left)),
      );
      expect(new Set(xs).size).toBe(4); // ilk satırda 4 farklı sütun
      const right = await cards(page).nth(3).evaluate((node) => node.getBoundingClientRect().right);
      expect(right).toBeLessThanOrEqual(1138);
    }
    if (testInfo.project.name === "mobile") {
      const xs = await cards(page).evaluateAll((nodes) =>
        nodes.slice(0, 3).map((node) => Math.round(node.getBoundingClientRect().left)),
      );
      expect(new Set(xs).size).toBe(2); // mobil: 2 sütun
    }
  });
});

test.describe("search", () => {
  test("panel: folds Turkish characters, Esc closes and returns focus", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Ara", exact: true });
    await trigger.click();
    const panel = page.getByRole("dialog", { name: "Ürün ara" });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("searchbox", { name: "Ara" })).toBeFocused();

    await panel.getByRole("searchbox", { name: "Ara" }).fill("ısı");
    await expect(panel.getByRole("link", { name: /Bisiklet Yaka/ })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Tüm sonuçlar" })).toHaveAttribute(
      "href",
      /\/ara\?q=/,
    );

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page.getByRole("button", { name: "Ara", exact: true })).toBeFocused();
  });

  test("panel: unknown query shows the empty message", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ara", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Ürün ara" });
    await panel.getByRole("searchbox", { name: "Ara" }).fill("zzqqxx");
    await expect(panel.getByText("için sonuç bulunamadı.")).toBeVisible();
    await expect(panel.getByRole("button", { name: "tshirt", exact: true })).toBeVisible();
  });

  test("Enter goes to /ara and results are noindex", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ara", exact: true }).click();
    await page.getByRole("searchbox", { name: "Ara" }).fill("isi");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/ara\?q=isi/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("isi");
    await expect(cards(page).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("/ara?q=isi and /ara?q=ısı return the same products", async ({ page }) => {
    await page.goto("/ara?q=isi");
    const a = await cards(page).locator("h3 a").allTextContents();
    await page.goto("/ara?q=" + encodeURIComponent("ısı"));
    const b = await cards(page).locator("h3 a").allTextContents();
    expect(a.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
  });
});

test.describe("routes", () => {
  test("unknown category is 404; /koleksiyon goes to the home collection tiles", async ({ page }) => {
    const response = await page.goto("/kategori/yok-boyle-bir-sey");
    expect(response?.status()).toBe(404);

    await page.goto("/koleksiyon");
    await expect(page).toHaveURL(/\/#koleksiyonlar$/);
  });
});
