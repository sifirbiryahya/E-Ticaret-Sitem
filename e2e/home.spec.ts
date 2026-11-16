import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("home has a single h1 and sections in reference order", async ({ page }) => {
  await expect(page.locator("h1")).toHaveCount(1);

  const ys: number[] = [];
  const targets = [
    page.locator("main > div").first(), // duyuru şeridi
    page.getByRole("region", { name: "Vitrin" }),
    page.locator("main > div").nth(1), // promosyon şeridi
    page.getByRole("region", { name: "Öne Çıkanlar" }),
    page.getByRole("region", { name: "Müşterilerimizin Tercihi" }),
    page.getByRole("region", { name: "Hikâyemiz" }),
    page.getByRole("region", { name: "Koleksiyonlar" }),
    page.getByRole("region", { name: "Güvence" }),
  ];
  for (const target of targets) {
    const box = await target.boundingBox();
    expect(box).not.toBeNull();
    ys.push(box!.y);
  }
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
});

test("page has no horizontal overflow", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("hero slider: dots, arrows and keyboard", async ({ page }, testInfo) => {
  const hero = page.getByRole("region", { name: "Vitrin" });
  const dots = hero.getByRole("button", { name: /\. slayta git/ });
  await expect(dots).toHaveCount(3);
  await expect(dots.nth(0)).toHaveAttribute("aria-current", "true");

  // Hidrasyondan önceki tıklama etkisiz olabilir → tıklama + doğrulama birlikte yeniden denenir.
  await expect(async () => {
    await dots.nth(1).click();
    await expect(dots.nth(1)).toHaveAttribute("aria-current", "true", { timeout: 1000 });
  }).toPass();

  if (testInfo.project.name !== "mobile") {
    await hero.getByRole("button", { name: "Sonraki slayt" }).click();
    await expect(dots.nth(2)).toHaveAttribute("aria-current", "true");
    await hero.getByRole("button", { name: "Önceki slayt" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(dots.nth(1)).toHaveAttribute("aria-current", "true");
  }
});

test("product cards link to the product page", async ({ page }) => {
  const first = page
    .getByRole("region", { name: "Öne Çıkanlar" })
    .getByRole("heading", { level: 3 })
    .getByRole("link")
    .first();
  await expect(first).toBeVisible();
  await expect(first).toHaveAttribute("href", /^\/urun\/.+/);
});

test("quick add: size picker adds to the cart and opens the drawer", async ({ page }) => {
  await page.evaluate(() => window.localStorage.removeItem("cart-v1"));
  await page.reload();
  const region = page.getByRole("region", { name: "Öne Çıkanlar" });
  // Seed: yüzüğün 7/8/11 bedeni tükenmiş, 9/10/12 var. Klavye ile (carousel dışı kartlarda da çalışsın).
  const quickAdd = region.getByRole("button", { name: "Sepete ekle: Mühür Yüzük Gümüş" });
  await quickAdd.focus();
  await page.keyboard.press("Enter");

  const picker = region.getByRole("group", { name: /için beden seçin/ });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("button", { name: "7 (tükendi)" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();
  await expect(quickAdd).toBeFocused();

  await page.keyboard.press("Enter");
  await picker.getByRole("button", { name: "9", exact: true }).focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: /Sepetim \( 1 \)/ });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Adedi artır" })).toBeVisible();
});

test("quick add: single-size product is added directly", async ({ page }) => {
  await page.evaluate(() => window.localStorage.removeItem("cart-v1"));
  await page.reload();
  const region = page.getByRole("region", { name: "Öne Çıkanlar" });
  const quickAdd = region.getByRole("button", { name: "Sepete ekle: Paslanmaz Termos 500 ml" });
  await quickAdd.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: /Sepetim \( 1 \)/ })).toBeVisible();
  await expect(region.getByRole("group", { name: /için beden seçin/ })).toBeHidden();
});

test("review carousel pages with arrows and dots", async ({ page }, testInfo) => {
  const reviews = page.getByRole("region", { name: "Müşteri yorumları" });
  await reviews.scrollIntoViewIfNeeded();
  const dots = reviews.getByRole("button", { name: /\. yorum sayfası/ });
  await expect(dots.first()).toHaveAttribute("aria-current", "true");

  const next = reviews.getByRole("button", { name: "Sonraki yorumlar" });
  await next.click();
  await expect(dots.first()).not.toHaveAttribute("aria-current", "true");
  await reviews.getByRole("button", { name: "Önceki yorumlar" }).click();
  await expect(dots.first()).toHaveAttribute("aria-current", "true");

  if (testInfo.project.name === "wide") {
    // 3 kart × 340 + 2 × 20 boşluk görünür.
    const card = reviews.locator("article").first();
    const box = (await card.boundingBox())!;
    expect(Math.round(box.width)).toBe(340);
  }
});
