import "dotenv/config";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { Client } from "pg";

/**
 * Ödeme akışı (Faz 10 UI). Sunucu `E2E_TEST_MODE=1` ile başlatılmalıdır: sahte ödeme sağlayıcısı ve
 * `/api/dev/last-mail` yalnız o kipte açılır (`next start -p 3001` + `E2E_BASE_URL=http://localhost:3001`).
 *
 * Temizlik: her çalışma/proje kendine ait `TAG` ile e-posta üretir (`co-<tag>-<n>@e2e.invalid`). `afterAll`:
 * ödenen test siparişlerinin adetleri stoğa geri eklenir, sonra ödeme + sipariş + kullanıcı + test kuponu silinir.
 */

const PRODUCT_URL = "/urun/oversize-tshirt-siyah";
const PASSWORD = "Sifre1234x";
const TAG = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const EMAIL_LIKE = `co-${TAG}-%@e2e.invalid`;
const COUPON_CODE = `E2E${TAG}`.toUpperCase();

let counter = 0;
function uniqueEmail(): string {
  counter += 1;
  return `co-${TAG}-${counter}@e2e.invalid`;
}

function randomIp(): string {
  const n = () => 1 + Math.floor(Math.random() * 253);
  return `10.${n()}.${n()}.${n()}`;
}

/** "₺ 1,249.00" → kuruş (birden çok tutar varsa SONUNCUSU). */
function toMinor(text: string): number {
  const match = [...text.matchAll(/([\d,]+)\.(\d{2})/g)].at(-1);
  if (!match) throw new Error(`Tutar bulunamadı: ${text}`);
  return Number(match[1].replace(/,/g, "")) * 100 + Number(match[2]);
}

async function withDb<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    return await run(db);
  } finally {
    await db.end();
  }
}

test.beforeAll(async () => {
  await withDb((db) =>
    db.query(
      `INSERT INTO "DiscountCode" (id, code, type, value, "minSubtotalMinor", "usedCount", "isActive")
       VALUES ($1, $2, 'PERCENT', 10, 0, 0, true) ON CONFLICT (code) DO NOTHING`,
      [`e2e${TAG}`, COUPON_CODE],
    ),
  );
});

test.afterAll(async () => {
  await withDb(async (db) => {
    // Ödenmiş test siparişlerinin stok düşümünü geri al, sonra her şeyi sil.
    await db.query(
      `UPDATE "Variant" v SET stock = v.stock + s.qty
         FROM (SELECT oi."variantId" AS id, SUM(oi.qty)::int AS qty
                 FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId"
                WHERE o.email LIKE $1 AND o.status IN ('PAID','PREPARING','SHIPPED','DELIVERED')
                GROUP BY oi."variantId") s
        WHERE v.id = s.id`,
      [EMAIL_LIKE],
    );
    await db.query(`DELETE FROM "Payment" WHERE "orderId" IN (SELECT id FROM "Order" WHERE email LIKE $1)`, [EMAIL_LIKE]);
    await db.query(`DELETE FROM "Order" WHERE email LIKE $1`, [EMAIL_LIKE]);
    await db.query(`DELETE FROM "DiscountCode" WHERE code = $1`, [COUPON_CODE]);
    await db.query(`DELETE FROM "User" WHERE email LIKE $1`, [EMAIL_LIKE]);
  });
});

test.beforeEach(async ({ page }) => {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
  // İlk gezinmede temiz sepet; yenilemelerde korunur.
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem("e2e-cart-reset")) {
      window.sessionStorage.setItem("e2e-cart-reset", "1");
      window.localStorage.removeItem("cart-v1");
    }
  });
});

