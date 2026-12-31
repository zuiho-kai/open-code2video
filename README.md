# Code2Video Skill 0.3.0

把一段创意交给编程助手，拿到可改的镜头表、画面源码、Excalidraw 分镜和带质检记录的 MP4。可以只做一个程序镜头，也可以用 Remotion 合成完整作品。模板带齐《窗外是星海》的画面和配乐，复现样片无需视频服务或密钥。

> 烟花夜的教室里，学生最后一笔画出一颗星。星光落到掌心，镜头跟着她的视线进入星海。用三根柱子解释生成画面的成本，最后在轨道日出上留一句话。

## 在助手中使用

将整个源码目录放进项目的 `.agents/skills/code2video-skill`（Codex）或 `.claude/skills/code2video-skill`（Claude Code）。确认目录内第一层是 [SKILL.md](SKILL.md)。新开项目会话，点名使用 code2video-skill。也可以直接按下文运行模板。

尝试一句与样片无关的要求，比如“只用本地代码做一条 7 秒周末跑量回顾，用三根柱子显示 3、5、8 公里，最后写‘下一站，十公里。’”。替换剧本时移除样片的 audio、theme 和 src，避免带入角色、配乐或星空。

## 复现 30 秒样片

使用 Python 3.11+ 虚拟环境、Node.js 22 或 24、npm、中文字体与 Chrome。首次安装依赖需要软件源或本地缓存。以下三行从源码目录开始。

```sh
python -m pip install -r requirements.txt
cd templates/remotion-starter
npm ci
```

在当前目录做首次预览。浏览器不在常见位置时，将 CHROME_PATH 设为可执行文件的完整路径。Windows 若阻止 npm.ps1，可以调用 npm.cmd。

```sh
npm run typecheck
python ../../scripts/gen_board.py story.json --preview -o out/story.excalidraw
```

打开 `out/proof.jpg`，检查笔尖、手掌、图表和片尾的分行。真实帧已嵌入分镜，每镜的标题、时长、说明是可编辑元素，双击组内文字可单独修改。分镜从剧本单向生成，请给手工修改过的画板另存副本。不加 --preview 时可在拿到素材前先生成草图。

```sh
npm run render
python ../../scripts/check_frames.py out/final.mp4 --story story.json --deep --report out/qa.json
npm run studio
```

检查 `out/contact.jpg`、`out/title.png` 和 `out/qa.json`。启动 Studio 后看 Film，在编辑器中保存 [story.json](templates/remotion-starter/story.json) 即可看变化。关闭用 Ctrl+C。需要重做时先另存旧片，再更新分镜与视频。工具输出名会被复用。

## 改片子，从这里入手

| 想做什么 | 修改与检查 |
| --- | --- |
| 改标题颜色和假设单价 | titleColor 改为 #ff655f，pricePerSecond 改为 1.2。示例金额变成 36、24、12 元，末段差额变为 24 元 |
| 改节奏 | 每镜 seconds 决定长度，cue 是镜内动作起始帧，look 是检查帧。合计时长同步改 spec.seconds |
| 调整人物、烟花、笔迹 | [Canvas 双镜生成器](assets/anime/README.md) 固定种子，复用同一套人物曲线，可按帧预览 |
| 调轨道、太阳和流星 | [Three.js 与 GLSL 生成器](assets/orbit/README.md) 可单独输出 PNG 和 MP4，保持左侧暗部留给文字 |
| 分析已有音乐 | [音画同步](references/audio.md) 输出镜内重音候选，试听后写入 cue |
| 定制新构图 | [镜头字段](references/remotion.md) 和 [总装代码](templates/remotion-starter/Video.tsx) |
| 同钟对比前后版本 | `python ../../assets/compare.py old.mp4 out/final.mp4 story.json -o out/compare.mp4`。只保留右侧声音，传入两条相同帧数与帧率的 16:9 视频 |

本例的图表采用每秒 1 元这个假设，仅示意生成秒数和金额之间的关系。内置的三条片源都用本地代码绘制。配乐是本项目上一版已使用的 Sound 原创生成音轨。

## 从公开方法到本地实现

| 公开资料 | 具体吸收的做法 | 在本项目中验证 |
| --- | --- | --- |
| [NVlabs Nano Code2Video](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md) | 固定帧规格、共享几何、按需读取、先看样再整片导出 | [预览驱动](templates/remotion-starter/preview.cjs) 一次打包共用浏览器，[全帧检查](scripts/check_frames.py) 同时查视频、音频、哈希和标题 |
| [Remotion Skills](https://github.com/remotion-dev/skills) | 镜内局部帧、组件拆分、单调插值、媒体分层 | [字幕、Chart、Sequence](templates/remotion-starter/Video.tsx) 和 [动效规则](references/motion-design.md) |
| [Anime Pilot](https://github.com/andrewtdiz/anime-pilot/blob/mainline/.claude/skills/anime-character-in-code/SKILL.md) | 角色比例、眼睑高光、暖色暗面、衣发延迟 | [两段原创二维动画](assets/anime/render.cjs) |
| [Excalidraw Skill](https://github.com/alexanderop/excalidraw-skill) | 元素分层与分组 | [分镜脚本](scripts/gen_board.py) 把检查帧作为内嵌图片，标题和注记独立保存 |
| [Three.js Skills](https://github.com/CloudAI-X/threejs-skills) | 相机、逐帧时间、着色器参数 | [星环](references/threejs.md)、[着色器](references/shader.md) 与 [完整日出场景](assets/orbit/orbit.html) |
| [Blender Scene Builder](https://github.com/promptbyprompt/claude-blender-skill) 与 [Manim Skill](https://github.com/adithya-s-k/manim_skill) | 机位投影检查，数学对象共享坐标系 | [环绕运镜](references/blender.md) 与 [割线趋近切线](references/manim.md) 可独立运行 |
| [OpenMontage](https://github.com/OpenMontageInc/OpenMontage) 与 [FFmpeg Skill](https://github.com/cecil-ia-labs/ffmpeg-dev) | 本地解码、剪辑时钟、音轨选择 | [同帧 A/B](assets/compare.py) 和 [验收规则](references/quality.md) |

原创实现采用上述公开方法，未安装 NVlabs 集群框架，也无需加载第三方 Skill 才能运行样片。[索引](skills-registry.json) 记录所读外部文件的 Git blob 和本地对应页，便于复核。新增条目请同时提供一个可复现的动作或验收样例以及来源和许可证，避免只提交链接。

## 可选的联网功能

[gen_clip.py](scripts/gen_clip.py) 可离线导入自备 5 秒 MP4，也保留了 Fal 的参考图与 Kling 图生视频接口。真实调用需要用户同意费用与外发素材，详见 [素材说明](references/media.md)。本地验收没有请求真实推理。不得把密钥或任务回执放到 public 或打包目录。代码模型由宿主提供，不包含模型权重。

本仓库原创代码采用 [Apache-2.0](LICENSE)。第三方引擎、软件包和服务各有其使用条款。
