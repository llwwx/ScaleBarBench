"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");

test("the default browser control reproduces the complete published example", () => {
  const expected = require("../examples/fixture.report.json");
  const snapshot = structuredClone(fixture);
  assert.deepEqual(analyze(fixture, config.default), expected);
  assert.deepEqual(fixture, snapshot);
  assert.doesNotMatch(render(expected), /\b(?:NaN|Infinity|undefined)\b/);
  for (const data of [fixture, variant]) {
    for (const arg of config.options?.map(([v]) => v) ?? [config.min, config.default, config.max]) {
      const r = analyze(data, arg);
      assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
      assert.equal(render(r), render(analyze(data, arg)));
    }
  }
});
test("a non-object root or missing required field cannot produce a report", () => {
  for (const d of [null, false, 0, [], "text"]) assert.throws(() => analyze(d));
  for (const field of Object.keys(fixture)) {
    const data = structuredClone(fixture);
    delete data[field];
    assert.throws(() => analyze(data), field);
  }
});

test("exact 1-2-5 steps, the kilometer switch and scaling the printed image", () => {
  const at = (goal) =>
    analyze({
      meters_per_pixel: goal,
      image_width_px: 1,
      display_width_mm: 150,
      target_fraction: 1,
    });
  for (const [goal, expected] of [
    [1, 1],
    [1.99, 1],
    [2, 2],
    [4.999, 2],
    [5, 5],
    [9, 5],
    [10, 10],
    [999, 500],
    [1000, 1000],
  ])
    assert.equal(at(goal).summary.distance_m, expected);
  assert.equal(at(999).details.unit, "m");
  assert.equal(at(1000).details.unit, "km");
  const scaled = analyze({ ...fixture, display_width_mm: 300 }, "m");
  assert.equal(scaled.summary.bar_pixels, 200);
  assert.equal(scaled.summary.bar_width_mm, 50);
  assert.equal(scaled.details.label, "2000 m");
  assert.equal(scaled.artifact.content, scaled.details.svg);
  assert.match(scaled.details.svg, /width="62mm"/);
});

test("strict numeric inputs, resolution floor and width bounds", () => {
  for (const key of Object.keys(fixture)) {
    for (const v of [true, 0, -1, "2", Infinity, NaN])
      assert.throws(() => analyze({ ...fixture, [key]: v }));
  }
  for (const [key, v] of [
    ["meters_per_pixel", 1e6 + 1],
    ["image_width_px", 1e7 + 1],
    ["image_width_px", 0.1],
    ["display_width_mm", 5001],
    ["target_fraction", 1.1],
  ])
    assert.throws(() => analyze({ ...fixture, [key]: v }));
  assert.throws(() => analyze({ ...fixture, meters_per_pixel: 1e-15 }), /Scale too small/);
  assert.throws(() => analyze(fixture, "mi"));
  assert.equal(
    analyze({
      ...fixture,
      meters_per_pixel: 1e6,
      image_width_px: 1e7,
      target_fraction: 1,
      display_width_mm: 5000,
    }).summary.bar_width_mm,
    5000,
  );
});
