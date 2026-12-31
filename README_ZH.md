[English](README.md) | 简体中文

# Code2Video Skill v0.3.0

让 Codex 或 Claude Code 用确定性本地代码拍短片——零抽卡、帧级可控、交付完整源码。你可以直接拿到 MP4，也可以从开箱即用的导演套件（[黏土定格](templates/clay-stopmotion/README.md)、[产品 3D 展示](templates/product-3d/README.md)、[Remotion 总装模板](templates/remotion-starter/story.json)）出发，单独改一个动作、一段字幕或一次运镜；需要外部写实素材时，再按需接入可选视频 API。

**[安装 Skill](#安装-skill)** · [开始创作](#开始创作) · [运行内置样片](#运行内置样片) · [修改镜头](#修改镜头) · [SKILL.md](SKILL.md)

## 一句话生成《生面大逃亡》

新开的 Codex 会话从空目录开始，只收到下面这一句话。短片先在本地完成，作者验收后才公开。

> 请用 `$code2video-skill` 从零制作一部带原创音效的 30 秒黏土定格喜剧短片，讲面包店里一团不想进烤箱的面团如何逃跑，全片不复用任何示例素材，也不对外发布。

[![《生面大逃亡》全片动态预览。面团从烤盘挣脱，踩着擀面杖一路逃跑。点击下载带原声的 MP4。](docs/demo/bun-escape.webp)](https://github.com/zuiho-kai/open-code2video/raw/refs/heads/master/docs/demo/bun-escape.mp4)

**[下载有声原片 MP4](https://github.com/zuiho-kai/open-code2video/raw/refs/heads/master/docs/demo/bun-escape.mp4)** · 30 秒 · 1280 × 720 · 24 fps · 17.7 MB

上方是完整的静音预览。打开原片，听听面团挣脱烤盘时的“啵”声，以及它在擀面杖上越踩越快的九次脚步声。

<details>
<summary>这次创作中，哪些决定是 Codex 自己做的？</summary>

提示词给了主角、动机、时长和风格。面团怎样逃跑、最后藏在哪里，连同八个镜头的机位和节奏，都由 Codex 配合 v0.3.0 自行设计。过程中没有追加创作提示，也没有提供旧片素材。

- **画面**　用 Python 在 Blender 中搭建面包店和角色，拍摄 360 个姿势，每个姿势保留两帧。
- **声音**　用 Python 和 NumPy 合成烤箱铃、脚步和喷嚏等立体声拟音。全片没有对白和配乐。
- **复查**　逐格检查时发现汗珠和五官偶尔异常放大。会话单独重拍了 17 个姿势，再用 Remotion 合成。最终 720 帧均可解码，声音和画面都为 30.000 秒。

仓库收录了[成片](docs/demo/bun-escape.mp4)和[动态预览](docs/demo/bun-escape.webp)。重新输入同一句话时，故事和镜头可能不同。想复现固定画面，可以运行[内置样片](#运行内置样片)。

</details>

## 安装 Skill

选择你使用的助手，在终端运行对应的一条命令。以下写法适用于 Windows PowerShell、macOS 和 Linux。安装后，在你准备存放视频的项目目录里开启新会话。

### Codex

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git "$HOME/.agents/skills/code2video-skill"
```

在 Codex 中输入 `$code2video-skill` 选择技能。若已经安装在 `~/.codex/skills/code2video-skill` 且能找到它，保留现有安装即可。[Codex 技能目录说明](https://developers.openai.com/codex/skills/)

### Claude Code

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git "$HOME/.claude/skills/code2video-skill"
```

在 Claude Code 中输入 `/code2video-skill`，后面跟上你的要求。[Claude Code 技能说明](https://code.claude.com/docs/en/skills)

<details>
<summary>不用 Git、只装到一个项目，或更新已有安装</summary>

- **下载 ZIP**　[下载源码](https://github.com/zuiho-kai/open-code2video/archive/refs/heads/master.zip)，将解压后的 `open-code2video-master` 文件夹改名为 `code2video-skill`，放入上方对应的 `skills` 目录。这个仓库使用 SHA-256 格式，旧版 Git 如果提示不支持该格式，也可用这个方法。
- **只给当前项目用**　把完整文件夹放到项目的 `.agents/skills/code2video-skill/` 或 `.claude/skills/code2video-skill/`。确认打开这个目录就能看到 `SKILL.md`，旁边还有 `scripts/`、`templates/` 和 `references/`。
- **更新**　用 Git 安装的用户可在安装目录运行 `git pull --ff-only`。用 ZIP 安装时，先备份自己的修改，再替换文件。更新后重开会话。

</details>

## 开始创作

在空项目里打开助手，把对应的一行粘贴到对话框。第一次可以先做一条 7 秒短片。

**用 Codex 做跑步周报**

```text
$code2video-skill 只用本地代码做一条 7 秒的跑步周报，用三根柱子依次展示周一 3 公里、周三 5 公里、周六 8 公里，结尾写“下一站，十公里。”，导出 MP4 和可编辑分镜。
```

**用 Claude Code 做倒计时片头**

```text
/code2video-skill 用本地代码制作 7 秒的电影社片头，黑底白字，从 5 倒数到 1，每秒换一个数字，最后两秒让“今晚开映”像放映机亮灯一样浮现，导出 MP4。
```

两个例子都可以换用另一款助手，只需替换开头的技能调用方式。想先看分镜，可以加上“先给我看关键帧拼图，等我确认再导出”。拿到周报后，可以继续说“只把周六改成 10 公里，保留配色、机位和片长，另存新版”。

### 按需准备工具

| 你想做什么 | 本机准备 |
| --- | --- |
| 先写镜头表、生成分镜草图 | Python 3.11 或更高版本。草图脚本只用标准库 |
| 制作动态图表、预览并导出多镜短片 | Node.js 22 或 24、npm、Chrome 或 Chromium、中文字体。预览拼图和逐帧质检还需要 [Python 依赖](requirements.txt) |
| 尝试《生面大逃亡》这样的三维定格片 | 另装 Blender，本片使用 4.5.9。安装 NumPy 后可用 [assets/foley.py](assets/foley.py) 合成立体声拟音 |
| 使用自己的图片、视频或音乐 | 把有权使用的文件放在项目里，在需求中写明文件名和用途。参见[素材导入](references/media.md) |

上述本地流程无需视频生成服务密钥。首次安装依赖需要访问软件源或已有本地缓存。编程助手使用你自己的模型与账号。

## 运行内置样片

仓库自带的 **《窗外是星海》** 是一条可复现的 30 秒样片，包含两段手绘风动画、一张动态图表和一段轨道日出。三段视频与配乐都在模板里，运行时无需 Blender。

### 1. 打开源码目录

已经在含有 `SKILL.md` 的源码根目录时，直接进入第 2 步。要单独保留一份可修改的工作副本，在终端运行以下命令。

```sh
git clone --depth 1 https://github.com/zuiho-kai/open-code2video.git code2video-demo
cd code2video-demo
```

### 2. 安装依赖，生成分镜

建议在源码根目录运行 `python -m venv .venv` 创建虚拟环境。Windows PowerShell 用 `.\.venv\Scripts\Activate.ps1` 激活，macOS 或 Linux 用 `source .venv/bin/activate`。下列命令执行后留在 `templates/remotion-starter` 目录。

```sh
python -m pip install -r requirements.txt
cd templates/remotion-starter
npm ci
npm run typecheck
python ../../scripts/gen_board.py story.json --preview -o out/story.excalidraw
```

打开 `out/proof.jpg` 看 8 张关键帧，检查人物、图表和片尾文字。要编辑分镜，把 `out/story.excalidraw` 拖进 Excalidraw。手工修改的分镜请另存，重新生成会覆盖同名文件。

### 3. 导出并检查

```sh
npm run render
python ../../scripts/check_frames.py out/final.mp4 --story story.json --deep --report out/qa.json
```

| 模板目录下的文件 | 用途 |
| --- | --- |
| `out/final.mp4` | 播放成片 |
| `out/contact.jpg` 和 `out/title.png` | 检查九宫格和原尺寸文字局部 |
| `out/qa.json` | 查看帧数、时间戳、音轨和黑帧检查。`ok` 为 `true` 表示通过 |

<details>
<summary>常见问题和更快的试跑方式</summary>

- **只想先看草图**　在源码根目录运行 `python scripts/gen_board.py templates/remotion-starter/story.json -o out/story.excalidraw`，可跳过 npm 和浏览器。
- **只想导出视频**　在 `templates/remotion-starter` 下依次运行 `npm ci` 和 `npm run render`。这两步使用模板自带的素材。
- **命令找不到**　macOS 或 Linux 可以用 `python3` 替代 `python`。Windows PowerShell 若阻止 `npm.ps1`，把 `npm` 换成 `npm.cmd`。
- **无法启动浏览器**　将 `CHROME_PATH` 指向 Chrome 或 Chromium 可执行文件。预览需要本机进程能通过 `127.0.0.1` 与浏览器通信。
- **质检返回 2**　查看 `out/qa.json` 的 `warnings`，结合拼图定位镜头。确认是有意黑场或淡入淡出后，可加 `--allow-dark` 复验。

</details>

## 修改镜头

在 `templates/remotion-starter` 下运行 `npm run studio`，选择 `Film`。编辑 [story.json](templates/remotion-starter/story.json) 并保存，即可预览效果。按 `Ctrl+C` 退出。

| 想做什么 | 修改与检查 |
| --- | --- |
| 改标题颜色和假设单价 | 将 `titleColor` 改为 `"#ff655f"`，`pricePerSecond` 改为 `1.2`。示例金额变成 36、24、12 元 |
| 改画幅和节奏 | `spec.width` 和 `spec.height` 取偶数，如竖版 1080 × 1920。`spec.fps` 可设为 1–120。每镜的 `seconds` 换算后至少为 1 帧，总时长与 `spec.seconds` 一致。`cue` 和 `look` 分别是镜内动作帧和预览取样帧 |
| 换成新题材 | 换掉 `audio` 和每个 `clip` 的 `src`，或移除不用的镜头。`theme` 设为 `plain` 可去掉星空背景 |
| 调整人物、烟花、笔迹 | [Canvas 双镜生成器](assets/anime/README.md) 固定种子，复用同一套人物曲线，可按帧预览 |
| 调轨道、太阳和流星 | [Three.js 与 GLSL 生成器](assets/orbit/README.md) 可单独输出 PNG 和 MP4 |
| 分析已有音乐 | [音画同步](references/audio.md) 输出镜内重音候选，试听后写入 `cue` |
| 定制新构图 | [镜头字段](references/remotion.md) 和 [总装代码](templates/remotion-starter/Video.tsx) |
| 同步比较两版 | `python ../../assets/compare.py old.mp4 out/final.mp4 story.json -o out/compare.mp4`。传入两条同帧数、同帧率的 16∶9 视频，仅保留右侧声音 |

样片图表假设每秒 1 元，用于说明生成时长与金额的关系。配乐为本项目使用 Sound 生成的原创音轨。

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

## 相关研究与可选集成

| 项目或服务 | 关系与边界 |
| --- | --- |
| Coda-DaVinci | 按任务选择本地代码、3D 渲染或视频生成，与本项目按镜头选工具的思路相近。仓库未集成其路由器。 |
| VibeVideoAgent | 用关键帧拼图做多帧视觉自检，再限次修复。[本项目流程](SKILL.md)规定自动修复最多两轮。 |
| VideoRSI | 在技能层面验证效果。本项目复查实际输出，把可复现的通用规则写入 `references/`。 |
| MiniMax / Hailuo | Kling 之外的可选视频生成 API。可通过 `VIDEO_MODEL` 或 `--model` 指定[兼容的 fal 端点](references/media.md)，凭据由用户提供。 |
| SenseNova-6.8-Code2Video | 已列于 [skills-registry.json](skills-registry.json) 的可选开源代码模型。仅通过宿主配置选择，仓库不包含推理集成或模型权重。 |

## 可选的联网功能

[gen_clip.py](scripts/gen_clip.py) 可离线导入自备 5 秒 MP4，也保留了 Fal 的参考图与 Kling 图生视频接口。真实调用需要用户同意费用与外发素材，详见 [素材说明](references/media.md)。本地验收没有请求真实推理。不得把密钥或任务回执放到 public 或打包目录。代码模型由宿主提供，不包含模型权重。

本仓库原创代码采用 [Apache-2.0](LICENSE)。第三方引擎、软件包和服务各有其使用条款。
