import "dotenv/config";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import sharp from "sharp";

/**
 * Yönetim paneli (/yonetim). `next start` üstünde koşarken sunucu `E2E_TEST_MODE=1` ile başlatılmalı
 * (e-posta yakalama + yerel görsel depolama). Test kullanıcıları `@e2e.invalid`, test verisi `e2e-` önekli:
 * temizlik `afterAll`'da yapılır. Yönetici rolü yalnız doğrudan SQL ile verilir (istemci atayamaz).
 */

const PASSWORD = "Sifre1234x";
const RUN = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function randomIp(): string {
  const n = () => 1 + Math.floor(Math.random() * 253);
  return `10.${n()}.${n()}.${n()}`;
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

async function lastMailLink(page: Page, email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const response = await page.request.get(`/api/dev/last-mail?to=${encodeURIComponent(email)}`);
    if (response.ok()) {
      const { link } = (await response.json()) as { link: string | null };
      if (link) {
        const url = new URL(link);
        return url.pathname + url.search;
      }
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`E-posta bulunamadı: ${email}`);
}

async function signUpAndVerify(page: Page, email: string) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
  await page.goto("/uye-ol");
  await page.locator('input[name="firstName"]').fill("Yönetici");
  await page.locator('input[name="lastName"]').fill("Test");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.locator('input[name="passwordConfirm"]').fill(PASSWORD);
  await page.getByRole("checkbox", { name: /Üyelik Sözleşmesi/ }).check();
  await page.getByRole("button", { name: "Üye Ol", exact: true }).click();
  await expect(page.getByText("Doğrulama e-postası gönderildi")).toBeVisible();
  await page.goto(await lastMailLink(page, email));
  await expect(page).toHaveURL(/\/giris\?dogrulandi=1/);
}

async function login(page: Page, email: string) {
  await page.goto("/giris");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Üye Girişi", exact: true }).click();
  await expect(page).toHaveURL(/\/hesabim/);
}

async function png(width = 400, height = 500): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#336699" } }).png().toBuffer();
}

test.afterAll(async () => {
  await withDb(async (db) => {
    const users = await db.query<{ id: string }>(`SELECT id FROM "User" WHERE email LIKE $1`, [`%${RUN}%@e2e.invalid`]);
    const userIds = users.rows.map((row) => row.id);
    await db.query(`DELETE FROM "OrderItem" WHERE "orderId" IN (SELECT id FROM "Order" WHERE number LIKE $1)`, [`E2E-${RUN}%`]);
    await db.query(`DELETE FROM "Order" WHERE number LIKE $1`, [`E2E-${RUN}%`]);
    await db.query(`DELETE FROM "Product" WHERE slug LIKE $1`, [`e2e-${RUN}%`]);
    await db.query(`DELETE FROM "DiscountCode" WHERE code LIKE $1`, [`E2E${RUN.toUpperCase()}%`]);
    if (userIds.length > 0) {
      await db.query(`DELETE FROM "AuditLog" WHERE "actorId" = ANY($1)`, [userIds]);
      await db.query(`DELETE FROM "User" WHERE id = ANY($1)`, [userIds]);
    }
  });
});

test.describe("erişim denetimi", () => {
  test("oturumsuz kullanıcı girişe yönlendirilir; API 401 verir", async ({ page }) => {
    await page.goto("/yonetim");
    await expect(page).toHaveURL(/\/giris\?next=%2Fyonetim/);
    const api = await page.request.post("/api/yonetim/gorsel/imza", {
      data: { contentType: "image/png", size: 1000 },
    });
    expect(api.status()).toBe(401);
  });

  test("yönetici olmayan kullanıcı sayfada 404, API'de 403 alır", async ({ page }, info) => {
    const email = `musteri${RUN}${info.project.name}@e2e.invalid`;
    await signUpAndVerify(page, email);
    await login(page, email);

    const response = await page.goto("/yonetim");
    expect(response?.status()).toBe(404);
    for (const path of ["/yonetim/siparisler", "/yonetim/urunler/yeni", "/yonetim/kuponlar", "/yonetim/ayarlar"]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }

    const sign = await page.request.post("/api/yonetim/gorsel/imza", { data: { contentType: "image/png", size: 1000 } });
    expect(sign.status()).toBe(403);
    const done = await page.request.post("/api/yonetim/gorsel/tamamla", { data: { key: "products/202611/x.png" } });
    expect(done.status()).toBe(403);
    const put = await page.request.put("/api/yonetim/gorsel/yerel?key=products/202611/x.png", {
      headers: { "content-type": "image/png" },
      data: Buffer.from("x"),
    });
    expect(put.status()).toBe(403);
  });
});

