# 动效与数据

## 先把时间写在纸上

给每个关键动作一个局部起始帧和到达帧。表内存整数帧，模板在对应组件内部用 `useCurrentFrame()` 求值。离场不要早于最后一行字的阅读结束。遇到两行换行，先完整显示第一行，再让第二行接住语义。

- 稳定读数用有界插值。模板的 rise 使用单调三次贝塞尔，允许负起始差值并把结果限制在 0 到 1。镜头里只靠同一个进度驱动柱高和数字。
- 角色和 UI 的回弹可以短暂越过目标。价格、人次与百分比不能超过真实终值。整数单位中途也四舍五入。
- 画图时 `h = availableHeight * value / max(values, 1)`。每根柱子从同一条基线长出来。全零、相等、五列、长标签和小数至少挑两个极端样本试一次。长单位可以移到副标题。
- 图表比较模式假设从第一栏到最后一栏。只在两栏同口径且时间充足时显示差额。示例中读数开始帧依次为 14、44、74，最后一句在第 164 帧切到差额。改价后同时检查柱高、标签和算式。
- 叠字优先让背景变暗。720p 主字幕从 40px 试起，保留 5% 侧边距。出现长句先分句，避免持续缩字。金句按语义手动换行，标点跟随上一字。
- 颜色传达的是系列身份。需要强调一组时轻微压低旁边的亮度，保留所有数据的可读性。样片第一轮比较态的中栏不透明度为 0.60，复查时提高到 0.84。

实现见 [Chart、Title、Caption、Join](../templates/remotion-starter/Video.tsx)。参考 [Remotion 帧驱动动画](https://github.com/remotion-dev/skills/blob/main/skills/remotion-best-practices/remotion-markup/REFERENCE.md) 及 [NVIDIA 的视觉复查流程](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/SKILL.md)。
