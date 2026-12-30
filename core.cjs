"use strict";
const need = (condition, message) => {
  if (!condition) throw Error(message);
};
const finite = (x) => typeof x === "number" && Number.isFinite(x);
const int = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const result = (summary, details, artifact = null) => ({
  schema_version: 1,
  summary,
  details,
  artifact,
});
function table(headers, rows, heat = null) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    headers.map((h) => '<th scope="col">' + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r, i) =>
          "<tr>" +
          r
            .map(
              (v, j) =>
                "<td" +
                (heat && heat[i]?.[j] !== null
                  ? ' style="background:rgba(71,202,180,' +
                    Math.max(0, Math.min(0.75, heat[i][j] * 0.75)) +
                    ')"'
                  : "") +
                ">" +
                esc(v === null ? "—" : v) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}

function analyze(d, unit = "auto") {
  const { meters_per_pixel: m, image_width_px: w, display_width_mm: mm, target_fraction: f } = d;
  need(
    [m, w, mm, f].every(finite) &&
      m > 0 &&
      m <= 1e6 &&
      int(w, 1, 1e7) &&
      mm > 0 &&
      mm <= 5000 &&
      f > 0 &&
      f <= 1 &&
      ["auto", "m", "km"].includes(unit),
    "Invalid scale inputs",
  );
  const goal = m * w * f;
  need(goal >= 1e-8, "Scale too small");
  const exp = Math.floor(Math.log10(goal)),
    base = 10 ** exp,
    dist = Math.max(
      ...[0.5, 1, 2, 5, 10].map((k) => k * base).filter((x) => x <= goal * (1 + 1e-12)),
    ),
    pixel = dist / m,
    physical = (mm * pixel) / w;
  const u = unit === "auto" ? (dist >= 1000 ? "km" : "m") : unit,
    den = u === "km" ? 1000 : 1,
    label = (v) => Number((v / den).toPrecision(8)) + " " + u;
  const parts = 2,
    width = physical,
    height = 9,
    stroke = Math.min(0.25, width / 60),
    nominal = Math.min(3, width / 7),
    // Keep the center label clear of long tick values in forced units.
    midDigits = String(Number((dist / 2 / den).toPrecision(6))).length,
    font = Math.min(nominal, width / (1.35 * (label(dist).length + midDigits / 2 + 0.5))),
    margin = Math.max(4, nominal * 2);
  need(width > 0 && font > 0 && stroke > 0, "Printed scale too small to represent");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    (width + margin * 2) +
    'mm" height="' +
    height +
    'mm" viewBox="' +
    [-margin, 0, width + margin * 2, height].join(" ") +
    '"><rect x="0" y="1" width="' +
    width +
    '" height="3" stroke="#14202b" stroke-width="' +
    stroke +
    '" fill="#fff"/><rect x="0" y="1" width="' +
    width / parts +
    '" height="3" fill="#14202b"/>' +
    [0, 0.5, 1]
      .map(
        (p, i) =>
          '<text x="' +
          p * width +
          '" y="7.5" text-anchor="' +
          (i === 0 ? "start" : i === 2 ? "end" : "middle") +
          '" font-family="sans-serif" font-size="' +
          font +
          '" fill="#14202b">' +
          (i === 0 ? "0" : i === 2 ? label(dist) : Number((dist / 2 / den).toPrecision(6))) +
          "</text>",
      )
      .join("") +
    "</svg>";
  return result(
    { distance_m: dist, bar_pixels: pixel, bar_width_mm: physical, actual_fraction: pixel / w },
    { unit: u, label: label(dist), svg },
    { name: "scale-bar.svg", type: "image/svg+xml", content: svg },
  );
}
function render(r) {
  return (
    '<div class="lightpreview">' +
    r.details.svg +
    "</div><p>Use the exported SVG at its stated millimeter width.</p>"
  );
}

// Neighboring steps are generated from their decade rather than a guessed ratio.
function printChoices(d, unit = "auto") {
  const report = analyze(d, unit);
  const selected = report.summary.distance_m;
  const length = d.meters_per_pixel * d.image_width_px;
  const exponent = Math.floor(Math.log10(selected));
  const series = [];
  for (let i = exponent - 1; i <= exponent + 1; i++)
    for (const k of [1, 2, 5]) series.push(k * 10 ** i);
  const center = series.findIndex((n) => Math.abs(n - selected) <= selected * 1e-12);
  return {
    target_width_mm: d.display_width_mm * d.target_fraction,
    choices: series.slice(center - 1, center + 2).map((distance_m, i) => {
      const fraction = distance_m / length;
      const u = unit === "auto" ? (distance_m >= 1000 ? "km" : "m") : unit;
      const width_mm = d.display_width_mm * fraction;
      return {
        distance_m,
        label: Number((distance_m / (u === "km" ? 1000 : 1)).toPrecision(8)) + " " + u,
        width_mm,
        fraction,
        selected: i === 1,
        fits: fraction <= d.target_fraction * (1 + 1e-12),
        selectable: fraction <= 1 + 1e-12 && distance_m >= 1e-8 && width_mm / 60 > 0,
      };
    }),
  };
}
function renderChoices(x) {
  return (
    '<div class="insight">Target width <strong>' +
    Number(x.target_width_mm.toPrecision(6)) +
    " mm</strong></div>" +
    table(
      ["Distance", "Width (mm)", "Image share", "Layout"],
      x.choices.map((c) => [
        c.label,
        Number(c.width_mm.toPrecision(6)),
        Number((100 * c.fraction).toPrecision(5)) + "%",
        c.selected ? "Selected" : !c.selectable ? "Out of range" : c.fits ? "Fits" : "Over target",
      ]),
    ) +
    '<p class="helper">Use an available distance to set the matching target fraction and rebuild the SVG.</p>'
  );
}

if (typeof module !== "undefined")
  module.exports = { analyze, render, printChoices, renderChoices };
