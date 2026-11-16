import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Seed: bu ürünün 10 bedeni var (4XL tükenmiş), çapraz satış (Spor Çorap) ve renk kardeşi (Beyaz) içerir.
const SLUG = "oversize-tshirt-siyah";
const URL = `/urun/${SLUG}`;

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Hesaplanmış renk ("rgb(r, g, b)" ya da "color(srgb r g b)") ≈ beklenen, kanal başına ±tol. */
function expectRgb(actual: string, expected: [number, number, number], tol: number) {
  const nums = actual.match(/\d*\.?\d+/g)?.map(Number) ?? [];
  const channels = actual.startsWith("color(srgb") ? nums.slice(0, 3).map((n) => Math.round(n * 255)) : nums.slice(0, 3);
  channels.forEach((value, i) => expect(Math.abs(value - expected[i])).toBeLessThanOrEqual(tol));
  expect(channels).toHaveLength(3);
}

const addButton = (page: Page) => page.getByRole("button", { name: "Sepete ekle" }).first();
const buyButton = (page: Page) => page.getByRole("button", { name: "Hemen al" }).first();

test.beforeEach(async ({ page }) => {
  // Sepet localStorage'da kalıcı; testler birbirinden bağımsız olsun.
  await page.addInitScript(() => window.localStorage.removeItem("cart-v1"));
});

