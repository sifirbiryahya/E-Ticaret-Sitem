import { expect, test } from "@playwright/test";

test("home page renders with the dark theme", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(8, 11, 11)",
  );
});
