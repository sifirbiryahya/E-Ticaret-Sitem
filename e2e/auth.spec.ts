import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Üyelik akışları. E-posta doğrulama bağlantısı geliştirme/test modunda `/api/dev/last-mail`'den okunur
 * (production'da 404; `next start` üstünde koşarken sunucu `E2E_TEST_MODE=1` ile başlatılmalı).
 * Her test kendi sahte IP'sinden (`x-forwarded-for`) gider → oran sınırı testleri birbirini etkilemez.
 * Oluşan kullanıcılar `@e2e.invalid` uzantılıdır: temizlik
 * `DELETE FROM "User" WHERE email LIKE '%@e2e.invalid'`.
 */

const PASSWORD = "Sifre1234x";

let counter = 0;
function uniqueEmail(): string {
  counter += 1;
  return `u${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}@e2e.invalid`;
}

function randomIp(): string {
  const n = () => 1 + Math.floor(Math.random() * 253);
  return `10.${n()}.${n()}.${n()}`;
}

async function withIp(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
}

async function lastMailLink(page: Page, email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const response = await page.request.get(`/api/dev/last-mail?to=${encodeURIComponent(email)}`);
    if (response.ok()) {
      const { link } = (await response.json()) as { link: string | null };
      if (link) {
        const url = new URL(link);
        return url.pathname + url.search; // sunucu başka portta olsa da aynı origin'de aç
      }
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`E-posta bulunamadı: ${email}`);
}

async function register(page: Page, email: string, password = PASSWORD) {
  await page.goto("/uye-ol");
  await page.locator("input[name=\"firstName\"]").fill("Test");
  await page.locator("input[name=\"lastName\"]").fill("Kullanıcı");
  await page.locator("input[name=\"email\"]").fill(email);
  await page.locator("input[name=\"password\"]").fill(password);
  await page.locator("input[name=\"passwordConfirm\"]").fill(password);
  await page.getByRole("checkbox", { name: /Üyelik Sözleşmesi/ }).check();
  await page.getByRole("button", { name: "Üye Ol", exact: true }).click();
  await expect(page.getByText("Doğrulama e-postası gönderildi")).toBeVisible();
}

async function verify(page: Page, email: string) {
  await page.goto(await lastMailLink(page, email));
  // Doğrulama otomatik giriş YAPMAZ (pre-hijack koruması): girişe yönlenir, sonra giriş yapılır.
  await expect(page).toHaveURL(/\/giris\?dogrulandi=1/);
  await expect(page.getByText("E-posta adresiniz doğrulandı")).toBeVisible();
  await login(page, email);
  await expect(page).toHaveURL(/\/hesabim/);
}

async function signedUpUser(page: Page): Promise<string> {
  const email = uniqueEmail();
  await register(page, email);
  await verify(page, email);
  return email;
}

async function login(page: Page, email: string, password = PASSWORD) {
  await page.locator("input[name=\"email\"]").fill(email);
  await page.locator("input[name=\"password\"]").fill(password);
  await page.getByRole("button", { name: "Üye Girişi", exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await withIp(page);
});

test.describe("kayıt → doğrulama → giriş → çıkış", () => {
  test("full lifecycle", async ({ page }) => {
    const email = await signedUpUser(page);
    await expect(page.getByRole("heading", { name: "Hesabım", level: 1 })).toBeVisible();
    await expect(page.getByText("Henüz siparişiniz yok.")).toBeVisible();

    // Oturum çerezi: httpOnly + sameSite=lax (prod'da ayrıca secure).
    const cookies = await page.context().cookies();
    const session = cookies.find((c) => c.name.includes("session_token"));
    expect(session, "oturum çerezi").toBeTruthy();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");

    await page.getByRole("button", { name: "Çıkış Yap" }).click();
    await expect(page).toHaveURL("/");

    // Çıkıştan sonra korumalı sayfa girişe yönlendirir.
    await page.goto("/hesabim");
    await expect(page).toHaveURL(/\/giris\?next=%2Fhesabim/);

    await login(page, email);
    await expect(page).toHaveURL(/\/hesabim$/);
  });

  test("an unverified account cannot sign in", async ({ page }) => {
    const email = uniqueEmail();
    await register(page, email);
    await page.goto("/giris");
    await login(page, email);
    await expect(page.locator("main [role=alert]")).toContainText("doğrulamanız gerekiyor");
    await expect(page).toHaveURL(/\/giris/);
  });

  test("register requires the terms checkbox and a matching password", async ({ page }) => {
    await page.goto("/uye-ol");
    await page.locator("input[name=\"firstName\"]").fill("Test");
    await page.locator("input[name=\"lastName\"]").fill("Kullanıcı");
    await page.locator("input[name=\"email\"]").fill(uniqueEmail());
    await page.locator("input[name=\"password\"]").fill(PASSWORD);
    await page.locator("input[name=\"passwordConfirm\"]").fill("Baska1234");
    await page.getByRole("button", { name: "Üye Ol", exact: true }).click();
    await expect(page.getByText("Şifreler eşleşmiyor")).toBeVisible();
    await expect(page.getByText("Devam etmek için onaylamanız gerekir")).toBeVisible();
  });

  test("the server rejects a weak password and a missing terms flag even without the UI", async ({ page, baseURL }) => {
    // Çerez taşıyan istek Origin ister (Better Auth CSRF koruması); tarayıcı bunu kendisi ekler.
    const headers = { origin: baseURL ?? "http://localhost:3000" };
    const weak = await page.request.post("/api/auth/sign-up/email", {
      headers,
      data: { name: "X", email: uniqueEmail(), password: "yalnizharfler", termsAccepted: true },
    });
    expect(weak.status()).toBe(400);
    const noTerms = await page.request.post("/api/auth/sign-up/email", {
      headers,
      data: { name: "X", email: uniqueEmail(), password: PASSWORD },
    });
    expect(noTerms.status()).toBe(400);
  });

  test("clients cannot set their own role", async ({ page, baseURL }) => {
    const email = uniqueEmail();
    await page.request.post("/api/auth/sign-up/email", {
      headers: { origin: baseURL ?? "http://localhost:3000" },
      data: { name: "X", email, password: PASSWORD, termsAccepted: true, role: "ADMIN", callbackURL: "/giris?dogrulandi=1" },
    });
    await verify(page, email);
    const session = await page.request.get("/api/auth/get-session");
    const body = (await session.json()) as { user?: { role?: string } } | null;
    expect(body?.user?.role).toBe("CUSTOMER");
  });
});

test.describe("giriş hataları ve yönlendirme", () => {
  test("wrong password and unknown email give the same generic message", async ({ page }) => {
    const email = await signedUpUser(page);
    await page.context().clearCookies();

    await page.goto("/giris");
    await login(page, email, "YanlisSifre99");
    await expect(page.locator("main [role=alert]")).toHaveText("E-posta veya şifre hatalı");

    await page.reload();
    await login(page, uniqueEmail(), "YanlisSifre99");
    await expect(page.locator("main [role=alert]")).toHaveText("E-posta veya şifre hatalı");
  });

  test("protected routes redirect to login and back", async ({ page }) => {
    await page.goto("/hesabim/adreslerim");
    await expect(page).toHaveURL(/\/giris\?next=%2Fhesabim%2Fadreslerim/);
  });

  test("an external next target is ignored after login", async ({ page }) => {
    const email = await signedUpUser(page);
    await page.context().clearCookies();
    await page.goto("/giris?next=//evil.example");
    await login(page, email);
    await expect(page).toHaveURL(/\/hesabim$/);
  });

  test("six quick failed sign-ins from one IP get rate limited", async ({ page }) => {
    await page.goto("/giris");
    for (let i = 0; i < 5; i++) {
      await login(page, "yok@e2e.invalid", "YanlisSifre99");
      await expect(page.locator("main [role=alert]")).toBeVisible();
    }
    await login(page, "yok@e2e.invalid", "YanlisSifre99");
    await expect(page.locator("main [role=alert]")).toContainText("Çok fazla deneme");
  });
});

test.describe("hesap: adresler ve IDOR", () => {
  async function createAddress(page: Page, title: string) {
    await page.goto("/hesabim/adreslerim/yeni");
    await page.locator("input[name=\"title\"]").fill(title);
    await page.locator("input[name=\"firstName\"]").fill("Ayşe");
    await page.locator("input[name=\"lastName\"]").fill("Yılmaz");
    await page.locator("input[name=\"line1\"]").fill("Atatürk Cad. No:1");
    // İl/ilçe yerleşik listeden seçilir (ilçe, il seçilince dolar).
    await page.locator("select[name=\"city\"]").selectOption("İstanbul");
    await page.locator("select[name=\"district\"]").selectOption("Kadıköy");
    await page.locator("input[name=\"postalCode\"]").fill("34000");
    await page.locator("input[name=\"phone\"]").fill("0532 123 45 67");
    await page.getByRole("button", { name: "Kaydet" }).click();
    await expect(page).toHaveURL(/\/hesabim\/adreslerim$/);
  }

  test("address CRUD works for the owner", async ({ page }) => {
    await signedUpUser(page);
    await createAddress(page, "Ev");
    await expect(page.getByRole("heading", { name: "Ev", level: 3 })).toBeVisible();
    await expect(page.getByText("+905321234567")).toBeVisible();
    await expect(page.getByText("Varsayılan", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Düzenle" }).click();
    await page.locator("input[name=\"title\"]").fill("İş");
    await page.getByRole("button", { name: "Kaydet" }).click();
    await expect(page.getByRole("heading", { name: "İş", level: 3 })).toBeVisible();

    await page.getByRole("button", { name: "Sil" }).click();
    await expect(page.getByText("Kayıtlı adresiniz yok.")).toBeVisible();
  });

  test("another user cannot open or edit someone else's address (IDOR)", async ({ page, browser }: { page: Page; browser: Browser }) => {
    await signedUpUser(page);
    await createAddress(page, "Gizli");
    const editHref = await page.getByRole("link", { name: "Düzenle" }).getAttribute("href");
    expect(editHref).toMatch(/^\/hesabim\/adreslerim\/[a-z0-9]+$/i);

    const otherContext = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
    const other = await otherContext.newPage();
    await signedUpUser(other);
    const response = await other.goto(editHref!);
    expect(response?.status()).toBe(404);
    // Başkasının siparişi de aynı şekilde yok sayılır.
    const order = await other.goto("/hesabim/siparis/TR-100001");
    expect(order?.status()).toBe(404);
    await otherContext.close();
  });
});

test.describe("parola sıfırlama", () => {
  test("reset link sets a new password and revokes the old one", async ({ page }) => {
    const email = await signedUpUser(page);
    await page.context().clearCookies();

    await page.goto("/parolami-unuttum");
    await page.locator("input[name=\"email\"]").fill(email);
    await page.getByRole("button", { name: "Bağlantı Gönder" }).click();
    await expect(page.getByText(/kayıtlıysa şifre sıfırlama bağlantısı gönderildi/)).toBeVisible();

    // Kayıtsız adres için de aynı yanıt (hesap varlığı sızmaz).
    await page.goto("/parolami-unuttum");
    await page.locator("input[name=\"email\"]").fill(uniqueEmail());
    await page.getByRole("button", { name: "Bağlantı Gönder" }).click();
    await expect(page.getByText(/kayıtlıysa şifre sıfırlama bağlantısı gönderildi/)).toBeVisible();

    await page.goto(await lastMailLink(page, email));
    await expect(page).toHaveURL(/\/parola-sifirla\?token=/);
    await page.locator("input[name=\"password\"]").fill("YeniSifre5678");
    await page.locator("input[name=\"passwordConfirm\"]").fill("YeniSifre5678");
    await page.getByRole("button", { name: "Şifreyi Güncelle" }).click();
    await expect(page).toHaveURL(/\/giris\?sifirlandi=1/);

    await login(page, email, PASSWORD);
    await expect(page.locator("main [role=alert]")).toHaveText("E-posta veya şifre hatalı");
    await login(page, email, "YeniSifre5678");
    await expect(page).toHaveURL(/\/hesabim$/);
  });

  test("an invalid token shows the expired-link message", async ({ page }) => {
    await page.goto("/parola-sifirla?error=INVALID_TOKEN");
    await expect(page.getByText(/geçersiz ya da süresi dolmuş/)).toBeVisible();
  });
});
