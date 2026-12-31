# 同一镜头表驱动画面与预览

从 [模板](../templates/remotion-starter/story.json) 复制后再改。本模板读取根字段 `title`、`titleColor` 和 `shots`。单价 `pricePerSecond` 可省略，默认 1。可选 `spec` 指定 width、height、fps、seconds。宽高各取 64–7680 的偶数，帧率为 1–120 fps。示例的 `palette` 是按柱子顺序循环的颜色。音频用 public 下的相对路径 `audio`，没有音乐就删除该键。

| 字段 | 实际作用 |
| --- | --- |
| theme | orbit 使用样片的星环和宋体，plain 使用纯色背景，省略时用配色生成抽象线条。换题材时同时移除样例 src 和 audio |
| kind、title、seconds | clip、chart、title、quote 之一。每镜可短于 1 秒，seconds × fps 四舍五入后至少为 1 帧 |
| src | clip 必填，可在 title 或 quote 衬一条无声背景。先验证文件时长覆盖整个镜头 |
| caption | 底部文字。建议短句，先看真实字体宽度。超过 32 字会触发复核 |
| camera | 给导演和画板看的运镜提示。实际运动由镜头源文件实现 |
| look | 镜内相对帧数组，零起算。选 1–3 个姿态。省略时取中点，最后一个入画板 |
| cue | 相对帧数组，按时序排列。clip 为字幕进入和准备退出，后者再留 20 帧。chart 依次为各柱启动和比较启动。quote 为各行文字启动，第三个值供底部字幕 |
| bars、unit | 1–5 项。普通数据全部用 label 和非负 value，统一 unit。示例价格模式全部用 label 和 seconds，金额从根单价计算 |

例如 5 秒、24 fps 的片段有 120 帧。下镜的 `cue: [14]` 在全片第 134 帧触发。不要把 134 再写入该镜。改时长后重算 look 和 cue，检查媒体够长。做渐显时给每个事件预留足够的完成时间。

## 编排

- 由单一计数器逐镜计算 Sequence 的 from 和 durationInFrames。标题、字幕和运动部件各自读局部帧。不要用 setInterval、CSS 动画或可变随机数控制画面。
- 素材用 staticFile 与 @remotion/media。片源默认静音，保留声音时明确背景音如何降音量。用 useVideoConfig 读取 fps 和总帧数。
- 先在编辑器改 story.json，开 `npm run studio` 查看 Film。侧栏默认参数可能只读。需要改构图时才调整 Video.tsx。长期保留的版本复制工程或保存完整 JSON，避免把一次性 CLI 参数当成已保存的编辑。
- 在模板目录运行 `python ../../scripts/gen_board.py story.json --preview -o out/story.excalidraw`。驱动用同一 bundle 和浏览器渲染所有看样帧，文件按全局帧号保存在 out/look，当前有效集合由剧本决定。没有预览需求时纯 Python 画板不依赖 Node。

参考 [Remotion 官方动画与媒体规则](https://github.com/remotion-dev/skills/blob/main/skills/remotion-best-practices/remotion-markup/REFERENCE.md) 和 [渲染指南](https://github.com/remotion-dev/skills/blob/main/skills/remotion-best-practices/remotion-render/REFERENCE.md)。模板使用按帧编排的短句字幕。逐词卡拉 OK 另需带时间戳的文本。
