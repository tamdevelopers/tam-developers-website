import { test, expect } from "@playwright/test";
import { login } from "./helpers.js";

test("enquiry from a property page appears in admin Enquiries", async ({ page }) => {
  const customer = `Auto Customer ${Date.now()}`;

  // Open the first property from the public Properties page
  await page.goto("/properties");
  await page.locator('a[href^="/property/"]').first().click();
  await expect(page).toHaveURL(/\/property\//);

  await page.getByPlaceholder("Your name").fill(customer);
  await page.getByPlaceholder("Phone number").fill("9999999999");
  await page.getByPlaceholder("Your message").fill("Automated test enquiry.");
  await page.getByRole("button", { name: "Send enquiry" }).click();

  await expect(page.getByText("Thank you. Our team will contact you soon.")).toBeVisible();

  // Check the admin side
  await login(page);
  await page.goto("/admin/enquiries");
  await expect(page.getByText(customer).first()).toBeVisible();
});