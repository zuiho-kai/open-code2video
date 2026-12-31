# GLSL · 让太阳从弧形地平线后升起

全屏发光、烟雾、银河或流星背景读本页。复制 [orbit 工程](../assets/orbit/README.md)，按说明准备环境。直接运行 `python render.py --movie` 可得到完整 8 秒背景。需要极简版时复制 [orbit.html](../assets/orbit/orbit.html) 为 `limb.html`，只替换 `fragmentShader` 两个反引号之间的内容。

```glsl
uniform vec2 screenSize;
uniform float clock;
void main(){
    vec2 uv=gl_FragCoord.xy/screenSize.y;
    vec2 center=vec2(screenSize.x/screenSize.y+.10,-1.05);
    vec2 d=uv-center;
    float h=length(d)-1.60;
    float aa=max(fwidth(h),.0001);
    float day=smoothstep(0.,8.,clock);
    float x=-.43;
    float y=sqrt(1.60*1.60-x*x);
    vec2 v=d-vec2(x,y-.02+.065*day);
    float sky=smoothstep(-aa,aa,h);
    vec3 color=mix(vec3(.01,.04,.10),vec3(.04,.05,.14),sky);
    color+=vec3(.16,.68,1.)*(exp(-abs(h)*68.)+.45*exp(-abs(h)*380.));
    color+=vec3(1.,.54,.24)*(.1+.9*day)*exp(-length(v)*9.);
    color+=vec3(1.,.89,.67)*sky*(1.-smoothstep(.018-aa,.018+aa,length(v)));
    gl_FragColor=vec4(color,1.);
}
```

```sh
python render.py --scene limb.html --frame 156
python render.py --scene limb.html --movie --output test/limb.mp4
```

## 调光和画面检查

1. 原点在左下角。两轴同除像素高度，避免横屏把太阳拉扁。半径 1.60 用于弧面距离和太阳初始高度两处，改动时保持一致。让 `abs(x)` 小于半径，以免根号内出现负数。
2. `h` 在地表上方为正。用它裁掉地平线下的太阳，再叠加光晕。两层指数衰减分别画蓝色大气和细亮边。若边缘爬动，先用 `fwidth` 控制过渡宽度，再调增益。此处直接写显示颜色。若换成线性光照，末尾再做一次输出色彩转换。
3. `clock` 为 0 到 8 的镜头时间，改时长会按比例变速。星云用位置连续的噪声，星点固定在格子内，仅用时间调亮度和视差。勿每帧重抽随机数。完整版的 `safe` 负责压暗左侧和底部字幕区。
4. 看刚露出地平线前后各两帧、最高亮帧和片尾。避免高光淹没字、单帧闪烁和裁切。浏览器 PNG 已正向，无需翻转。若改为读 OpenGL 原始帧，先用上下不对称的测试图核对方向，必要时在编码时做一次 `vflip`。

方法来源为 [NVlabs 的全屏着色与原始帧管线](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/moderngl.md) 及 [CloudAI-X 的 ShaderMaterial 与色彩处理](https://github.com/CloudAI-X/threejs-skills/blob/main/skills/threejs-shaders/SKILL.md)。示例使用 Three.js WebGLRenderer，未引入 ModernGL。
