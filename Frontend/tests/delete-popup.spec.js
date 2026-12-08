import { test, expect } from "@playwright/test";
import { login } from "./helpers.js";

test("delete on Manage Properties uses the site popup, not the browser box", async ({ page }) => {
  let nativeDialogSeen = false;
  page.on("dialog", async (dialog) => {
    nativeDialogSeen = true;
    await dialog.dismiss();
  });

  await login(page);
  await page.goto("/admin/properties");

  await page.getByTitle("Delete").first().click();

  await expect(page.getByText("Delete property")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Delete property")).toHaveCount(0);

  expect(nativeDialogSeen).toBe(false);
});