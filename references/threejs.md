# Three.js · 星环和绕行卫星

需要实时三维遮挡、模型骨骼或相机视差时读本页。将 [orbit 目录](../assets/orbit/README.md) 复制到独立工作目录，按说明准备依赖，把下面的内容保存为同目录的 `saturn.html`。复用 [导出脚本](../assets/orbit/render.py)，场景只负责给出指定帧。

```html
<!doctype html><meta charset="utf-8"><script type="module">
import * as T from './three.module.js'
const {width,height,frames}=window.film
const gpu=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
gpu.setSize(width,height)
gpu.setClearColor(0x081126)
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(36,width/height,.1,30)
const system=new T.Group()
system.rotation.z=.36
scene.add(system)
function ball(radius,color,parent) {
  const globe=new T.Mesh(new T.SphereGeometry(radius,64,32),
    new T.MeshStandardMaterial({color,roughness:.68}))
  parent.add(globe)
  return globe
}
ball(.83,0x449cd7,system)
for (const r of [1.03,1.09,1.18]) {
  const band=new T.Mesh(new T.TorusGeometry(r,.012,8,128),
    new T.MeshBasicMaterial({color:0xf4ba83}))
  band.rotation.x=Math.PI/2
  system.add(band)
}
const orbit=new T.Group()
system.add(orbit)
ball(.15,0xffbb68,orbit).position.x=1.47
const track=new T.NumberKeyframeTrack('.rotation[y]',[0,1],[0,2*Math.PI])
const mixer=new T.AnimationMixer(orbit)
mixer.clipAction(new T.AnimationClip('orbit',1,[track])).play()
const sun=new T.DirectionalLight(0xffd8bb,3)
sun.position.set(3,3,1)
scene.add(sun,new T.HemisphereLight(0xcce7ff,0x394679,1.2))
window.renderFrame=n=>{
  const u=n/frames
  mixer.setTime(u)
  camera.position.set(.38*Math.sin(2*Math.PI*u),1.4,6.4)
  camera.lookAt(0,0,0)
  gpu.render(scene,camera)
  return gpu.domElement.toDataURL()
}
</script>
```

## 预览和交付

```sh
python render.py --scene saturn.html --frame 144
python render.py --scene saturn.html --seconds 2 --width 640 --height 360 --movie --output test/saturn.mp4
python render.py --scene saturn.html --seconds 8 --movie --output final/saturn.mp4
```

- `window.film` 来自驱动。预览第 144 帧时用默认 192 帧，卫星应在前侧。检查第 48 帧被行星挡住，第 96 帧在左侧，首尾衔接没有重复端点。短测试按同一比例看第 12、24、36 帧。
- 轨道组倾斜，卫星偏离转轴，恒星光源独立于运动组。换成本地骨骼动画时把混合器绑定到模型根节点，按 `mixer.setTime(u * clip.duration)` 指定单段时间。若以原速播放则传入 `n/film.fps`。切忌按浏览器运行时长累加。
- 关键帧数组要和轨道维度匹配。旋转标量每刻一个值，四元数每刻四个值。换模型后重扫最大摆幅和近裁切面。驱动只提供 Three.js 核心模块，自备模型和加载器需逐项加入本地文件映射并等加载完毕再导出。

方法来源为 [NVlabs 的逐帧捕获接口](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/threejs.md)、[捕获驱动](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/assets/capture.cjs) 和 [CloudAI-X 的关键帧与混合器用法](https://github.com/CloudAI-X/threejs-skills/blob/main/skills/threejs-animation/SKILL.md)。此处用 Python 在内存中提供本地模块，输出 PNG 帧，无需外部服务。
