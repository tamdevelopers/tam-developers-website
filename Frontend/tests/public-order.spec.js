import { test, expect } from "@playwright/test";

const API = "http://localhost:5000/api/properties";

test("public API returns properties in position order, not pinned-first", async ({ request }) => {
  const res = await request.get(API);
  expect(res.ok()).toBeTruthy();

  const list = await res.json();
  const positions = list.map((p) => p.displayOrder);

  expect(positions).toEqual([...positions].sort((a, b) => a - b));
});

test("Properties page shows the cards in position order", async ({ page, request }) => {
  const list = await (await request.get(API)).json();
  expect(list.length).toBeGreaterThan(1);

  await page.goto("/properties");
  await expect(page.locator("main")).toContainText(list[0].name);

  const pageText = await page.locator("main").innerText();

  // Where each property's name first appears on the page, in the API's order
  const found = list
    .map((p) => ({ name: p.name, at: pageText.indexOf(p.name) }))
    .filter((item) => item.at >= 0);

  expect(found.length).toBeGreaterThan(1);

  const seen = found.map((item) => item.at);
  expect(seen).toEqual([...seen].sort((a, b) => a - b));
});