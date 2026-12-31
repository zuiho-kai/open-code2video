# 用已有配乐对齐动作

输入必须是工程中可使用的本地音轨。源码自带样例配乐。新项目没有音频时移除 audio，避免夹带样例声音。

从原模板目录执行以下命令。定位重音和合成拟音需要额外安装 NumPy。

```sh
python -m pip install numpy
python ../../assets/accents.py story.json
```

[定位器](../assets/accents.py) 将音轨转为单声道 24 kHz，每隔 250 个样本分析一次 2,000 样本的 Hann 窗，统计相邻频谱中增加的能量。每镜返回最多九个候选，含镜内帧与相对强度。默认候选至少相隔 0.4 秒。它会捕捉到音符、环境瞬态和鼓点，不能直接当作精确的节拍或语音时间戳。

## 这条片子的操作

- 读第三镜候选，14、44、74、104、134、164 帧附近存在间隔 30 帧的强起音。选择前三个出柱，给观众时间读完，然后第 164 帧强调差额。
- 镜头从全片第 240 帧开始，所以 cue 数组里的 14 对应全片第 254 帧。用原速试听这几个位置，冲击型动作可以让落点对齐重音，逐步出现的柱子可以让起点对齐。
- 改时长或者移动剪点后重新计算候选。按秒转帧用四舍五入，总时间由整数帧决定。不要为修一帧偏差随意给整段配乐变速。
- 只有一条主配乐时片内 Video 默认静音。旁白加入后先保证语句清楚，再给配乐压低音量。查看 --deep 的时长、起始偏移、峰值和 RMS。检测只说明文件层面的同步和能量，仍需试听真实内容。
- 用 [对照工具](../assets/compare.py) 做同长比较时只复用右侧音轨一次，避免相位叠加或响度翻倍。

## 本地拟音

[foley.py](../assets/foley.py) 无需音效素材，输出 48 kHz、16 位双声道 PCM WAV。在模板目录中将以下数组保存为 `events.json`。

```json
[{"type":"pop","time":0.5,"gain":0.8,"seed":7}, {"type":"whoosh","time":2}]
```

`type` 可选 `pop`、`footstep`、`bell`、`whoosh`、`thud`。其余字段可省略。起点 `time` 从全片第 0 秒计，默认 0。线性增益 `gain` 默认 1。种子 `seed` 默认取事件序号（从 0 开始），指定相同种子可复现同一音效。

```sh
python ../../assets/foley.py --demo pop -o pop.wav
python ../../assets/foley.py --events events.json --duration 5 -o public/foley.wav
```

参考 [NVIDIA 音频与镜头对齐](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/audio.md) 与 [OpenMontage 的本地媒体处理](https://github.com/OpenMontageInc/OpenMontage/blob/main/.agents/skills/video-edit/SKILL.md)。
