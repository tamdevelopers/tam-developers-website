import { test, expect } from "@playwright/test";
import path from "path";
import { login } from "./helpers.js";

const PHOTO = path.join(process.cwd(), "tests", "fixtures", "sample.jpg");

test("approved property appears on the public site", async ({ page }) => {
  const name = `Auto Display Property ${Date.now()}`;

  // 1. Add a property (same mandatory steps as the add-property test)
  await login(page);
  await page.goto("/admin/add-property");

  await page.locator('input[name="title"]').fill(name);
  await page.locator('input[name="price"]').fill("3100000");
  await page.locator('input[name="location"]').fill("Display Test Area, Chennai");
  await page.locator('select[name="propertyType"]').selectOption({ label: "House" });
  await page.locator('input[name="area"]').fill("1500");
  await page.locator('select[name="areaUnit"]').selectOption({ label: "Sq. Ft." });
  await page.locator('textarea[name="description"]').fill("Automated display test property.");
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(PHOTO);
  await page
    .locator('input[placeholder^="https://maps.app.goo.gl"]')
    .fill("https://www.google.com/maps/search/?api=1&query=Chennai");

  await page.getByRole("button", { name: "Add Property" }).click();
  await page.getByRole("button", { name: "Yes, add it" }).click();
  await expect(page.getByText("Property added successfully.")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // 2. Approve it on the Pending page
  await page.goto("/admin/pending");
  const card = page.locator(".card", { hasText: name });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Yes, approve" }).click();
  await expect(page.getByText("is approved and now visible on the website.")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // 3. It appears on the public Properties page
  await page.goto("/properties");
  const publicCard = page.locator("article, .property-card, .card", { hasText: name }).first();
  await expect(publicCard).toBeVisible();

  // 4. Its detail page opens with the name and location
  await publicCard.getByRole("link", { name: /View Details/i }).click();
  await expect(page).toHaveURL(/\/property\/\d+/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Display Test Area, Chennai").first()).toBeVisible();
});