"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, printChoices, renderChoices } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");
test("side report is reproducible, serializable and leaves the input unchanged", () => {
  for (const d of [fixture, variant]) {
    const copy = structuredClone(d);
    const x = printChoices(d, config.default);
    assert.deepEqual(d, copy);
    assert.deepEqual(x, JSON.parse(JSON.stringify(x)));
    assert.deepEqual(x, printChoices(copy, config.default));
    assert.doesNotMatch(renderChoices(x), /\b(?:undefined|NaN|Infinity)\b/);
  }
  assert.throws(() => printChoices(null));
});

test("printed alternatives straddle the selected distance and preserve units", () => {
  const plan = printChoices(fixture);
  assert.equal(plan.target_width_mm, 150 * 0.28);
  assert.deepEqual(
    plan.choices.map((c) => c.label),
    ["1 km", "2 km", "5 km"],
  );
  assert.deepEqual(
    plan.choices.map((c) => c.fits),
    [true, true, false],
  );
  assert.equal(plan.choices[1].width_mm, 25);
  assert.equal(printChoices(fixture, "m").choices[2].label, "5000 m");
});
test("step neighbors round-trip to the same SVG distance across decades", () => {
  for (let exponent = -7; exponent <= 10; exponent++) {
    for (const k of [1, 2, 5]) {
      const m = 10 ** exponent * k;
      const d = {
        meters_per_pixel: m / 1e6,
        image_width_px: 1000000,
        display_width_mm: 200,
        target_fraction: 0.8,
      };
      const plan = printChoices(d);
      assert.equal(plan.choices.length, 3);
      for (const c of plan.choices.filter((c) => c.selectable)) {
        const r = analyze({
          ...d,
          target_fraction: Math.min(1, c.fraction * (1 + Number.EPSILON)),
        });
        assert.ok(Math.abs(r.summary.distance_m - c.distance_m) < c.distance_m * 1e-10);
      }
    }
  }
});
test("outside the image or below the numeric floor cannot be selected", () => {
  const tiny = {
    meters_per_pixel: 1e-8,
    image_width_px: 1,
    display_width_mm: 1,
    target_fraction: 1,
  };
  assert.deepEqual(
    printChoices(tiny).choices.map((c) => c.selectable),
    [false, true, false],
  );
  assert.throws(() => printChoices({ ...fixture, display_width_mm: Number.MIN_VALUE }));
});

test("documented diagnostic matches the complete standalone export", () => {
  const expected = require("../examples/print-choices.json");
  assert.deepEqual(printChoices(fixture, config.default), expected);
});
