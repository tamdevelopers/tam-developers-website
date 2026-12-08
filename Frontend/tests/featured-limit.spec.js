import { test, expect } from "@playwright/test";

const API = "http://localhost:5000/api/properties";
const PREVIEW = 6;

test("Featured shows 6 pinned properties, and View more shows all of them", async ({ page, request }) => {
  const list = await (await request.get(API)).json();
  const pinned = list
    .filter((p) => p.isPinned)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  // Only meaningful when there are more pinned properties than the preview size
  test.skip(pinned.length <= PREVIEW, "Needs more than 6 pinned properties");

  await page.goto("/");
  const featured = page.locator(".featured-section");
  const grid = featured.locator(".property-grid");
  await expect(grid).toBeVisible();

  // First 6 are shown, in position order
  const firstSix = pinned.slice(0, PREVIEW);
  await expect(grid.locator(".property-card, article")).toHaveCount(PREVIEW);
  await expect(featured.getByText(firstSix[0].name)).toBeVisible();

  // The 7th pinned property is hidden until View more is clicked
  const seventh = pinned[PREVIEW];
  await expect(featured.getByText(seventh.name)).toHaveCount(0);

  // View more reveals every pinned property
  const viewMore = featured.getByRole("button", { name: /View more/ });
  await expect(viewMore).toBeVisible();
  await viewMore.click();

  await expect(grid.locator(".property-card, article")).toHaveCount(pinned.length);
  await expect(featured.getByText(seventh.name)).toBeVisible();

  // Show less collapses it back to 6
  await featured.getByRole("button", { name: "Show less" }).click();
  await expect(grid.locator(".property-card, article")).toHaveCount(PREVIEW);
});