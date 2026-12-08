import { test, expect } from "@playwright/test";

test("public pages load", async ({ page }) => {
  for (const path of ["/", "/properties", "/about", "/contact"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
  }
});

test("login page loads", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByRole("button", { name: "Login" })).toBeVisible();
});

test("admin pages redirect when logged out", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/login/);
});