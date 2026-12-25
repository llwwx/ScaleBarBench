<div align="center">

<img src="assets/banner.zh-CN.svg" alt="ScaleBarBench · 按最终印刷宽度计算地图比例尺。" width="960">

**按最终印刷宽度计算地图比例尺。**

<img src="assets/badges.zh-CN.svg" alt="Node.js 22+ · 0BSD">

[English](README.md) · **简体中文** · [下载 ZIP](https://github.com/llwwx/ScaleBarBench/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/ScaleBarBench/actions/workflows/ci.yml) · [反馈问题](https://github.com/llwwx/ScaleBarBench/issues)

[使用场景](#使用场景) · [快速开始](#快速开始) · [计算方法](#计算方法) · [输入与输出](#输入与输出) · [适用边界](#适用边界) · [开发验证](#开发验证) · [许可](#许可)

</div>

## 使用场景

屏幕上的地图比例尺正确，印刷后却可能失准。示例 A 把 1,200 像素宽的栅格图按 150 mm 宽度排版。

- 先画比例尺再单独缩放图像会改变物理比例。
- SVG 文件宽度还包括标尺两侧的留白。
- 同样的经度跨度在不同纬度对应的地面距离不同。

<img src="assets/concept.zh-CN.svg" alt="示例 A · 比例尺本体长 25 mm，包含留白的 SVG 总宽为 37 mm。" width="960">

## 快速开始

1. [下载并解压 ZIP](https://github.com/llwwx/ScaleBarBench/archive/refs/heads/main.zip)，在解压目录内双击 [index.html](index.html)。页面可独立离线运行，无需安装 Node.js、注册账号或启动服务器。
2. 选择 **Automatic**，**Example A** 得到 2 km。切换为 **Meters** 后显示 2000 m，几何尺寸不变。**Example B** 得到 100 m。插入时请使用 SVG 标注的完整宽度。
3. 用 **Open local JSON** 载入本地 JSON，也可直接修改输入框。点击 **Analyze**，再用 **Download report** 保存 `report.json`。有可导出的结果时，点击 **Download artifact** 另存 `scale-bar.svg`。

[示例 A](examples/fixture.json) · [示例 B](examples/variant.json) · [浏览器截图](assets/demo.png)

<img src="assets/demo.zh-CN.svg" alt="Node.js · fixture.json · 比例尺长度 · 2 km" width="960">

## 计算方法

距离上限为 `meters_per_pixel × image_width_px × target_fraction`。在不超过上限的 1、2、5 乘十的整数次幂序列中取最大值。示例 A 上限为 3,360 m，选用 2,000 m。

按地面分辨率折算为 200 个图像像素。再乘 `150 / 1200` 得到 25 mm。两侧各加 6 mm 留白，文件总宽为 37 mm。

在仓库根目录使用 Node.js 22 或以上版本运行以下命令。

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'auto').summary)"
```

可把以下代码保存为仓库根目录的 `check.cjs`，运行 `node check.cjs` 接入 CI。断言针对示例 A，换数据时应相应调整。

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'auto');
console.log(r.summary);
if (r.summary.bar_width_mm !== 25 || r.details.label !== "2 km") process.exitCode = 1;
```

## 输入与输出

| 字段 | 约束 |
| --- | --- |
| `meters_per_pixel` | 均匀正地面分辨率，至多 10⁶ m/px。 |
| `image_width_px` | 1 到 10⁷ 的整数。 |
| `display_width_mm` | 排版后的图像宽度，大于 0 且不超过 5,000 mm。 |
| `target_fraction` | 图像宽度占比，范围 (0, 1]。距离上限至少为 10⁻⁸ m。 |

**Distance unit** · `auto` · `m` · `km`. 网页初始值为 `'auto'`，API 默认值为 `'auto'`。

示例 A 是完整的输入对象。调用 `analyze` 时把控件值作为第二个参数传入。

```json
{
  "meters_per_pixel": 10,
  "image_width_px": 1200,
  "display_width_mm": 150,
  "target_fraction": 0.28
}
```

[预期报告](examples/fixture.report.json) 的版本为 `schema_version: 1`，包含 `summary`、`details` 和 `artifact`。`summary` 给出距离、像素数、标尺毫米长度与实际宽度占比。`details.svg` 与 `scale-bar.svg` 内容一致。自动单位在 1,000 m 处切换。

## 适用边界

请提供经独立核实且均匀的地面分辨率。工具无法推断投影或修正空间比例变化。更改版面后请复核物理尺寸。

示例使用合成数据。浏览器打开的文件上限为 3,000,000 字节。输入在当前标签页内处理，导出的报告可能包含输入值。请使用唯一的 JSON 键和有限数值。编辑器使用 JavaScript 的 `JSON.parse`，重复键只保留最后一个值。

## 开发验证

[CI](.github/workflows/ci.yml) 覆盖 Linux、Windows、macOS 及 Node.js 22、24，无需安装第三方包。

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

修改 [core.cjs](core.cjs) 或 [src](src/) 后，重新生成并一同提交 [index.html](index.html)。在干净的检出目录运行上述检查，可发现生成页与源码不同步的问题。反馈问题时请附最小合成示例。

[测试](tests/) · [贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

## 许可

[0BSD](LICENSE)
