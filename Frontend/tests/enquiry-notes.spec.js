import { test, expect } from "@playwright/test";
import { login } from "./helpers.js";

test("admin adds a note to an enquiry and edits it within 3 hours", async ({
  page,
}) => {
  const customer = `Auto Note Customer ${Date.now()}`;
  const firstNote = "Called the customer, interested in a site visit.";
  const editedNote = "Called the customer. Site visit booked for Saturday.";

  // 1. Create an enquiry through the public property page
  await page.goto("/properties");
  await page.locator('a[href^="/property/"]').first().click();
  await expect(page).toHaveURL(/\/property\//);

  await page.getByPlaceholder("Your name").fill(customer);
  await page.getByPlaceholder("Phone number").fill("9999999999");
  await page
    .getByPlaceholder("Your message")
    .fill("Automated note test enquiry.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(
    page.getByText("Thank you. Our team will contact you soon."),
  ).toBeVisible();

  // 2. Open the enquiry's notes from the admin list
  await login(page);
  await page.goto("/admin/enquiries");

  const row = page.locator("tr", { hasText: customer });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "View" }).click();
  // 3. Add a note
  await page
    .getByPlaceholder("Write what was discussed with the customer...")
    .fill(firstNote);
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText(firstNote)).toBeVisible();

  // 4. Edit the note inside the popup (allowed within 3 hours of creating it)
  const noteBlock = page.locator("div", { hasText: firstNote }).last();
  await noteBlock.getByRole("button", { name: "Edit" }).click();

  const editBox = page.locator("textarea").last();
  await editBox.fill(editedNote);
  await page
    .getByRole("button", { name: /^Save$/ })
    .last()
    .click();

  await expect(page.getByText(editedNote)).toBeVisible();
  await expect(page.getByText(/Edited by/)).toBeVisible();
});
