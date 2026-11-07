import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Seed: bu ürünün 10 bedeni var (4XL tükenmiş), çapraz satış (Spor Çorap, %30) içerir.
const URL = "/urun/oversize-tshirt-siyah";
const STORAGE_KEY = "cart-v1";

const addButton = (page: Page) => page.getByRole("button", { name: "Sepete ekle" }).first();

/** "₺ 1,249.00" → kuruş. Birden çok tutar varsa (üstü çizili + güncel) SONUNCUSU güncel fiyattır. */
function toMinor(text: string): number {
  const matches = [...text.matchAll(/([\d,]+)\.(\d{2})/g)];
  const match = matches.at(-1);
  if (!match) throw new Error(`Tutar bulunamadı: ${text}`);
  return Number(match[1].replace(/,/g, "")) * 100 + Number(match[2]);
}

async function addTshirt(page: Page, options: { upsell?: boolean } = {}) {
  await page.goto(URL);
  await page.getByRole("radio", { name: "M", exact: true }).click();
  if (options.upsell) {
    await page.locator("label").filter({ has: page.getByRole("switch") }).click();
    await page.getByRole("combobox").selectOption({ index: 1 });
  }
  await addButton(page).click();
}

test.beforeEach(async ({ page }) => {
  // İlk gezinmede temiz sepet; sonraki yenilemelerde (reload) sepet korunmalı → yalnız bir kez sil.
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem("e2e-cart-reset")) {
      window.sessionStorage.setItem("e2e-cart-reset", "1");
      window.localStorage.removeItem("cart-v1");
    }
  });
});

