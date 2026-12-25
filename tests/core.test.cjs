const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json"),
  variant = require("../examples/variant.json");
const test = require("node:test");
test("domain oracle", () => {
  const r = analyze(fixture);
  assert.equal(r.summary.distance_m, 2000);
  assert.equal(r.summary.bar_pixels, 200);
  assert.equal(r.summary.bar_width_mm, 25);
  assert.equal(r.details.label, "2 km");
  assert.equal(analyze(variant).summary.distance_m, 100);
  assert.equal(analyze(variant, "km").details.label, "0.1 km");
  assert.match(r.artifact.content, /width="37mm"/);
  assert.throws(() => analyze({ ...fixture, meters_per_pixel: 0 }));
});
test("both examples and deterministic output", () => {
  for (const data of [fixture, variant]) {
    const a = analyze(data, "auto");
    assert.deepEqual(a, analyze(data, "auto"));
    assert.equal(a.schema_version, 1);
    assert.doesNotThrow(() => JSON.stringify(a));
    assert.equal(typeof render(a), "string");
  }
});
test("invalid input", () => {
  assert.throws(() => analyze({}, "auto"));
});
