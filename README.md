<div align="center">

<img src="assets/banner.svg" width="100%" alt="ScaleBarBench · From ground distance to printed length.">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/ScaleBarBench/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/ScaleBarBench/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/ScaleBarBench/issues)

**Size a map scale bar from ground resolution and printed width. Compare nearby distances and export an SVG in millimetres.**

</div>

> **One-minute demo** · [Download and extract the ZIP](https://github.com/llwwx/ScaleBarBench/archive/refs/heads/main.zip), open [index.html](index.html) and select **Example A · Regional map**. Everything runs offline.
>
> At 10 m per pixel, a 1,200 px map printed 150 mm wide has a 42 mm target. Example A picks **2 km at 25 mm**. Click **Use 1 km** to regenerate a 12.5 mm scale bar and download the SVG.

Supply a uniform ground resolution. Widths refer to the bar, excluding the SVG margins. [See the input](examples/fixture.json) · [Check the result](examples/print-choices.json)

<a href="assets/demo.png"><img src="assets/demo.png" alt="A 2 km segment takes up 25 mm of a 150 mm printed map." width="100%"></a>

<div align="center">

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Limits](#limits) · [Development](#development) · [License](#license)

</div>

## Why it helps

A map inset can be correct on screen and wrong on paper. Example A shows a 1,200-pixel raster placed at 150 mm in the final layout.

- Resizing the image after drawing a bar changes the physical scale.
- The SVG includes margins beyond the marked distance.
- A degree of longitude has no single fixed length across latitudes.

<img src="assets/concept.svg" alt="Example A · The bar is 25 mm long. The complete SVG is 37 mm wide." width="960">

## Quick start

1. [Download and extract the ZIP](https://github.com/llwwx/ScaleBarBench/archive/refs/heads/main.zip). Open [index.html](index.html) **from the extracted folder**. The single page runs offline without Node.js, an account or a server.
2. Choose **Automatic**. **Example A** returns 2 km. Switch to **Meters** for 2000 m with the same bar length. **Example B** gives 100 m. Place the downloaded SVG at its stated width.
3. Use **Open JSON** or expand **Source JSON** to edit the raw input, then click **Analyze**. **Download report** saves `report.json`. **Export SVG** saves `scale-bar.svg` when available.

**Reading the view** · Change **Print width · mm** and click **Analyze**. Compare the marked length with the full SVG width, which includes both margins.

[Example A](examples/fixture.json) · [Example B](examples/variant.json) · [Browser screenshot](assets/demo.png)

<img src="assets/demo.svg" alt="Node.js · fixture.json · Bar length · 2 km" width="960">

### Compare print sizes

On **Example A**, click **Save print-choices.json** for the [separate diagnostic file](examples/print-choices.json). **Download report** still exports the original v1 report.

The comparison includes the previous, selected and next 1–2–5 distances. `fits` checks the requested fraction. `selectable` also permits a larger target if the bar still fits the full image and numeric limits. Choosing a distance updates `target_fraction` in the editor. Keep the SVG at its stated size when placing it in the final map.

From the project root with Node.js 22 or newer, check `choices[1].width_mm` for Example A using `printChoices`. Expected output is `25`.

```sh
node -p "require('./core.cjs').printChoices(require('./examples/fixture.json')).choices[1].width_mm"
```

## How it works

The distance budget is `meters_per_pixel × image_width_px × target_fraction`. The largest 1–2–5 step within the budget becomes the marked distance. Example A allows 3,360 m and selects 2,000 m.

Divide by ground resolution to obtain 200 image pixels. Multiplying by `150 / 1200` gives 25 mm. Two 6 mm margins bring the full file to 37 mm.

Run the following from the repository root using Node.js 22 or newer.

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'auto').summary)"
```

A small CI check for Example A can use the same analyzer. Save this as `check.cjs` in the repository root and run `node check.cjs`. The condition is specific to this example.

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'auto');
console.log(r.summary);
if (r.summary.bar_width_mm !== 25 || r.details.label !== "2 km") process.exitCode = 1;
```

## Input and output

| Field | Contract |
| --- | --- |
| `meters_per_pixel` | Uniform positive ground resolution up to 10⁶ m/px. |
| `image_width_px` | Integer from 1 to 10⁷. |
| `display_width_mm` | Final image width greater than 0 and at most 5,000 mm. |
| `target_fraction` | Fraction of image width in (0, 1]. Distance budget must be at least 10⁻⁸ m. |

**Distance unit** · `auto` · `m` · `km`. The browser starts at `'auto'`. The API default is `'auto'`.

Example A is a complete input object. Pass the control value as the second argument to `analyze`.

```json
{
  "meters_per_pixel": 10,
  "image_width_px": 1200,
  "display_width_mm": 150,
  "target_fraction": 0.28
}
```

The [expected report](examples/fixture.report.json) uses `schema_version: 1` and contains `summary`, `details` and `artifact`. `summary` reports distance, pixels, bar length in mm and actual width fraction. `details.svg` equals the contents of `scale-bar.svg`. Automatic units change at 1,000 m.

## Limits

Use an independently verified, uniform ground resolution. The tool does not infer a projection or correct for varying scale. Recheck the physical dimensions after layout changes.

The examples are synthetic. Files opened in the browser are limited to 3,000,000 bytes. Data stays in the tab until you save a report. Reports may contain your input values. Use distinct JSON keys and finite numbers. The editor uses JavaScript `JSON.parse` and duplicate keys keep the last value.

## Development

<img src="assets/badges.svg" alt="Node.js 22+ · 0BSD">

[CI](.github/workflows/ci.yml) covers Node.js 22 and 24 on Linux, Windows and macOS. No packages are required.

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

Edit [core.cjs](core.cjs) or [src](src/) and rebuild before committing [index.html](index.html). The diff check detects a stale generated page on a clean checkout. Include a minimal synthetic example in a bug report.

[Tests](tests/) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## License

[0BSD](LICENSE)
