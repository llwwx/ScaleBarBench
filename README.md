# ScaleBarBench

> Create a physical-distance scale bar for a raster export.

![Actual local browser screenshot](assets/demo.png)

[中文说明](README.zh-CN.md) · [Open index.html](index.html) · [Example A](examples/fixture.json) · [Example B](examples/variant.json)

## Quick start

Download this repository and open `index.html` with a modern browser. No server, build step, account, API key or GPU is needed. Open a local JSON file or paste/edit data, select the analysis control, then download the JSON report. If the operation produces a file (e.g. CSV, SVG or merged text), **Download artifact** saves it separately.

## Input contract

meters_per_pixel from an independently known projected resolution, image_width_px, display_width_mm at publication, target_fraction of image width, unit m/km/auto. Chooses largest 1/2/5 distance <= desired bar width; SVG download.

## Boundaries

Valid for uniform actual ground distance per pixel, not geographic degrees or variable scale in unprojected images. Embed at specified final width. No CRS inference.

Data is synthetic in the examples. Everything runs locally, no network requests or persistent storage. JSON numbers use JavaScript number semantics.

## Development

Node.js 22+; no dependencies.

```sh
npm test
npm run build
```

The shipped HTML inlines `core.cjs` and the UI source; regenerate it after changes. `core.cjs` exposes the domain analyzer and render function for Node consumers. Contributions with reproducible counterexamples are welcome.

License: 0BSD.
