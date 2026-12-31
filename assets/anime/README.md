# 从练习册到星海 · 原创镜头源码 0.3

同一名学生在烟花夜写题，最后一笔画成五角星。下一镜从掌心升起一颗星，她抬头看见星环和流星。每段 5 秒、1280 × 720、24 fps、120 帧，H.264 单视频流。两镜留出底部空间供外部剪辑叠字，无配音、音乐、字幕和水印。

## 在本机复现

建议使用 Node.js 20 或以上版本。制作环境为 Node.js 24.24.0，绘图依赖固定为 `@napi-rs/canvas` 0.1.100。安装时保留 npm 可选依赖，以便加载对应平台的绘图库。编码需要带 libx264 的 FFmpeg，原片使用 9.0.2。可从 PATH 读取 `ffmpeg`，也可把环境变量 `FFMPEG` 设为可执行文件的绝对路径。

在解压目录执行以下命令。首次安装需要软件源或本地缓存，渲染本身无需联网、模型凭据、角色图片或付费服务。

```sh
npm install
npm run check
npm run preview
npm run render
```

- `check` 检查语法，并在内存中各画一帧。
- `preview` 在 `output/` 生成两张四格预览。先看动作和构图，再决定是否渲染整段。
- `render` 写入 `shot_01.mp4`、`shot_02.mp4` 和 `reference.png`。每帧以 1920 × 1080 绘制，再用 Lanczos 缩到 720p。参考图从第一镜约 2.78 秒提取，展示人物、校服及教室环境。
- 重跑会覆盖 `output/` 中的同名文件。预览直接以 720p 绘制，与视频截图的抗锯齿和压缩细节有差异。不同系统和编码器构建也可能影响逐像素结果。

只想改一个镜头时可单独执行。帧号从 0 到 119。

```sh
node render.cjs 1 frame 89
node render.cjs 2 frame 99
node render.cjs 2 video
```

## 镜头提示与改稿位置

| 镜头 | 关键帧 | 观察重点与改稿入口 |
| --- | --- | --- |
| 烟花夜自习 | 0、36、72、111 | 先看笔尖和纸面接触，再检查拉开后的桌面、风铃、烟花与表情。`nib` 控制铅笔轨迹，`notebook` 和 `writing` 同时读取它。修改 `classroom` 内的 `pull`、`finish` 调节拉镜与回推。 |
| 星海 | 4、31、62、99 | 掌心升星、抬头眨眼、星环展开、流星倒映在虹膜。用 `starPath` 调星光轨迹，`ringWorld` 调远景，`cosmos` 调镜头推进与人物位置。 |

`render.cjs` 顶部的 `FILM.seed` 统一控制伪随机序列。各层使用独立的数字种子以固定城市灯光、烟花粒子、星云和云层。保持同一镜头的种子不变可逐帧对比。修改种子会改变两镜的细节分布。`SHOTS` 中的中文镜头提示用于日志和复核，`keys` 决定预览取样。实际画面由函数控制。更改提示文字本身不会触发模型生成。

人物用一套 `head`、`shirt`、`drawStudent` 绘制。双发夹、星形饰物、虹膜与腕绳是辨认同一角色的线索。发丝和领巾按不同相位随动作摆动。可用未剪辑的两张预览先确认发丝、手腕和眼睛，再合成字幕。瞳孔位置、视线、笔尖和星光优先于背景细节。

## 方法来源与实际采用范围

- [NVlabs · Nano Code2Video 主技能](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md) 和 [JavaScript / Canvas 参考](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/threejs.md) 启发了按时间求值、固定随机数、先查关键帧再编码的流程。本包使用 Node Canvas 直接绘制，RGBA 帧通过标准输入送入 FFmpeg。未运行其 GPU 集群或调用外部模型。
- [anime-pilot · anime-character-in-code](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/SKILL.md) 提供程序化角色的构建和检查方法。这里把 [五官](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/references/face.md)、[着色](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/references/shading.md) 与 [身体及服饰](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/references/body.md) 的原则用于原创二维曲线。眼睑、虹膜和反光独立动画，皮肤使用暖色暗部，校服使用蓝紫阴影。手部按握笔、张开两种姿态分别绘制，头发和领巾使用延迟摆动。未引入参考项目的角色资产或模型。

这两段适合作为本地可复现的剪辑素材。星空由噪声和轨迹绘制，天体大小及位置按构图安排。
