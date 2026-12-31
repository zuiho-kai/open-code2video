# Product / architecture Local Director Kit

A local Three.js showcase with a layered anodized shell, luminous core, ribs and studio shadows. No API calls, remote textures or audio. The default clip is 1280×720, 24 fps, 6 seconds.

## Run from the repository root

Use an existing Google Chrome installation with WebGL 2. Dependencies match `assets/orbit/`. The exporter never downloads a browser or loads a CDN. If dependencies are missing, install them locally.

```sh
python -m pip install -r assets/orbit/requirements.txt
npm install --prefix templates/product-3d --no-save --package-lock=false three@0.188.0
python templates/product-3d/render.py --preview-frames 0 72 143
python templates/product-3d/render.py --out templates/product-3d/out/product.mp4
```

Preview PNGs appear beside the MP4 as `product-frame-0000.png`, etc. Preview mode skips FFmpeg. To reuse an existing Three.js install, pass `--three path/to/node_modules/three/build`. The exporter also finds the orbit kit local install. Try `--software` if hardware WebGL is unavailable.

```sh
python templates/product-3d/render.py --serve
python templates/product-3d/render.py --fps 30 --seconds 3 --out templates/product-3d/out/short.mp4
```

Open the localhost URL printed by `--serve` for an animated browser preview. Stop and restart the server after changing configuration. This mode needs only Three.js and Python.

## Change the shot

Edit `config.json`, or select another file with `--config`.

| Field | Effect |
| --- | --- |
| `title`, `subtitle` | Left-side typography. Keep copy short to preserve negative space. |
| `accentColor`, `bgColor` | Core, rim light, callouts and studio background. Use hex colors. |
| `palette` | Three hex colors for shell, warm metal and dark layer. |
| `cameraOrbitDeg` | Total camera sweep in degrees. Default 65. |
| `cameraElevation` | Camera elevation in radians. Default 0.32. |
| `callouts` | Each entry has `label`, `value`, `start` and `end`. Times use normalized progress from 0 to 1. |
| `seed` | Integer seed for the top-surface machining marks. |
| `fps`, `seconds`, `width`, `height` | Clip format. Use even dimensions and a whole number of frames. |

`scene.html` imports `./three.module.js`, as in `assets/orbit/orbit.html`. The renderer serves it and `three.core.js` from disk in memory. Browser preview uses the same local modules. `window.__PRODUCT_CONFIG__` overrides built-in defaults. `window.renderAtFrame(frame, totalFrames)` uses zero-based frame numbers and returns a PNG data URL. The capture flag disables the preview loop. Repeated and out-of-order calls produce the same scene state. GPU and font differences can affect pixels across machines.

## Bring it into Remotion

Copy `out/product.mp4` into your Remotion project public directory. When using `templates/remotion-starter`, add a shot to that project `story.json` and retain the clip frame rate.

```json
{"kind":"clip","title":"Product study","seconds":6,"src":"product.mp4"}
```

The supplied `clip` shot shows the rendered title and callouts directly. Add an optional caption in the story if needed. The MP4 has no audio track.

## 中文速记

在仓库根目录运行上面的命令。先用 `--preview-frames 0 72 143` 检查首帧、中间帧和尾帧，再导出 MP4。只改 `config.json` 就能换标题、配色、相机轨道和标注，无需改三维代码。`start`、`end` 是 0 到 1 的进度。`cameraElevation` 单位是弧度。`--serve` 提供本地动态预览，全部依赖从本机读取。将 MP4 放入 Remotion 项目的 `public/`，再用 `clip` 类型和 `src` 文件名引用。
