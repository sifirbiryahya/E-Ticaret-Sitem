import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("header layout follows the viewport variant", async ({
  page,
}, testInfo) => {
  const header = page.locator("header").first();
  await expect(header).toBeVisible();
  const box = (await header.boundingBox())!;
  const viewport = page.viewportSize()!;
  const logoBox = (await page.locator("header > div > a img").boundingBox())!;

  if (testInfo.project.name === "wide") {
    expect(box.height).toBe(80);
    // Logo ortada.
    expect(
      Math.abs(logoBox.x + logoBox.width / 2 - viewport.width / 2),
    ).toBeLessThan(2);
    await expect(
      page.getByRole("navigation", { name: "Ana menü" }),
    ).toBeVisible();
  } else if (testInfo.project.name === "laptop") {
    expect(box.height).toBe(80);
    // Logo solda.
    expect(logoBox.x).toBeLessThan(viewport.width / 4);
    await expect(
      page.getByRole("navigation", { name: "Ana menü" }),
    ).toBeVisible();
  } else {
    expect(box.height).toBe(64);
    await expect(page.getByRole("button", { name: "Menüyü aç" })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Ana menü" }),
    ).toBeHidden();
    expect(
      Math.abs(logoBox.x + logoBox.width / 2 - viewport.width / 2),
    ).toBeLessThan(2);
  }
});

test("mega menu works with mouse and keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "masaüstü menüsü");
  const giyim = page
    .getByRole("button", { name: "Giyim", exact: true })
    .first();
  const tshirt = page.getByRole("button", { name: "Tshirt", exact: true });

  // Fare: hover açar, 150 ms gecikmeyle kapanır.
  await giyim.hover();
  await expect(giyim).toHaveAttribute("aria-expanded", "true");
  await tshirt.hover();
  await expect(page.getByRole("link", { name: "Tüm Tshirt" })).toBeVisible();
  await page.mouse.move(5, 600);
  await expect(giyim).toHaveAttribute("aria-expanded", "false");

  // Klavye: Enter açar, ↓ panele iner, → alt panel, ← geri, Esc kapatır ve odak döner.
  await giyim.focus();
  await page.keyboard.press("Enter");
  await expect(giyim).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await expect(tshirt).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("link", { name: "Tüm Tshirt" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(tshirt).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(giyim).toHaveAttribute("aria-expanded", "false");
  await expect(giyim).toBeFocused();

  // Space de açar.
  await page.keyboard.press("Space");
  await expect(giyim).toHaveAttribute("aria-expanded", "true");
});

test("mobile menu opens as an accordion and closes with Escape", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "yalnız mobil");
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  const menu = page.getByRole("dialog", { name: "Menü" });
  await expect(menu).toBeVisible();
  const giyim = menu.getByRole("button", { name: "Giyim", exact: true });
  await giyim.click();
  await expect(giyim).toHaveAttribute("aria-expanded", "true");
  await expect(
    menu.getByRole("link", { name: "Tshirt", exact: true }),
  ).toBeVisible();
  // Tek seferde biri açık.
  await menu.getByRole("button", { name: "Takı" }).click();
  await expect(giyim).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("cart icon opens the empty cart drawer", async ({ page }) => {
  await page.getByRole("button", { name: /^Sepet \d+$/ }).click();
  const drawer = page.getByRole("dialog", { name: /Sepetim/ });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("Sepetiniz boş")).toBeVisible();
  await expect(
    drawer.getByRole("link", { name: "Alışverişe başla" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("footer has 4 link columns, logo and a dynamic year", async ({ page }) => {
  const footer = page.getByRole("contentinfo");
  for (const title of ["Koleksiyonlar", "Hesabım", "Hakkımızda", "Destek"]) {
    await expect(footer.getByRole("heading", { name: title })).toBeVisible();
  }
  await expect(footer.getByRole("img", { name: /.+/ }).first()).toBeVisible();
  // Yasal bağlantılar Faz 10 yer tutucu sayfalarına gider.
  await expect(footer.getByRole("link", { name: "Mesafeli Satış Sözleşmesi" })).toHaveAttribute(
    "href",
    "/mesafeli-satis-sozlesmesi",
  );
  await expect(footer.getByRole("link", { name: "Ön Bilgilendirme Formu" })).toHaveAttribute(
    "href",
    "/on-bilgilendirme-formu",
  );
  await expect(
    footer.getByText(`©${new Date().getFullYear()} Tüm Hakları Saklıdır`),
  ).toBeVisible();
});
