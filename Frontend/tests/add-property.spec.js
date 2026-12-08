import { test, expect } from "@playwright/test";
import path from "path";
import { login } from "./helpers.js";

const PHOTO = path.join(process.cwd(), "tests", "fixtures", "sample.jpg");

test("admin adds a property and it appears as pending", async ({ page }) => {
  const name = `Auto Test Property ${Date.now()}`;

  await login(page);
  await page.goto("/admin/add-property");

  const title = page.locator('input[name="title"]');
  const price = page.locator('input[name="price"]');
  const location = page.locator('input[name="location"]');
  const propertyType = page.locator('select[name="propertyType"]');
  const area = page.locator('input[name="area"]');
  const areaUnit = page.locator('select[name="areaUnit"]');
  const description = page.locator('textarea[name="description"]');
  const mapLink = page.locator('input[placeholder^="https://maps.app.goo.gl"]');

  // Section 1: basic information (mandatory), each value checked after filling
  await title.fill(name);
  await expect(title).toHaveValue(name);

  await price.fill("2500000");
  await expect(price).toHaveValue("2500000");

  await location.fill("Test Location, Chennai");
  await expect(location).toHaveValue("Test Location, Chennai");

    await propertyType.selectOption({ label: "House" });
  await expect(propertyType).toHaveValue(/.+/);

  await area.fill("1200");
  await expect(area).toHaveValue("1200");

  await areaUnit.selectOption({ label: "Sq. Ft." });
  await expect(areaUnit).toHaveValue(/.+/);

  // Section 3: description (mandatory)
  await description.fill("Automated test property.");
  await expect(description).toHaveValue("Automated test property.");

  // Section 4: photo (mandatory)
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(PHOTO);

  // Section 6: Google Maps link (mandatory)
  await mapLink.fill("https://www.google.com/maps/search/?api=1&query=Chennai");
  await expect(mapLink).toHaveValue(/google\.com\/maps/);

  // Submit, then accept the confirmation popup
  await page.getByRole("button", { name: "Add Property" }).click();
  await page.getByRole("button", { name: "Yes, add it" }).click();

  // The success popup appears on the page
  await expect(page.getByText("Property added successfully.")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // The test admin cannot open Pending (needs approvals), so check Manage Properties
  await page.goto("/admin/properties");
  const row = page.locator("tr", { hasText: name });
  await expect(row).toBeVisible();
  await expect(row.getByText("pending")).toBeVisible();
});