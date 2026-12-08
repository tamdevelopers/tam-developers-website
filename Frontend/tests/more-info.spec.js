import { test, expect } from "@playwright/test";
import path from "path";
import { login } from "./helpers.js";

const PHOTO = path.join(process.cwd(), "tests", "fixtures", "sample.jpg");

test("More info rows appear on the property page", async ({ page }) => {
  const name = `Auto Info Property ${Date.now()}`;
  const label = "Facing";
  const value = "East";

  await login(page);
  await page.goto("/admin/add-property");

  // Section 1: basic information (mandatory)
  const title = page.locator('input[name="title"]');
  const price = page.locator('input[name="price"]');
  const location = page.locator('input[name="location"]');
  const propertyType = page.locator('select[name="propertyType"]');
  const area = page.locator('input[name="area"]');
  const areaUnit = page.locator('select[name="areaUnit"]');

  await title.fill(name);
  await price.fill("1800000");
  await location.fill("Info Test Area, Chennai");
  await propertyType.selectOption({ label: "House" });
  await area.fill("1000");
  await areaUnit.selectOption({ label: "Sq. Ft." });

  // Section 2: more info (optional), filled and checked
  const labelBox = page.getByPlaceholder("Label, e.g. Facing").first();
  const valueBox = page.getByPlaceholder("Value, e.g. East").first();
  await labelBox.fill(label);
  await valueBox.fill(value);
  await expect(labelBox).toHaveValue(label);
  await expect(valueBox).toHaveValue(value);

  // Section 3: description (mandatory)
  await page.locator('textarea[name="description"]').fill("Automated more info test property.");

  // Section 4: photo (mandatory)
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(PHOTO);

  // Section 6: Google Maps link (mandatory)
  await page
    .locator('input[placeholder^="https://maps.app.goo.gl"]')
    .fill("https://www.google.com/maps/search/?api=1&query=Chennai");

  // Confirm the form is valid before submitting, so a hidden empty field can't block it
  const formValid = await page.locator("form").evaluate((f) => f.checkValidity());
  expect(formValid, "a required field is still empty").toBe(true);

  await page.getByRole("button", { name: "Add Property" }).click();
  await page.getByRole("button", { name: "Yes, add it" }).click();

  // The site popup shows its title and the success message
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByText(/Property added successfully/)).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // Approve it so the public site shows it
  await page.goto("/admin/pending");
  const card = page.locator(".card", { hasText: name });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Yes, approve" }).click();
  await expect(page.getByText("is approved and now visible on the website.")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();

  // Open the public detail page
  await page.goto("/properties");
  const publicCard = page.locator("article, .property-card, .card", { hasText: name }).first();
  await publicCard.getByRole("link", { name: /View Details/i }).click();
  await expect(page).toHaveURL(/\/property\/\d+/);

  // The More info row appears as a label and value pair
  const row = page.locator("tr", { hasText: label });
  await expect(row).toBeVisible();
  await expect(row.getByText(value)).toBeVisible();
});