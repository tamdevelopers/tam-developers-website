// Checks that seed rows -> database-shaped rows -> API output
// gives back the same data as the original properties.json.
// Run with: npm test   (no database needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSeedRows, TABLE_COLUMNS } from "../scripts/seedRows.js";
import { toPropertyDTO } from "../src/services/propertyMapper.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const original = JSON.parse(
  fs.readFileSync(path.join(here, "..", "seed", "properties.json"), "utf8"),
);

// Turn an array row into an object keyed by column name, like mysql2 returns
const asObject = (table, values) =>
  Object.fromEntries(TABLE_COLUMNS[table].map((col, i) => [col, values[i]]));

const rows = buildSeedRows(original);

// Build the API output for every property, the same way the service does
const apiOutput = rows.properties.map((values) => {
  const row = asObject("properties", values);
  const id = row.id;
  const pick = (table) =>
    rows[table]
      .filter((r) => r[0] === id)
      .map((r) => asObject(table, r));
  return toPropertyDTO(
    {
      ...row,
      posted_at: row.posted_at,
    },
    {
      images: pick("property_images"),
      surveys: pick("property_survey_numbers"),
      plots: pick("property_plots").map((p) => p),
      roads: pick("property_road_details").map((r) => ({ description: r.description })),
      nearby: pick("property_nearby_places"),
      tags: pick("property_tags"),
    },
  );
});

test("every property is imported", () => {
  assert.equal(apiOutput.length, original.length);
});

test("ids and codes are kept, so old frontend links still work", () => {
  original.forEach((p, i) => {
    assert.equal(apiOutput[i].id, p.id);
    assert.equal(apiOutput[i].propertyId, p.propertyId);
  });
});

test("core fields round-trip unchanged", () => {
  original.forEach((p, i) => {
    const out = apiOutput[i];
    assert.equal(out.name, p.name);
    assert.equal(out.location, p.location);
    assert.equal(out.type, p.type);
    assert.equal(out.listingType, p.listingType);
    assert.equal(out.price, p.price);
    assert.equal(out.area, p.area);
    assert.equal(out.postedAt, p.postedAt);
    assert.equal(out.isFeatured, Boolean(p.isFeatured));
    assert.equal(out.image, p.image);
  });
});

test("lists keep their values and order", () => {
  original.forEach((p, i) => {
    const out = apiOutput[i];
    assert.deepEqual(out.images, p.images ?? [p.image]);
    assert.deepEqual(out.surveyNumbers, p.surveyNumbers ?? []);
    assert.deepEqual(out.roadDetails, p.roadDetails ?? []);
    assert.deepEqual(out.nearbyLocations, p.nearbyLocations ?? []);
    assert.deepEqual(out.distanceDetails, p.distanceDetails ?? []);
    assert.deepEqual(out.amenities, p.amenities ?? []);
    assert.deepEqual(out.features, p.features ?? []);
  });
});

test("plots keep plot number, area and survey number", () => {
  original.forEach((p, i) => {
    const expected = (p.plots ?? []).map((x) => ({
      plotNumber: x.plotNumber,
      areaSqFt: x.areaSqFt,
      surveyNumber: x.surveyNumber ?? "",
    }));
    assert.deepEqual(apiOutput[i].plots, expected);
  });
});

test("approval and contact are kept", () => {
  original.forEach((p, i) => {
    const out = apiOutput[i];
    if (p.approval?.type) {
      assert.equal(out.approval.type, p.approval.type);
      assert.equal(out.approval.approvalNumber, p.approval.approvalNumber);
    } else {
      assert.equal(out.approval, null);
    }
    assert.equal(out.contact.name, p.contact.name);
    assert.equal(out.contact.phone, p.contact.phone);
    assert.equal(out.contact.email || null, p.contact.email || null);
  });
});

test("'None' placeholders are stored as NULL", () => {
  const withNone = original.filter((p) => p.furnishing === "None");
  for (const p of withNone) {
    const values = rows.properties.find((r) => r[0] === p.id);
    assert.equal(asObject("properties", values).furnishing, null);
  }
});

test("property types get readable labels", () => {
  const plot = apiOutput.find((p) => p.type === "plot");
  assert.equal(plot.propertyType, "Residential Plot");
  const farm = apiOutput.find((p) => p.type === "farm_house");
  assert.equal(farm.propertyType, "Farm House");
});
