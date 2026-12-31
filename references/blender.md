# Blender · 冷暖双灯环绕

物体需要真实遮挡、投影、景深或绕拍时读本页。先在独立后台进程用基础几何试机位。以下 `jewel.py` 使用 Blender 4.5 的出厂场景，给默认立方体倒圆角，以青色大面光勾左沿，用琥珀背光扫过侧面。相机先加速再减速，绕约 90°，同时降低俯角。

```python
from pathlib import Path
from math import sin, cos
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as project

s = bpy.context.scene
r = s.render
r.engine = 'CYCLES'
s.cycles.samples = 4
s.cycles.use_denoising = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1280, 720, 100
r.fps, s.frame_start, s.frame_end = 24, 1, 48
r.image_settings.file_format = 'PNG'
r.filepath = str(Path('frames/f####').resolve())
box, cam = s.objects['Cube'], s.camera
s.objects['Light'].hide_render = True
bevel = box.modifiers.new('soft', 'BEVEL')
bevel.width, bevel.segments = .16, 5
m = bpy.data.materials.new('ink')
m.diffuse_color, m.metallic, m.roughness = (.055,.21,.43,1), .42, .24
box.data.materials.clear()
box.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=40, location=(0,0,-1))
for pos, rgb in [((-3,-4,5),(.46,.86,1)), ((3,1,3),(1,.41,.12))]:
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.data.energy, lamp.data.size, lamp.data.color = 700, 3, rgb
    lamp.rotation_euler = (-lamp.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens, cam.rotation_mode = 52, 'QUATERNION'
for f in range(1,49):
    u = (f-1)/47
    a = -.76 + 1.58*u*u*(3-2*u)
    cam.location = (10*sin(a),-10*cos(a),3.4-u)
    cam.rotation_quaternion = (-cam.location).to_track_quat('-Z','Y')
    for channel in ('location','rotation_quaternion'):
        cam.keyframe_insert(channel,frame=f)
for f in range(1,49):
    s.frame_set(f)
    for v in box.bound_box:
        x,y,z = project(s,cam,box.matrix_world @ Vector(v))
        assert z > 0 and .05 < x < .95 and .05 < y < .95, (f,x,y,z)
```

## 预览与输出

在副本里执行。先看首、中、末帧的接地阴影、转角高光与构图，再渲染全段。各命令成功后才执行下一条。脚本报错须返回非零码，渲染选项放在脚本之后。与总装并行时可在 `-P` 前加 `-t 4` 限制 CPU 渲染线程。

```sh
blender -b --factory-startup --python-exit-code 1 -P jewel.py -f 1 -f 24 -f 48
blender -b --factory-startup --python-exit-code 1 -P jewel.py -a
ffmpeg -framerate 24 -start_number 1 -i frames/f%04d.png -frames:v 48 -c:v libx264 -pix_fmt yuv420p -crf 16 -an jewel.mp4
```

- 换主体时同步更换材质目标、跟随中心和包围盒。相机朝向改为 `(target-cam.location).to_track_quat('-Z','Y')`，相机位置也加上 `target` 偏移。
- 本例要求八个角在相机前方，四边各留 5%。越界先增大半径。投影测试看不到遮挡、穿插或脚底滑动，运动角色还要核对触地帧和最大摆幅。
- 4 个采样只供试片。若出现高光闪点，增加采样后复查连续帧。示例 48 帧 / 24 fps = 2 秒，序列从 1 开始，转入总装后第一帧编号为 0。替换为其他时长时同步修改帧范围、进度分母和导出帧数。

方法来源为 [NVlabs 的 Blender 批渲染流程](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/blender.md) 与 [claude-blender-skill 的相机轨迹、投影和遮挡检查](https://github.com/promptbyprompt/claude-blender-skill/blob/main/skill/scripts/bkit.py)。示例独立编写，不依赖其工具包。