async function addTshirt(page: Page) {
  await page.goto(PRODUCT_URL);
  await page.getByRole("radio", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Sepete ekle" }).first().click();
  await expect(page.getByRole("dialog", { name: /Sepetim \( 1 \)/ })).toBeVisible();
}

async function openCheckout(page: Page) {
  await addTshirt(page);
  await page.goto("/odeme");
  await expect(page.getByRole("heading", { level: 2, name: "Adres" })).toBeVisible();
}

/** Mobilde özet kapalı çubuk; açar ve özet bölgesini döndürür. */
/** Ara Toplam sunucu fiyatı gelene dek "…" gösterir; tutar çıkınca kuruş döner. */
async function subtotalOf(panel: Locator): Promise<number> {
  const value = panel.getByText("Ara Toplam").locator("xpath=following-sibling::dd");
  await expect(value).toContainText(/[0-9]/);
  return toMinor(await value.innerText());
}

async function summary(page: Page) {
  const toggle = page.getByRole("button", { name: /Sipariş özetini göster/ });
  if (await toggle.isVisible()) await toggle.click();
  const region = page.getByRole("region", { name: "Sipariş özeti" });
  await expect(region).toBeVisible();
  return region;
}

const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const province = (page: Page) => page.getByRole("combobox", { name: "İl", exact: true });
const district = (page: Page) => page.getByRole("combobox", { name: "İlçe", exact: true });

type AddressOptions = { email?: string | null; surname?: string };

async function fillNewAddress(page: Page, { email, surname = "Yılmaz" }: AddressOptions = {}) {
  if (email) await box(page, "E-posta").fill(email);
  await box(page, "Ad").fill("Ayşe");
  await box(page, "Soyad").fill(surname);
  await box(page, "Adres").fill("Atatürk Cad. No:1 D:2");
  await box(page, "Posta Kodu").fill("34710");
  await province(page).selectOption("İstanbul");
  await district(page).selectOption("Kadıköy");
  await box(page, "Telefon").fill("532 123 45 67");
}

async function toPaymentStep(page: Page, options: AddressOptions = { email: uniqueEmail() }) {
  await fillNewAddress(page, options);
  await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
  await expect(page.locator("#adim-2")).toBeFocused();
  await page.getByRole("button", { name: "Ödemeye Devam Et" }).click();
  await expect(page.locator("#adim-3")).toBeFocused();
}

async function acceptBoth(page: Page) {
  await page.getByRole("checkbox", { name: /Ön Bilgilendirme Formu/ }).check();
  await page.getByRole("checkbox", { name: /Mesafeli Satış Sözleşmesi/ }).check();
}

/** Ödeme oturumu server action isteklerini (POST /odeme + `next-action`) sayar. */
function trackActionRequests(page: Page): { bodies: string[] } {
  const bodies: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/odeme" && request.headers()["next-action"]) {
      bodies.push(request.postData() ?? "");
    }
  });
  return { bodies };
}

async function cartLines(page: Page): Promise<unknown[]> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem("cart-v1");
    return raw ? (JSON.parse(raw).state.lines as unknown[]) : [];
  });
}

test.describe("sayfa çerçevesi", () => {
  test("empty cart goes back to the cart page", async ({ page }) => {
    await page.goto("/odeme");
    await expect(page).toHaveURL(/\/sepet$/);
  });

  test("light theme, no site header / footer, only the logo link", async ({ page }) => {
    await openCheckout(page);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Koleksiyonlar" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Anasayfa/ })).toHaveCount(1);
    const background = await page.locator("[data-surface=\"light\"]").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(background).toBe("rgb(255, 255, 255)");
    await expect(page.locator("meta[name=\"robots\"]")).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("heading", { level: 1, name: "Ödeme" })).toBeAttached();
  });

  test("summary: wide/laptop show the panel on the right, mobile folds it behind a toggle", async ({ page }, testInfo) => {
    await openCheckout(page);
    const panel = page.getByRole("region", { name: "Sipariş özeti" });
    if (testInfo.project.name === "mobile") {
      await expect(panel).toBeHidden();
      await expect(page.getByRole("button", { name: /Sipariş özetini göster/ })).toHaveAttribute("aria-expanded", "false");
      await summary(page);
    } else {
      await expect(panel).toBeVisible();
      await expect(page.getByRole("button", { name: /Sipariş özetini/ })).toBeHidden();
      const [left, right] = await Promise.all([
        page.getByRole("heading", { level: 2, name: "Adres" }).boundingBox(),
        panel.boundingBox(),
      ]);
      expect(right!.x).toBeGreaterThan(left!.x + left!.width);
    }
    await expect(panel.getByText("Oversize Tshirt Siyah")).toBeVisible();
    await expect(panel.getByText("Sonraki adımda")).toBeVisible();
    await expect(page.getByRole("link", { name: "Mesafeli Satış Sözleşmesi" }).first()).toHaveAttribute(
      "href",
      "/mesafeli-satis-sozlesmesi",
    );
  });
});

