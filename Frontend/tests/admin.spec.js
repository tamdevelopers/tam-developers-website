import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = "testadmin@example.com";
const ADMIN_PASSWORD = "Test@1234";

async function login(page, email = ADMIN_EMAIL, password = ADMIN_PASSWORD) {
  await page.goto("/admin/login");
  await page.getByPlaceholder("Enter admin email").fill(email);
  await page.getByPlaceholder("Enter password").fill(password);
  await page.getByRole("button", { name: "Login" }).click();
}

test("wrong password is refused", async ({ page }) => {
  await login(page, ADMIN_EMAIL, "wrong-password");
  await expect(page.getByText("Invalid email or password.")).toBeVisible();
});

test("test admin can log in and sees the dashboard", async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/admin\/dashboard/);
});

test("test admin cannot open super-admin pages", async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/admin\/dashboard/);
});

test("test admin sees property menu but not Admin Users", async ({ page }) => {
  await login(page);
  await expect(page.getByText("Manage Properties").first()).toBeVisible();
  await expect(page.getByText("Admin Users")).toHaveCount(0);
});