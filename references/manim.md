# Manim CE · 让割线落到切线上

只有公式推导、函数图像或依赖坐标变换的几何镜头才读本页。先运行 `python -m manim --version` 核对 Community 版。示例 `secant.py` 用 Pango 的 `Text` 排标题，无需 LaTeX。若环境未装 Manim，可用同一套坐标公式在总装工程中画 SVG。

```python
from manim import *

class Secant(Scene):
    def construct(self):
        ax = Axes(x_range=[0,2.5,.5], y_range=[0,5,1],
                  x_length=8, y_length=4.5, tips=False)
        graph = ax.plot(lambda x: x*x, x_range=[0,2.22], color=BLUE_B)
        title = Text("y = x²", font_size=42).to_edge(UP)
        fixed = Dot(ax.c2p(1,1), color=YELLOW)
        b = ValueTracker(2.1)
        moving = Dot(color=TEAL_A)
        line = Line(color=GOLD)
        def align(obj):
            slope = 1 + b.get_value()
            def point(x):
                return ax.c2p(x, 1 + slope*(x-1))
            obj.put_start_and_end_on(point(.70), point(2.20))
        def place(obj):
            x = b.get_value()
            obj.move_to(ax.c2p(x, x*x))
        line.add_updater(align, call_updater=True)
        moving.add_updater(place, call_updater=True)
        self.add(ax, graph, title, b, line, moving, fixed)
        self.wait(.5)
        self.play(b.animate.set_value(1), run_time=2.5, rate_func=smooth)
        moving.clear_updaters()
        line.clear_updaters()
        self.remove(moving)
        self.wait(1)
```

```sh
python -m manim render -r 640,360 --fps 24 --media_dir review secant.py Secant
python -m manim render -r 1280,720 --fps 24 --media_dir delivery secant.py Secant
```

## 控制节奏和验证

- 先留 12 帧让观众找到黄点，再用 60 帧让青点靠近，最后保持 24 帧。以实际输出路径为准，将 `Secant.mp4` 作为 4 秒无配乐镜头放入工程。核对 96 帧以及底部字幕区。用总装字幕解释“青点靠近黄点，割线斜率趋近 2”。
- 曲线、点和直线共用 `ax.c2p`，斜率按数据坐标计算。过 (1, 1) 与 (b, b²) 的斜率先约成 b + 1，抵达 b = 1 时得到极限 2，避免直接计算 0/0。抽查 b = 2、1.5、1 时，直线须经过固定点，斜率依次为 3、2.5、2。最终切线为 y = 2x − 1。
- 公式复杂时先确认 TeX 和 dvisvgm 可用。用 `MathTex("y", "=", "x^2")` 隔离可匹配项，再以 `TransformMatchingTex` 变形。中文用已安装的中文字库或单独叠加。不要在每帧更新器里编译公式。

方法来源为 [NVlabs 的 Python 分镜与时长控制](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/python2d.md)、[Manim Skill 更新器示例](https://github.com/adithya-s-k/manim_skill/blob/main/skills/manimce-best-practices/examples/updater_patterns.py)、[坐标轴规则](https://github.com/adithya-s-k/manim_skill/blob/main/skills/manimce-best-practices/rules/axes.md) 与 [Manim CE 导出参数](https://docs.manim.community/en/stable/guides/configuration.html)。