test.describe("adres adımı", () => {
  test("empty submit shows field errors and keeps the step", async ({ page }) => {
    await openCheckout(page);
    await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
    for (const message of ["E-posta adresi gerekli", "Ad gerekli", "Soyad gerekli", "Adres gerekli", "Telefon gerekli"]) {
      await expect(page.getByRole("alert").filter({ hasText: message }).first()).toBeVisible();
    }
    await expect(page.getByRole("alert").filter({ hasText: "Posta kodu 5 haneli olmalı" })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "İl gerekli" })).toBeVisible();
    await expect(page.locator("#adim-2")).not.toBeFocused();
    // İlk hatalı alana odaklanır.
    await expect(box(page, "E-posta")).toBeFocused();
  });

  test("district list follows the province and is disabled until one is chosen", async ({ page }) => {
    await openCheckout(page);
    const districtBox = district(page);
    await expect(districtBox).toBeDisabled();
    await province(page).selectOption("Ankara");
    await expect(districtBox).toBeEnabled();
    await expect(districtBox.locator("option", { hasText: "Çankaya" })).toHaveCount(1);
    await expect(districtBox.locator("option", { hasText: "Kadıköy" })).toHaveCount(0);
    await districtBox.selectOption("Çankaya");
    // İl değişince ilçe sıfırlanır.
    await province(page).selectOption("İstanbul");
    await expect(districtBox).toHaveValue("");
  });

  test("phone field takes national digits only and rejects short numbers", async ({ page }) => {
    await openCheckout(page);
    const phone = box(page, "Telefon");
    await phone.fill("+90 (532) 123-45-67 99");
    await expect(phone).toHaveValue("5321234567");
    await phone.fill("123");
    await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Geçerli bir telefon numarası" })).toBeVisible();
  });
});

test.describe("kupon", () => {
  test("a valid code lowers the total, an unknown one shows an inline error, remove restores", async ({ page }) => {
    await openCheckout(page);
    const panel = await summary(page);
    const before = await subtotalOf(panel);

    await page.getByLabel("İndirim kodu ekle").fill("YOKBOYLEKOD");
    await page.getByRole("button", { name: "Uygula" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /geçersiz|bulunamadı|Geçersiz/i }).first()).toBeVisible();

    await page.getByLabel("İndirim kodu ekle").fill(COUPON_CODE.toLowerCase());
    await page.getByRole("button", { name: "Uygula" }).click();
    await expect(page.getByText(`${COUPON_CODE} uygulandı`)).toBeVisible();
    const discount = toMinor(await panel.getByText(/^İndirim/).locator("xpath=following-sibling::dd").innerText());
    expect(discount).toBe(Math.floor(before / 10));

    await page.getByRole("button", { name: /Kaldır/ }).click();
    await expect(page.getByLabel("İndirim kodu ekle")).toBeVisible();
    // İndirim 0 iken satır gizlenir.
    await expect(panel.getByText(/^İndirim/)).toHaveCount(0);
  });
});

