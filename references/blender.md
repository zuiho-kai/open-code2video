# Blender · 冷暖双灯环绕

以下 `jewel.py` 使用 Blender 4.5 出厂场景。青色和琥珀色面光照亮圆角立方体，相机绕拍约 90°。设 `CLAY = True` 可试黏土定格。主体每两帧换一次姿势（24 fps 下每秒 12 个姿势），相机仍逐帧移动。设 `CATCH = True` 可输出带接地阴影的透明 PNG，供后期合成。

```python
from pathlib import Path
from math import sin, cos
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as project

CLAY, CATCH = False, False

def clay_material():
    mat = bpy.data.materials.new('clay')
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.55,.18,.08,1)
    bsdf.inputs['Roughness'].default_value = .72
    bsdf.inputs['Subsurface Weight'].default_value = .08
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 34
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .18
    bump.inputs['Distance'].default_value = .015
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat

def on_twos(obj, start, end):
    for f in range(start, end+1, 2):
        obj.rotation_euler.z = .25*sin((f-start)*.18)
        obj.keyframe_insert('rotation_euler', index=2, frame=f)
    for curve in obj.animation_data.action.fcurves:
        if curve.data_path == 'rotation_euler' and curve.array_index == 2:
            for key in curve.keyframe_points:
                key.interpolation = 'CONSTANT'

def corners(obj):
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [mesh.matrix_world @ Vector(v) for v in mesh.bound_box]

def check_shot(scene, obj, floor_z, margin=.05):
    cam = scene.camera
    points = corners(obj)
    bottom = min(p.z for p in points)
    if abs(bottom-floor_z) > .001:
        raise ValueError(f'Frame {scene.frame_current}: ground gap {bottom-floor_z}')
    for p in points:
        x,y,z = project(scene, cam, p)
        if not (cam.data.clip_start < z < cam.data.clip_end and
                margin < x < 1-margin and margin < y < 1-margin):
            raise ValueError(f'Frame {scene.frame_current}: outside safe view {x,y,z}')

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
if CLAY:
    m = clay_material()
    on_twos(box, s.frame_start, s.frame_end)
else:
    m = bpy.data.materials.new('ink')
    m.diffuse_color, m.metallic, m.roughness = (.055,.21,.43,1), .42, .24
box.data.materials.clear()
box.data.materials.append(m)
s.frame_set(s.frame_start)
floor_z = min(p.z for p in corners(box))
bpy.ops.mesh.primitive_plane_add(size=40, location=(0,0,floor_z))
bpy.context.object.is_shadow_catcher = CATCH
r.film_transparent = CATCH
r.image_settings.color_mode = 'RGBA'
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
    check_shot(s, box, floor_z)
```

## 预览与输出

先看首、中、末帧的接地阴影、转角高光与构图，再渲染全段。各命令成功后才执行下一条。渲染选项放在脚本之后。与总装并行时可在 `-P` 前加 `-t 4` 限制 CPU 渲染线程。启用 `CATCH` 时直接合成 PNG 序列，下方 MP4 命令会丢弃透明通道。

```sh
blender -b --factory-startup --python-exit-code 1 -P jewel.py -f 1 -f 24 -f 48
blender -b --factory-startup --python-exit-code 1 -P jewel.py -a
ffmpeg -framerate 24 -start_number 1 -i frames/f%04d.png -frames:v 48 -c:v libx264 -pix_fmt yuv420p -crf 16 -an jewel.mp4
```

- 换主体时同步更换材质目标、跟随中心和包围盒。相机朝向改为 `(target-cam.location).to_track_quat('-Z','Y')`，相机位置也加上 `target` 偏移。
- `check_shot` 检查包围盒最低点与地面是否对齐、八角是否在近远裁剪面之间，四边各留 5%。越界先增大绕拍半径。包围盒只能估计接地，倾斜或跳跃时改查接触点和落地帧，另看遮挡与滑步。
- 4 个采样只供试片。若出现高光闪点，增加采样后复查连续帧。示例 48 帧 / 24 fps = 2 秒，序列从 1 开始，转入总装后第一帧编号为 0。替换为其他时长时同步修改帧范围、进度分母和导出帧数。

方法来源为 [NVlabs 的 Blender 批渲染流程](https://github.com/NVlabs/nanolize/blob/main/nano-code2video/skill/references/blender.md) 与 [claude-blender-skill 的相机轨迹、投影和遮挡检查](https://github.com/promptbyprompt/claude-blender-skill/blob/main/skill/scripts/bkit.py)。示例独立编写，不依赖其工具包。
