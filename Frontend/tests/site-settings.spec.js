import { test, expect } from "@playwright/test";
import { login } from "./helpers.js";

const CONTACT_FALLBACK =
  "Explore the map below. You can zoom, drag and move around the map.";

// Opens the Contact tab and waits until its form is ready
async function openContactSettings(page) {
  await login(page);
  await page.goto("/admin/settings/contact");

  // The Contact tab is the active one in the settings menu
  await expect(page.getByRole("link", { name: "Contact", exact: true })).toHaveClass(/active/);

  // The Contact form's rich editor is loaded
  await expect(page.locator(".ProseMirror").first()).toBeVisible();
}

test("a Contact page change in Site Settings appears on the public site", async ({
  page,
}) => {
  const newText = `Automated settings test ${Date.now()}`;

  // 1. Change the Contact introduction in Site Settings
  await openContactSettings(page);

  const editor = page.locator(".ProseMirror").first();
  const original = (await editor.innerText()).trim();

  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type(newText);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(/Saved\. Refresh the website/)).toBeVisible();

  // 2. The public Contact page shows the new text
  await page.goto("/contact");
  await expect(page.getByText(newText)).toBeVisible();

  // 3. Put the original text back, so the test leaves the site as it was
  await openContactSettings(page);
  const restoreEditor = page.locator(".ProseMirror").first();
  await restoreEditor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type(original || CONTACT_FALLBACK);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(/Saved\. Refresh the website/)).toBeVisible();
});