test.describe("PDP", () => {
  test("renders product info, SEO tags and no horizontal overflow", async ({ page }) => {
    await page.goto(URL);
    await expect(page.getByRole("heading", { level: 1, name: "Oversize Tshirt Siyah" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Yorumlar" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Seçenekler" })).toBeVisible();

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toMatch(/\/urun\/oversize-tshirt-siyah$/);

    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(jsonLd ?? "{}");
    expect(data["@type"]).toBe("Product");
    expect(data.offers.priceCurrency).toBe("TRY");
    expect(data.offers.price).toMatch(/^\d+\.\d{2}$/);

    await expectNoHorizontalOverflow(page);
  });

  test("applies the product accent to the two buttons", async ({ page }) => {
    await page.goto(URL);
    const [dark, accent] = await Promise.all([
      addButton(page).evaluate((el) => getComputedStyle(el).backgroundColor),
      buyButton(page).evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    // Spartan koleksiyonu: #842215 (HEMEN AL) / #47160f (SEPETE EKLE) — DESIGN-SYSTEM §1.
    expectRgb(accent, [132, 34, 21], 0);
    // SEPETE EKLE = accent'in siyahla %43 karışımı; ref #47160f ile ±8 birim içinde (P2).
    expectRgb(dark, [71, 22, 15], 8);
  });

  test("Kheshig theme: both buttons follow the turquoise accent (not Spartan red)", async ({ page }) => {
    await page.goto("/urun/oversize-tshirt-beyaz");
    const [dark, accent] = await Promise.all([
      addButton(page).evaluate((el) => getComputedStyle(el).backgroundColor),
      buyButton(page).evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    // HEMEN AL #46afa1 · SEPETE EKLE ref #2b675f (formül ±8 birim içinde).
    expectRgb(accent, [70, 175, 161], 0);
    expectRgb(dark, [43, 103, 95], 8);
  });

  test("discounted product shows 'Avantajlı Toplam' with the product discount even without upsell", async ({ page }) => {
    // Seed: %12 indirimli, çapraz satışsız ürün.
    await page.goto("/urun/slim-fit-tshirt-lacivert");
    await expect(page.getByText("Avantajlı Toplam", { exact: true })).toBeVisible();
    await expect(page.getByText("%12").first()).toBeVisible();
  });

  test("reviews are paginated 5 per page", async ({ page }) => {
    await page.goto(URL);
    const reviews = page.getByRole("region", { name: "Yorumlar" });
    await expect(reviews.getByRole("article")).toHaveCount(5);
    await reviews.getByRole("link", { name: "Sayfa 2" }).click();
    await expect(page).toHaveURL(/yorum=2/);
    await expect(page.getByRole("region", { name: "Yorumlar" }).getByRole("article")).toHaveCount(2);
  });

  test("add without a size shows 'Beden seçin' and does not open the cart", async ({ page }) => {
    await page.goto(URL);
    await addButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Beden seçin" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: /Sepetim/ })).toBeHidden();
  });

  test("sold-out size cannot be selected", async ({ page }) => {
    await page.goto(URL);
    const soldOut = page.getByRole("radio", { name: /tükendi/ }).first();
    await expect(soldOut).toBeDisabled();
    await expect(soldOut).toHaveAttribute("aria-checked", "false");
  });

  test("selecting a size and adding opens the cart drawer and updates the badge", async ({ page }) => {
    await page.goto(URL);
    await page.getByRole("radio", { name: "M", exact: true }).click();
    await addButton(page).click();
    await expect(page.getByRole("dialog", { name: /Sepetim \( 1 \)/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sepet 1", exact: true })).toBeAttached();
  });

  test("upsell switch switches the total to 'Avantajlı Toplam' and requires its size", async ({ page }) => {
    await page.goto(URL);
    await expect(page.getByText("Toplam", { exact: true })).toBeVisible();

    await page.locator("label").filter({ has: page.getByRole("switch") }).click();
    await expect(page.getByRole("switch")).toBeChecked();
    await expect(page.getByText("Avantajlı Toplam", { exact: true })).toBeVisible();
    await expect(page.getByText("İncelediğiniz ürün ile birlikte bu ürün eklenecektir!")).toBeVisible();

    // Ana beden seçili ama upsell bedeni yok → eklenmez.
    await page.getByRole("radio", { name: "M", exact: true }).click();
    await addButton(page).click();
    await expect(page.getByRole("dialog", { name: /Sepetim/ })).toBeHidden();

    await page.getByRole("combobox").selectOption({ index: 1 });
    await addButton(page).click();
    await expect(page.getByRole("dialog", { name: /Sepetim \( 2 \)/ })).toBeVisible();
  });

  test("HEMEN AL adds the item and goes to /odeme", async ({ page }) => {
    await page.goto(URL);
    await page.getByRole("radio", { name: "M", exact: true }).click();
    await buyButton(page).click();
    await expect(page).toHaveURL(/\/odeme$/);
    // Ödeme sayfası artık gerçek (404 değil): adres adımı açık, sepetteki ürün özette.
    await expect(page.getByRole("heading", { level: 2, name: "Adres" })).toBeVisible();
    await expect(page.getByText("Oversize Tshirt Siyah").first()).toBeAttached();
  });

  test("gallery: arrows and keyboard change the active image", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "masaüstü oklar/küçük resimler; mobil kaydırma ayrı");
    await page.goto(URL);
    const thumbs = page.getByRole("group", { name: "Küçük resimler" }).getByRole("button", { name: /^Görsel \d/ });
    await expect(thumbs.nth(0)).toHaveAttribute("aria-current", "true");

    await page.getByRole("button", { name: "Sonraki görsel" }).click();
    await expect(thumbs.nth(1)).toHaveAttribute("aria-current", "true");

    await page.getByRole("group", { name: /görselleri$/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(thumbs.nth(2)).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-current", "true");
  });

  test("gallery: click opens the lightbox and Esc closes it", async ({ page }) => {
    await page.goto(URL);
    await page.getByRole("button", { name: /görselini büyüt/ }).first().click();
    const dialog = page.getByRole("dialog", { name: /görselleri$/ });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("mobile: sticky add bar appears when the main buttons are out of view", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "yalnız <1024");
    await page.goto(URL);
    await page.getByRole("heading", { level: 2, name: "Yorumlar" }).scrollIntoViewIfNeeded();
    await expect(page.locator("div.fixed").getByRole("button", { name: "Sepete ekle" })).toBeVisible();
  });

  test("colour sibling links to the other product", async ({ page }) => {
    await page.goto(URL);
    await page.getByRole("link", { name: "Renk: Beyaz" }).click();
    await expect(page).toHaveURL(/\/urun\/oversize-tshirt-beyaz$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Beyaz");
  });

  test("review pages beyond the first are noindex", async ({ page }) => {
    await page.goto(`${URL}?yorum=2`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("draft and unknown slugs return 404", async ({ page }) => {
    for (const slug of ["gunluk-planlayici", "boyle-bir-urun-yok"]) {
      const response = await page.goto(`/urun/${slug}`);
      expect(response?.status()).toBe(404);
    }
  });

  test("has no serious or critical axe violations", async ({ page }) => {
    await page.goto(URL);
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