test.describe("cart drawer", () => {
  test("adding opens the drawer with the line, changes quantity and survives a reload", async ({ page }) => {
    await addTshirt(page);
    const drawer = page.getByRole("dialog", { name: /Sepetim \( 1 \)/ });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Oversize Tshirt Siyah" })).toBeVisible();
    await expect(drawer.getByText(/Fiyat:/)).toBeVisible();
    await expect(drawer.getByText(/Beden:/)).toContainText("M");
    await expect(page.getByRole("status").filter({ hasText: "Sepete eklendi" })).toBeAttached();

    // Başlıktaki adet değişince erişilebilir ad da değişir → ada bağlı olmayan kapsayıcı.
    const dialog = page.getByRole("dialog", { name: /Sepetim/ });
    await dialog.getByRole("button", { name: "Adedi artır" }).click();
    await expect(page.getByRole("dialog", { name: /Sepetim \( 2 \)/ })).toBeVisible();
    await dialog.getByRole("button", { name: "Adedi azalt" }).click();
    await expect(page.getByRole("dialog", { name: /Sepetim \( 1 \)/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Adedi azalt" })).toBeDisabled();

    await dialog.getByRole("button", { name: "Adedi artır" }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(page.getByRole("button", { name: "Sepet 2", exact: true })).toBeAttached();
  });

  test("footer bars lead to checkout and the cart page; Esc returns focus to the cart button", async ({ page }) => {
    await addTshirt(page);
    const drawer = page.getByRole("dialog", { name: /Sepetim/ });
    await expect(drawer.getByRole("link", { name: "Ödeme adımına git" })).toHaveAttribute("href", "/odeme");
    await expect(drawer.getByText("Toplam", { exact: true })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    // Odak, çekmeceyi açan öğeye döner (burada header sepet düğmesi).
    const cartButton = page.getByRole("button", { name: /^Sepet \d+$/ });
    await cartButton.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(cartButton).toBeFocused();

    await cartButton.click();
    await drawer.getByRole("link", { name: "Sepete git" }).click();
    await expect(page).toHaveURL(/\/sepet$/);
    await expect(drawer).toBeHidden();
  });

  test("remove empties the drawer", async ({ page }) => {
    await addTshirt(page);
    const drawer = page.getByRole("dialog", { name: /Sepetim/ });
    await drawer.getByRole("button", { name: /sepetten çıkar/ }).click();
    await expect(drawer.getByText("Sepetiniz boş")).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Alışverişe başla" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sepet 0", exact: true })).toBeAttached();
  });

  test("'Düzenle' changes the size", async ({ page }) => {
    await addTshirt(page);
    const drawer = page.getByRole("dialog", { name: /Sepetim/ });
    await drawer.getByRole("button", { name: "Düzenle" }).click();
    await drawer.getByRole("combobox").selectOption({ label: "L" });
    await expect(drawer.getByText(/Beden:/)).toContainText("L");
  });
});

test.describe("cart page", () => {
  test("empty cart shows the empty state", async ({ page }) => {
    await page.goto("/sepet");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sepetim ( 0 )");
    await expect(page.getByText("Sepetiniz boş")).toBeVisible();
    await expect(page.getByRole("link", { name: "Alışverişe başla" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("shows lines and the order summary, then removing the last line empties it", async ({ page }) => {
    await addTshirt(page);
    await page.keyboard.press("Escape");
    await page.goto("/sepet");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sepetim ( 1 )");
    await expect(page.getByRole("heading", { level: 3, name: "Oversize Tshirt Siyah" })).toBeVisible();
    const summary = page.getByRole("region", { name: "Sipariş Özeti" });
    await expect(summary.getByText("Kargo sonraki adımda hesaplanacaktır.")).toBeVisible();
    await expect(summary.getByText("256 Bit SSL ile güvende alışveriş")).toBeVisible();
    await expect(summary.getByRole("link", { name: "Alışverişi tamamla" })).toHaveAttribute("href", "/odeme");

    await page.getByRole("button", { name: /sepetten çıkar/ }).click();
    await expect(page.getByText("Sepetiniz boş")).toBeVisible();
  });

  test("cross-tab: a change in another tab updates this tab's badge", async ({ page, context }) => {
    await addTshirt(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Sepet 1", exact: true })).toBeAttached();

    const other = await context.newPage();
    await other.goto("/sepet");
    await other.getByRole("button", { name: /sepetten çıkar/ }).click();
    await expect(other.getByText("Sepetiniz boş")).toBeVisible();

    await expect(page.getByRole("button", { name: "Sepet 0", exact: true })).toBeAttached();
  });

  test("tampering with localStorage prices/quantities has no effect: the server decides", async ({ page }) => {
    await addTshirt(page);
    await page.keyboard.press("Escape");
    await page.goto("/sepet");
    const row = page.getByRole("listitem").filter({ hasText: "Oversize Tshirt Siyah" });
    const honestUnit = toMinor(await row.getByText(/Fiyat:/).innerText());
    expect(honestUnit).toBeGreaterThan(100);

    // Elle: adet 999, fiyat 1 kuruş, sahte alanlar.
    await page.evaluate((key) => {
      const raw = JSON.parse(window.localStorage.getItem(key) ?? "{}");
      raw.state.lines = raw.state.lines.map((line: Record<string, unknown>) => ({
        ...line,
        qty: 999,
        priceMinor: 1,
        unitPriceMinor: 1,
        seenPriceMinor: 1,
      }));
      window.localStorage.setItem(key, JSON.stringify(raw));
    }, STORAGE_KEY);
    await page.reload();

    const tampered = page.getByRole("listitem").filter({ hasText: "Oversize Tshirt Siyah" });
    await expect(tampered.getByText(/Fiyat:/)).toBeVisible();
    const unit = toMinor(await tampered.getByText(/Fiyat:/).innerText());
    expect(unit).toBe(honestUnit);

    const qty = Number(await tampered.getByRole("group", { name: /adedi/ }).locator("span[aria-live]").innerText());
    expect(qty).toBeGreaterThanOrEqual(1);
    expect(qty).toBeLessThanOrEqual(10);

    const summary = page.getByRole("region", { name: "Sipariş Özeti" });
    await expect(summary.getByText(/Ara Toplam/).locator("xpath=following-sibling::dd")).toHaveText(
      new RegExp(`₺\\s?${((unit * qty) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 }).replace(".", "\\.")}`),
    );
  });

  test("upsell is bound to the main product: removing the main line removes it too", async ({ page }) => {
    await addTshirt(page, { upsell: true });
    await expect(page.getByRole("dialog", { name: /Sepetim \( 2 \)/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/sepet");

    await expect(page.getByRole("button", { name: /sepetten çıkar/ })).toHaveCount(2);
    await expect(page.getByText(/Birlikte Al %\d+/)).toBeVisible();

    await page.getByRole("button", { name: "Oversize Tshirt Siyah ürününü sepetten çıkar" }).click();
    await expect(page.getByText("Sepetiniz boş")).toBeVisible();
  });

  test("has no serious or critical axe violations (with items)", async ({ page }) => {
    await addTshirt(page);
    await page.keyboard.press("Escape");
    await page.goto("/sepet");
    await expect(page.getByRole("heading", { level: 3, name: "Oversize Tshirt Siyah" })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

test("POST /api/cart/price validates input and ignores client prices", async ({ request }) => {
  const bad = await request.post("/api/cart/price", { data: { lines: [{ variantId: "x", qty: 0 }] } });
  expect(bad.status()).toBe(400);

  const notJson = await request.post("/api/cart/price", { data: "hello", headers: { "Content-Type": "text/plain" } });
  expect(notJson.status()).toBe(400);

  const unknown = await request.post("/api/cart/price", {
    data: { lines: [{ variantId: "yok-boyle-bir-varyant", qty: 1, priceMinor: 1 }] },
  });
  expect(unknown.status()).toBe(200);
  const body = await unknown.json();
  expect(body.lines).toEqual([]);
  expect(body.unavailable).toEqual([{ variantId: "yok-boyle-bir-varyant", upsellOf: null }]);
  expect(unknown.headers()["cache-control"]).toContain("no-store");
});
