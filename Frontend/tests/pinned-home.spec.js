import { test, expect } from "@playwright/test";
import path from "path";
import { login } from "./helpers.js";

const PHOTO = path.join(process.cwd(), "tests", "fixtures", "sample.jpg");

test("pinned property appears in the Home page Featured section", async ({ page }) => {
  const name = `Auto Pinned Property ${Date.now()}`;

  // 1. Add a property (mandatory fields only)
  await login(page);
  await page.goto("/admin/add-property");

  await page.locator('input[name="title"]').fill(name);
  await page.locator('input[name="price"]').fill("2200000");
  await page.locator('input[name="location"]').fill("Pinned Test Area, Chennai");
  await page.locator('select[name="propertyType"]').selectOption({ label: "House" });
  await page.locator('input[name="area"]').fill("1100");
  await page.locator('select[name="areaUnit"]').selectOption({ label: "Sq. Ft." });
  await page.locator('textarea[name="description"]').fill("Automated pinned test property.");
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(PHOTO);
  await page
    .locator('input[placeholder^="https://maps.app.goo.gl"]')
    .fill("https://www.google.com/maps/search/?api=1&query=Chennai");

  await page.getByRole("button", { name: "Add Property" }).click();
  await page.getByRole("button", { name: "Yes, add it" }).click();
  await expect(page.getByText(/Property added successfully/)).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // 2. Approve it, so the Home page can show it
  await page.goto("/admin/pending");
  const pendingCard = page.locator(".card", { hasText: name });
  await expect(pendingCard).toBeVisible();
  await pendingCard.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Yes, approve" }).click();
  await expect(page.getByText("is approved and now visible on the website.")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();
    // 3. Pin it on Manage Properties (the pin is a checkbox in the row)
  await page.goto("/admin/properties");
  const row = page.locator("tr", { hasText: name });
  await expect(row).toBeVisible();

  const pin = row.getByRole("checkbox");
  await Promise.all([
    page.waitForResponse((res) => res.url().includes("/api/admin/properties") && res.request().method() !== "GET"),
    pin.click(),
  ]);
  await expect(pin).toBeChecked();
  // 4. The Home page shows it in the Featured section (View more if it is beyond the first 6)
  await page.goto("/");
  const featured = page.locator(".featured-section");
  await expect(featured.locator(".property-grid")).toBeVisible();

  const viewMore = featured.getByRole("button", { name: /View more/ });
  if (await viewMore.count()) {
    await viewMore.click();
  }

  await expect(featured.getByText(name)).toBeVisible({ timeout: 15000 });
});