test.describe("yönetici akışları", () => {
  test.describe.configure({ mode: "serial" });

  let email = "";
  const slug = (name: string) => `e2e-${RUN}-${name}`;

  test.beforeEach(async ({ page }, info) => {
    email = `admin${RUN}${info.project.name}@e2e.invalid`;
    await page.context().setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
    const exists = await withDb((db) => db.query(`SELECT 1 FROM "User" WHERE email = $1`, [email]));
    if (exists.rowCount === 0) await signUpAndVerify(page, email);
    await withDb((db) => db.query(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]));
    await login(page, email);
  });

  test("panel açılır; yan menü ve tek h1", async ({ page }) => {
    await page.goto("/yonetim");
    await expect(page.getByRole("heading", { name: "Panel", level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Yönetim" })).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test("ürün oluştur → yayına al → vitrinde görünür → fiyat değişir; denetim kaydı yazılır", async ({ page }, info) => {
    const productSlug = slug(`urun-${info.project.name}`);
    const name = `E2E Ürün ${RUN} ${info.project.name}`;

    await page.goto("/yonetim/urunler/yeni");
    await page.getByLabel("Ürün adı").fill(name);
    await page.getByLabel("Adres (slug)").fill(productSlug);
    await page.getByLabel("Kategori").selectOption({ index: 1 });
    await page.getByLabel("Satış fiyatı (₺)").fill("1249,90");
    await page.getByLabel("Durum").selectOption("ACTIVE");
    await page.getByLabel("Beden", { exact: true }).fill("M");
    await page.getByLabel("SKU").fill(`E2E-${RUN}-${info.project.name}-M`.toUpperCase());
    await page.getByLabel("Stok", { exact: true }).fill("5");

    // Görsel yükle (yerel depolama) — alt metin olmadan kayıt reddedilmeli.
    await page.locator("#image-files").setInputFiles({ name: "kapak.png", mimeType: "image/png", buffer: await png() });
    await expect(page.getByLabel(/Alt metin/)).toBeVisible();
    await page.getByRole("button", { name: "Ürünü oluştur" }).click();
    await expect(page.getByText("Görsel için alt metin zorunlu.")).toBeVisible();

    await page.getByLabel(/Alt metin/).fill("Mavi test görseli");
    await page.getByRole("button", { name: "Ürünü oluştur" }).click();
    await expect(page.getByText("Ürün kaydedildi.")).toBeVisible();

    // Vitrinde ≤ 1 dk içinde (sayfa dinamik → hemen).
    await page.goto(`/urun/${productSlug}`);
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    await expect(page.getByText("1,249.90").first()).toBeVisible();

    // Fiyat değişikliği yansır.
    await page.goto("/yonetim/urunler");
    await page.getByRole("searchbox").fill(productSlug);
    await page.getByRole("button", { name: "Ara" }).click();
    await page.getByRole("link", { name }).click();
    await page.getByLabel("Satış fiyatı (₺)").fill("999");
    await page.getByLabel("Liste fiyatı (₺)").fill("1499");
    await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect(page.getByText("Ürün kaydedildi.")).toBeVisible();
    await page.goto(`/urun/${productSlug}`);
    await expect(page.getByText("999.00").first()).toBeVisible();

    // Taslağa alınca vitrinden kalkar.
    await page.goto("/yonetim/urunler");
    await page.getByRole("searchbox").fill(productSlug);
    await page.getByRole("button", { name: "Ara" }).click();
    await page.getByRole("button", { name: "Taslağa al" }).click();
    // Action bitmeden vitrine gitme: buton "Yayınla"ya dönünce durum yazılmıştır.
    await expect(page.getByRole("button", { name: "Yayınla" })).toBeVisible();
    expect((await page.goto(`/urun/${productSlug}`))?.status()).toBe(404);

    const audit = await withDb((db) =>
      db.query(
        `SELECT action FROM "AuditLog" a JOIN "Product" p ON p.id = a."entityId" WHERE p.slug = $1 ORDER BY a."createdAt"`,
        [productSlug],
      ),
    );
    expect(audit.rows.map((row) => row.action)).toEqual(["product.create", "product.update", "product.status"]);
  });

  test("geçersiz fiyat biçimi reddedilir", async ({ page }, info) => {
    await page.goto("/yonetim/urunler/yeni");
    await page.getByLabel("Ürün adı").fill("Hatalı");
    await page.getByLabel("Satış fiyatı (₺)").fill("1,249.50");
    await page.getByRole("button", { name: "Ürünü oluştur" }).click();
    await expect(page.getByText(/Geçerli bir fiyat girin/).first()).toBeVisible();
    expect(info.project.name).toBeTruthy();
  });

  test("yükleme: izinsiz tür, aşırı boyut ve sahte içerik reddedilir", async ({ page }) => {
    const svg = await page.request.post("/api/yonetim/gorsel/imza", { data: { contentType: "image/svg+xml", size: 500 } });
    expect(svg.status()).toBe(415);
    const big = await page.request.post("/api/yonetim/gorsel/imza", { data: { contentType: "image/png", size: 6 * 1024 * 1024 } });
    expect(big.status()).toBe(415);
    const badBody = await page.request.post("/api/yonetim/gorsel/imza", { data: { nope: true } });
    expect(badBody.status()).toBe(400);

    // PNG diye bildirilen ama görsel olmayan dosya: sunucu sharp ile çözümleyemez → 422 ve dosya silinir.
    const sign = await page.request.post("/api/yonetim/gorsel/imza", { data: { contentType: "image/png", size: 100 } });
    expect(sign.status()).toBe(200);
    const target = (await sign.json()) as { key: string; uploadUrl: string; headers: Record<string, string> };
    const put = await page.request.put(target.uploadUrl, { headers: target.headers, data: Buffer.from("<script>alert(1)</script>") });
    expect(put.status()).toBe(204);
    const done = await page.request.post("/api/yonetim/gorsel/tamamla", { data: { key: target.key } });
    expect(done.status()).toBe(422);

    // Yol gezinmesi anahtarı.
    const traversal = await page.request.post("/api/yonetim/gorsel/tamamla", { data: { key: "../../.env" } });
    expect(traversal.status()).toBe(400);

    // Çapraz site isteği (Origin uyuşmaz) reddedilir.
    const cross = await page.request.post("/api/yonetim/gorsel/imza", {
      headers: { origin: "https://evil.example" },
      data: { contentType: "image/png", size: 100 },
    });
    expect(cross.status()).toBe(403);
  });

  test("geçerli görsel: boyut + blur üretilir", async ({ page }) => {
    const bytes = await png(320, 480);
    const sign = await page.request.post("/api/yonetim/gorsel/imza", { data: { contentType: "image/png", size: bytes.length } });
    const target = (await sign.json()) as { key: string; uploadUrl: string; headers: Record<string, string> };
    expect((await page.request.put(target.uploadUrl, { headers: target.headers, data: bytes })).status()).toBe(204);
    const done = await page.request.post("/api/yonetim/gorsel/tamamla", { data: { key: target.key } });
    expect(done.status()).toBe(200);
    const body = (await done.json()) as { url: string; width: number; height: number; blurData: string };
    expect([body.width, body.height]).toEqual([320, 480]);
    expect(body.blurData).toMatch(/^data:image\/webp;base64,/);
    expect((await page.request.get(body.url)).status()).toBe(200);
  });

  test("sipariş: hazırlanıyor → kargolandı (takip no zorunlu) → teslim; iptalde stok iade edilir", async ({ page }, info) => {
    const productId = randomUUID();
    const variantId = randomUUID();
    const categoryId = (await withDb((db) => db.query<{ id: string }>(`SELECT id FROM "Category" LIMIT 1`))).rows[0].id;
    const orderIds = { ship: randomUUID(), cancel: randomUUID() };
    const numbers = {
      ship: `E2E-${RUN}${info.project.name}A`,
      cancel: `E2E-${RUN}${info.project.name}B`,
    };
    await withDb(async (db) => {
      await db.query(
        `INSERT INTO "Product" (id, slug, name, "categoryId", "listPriceMinor", "priceMinor", status, features, "updatedAt")
         VALUES ($1, $2, 'E2E Sipariş Ürünü', $3, 10000, 10000, 'DRAFT', '{}', now())`,
        [productId, slug(`siparis-${info.project.name}`), categoryId],
      );
      await db.query(
        `INSERT INTO "Variant" (id, "productId", "sizeLabel", sku, stock, "sortOrder") VALUES ($1, $2, 'M', $3, 5, 0)`,
        [variantId, productId, `E2E-${RUN}-${info.project.name}-SIP`.toUpperCase()],
      );
      for (const kind of ["ship", "cancel"] as const) {
        await db.query(
          `INSERT INTO "Order" (id, number, email, phone, status, "subtotalMinor", "totalMinor", "shippingAddress", "billingAddress", "contactName")
           VALUES ($1, $2, $3, '5550000000', 'PAID', 10000, 10000, '{"firstName":"Ayşe","lastName":"Test","line1":"Cadde 1","postalCode":"34000","district":"Kadıköy","city":"İstanbul","phone":"5550000000"}', '{}', 'Ayşe Test')`,
          [orderIds[kind], numbers[kind], `siparis${RUN}@e2e.invalid`],
        );
        await db.query(
          `INSERT INTO "OrderItem" (id, "orderId", "productId", "variantId", "nameSnapshot", "sizeSnapshot", "unitPriceMinor", qty)
           VALUES ($1, $2, $3, $4, 'E2E Sipariş Ürünü', 'M', 10000, 1)`,
          [randomUUID(), orderIds[kind], productId, variantId],
        );
      }
    });

    // Gönderim akışı
    await page.goto(`/yonetim/siparisler/${numbers.ship}`);
    await expect(page.getByRole("heading", { name: `Sipariş ${numbers.ship}`, level: 1 })).toBeVisible();
    await page.getByLabel("Hazırlanıyor").check();
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Sipariş durumu güncellendi.")).toBeVisible();

    await page.getByLabel("Kargolandı").check();
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Kargo firmasını girin.")).toBeVisible();
    await page.getByLabel("Kargo firması").fill("Yurtiçi Kargo");
    await page.getByLabel("Takip numarası").fill("YK123456");
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Sipariş durumu güncellendi.")).toBeVisible();

    await page.getByLabel("Teslim edildi").check();
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Sipariş durumu güncellendi.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Bu sipariş için yapılabilecek bir işlem yok.")).toBeHidden();
    await expect(page.getByLabel("İade edildi olarak işaretle")).toBeVisible();

    // İptal akışı: gerekçe zorunlu, stok geri yazılır.
    await page.goto(`/yonetim/siparisler/${numbers.cancel}`);
    await page.getByLabel("İptal et").check();
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Gerekçe notu girin.")).toBeVisible();
    await page.getByLabel("Gerekçe notu").fill("Müşteri vazgeçti");
    await page.getByRole("button", { name: "Durumu güncelle" }).click();
    await expect(page.getByText("Sipariş durumu güncellendi.")).toBeVisible();

    const state = await withDb(async (db) => {
      const stock = await db.query<{ stock: number }>(`SELECT stock FROM "Variant" WHERE id = $1`, [variantId]);
      const orders = await db.query<{ number: string; status: string; trackingNumber: string | null; adminNote: string | null }>(
        `SELECT number, status, "trackingNumber", "adminNote" FROM "Order" WHERE id = ANY($1)`,
        [[orderIds.ship, orderIds.cancel]],
      );
      const audit = await db.query<{ action: string }>(
        `SELECT action FROM "AuditLog" WHERE "entityId" = ANY($1) ORDER BY "createdAt"`,
        [[orderIds.ship, orderIds.cancel]],
      );
      return { stock: stock.rows[0].stock, orders: orders.rows, audit: audit.rows.map((row) => row.action) };
    });
    expect(state.stock).toBe(6); // 5 + iptal edilen siparişin 1 adedi
    expect(state.orders.find((o) => o.number === numbers.ship)).toMatchObject({ status: "DELIVERED", trackingNumber: "YK123456" });
    expect(state.orders.find((o) => o.number === numbers.cancel)?.adminNote).toContain("Müşteri vazgeçti");
    expect(state.audit).toEqual(
      expect.arrayContaining(["order.preparing", "order.shipped", "order.delivered", "order.cancelled"]),
    );
  });

  test("form açıkken olan satış, kayıtta stoğu ezmez (hayalet stok yok)", async ({ page }, info) => {
    const productId = randomUUID();
    const variantId = randomUUID();
    const categoryId = (await withDb((db) => db.query<{ id: string }>(`SELECT id FROM "Category" LIMIT 1`))).rows[0].id;
    await withDb(async (db) => {
      await db.query(
        `INSERT INTO "Product" (id, slug, name, "categoryId", "listPriceMinor", "priceMinor", status, features, "updatedAt")
         VALUES ($1, $2, 'E2E Stok Ürünü', $3, 10000, 10000, 'DRAFT', '{}', now())`,
        [productId, slug(`stok-${info.project.name}`), categoryId],
      );
      await db.query(
        `INSERT INTO "Variant" (id, "productId", "sizeLabel", sku, stock, "sortOrder") VALUES ($1, $2, 'M', $3, 10, 0)`,
        [variantId, productId, `E2E-${RUN}-${info.project.name}-STK`.toUpperCase()],
      );
    });

    await page.goto(`/yonetim/urunler/${productId}`);
    await expect(page.getByLabel("Stok", { exact: true })).toHaveValue("10");

    // Form açıkken müşteri 3 adet aldı (ödeme akışı stoğu böyle düşürür).
    await withDb((db) => db.query(`UPDATE "Variant" SET stock = stock - 3 WHERE id = $1`, [variantId]));

    // Yönetici stoğa dokunmadan yalnız fiyatı değiştirip kaydeder.
    await page.getByLabel("Satış fiyatı (₺)").fill("123");
    await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect(page.getByText("Ürün kaydedildi.")).toBeVisible();
    // Kayıttan sonra form güncel veriyle yeniden kurulur (stok 10 değil, DB'deki 7).
    await expect(page.getByLabel("Stok", { exact: true })).toHaveValue("7");
    const afterPriceOnly = await withDb((db) => db.query<{ stock: number }>(`SELECT stock FROM "Variant" WHERE id = $1`, [variantId]));
    expect(afterPriceOnly.rows[0].stock).toBe(7);

    // Stoğu bilerek artırınca fark uygulanır: form yeniden yüklendi (original=7), 12 yazılınca +5 ⇒ 12.
    await page.getByLabel("Stok", { exact: true }).fill("12");
    await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect
      .poll(async () => (await withDb((db) => db.query<{ stock: number }>(`SELECT stock FROM "Variant" WHERE id = $1`, [variantId]))).rows[0].stock)
      .toBe(12);
  });

  test("yorum onayı ürün puanını günceller", async ({ page }, info) => {
    const productId = randomUUID();
    const categoryId = (await withDb((db) => db.query<{ id: string }>(`SELECT id FROM "Category" LIMIT 1`))).rows[0].id;
    const author = `Yorumcu ${RUN} ${info.project.name}`;
    await withDb(async (db) => {
      await db.query(
        `INSERT INTO "Product" (id, slug, name, "categoryId", "listPriceMinor", "priceMinor", status, features, "updatedAt")
         VALUES ($1, $2, 'E2E Yorum Ürünü', $3, 10000, 10000, 'DRAFT', '{}', now())`,
        [productId, slug(`yorum-${info.project.name}`), categoryId],
      );
      await db.query(
        `INSERT INTO "Review" (id, "productId", "authorName", rating, body, status) VALUES ($1, $2, $3, 4, '<b>Güzel</b> ürün', 'PENDING')`,
        [randomUUID(), productId, author],
      );
    });
    await page.goto("/yonetim/yorumlar?durum=PENDING");
    const row = page.getByRole("row").filter({ hasText: author });
    // Kullanıcı içeriği metin olarak gösterilir (HTML yorumlanmaz).
    await expect(row.getByText("<b>Güzel</b> ürün")).toBeVisible();
    await row.getByRole("button", { name: "Onayla" }).click();
    await expect(page.getByRole("row").filter({ hasText: author })).toHaveCount(0);

    const product = await withDb((db) =>
      db.query<{ ratingCount: number; ratingAvg: string }>(`SELECT "ratingCount", "ratingAvg" FROM "Product" WHERE id = $1`, [productId]),
    );
    expect(product.rows[0].ratingCount).toBe(1);
    expect(Number(product.rows[0].ratingAvg)).toBe(4);
  });

  test("kupon oluştur, düzenle, sil", async ({ page }, info) => {
    const code = `E2E${RUN.toUpperCase()}${info.project.name.slice(0, 1).toUpperCase()}`;
    await page.goto("/yonetim/kuponlar/yeni");
    await page.getByLabel("Kupon kodu").fill(code.toLowerCase());
    await page.getByLabel(/Değer/).fill("150");
    await page.getByRole("button", { name: "Kuponu oluştur" }).click();
    await expect(page.getByText("Yüzde 1–100 arasında tam sayı olmalı.")).toBeVisible();

    await page.getByLabel(/Değer/).fill("15");
    await page.getByRole("button", { name: "Kuponu oluştur" }).click();
    await expect(page.getByText("Kupon kaydedildi.")).toBeVisible();
    await expect(page.getByRole("link", { name: code })).toBeVisible();

    await page.getByRole("link", { name: code }).click();
    await page.getByRole("button", { name: "Sil", exact: true }).click();
    await page.getByRole("button", { name: "Evet, sil" }).click();
    await expect(page.getByText("Kupon silindi.")).toBeVisible();
    await expect(page.getByRole("link", { name: code })).toHaveCount(0);
  });

  test("erişilebilirlik: axe (WCAG 2 A/AA) ve yatay taşma yok", async ({ page }) => {
    for (const path of [
      "/yonetim",
      "/yonetim/siparisler",
      "/yonetim/urunler",
      "/yonetim/urunler/yeni",
      "/yonetim/kuponlar",
      "/yonetim/kuponlar/yeni",
      "/yonetim/koleksiyonlar/yeni",
      "/yonetim/kategoriler/yeni",
      "/yonetim/yorumlar",
      "/yonetim/ayarlar",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
        path,
      ).toEqual([]);
      // Sayfa yatay kaydırma üretmemeli (tablolar kendi kaydırma alanında).
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} yatay taşma`).toBeLessThanOrEqual(0);
    }
  });

  test("listeler açılır: koleksiyonlar, kategoriler, ayarlar", async ({ page }) => {
    for (const [path, heading] of [
      ["/yonetim/koleksiyonlar", "Koleksiyonlar"],
      ["/yonetim/kategoriler", "Kategoriler"],
      ["/yonetim/ayarlar", "Ayarlar"],
      ["/yonetim/siparisler", "Siparişler"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
  });
});