test.describe("kargo ve onay kapısı", () => {
  test("standard shipping card shows the fee, the total includes it, and edit returns to step 1", async ({ page }) => {
    await openCheckout(page);
    await fillNewAddress(page, { email: uniqueEmail() });
    await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
    await expect(page.locator("#adim-2")).toBeFocused();

    const card = page.getByRole("radio", { name: /Standart Kargo/ });
    await expect(card).toBeChecked();
    const panel = await summary(page);
    const subtotal = await subtotalOf(panel);
    await page.getByRole("button", { name: "Ödemeye Devam Et" }).click();
    await expect(page.locator("#adim-3")).toBeFocused();

    const shippingText = await panel.getByText("Kargo", { exact: true }).locator("xpath=following-sibling::dd").innerText();
    const shipping = shippingText === "Ücretsiz" ? 0 : toMinor(shippingText);
    const total = toMinor(await panel.getByText("Toplam", { exact: true }).locator("xpath=following-sibling::dd").innerText());
    expect(total).toBe(subtotal + shipping);
    if (subtotal <= 150000) expect(shipping).toBe(4990);

    // Tamamlanan adımlar özet + "Düzenle" gösterir.
    await expect(page.getByText("34710 Kadıköy / İstanbul")).toBeVisible();
    await page.getByRole("button", { name: "Düzenle: Adres" }).click();
    await expect(page.locator("#adim-1")).toBeFocused();
    await expect(box(page, "Ad")).toHaveValue("Ayşe");
  });

  test("payment does not start until BOTH agreements are accepted", async ({ page }) => {
    const tracker = trackActionRequests(page);
    await openCheckout(page);
    await toPaymentStep(page);

    const start = page.getByRole("button", { name: "Ödemeye geç" });
    await expect(start).toBeDisabled();
    await page.getByRole("checkbox", { name: /Ön Bilgilendirme Formu/ }).check();
    await expect(start).toBeDisabled();
    await start.click({ force: true });
    await page.waitForTimeout(400);
    expect(tracker.bodies).toHaveLength(0);
    await expect(page.getByTestId("odeme-formu")).toHaveCount(0);

    await page.getByRole("checkbox", { name: /Mesafeli Satış Sözleşmesi/ }).check();
    await expect(start).toBeEnabled();
    // Yasal bağlantılar yeni sekmede, doğru adreste.
    await expect(page.getByRole("link", { name: "Ön Bilgilendirme Formu" }).last()).toHaveAttribute("href", "/on-bilgilendirme-formu");
  });
});

