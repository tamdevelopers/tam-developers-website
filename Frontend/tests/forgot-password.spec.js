import { test, expect } from "@playwright/test";

const SAME_MESSAGE = "If this email is registered, a reset link has been sent.";

test("forgot password shows the same message for any email", async ({ page }) => {
  await page.goto("/admin/forgot-password");

  await page.locator('input[type="email"]').fill("testadmin@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(SAME_MESSAGE)).toBeVisible();
});

test("forgot password does not reveal unknown emails", async ({ page }) => {
  await page.goto("/admin/forgot-password");

  await page.locator('input[type="email"]').fill("nobody-here@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(SAME_MESSAGE)).toBeVisible();
});

test("reset page without a token shows the incomplete-link message", async ({ page }) => {
  await page.goto("/admin/reset-password");
  await expect(page.getByText("This link is incomplete.")).toBeVisible();
});