import { expect } from "@playwright/test";

export const ADMIN_EMAIL = "testadmin@example.com";
export const ADMIN_PASSWORD = "Test@1234";

export async function login(page) {
  await page.goto("/admin/login");
  await page.getByPlaceholder("Enter admin email").fill(ADMIN_EMAIL);
  await page.getByPlaceholder("Enter password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}