test.describe("sahte ödeme ve sonuç sayfaları", () => {
  test("happy path: pay → thank-you (cart cleared, summary, e-mail note) → only the owner can open it", async ({
    page,
    browser,
  }: {
    page: Page;
    browser: Browser;
  }) => {
    const email = uniqueEmail();
    await openCheckout(page);
    await toPaymentStep(page, { email });
    await acceptBoth(page);
    await page.getByRole("button", { name: "Ödemeye geç" }).click();

    const form = page.getByTestId("odeme-formu");
    await expect(form).toBeVisible();
    // Onaylar ödeme formu açılınca kilitlenir.
    await expect(page.getByRole("checkbox", { name: /Mesafeli Satış Sözleşmesi/ })).toBeDisabled();
    await form.getByRole("button", { name: /Ödemeyi tamamla \(TEST\)/ }).click();

    await expect(page).toHaveURL(/\/siparis\/TR-\d+\/tesekkurler$/);
    await expect(page.getByRole("heading", { level: 1, name: "Siparişiniz alındı" })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    const orderNumber = page.url().match(/\/siparis\/(TR-\d+)\//)?.[1];
    expect(orderNumber).toBeTruthy();
    await expect(page.getByText(orderNumber!, { exact: true })).toBeVisible();
    await expect(page.getByText("34710 Kadıköy / İstanbul")).toBeVisible();

    const panel = await summary(page);
    await expect(panel.getByText("Oversize Tshirt Siyah")).toBeVisible();
    await expect(panel.getByText("Toplam", { exact: true })).toBeVisible();

    // Doğrulanmış ödemeden sonra sepet boşalır.
    await expect.poll(async () => (await cartLines(page)).length).toBe(0);

    // Yenileme (çerez) çalışır.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Siparişiniz alındı" })).toBeVisible();
    expect((await cartLines(page)).length).toBe(0);

    // Çerezi olmayan başka tarayıcı: aynı numara 404.
    const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
    const stranger = await other.newPage();
    const response = await stranger.goto(`/siparis/${orderNumber}/tesekkurler`);
    expect(response?.status()).toBe(404);
    await other.close();
  });

  test("failed payment (surname ODEMEHATA) → /odeme/hata, cart is kept, Tekrar Dene returns to checkout", async ({ page }) => {
    await openCheckout(page);
    await toPaymentStep(page, { email: uniqueEmail(), surname: "ODEMEHATA" });
    await acceptBoth(page);
    await page.getByRole("button", { name: "Ödemeye geç" }).click();
    await page.getByTestId("odeme-formu").getByRole("button", { name: /Ödemeyi tamamla \(TEST\)/ }).click();

    await expect(page).toHaveURL(/\/odeme\/hata\?.*neden=odeme/);
    await expect(page.getByRole("heading", { level: 1, name: "Ödeme tamamlanamadı" })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Ödemeniz tamamlanamadı" })).toBeVisible();
    expect((await cartLines(page)).length).toBe(1);

    const retry = page.getByRole("link", { name: "Tekrar Dene" });
    await expect(retry).toHaveAttribute("href", "/odeme");
    await retry.click();
    await expect(page.getByRole("heading", { level: 2, name: "Adres" })).toBeVisible();
  });

  test("unknown / malformed order numbers are 404 and the error page only renders allow-listed text", async ({ page }) => {
    expect((await page.goto("/siparis/TR-1/tesekkurler"))?.status()).toBe(404);
    expect((await page.goto("/siparis/TR-999999999/tesekkurler"))?.status()).toBe(404);
    expect((await page.goto("/siparis/bozuk%20no/tesekkurler"))?.status()).toBe(404);

    const response = await page.goto("/odeme/hata?neden=constructor&iade=__proto__&no=%3Cscript%3Ealert(1)%3C/script%3E");
    expect(response?.status()).toBe(200);
    await expect(page.locator("main [role=alert]")).toContainText("beklenmeyen bir hata");
    await expect(page.getByText("<script>")).toHaveCount(0);
    await expect(page.getByText(/Sipariş no:/)).toHaveCount(0);

    await page.goto("/odeme/hata?no=TR-100001&neden=stok&iade=ok");
    await expect(page.locator("main [role=alert]")).toContainText("Çekilen tutar kartınıza iade edildi");
    await expect(page.getByText("Sipariş no: TR-100001")).toBeVisible();
  });
});

test.describe("sunucu fiyat bütünlüğü", () => {
  test("tampered localStorage (seenPriceMinor / price fields) changes neither the total nor the request body", async ({ page }) => {
    const tracker = trackActionRequests(page);
    await openCheckout(page);
    const honest = await subtotalOf(await summary(page));

    await page.evaluate(() => {
      const state = JSON.parse(window.localStorage.getItem("cart-v1") as string);
      state.state.lines = state.state.lines.map((line: Record<string, unknown>) => ({
        ...line,
        seenPriceMinor: 1,
        unitPriceMinor: 1,
        priceMinor: 1,
        totalMinor: 1,
      }));
      window.localStorage.setItem("cart-v1", JSON.stringify(state));
    });
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Adres" })).toBeVisible();
    const panel = await summary(page);
    const tampered = await subtotalOf(panel);
    expect(tampered).toBe(honest);

    await toPaymentStep(page);
    await acceptBoth(page);
    await page.getByRole("button", { name: "Ödemeye geç" }).click();
    await expect(page.getByTestId("odeme-formu")).toBeVisible();
    expect(tracker.bodies).toHaveLength(1);
    expect(tracker.bodies[0]).not.toMatch(/seenPrice|unitPrice|priceMinor|totalMinor|shippingMinor|discountMinor/);
  });
});

test.describe("erişilebilirlik", () => {
  test("axe: checkout steps, error page and the legal placeholders have no violations", async ({ page }) => {
    const scan = async () => {
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
    };

    await openCheckout(page);
    await summary(page);
    await scan();

    await fillNewAddress(page, { email: uniqueEmail() });
    await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
    await expect(page.locator("#adim-2")).toBeFocused();
    await scan();

    await page.getByRole("button", { name: "Ödemeye Devam Et" }).click();
    await expect(page.locator("#adim-3")).toBeFocused();
    await scan();

    await page.goto("/odeme/hata?neden=odeme&no=TR-100001");
    await scan();
    await page.goto("/mesafeli-satis-sozlesmesi");
    await expect(page.getByText("TASLAK — içerik kullanıcıdan gelecek")).toBeVisible();
    await scan();
    await page.goto("/on-bilgilendirme-formu");
    await scan();
  });

  test("keyboard: steps can be completed without a mouse and focus moves to each step heading", async ({ page }) => {
    await openCheckout(page);
    await fillNewAddress(page, { email: uniqueEmail() });
    await box(page, "Telefon").press("Enter");
    await expect(page.locator("#adim-2")).toBeFocused();
    await page.getByRole("button", { name: "Ödemeye Devam Et" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#adim-3")).toBeFocused();
    // Odak başlıktan sonra sıradaki etkileşimli öğeye (ilk onay kutusu) gider.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("checkbox", { name: /Ön Bilgilendirme Formu/ })).toBeFocused();
  });
});

test.describe("giriş yapmış kullanıcı", () => {
  async function signedUpUser(page: Page): Promise<string> {
    const email = uniqueEmail();
    await page.goto("/uye-ol");
    await page.locator("input[name=\"firstName\"]").fill("Test");
    await page.locator("input[name=\"lastName\"]").fill("Kullanıcı");
    await page.locator("input[name=\"email\"]").fill(email);
    await page.locator("input[name=\"password\"]").fill(PASSWORD);
    await page.locator("input[name=\"passwordConfirm\"]").fill(PASSWORD);
    await page.getByRole("checkbox", { name: /Üyelik Sözleşmesi/ }).check();
    await page.getByRole("button", { name: "Üye Ol", exact: true }).click();
    await expect(page.getByText("Doğrulama e-postası gönderildi")).toBeVisible();

    let link = "";
    for (let i = 0; i < 30 && !link; i++) {
      const response = await page.request.get(`/api/dev/last-mail?to=${encodeURIComponent(email)}`);
      if (response.ok()) {
        const body = (await response.json()) as { link: string | null };
        if (body.link) link = new URL(body.link).pathname + new URL(body.link).search;
      }
      if (!link) await page.waitForTimeout(250);
    }
    expect(link, "doğrulama bağlantısı").not.toBe("");
    await page.goto(link);
    await expect(page).toHaveURL(/\/giris\?dogrulandi=1/);
    await page.locator("input[name=\"email\"]").fill(email);
    await page.locator("input[name=\"password\"]").fill(PASSWORD);
    await page.getByRole("button", { name: "Üye Girişi", exact: true }).click();
    await expect(page).toHaveURL(/\/hesabim/);
    return email;
  }

  test("saved addresses appear as radio cards, no e-mail field; paying with one completes the order", async ({ page }) => {
    await signedUpUser(page);

    // Hesap adres formu: il/ilçe seçimli.
    await page.goto("/hesabim/adreslerim/yeni");
    await page.locator("input[name=\"title\"]").fill("Ev");
    await page.locator("input[name=\"firstName\"]").fill("Ayşe");
    await page.locator("input[name=\"lastName\"]").fill("Yılmaz");
    await page.locator("input[name=\"line1\"]").fill("Atatürk Cad. No:1");
    await expect(page.locator("select[name=\"district\"]")).toBeDisabled();
    await page.locator("select[name=\"city\"]").selectOption("İzmir");
    await page.locator("select[name=\"district\"]").selectOption("Karşıyaka");
    await page.locator("input[name=\"postalCode\"]").fill("35500");
    await page.locator("input[name=\"phone\"]").fill("0532 123 45 67");
    await page.getByRole("button", { name: "Kaydet" }).click();
    await expect(page).toHaveURL(/\/hesabim\/adreslerim$/);

    await addTshirt(page);
    await page.goto("/odeme");
    await expect(page.getByRole("heading", { level: 2, name: "Adres" })).toBeVisible();
    await expect(box(page, "E-posta")).toHaveCount(0);
    const saved = page.getByRole("radio", { name: /Ev/ });
    await expect(saved).toBeChecked();
    await expect(page.getByRole("radio", { name: "Yeni Adres" })).not.toBeChecked();

    await page.getByRole("button", { name: "Kargo ile Devam Et" }).click();
    await expect(page.locator("#adim-2")).toBeFocused();
    await expect(page.getByText("35500 Karşıyaka / İzmir")).toBeVisible();
    await page.getByRole("button", { name: "Ödemeye Devam Et" }).click();
    await acceptBoth(page);
    await page.getByRole("button", { name: "Ödemeye geç" }).click();
    await page.getByTestId("odeme-formu").getByRole("button", { name: /Ödemeyi tamamla \(TEST\)/ }).click();
    await expect(page).toHaveURL(/\/siparis\/TR-\d+\/tesekkurler$/);
    await expect(page.getByRole("heading", { level: 1, name: "Siparişiniz alındı" })).toBeVisible();
  });
});
