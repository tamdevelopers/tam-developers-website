import { test, expect } from "@playwright/test";

const API = "http://localhost:5000/api";

// Reads the URL out of the hero layer's background style
const heroUrl = async (locator) => {
  const style = await locator.getAttribute("style");
  const match = style && style.match(/url\("([^"]+)"\)/);
  return match ? match[1] : "";
};

test("hero background shows the first pinned property when no slides are saved", async ({
  page,
  request,
}) => {
  const data = await (await request.get(`${API}/hero`)).json();
  const slides = data.slides || [];
  test.skip(
    slides.length > 0,
    "Hero slides are saved, so the fallback does not apply",
  );

  const list = await (await request.get(`${API}/properties`)).json();
  const pinned = list
    .filter((p) => p.isPinned && p.image)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  test.skip(pinned.length === 0, "No pinned properties to show");

  await page.goto("/");

  const visibleLayer = page
    .locator(".hero .hero-bg")
    .filter({ has: page.locator(":scope") })
    .last();
  await expect(page.locator(".hero")).toBeVisible();

  // Wait for the first slide to be set, then compare its photo to the first pinned property
  await expect
    .poll(async () => heroUrl(page.locator(".hero .hero-bg").nth(1)))
    .toContain(pinned[0].image.split("?")[0].split("/").pop());
});

test("a saved property slide shows that property's photo", async ({
  page,
  request,
}) => {
  const data = await (await request.get(`${API}/hero`)).json();
  const slides = data.slides || [];
  const propertySlide = slides.find(
    (s) => s.slideType === "property" && s.propertyId,
  );
  test.skip(!propertySlide, "No property slide is saved");

  const list = await (await request.get(`${API}/properties`)).json();
  const property = list.find((p) => p.id === propertySlide.propertyId);
  test.skip(!property, "The slide's property is not approved or was removed");

  await page.goto("/");

  const photo = property.image.split("?")[0].split("/").pop();
  await expect
    .poll(async () => heroUrl(page.locator(".hero .hero-bg").nth(1)))
    .toContain(photo);
});
