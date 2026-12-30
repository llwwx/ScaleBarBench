"use strict";
const $ = (id) => document.getElementById(id);
const field = $("input"),
  state = $("status"),
  metrics = $("metrics"),
  chart = $("chart"),
  output = $("output"),
  option = $("option");
let last = null;
let revision = 0;
let pendingRaw = false;

function val() {
  return option.type === "range" ? Number(option.value) : option.value;
}
function clearResults(message, invalid = false) {
  revision++;
  last = null;
  for (const key of ["download", "artifact", "exportExtra"]) $(key).disabled = true;
  for (const el of [metrics, chart, output, $("diagnostic")]) el.replaceChildren();
  $("overview").replaceChildren();
  $("resultBlock").hidden = true;
  state.textContent = message;
  state.className = invalid ? "status error" : "status";
}
function card(key, value) {
  const label = document.createElement("small");
  const labels = {
    distance_m: "Distance (m)",
    bar_width_mm: "Bar width (mm)",
    actual_fraction: "Image share",
  };
  label.textContent = labels[key] ?? key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
  const text = document.createElement("b");
  const rate = ["actual_fraction"].includes(key);
  if (typeof value !== "number") text.textContent = value === null ? "—" : String(value);
  else {
    text.title = String(value);
    text.textContent = rate ? Number((value * 100).toFixed(2)) + "%" : Number(value.toPrecision(6));
    if (text.textContent.length > 9) text.textContent = value.toExponential(3);
  }
  const node = document.createElement("div");
  node.className = "card";
  if (!text.title) text.title = text.textContent;
  node.append(label, text);
  return node;
}
function run() {
  clearResults("Analyzing…");
  if (option.type === "range") $("value").textContent = String(val());
  try {
    const data = JSON.parse(field.value);
    const r = analyze(data, val());
    const extra = printChoices(data, val());
    metrics.replaceChildren(...Object.entries(r.summary).map(([key, value]) => card(key, value)));
    chart.innerHTML = render(r);
    $("diagnostic").innerHTML = renderChoices(extra);
    output.textContent = JSON.stringify(r, null, 2);
    syncFields(data);
    drawOverview(data, r, extra);
    $("resultBlock").hidden = false;
    pendingRaw = false;
    offerDistances(extra);
    last = { report: r, extra };
    $("download").disabled = false;
    $("artifact").disabled = !r.artifact;
    $("exportExtra").disabled = false;
    state.textContent = "Ready · computed locally";
  } catch (error) {
    clearResults("Invalid input · " + error.message, true);
  }
}
function setSample(data, id) {
  field.value = JSON.stringify(data, null, 2);
  for (const key of ["fixture", "variant"]) $(key).setAttribute("aria-pressed", String(id === key));
  run();
}
function edited(message) {
  clearResults(message);
  for (const key of ["fixture", "variant"]) $(key).setAttribute("aria-pressed", "false");
}
function save(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("run").onclick = run;
$("fixture").onclick = () => setSample(samples.fixture, "fixture");
$("variant").onclick = () => setSample(samples.variant, "variant");
option.addEventListener("input", () => {
  if (!pendingRaw) run();
});
field.addEventListener("input", () => {
  pendingRaw = false;
  edited("Edited · run analysis");
});
$("download").onclick = () =>
  last && save("report.json", "application/json", JSON.stringify(last.report, null, 2));
$("exportExtra").onclick = () =>
  last && save("print-choices.json", "application/json", JSON.stringify(last.extra, null, 2));
$("artifact").onclick = () => {
  const artifact = last?.report.artifact;
  if (artifact) save(artifact.name, artifact.type, artifact.content);
};
$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  if (!file) return;
  // Let the same file be selected again after an edit or rejection.
  $("file").value = "";
  edited("Reading file…");
  const id = revision;
  try {
    need(file.size <= 3000000, "File exceeds 3 MB");
    const bytes = await file.arrayBuffer();
    if (id !== revision) return;
    field.value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    run();
  } catch (error) {
    if (id === revision) clearResults("File rejected · " + error.message, true);
  }
});
function offerDistances(x) {
  const buttons = document.createElement("div");
  buttons.className = "actions";
  for (const c of x.choices) {
    if (c.selected || !c.selectable) continue;
    const button = document.createElement("button");
    button.textContent = "Use " + c.label;
    button.addEventListener("click", () => {
      const d = JSON.parse(field.value);
      d.target_fraction = Math.min(1, c.fraction * (1 + Number.EPSILON));
      field.value = JSON.stringify(d, null, 2);
      edited("Scale updated");
      run();
    });
    buttons.append(button);
  }
  $("diagnostic").append(buttons);
}

// Build the overview from the same analysis that drives the downloadable report.
// Insert source values as text, even when a label happens to contain markup.
function drawOverview(data, report, extra) {
  const target = $("overview");
  target.replaceChildren();
  const { details, summary } = report;
  const number = (v) => Number(v.toPrecision(5)).toString();
  function item(parent, tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = String(text);
    parent.append(el);
    return el;
  }
  const heading = item(target, "div", "viewhead");
  function caption(name, note) {
    item(heading, "h3", "", name);
    item(heading, "span", "viewnote", note);
  }

  const ratio = summary.actual_fraction;
  caption("Printed map width", number(data.display_width_mm) + " mm");
  const preview = item(target, "div", "mapwidth");
  const bar = item(preview, "div", "mapbar");
  bar.style.width = 100 * ratio + "%";
  const tick = item(preview, "div", "limit");
  tick.style.left = 100 * data.target_fraction + "%";
  const legend = item(target, "div", "legend");
  item(legend, "span", "swatch", details.label + " · " + number(summary.bar_width_mm) + " mm");
  item(legend, "span", "swatch warning", "Target · " + number(extra.target_width_mm) + " mm");
}

// The form is a second editor for the same JSON, never a second source of results.
const parameters = document.querySelectorAll("[data-input]");
function syncFields(values) {
  for (const x of parameters) x.value = values[x.dataset.input];
}
for (const x of parameters) {
  x.addEventListener("input", () => {
    edited("Edited · run analysis");
    try {
      const data = JSON.parse(field.value);
      // Keep unset values invalid. A blank field must not silently become zero.
      data[x.dataset.input] = Number.isFinite(x.valueAsNumber) ? x.valueAsNumber : null;
      field.value = JSON.stringify(data, null, 2);
    } catch {
      state.textContent = "Fix the JSON before editing the parameters";
      state.className = "status error";
    }
  });
  x.addEventListener("change", run);
}
field.addEventListener("input", () => {
  try {
    syncFields(JSON.parse(field.value));
  } catch {
    for (const x of parameters) x.value = "";
  }
});

$("openFile").addEventListener("click", () => $("file").click());
window.analyze = analyze;
setSample(samples.fixture, "fixture");
