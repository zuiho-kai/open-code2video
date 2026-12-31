# 轨道日出 · 动态背景源文件

供第 22–30 秒片尾使用。完全由本地 Three.js 和原创 GLSL 生成，模拟云带和城市夜灯，无地理精度要求。没有外部纹理、声音、片尾文字或远程生成调用。

## 复现

在本目录运行，使用已装的标准版 Google Chrome 和启用 WebGL 2 的图形环境。实测 Windows、Chrome 150.0.7871.47、Python 3.12.16、Three.js 0.188.0、Playwright 1.66.1、imageio-ffmpeg 0.8.2，编码器 FFmpeg 9.0.2。

新环境仅在缺少依赖且允许安装时运行下列两行。已有依赖可直接跳过。脚本不下载浏览器。

```sh
python -m pip install -r requirements.txt
npm install --no-audit --no-fund
```

```sh
python render.py --frame 138
python render.py --movie
python render.py --movie --seconds 4 --fps 30 --width 640 --height 360 --output preview/fast.mp4
```

预览写入 `preview-138.png`。整片会写入或覆盖当前目录的 `orbit.mp4` 和 9 张 `check-*.png`。已有其他 Three.js 安装时，给命令追加 `--three <已有路径>/node_modules/three/build`。Chrome 的页面和模块请求由 Playwright 在内存中响应，不连接素材服务器。WebGL 不可用时可试 `--software`。不同 GPU 的浮点噪声、色阶和文件哈希可能有差异。

## 画面调整

- `orbit.html` 里的 `center`、`radius` 控制地平线。改动后保持太阳横坐标与球心的距离小于半径。
- `rise`、`corona` 控制太阳位移和光晕。三次 `meteor` 调用依次指定流星起点、出现秒数和速度。
- `safe` 给左侧和底部文字区压暗。坐标原点在左下角，宽高以画面高度为单位。
- 默认帧号从 0 到 191。验收规格为 1280×720、24 fps、8 秒、H.264、yuv420p、无音轨。脚本以 `--seconds × --fps` 计算总帧数，日出和三次流星按比例变速。宽高须为偶数，建议保持 16:9。改为竖屏时请重排主体，避免右侧日出被裁掉。
- 可用 `--scene myscene.html` 换用自定义本地场景。页面可读取 `window.film` 的 width、height、fps、frames，并定义 `window.renderFrame(n)` 返回该帧的 PNG Data URL。场景可从 `./three.module.js` 导入 Three.js，若需其他文件，需在驱动的 `sources` 中明确列出本地依赖。
