---
name: code2video-skill
description: 把创意、脚本或素材做成可编辑视频，规划镜头与声音，按帧绘制程序动画、核对字幕图表并导出 MP4 和 Excalidraw 分镜。用于制作、重剪或对比 Remotion 短片，或以 Canvas、Three.js、GLSL、Blender、Manim 制作单镜素材。
---

# 从镜头表到成片

把输入中的硬要求和艺术选择分开。先决定每个镜头要让观众看哪里、发生什么变化、下一镜接住什么。如果用户只要改一个参数或修一帧，保留工程和未受影响的镜头。

## 按任务取用

本文件所在目录记作 SKILL。只读当前步骤需要的文件。各引擎可独立交付单镜。多镜、图表、字幕或需要 Studio 时用 Remotion 总装。

| 要解决的问题 | 读哪份指导 | 可以直接运行的内容 |
| --- | --- | --- |
| 一句话变成一条叙事线 | [导演与拆镜](references/directing.md) | 模板 story.json |
| 构图、机位、视觉连续性 | [摄影](references/cinematography.md)、[角色与美术](references/visual-style.md) | [Canvas 角色与烟花](assets/anime/README.md) |
| 动效、数字、字幕、局部改稿 | [运动设计](references/motion-design.md)、[总装与镜头字段](references/remotion.md) | [Video.tsx](templates/remotion-starter/Video.tsx) |
| 浏览器三维与着色 | [Three.js](references/threejs.md)、[GLSL](references/shader.md) | [产品 3D 套件](templates/product-3d/README.md)、[轨道日出](assets/orbit/README.md) |
| 实体遮挡、真实投影或公式推导 | [Blender](references/blender.md) 或 [Manim](references/manim.md) | [黏土定格套件](templates/clay-stopmotion/README.md) |
| 合成拟音、对齐已有音乐或验证音轨 | [音画同步](references/audio.md) | [立体声拟音](assets/foley.py)、[重音定位器](assets/accents.py) |
| 质检、复查和交付比较 | [验收](references/quality.md) | [check_frames.py](scripts/check_frames.py) |

## 制作顺序

1. **一次检查环境。** 确认可用引擎、已有素材和中文字体。新项目复制 `templates/remotion-starter`，跳过 node_modules、out、.env 和缓存。在副本安装 npm 锁定依赖。先运行 `python -m venv .venv`，激活虚拟环境后再用 `python -m pip install -r "SKILL/requirements.txt"` 安装依赖，避免 macOS Homebrew 和 Ubuntu 24.04+ 的 PEP 668 `externally-managed-environment` 错误。保留项目已有技术栈。只为用得到的引擎准备额外依赖。
2. **一份镜头表。** 写 `story.json`。先固定分辨率、帧率、总帧数。让每镜自带秒数、用途、素材、字幕、运镜、触发帧 cue 和检查帧 look。画板和渲染都读它。模板为横版 1280×720、24 fps。改画幅时同时调整布局、元数据和验收规格。避免把示例角色或音乐带进无关题材。
3. **准备画面。** 优先用获准的素材和本地代码。角色外形、灯光、镜头数学、排版函数只定义一次。固定种子，所有动作都是指定帧的函数，不能依赖上一次播放位置。程序镜头先查关键姿态再烘焙。免费任务禁用远端素材生成。见 [本地导入与可选服务](references/media.md)。
4. **先看再导出。** 下列命令的 cwd 是工程副本，把 SKILL 替换为真实路径。先执行前两条并打开 `out/proof.jpg`，对照任务逐镜检查。需要手绘式分镜时去掉 `--preview`。保留手工改动过的画板，必要时换输出名。预览合格再执行后两条。

```sh
npm run typecheck
python "SKILL/scripts/gen_board.py" story.json --preview -o out/story.excalidraw
npm run render
python "SKILL/scripts/check_frames.py" out/final.mp4 --story story.json --deep --report out/qa.json --round 0
```

5. **按证据修正。** 看九宫格和原像素标题，听配乐，必要时在 Studio 对照切点两侧。先定位帧号和故障类型，只修对应参数与代码。自动修复总计最多两轮，重检递增到 1、2。单次 CLI 不会记住上次轮次。未解决的异常明确列出。不能用付费重抽代替检查。
6. **交付。** 给出 MP4、源工程、分镜、预览命令和质检结果。报告实际调用、素材来源与限制。对比版本要同一播放时钟、注明哪些变量变了。局部改稿保留原版和缓存，发布另行取得授权。

## 让经验可复用

已有引擎不适用时再查 [索引](skills-registry.json)。核对原文、版本和许可证，先在隔离副本验证具体能力。把实际失败帧、根因、局部修复与复验结果记入项目笔记。只把可重现的通用规则补入对应参考页。不要自动执行陌生代码、安装全局插件或上传素材。
