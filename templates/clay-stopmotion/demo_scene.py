"""Render a seeded, 24 fps clay bun hop with two-frame pose holds."""
import argparse
import json
import math
from pathlib import Path
import sys


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out', type=Path, default=Path('out/clay_demo'))
    cli.add_argument('--frames', type=int, default=48)
    cli.add_argument('--seed', type=int, default=7)
    args = cli.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if args.frames < 2:
        cli.error('--frames must be at least 2')
    import bpy
    from mathutils import Vector
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from clay_kit import (check_grounding_and_framing, make_clay_material,
                          set_stepped_keyframe, setup_stage)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 32
    scene.cycles.seed = args.seed
    scene.cycles.use_animated_seed = False
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.resolution_percentage = 100
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 0, args.frames-1
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    if hasattr(scene.render, 'use_motion_blur'):
        scene.render.use_motion_blur = False
    scene.view_settings.view_transform = 'AgX'
    setup_stage()
    dough = make_clay_material('Peach dough', (0.92, 0.58, 0.30, 1), seed=args.seed)
    ink = make_clay_material('Cocoa face', (0.045, 0.018, 0.012, 1), subsurface=0, seed=args.seed+1)
    blush = make_clay_material('Pink cheeks', (0.9, 0.20, 0.16, 1), seed=args.seed+2)
    cream = make_clay_material('Cream folds', (1, 0.79, 0.48, 1), seed=args.seed+3)
    parts = []

    def ellipsoid(name, position, scale, material):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, location=position)
        obj = bpy.context.object
        obj.name, obj.scale = name, scale
        obj.data.materials.append(material)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
        parts.append(obj)
        return obj

    body = ellipsoid('Bun', (0, 0, 0.52), (0.65, 0.52, 0.52), dough)
    for side in (-1, 1):
        ellipsoid('Foot', (side*0.31, -0.19, 0.10), (0.18, 0.22, 0.10), dough)
        ellipsoid('Eye', (side*0.19, -0.493, 0.63), (0.045, 0.035, 0.065), ink)
        ellipsoid('Cheek', (side*0.34, -0.443, 0.47), (0.09, 0.025, 0.045), blush)
    ellipsoid('Smile', (0, -0.522, 0.45), (0.065, 0.021, 0.027), ink)
    for i in (-1, 0, 1):
        fold = ellipsoid('Handmade fold', (i*0.16, 0, 1.015-abs(i)*0.022),
                         (0.028, 0.18, 0.025), cream)
        fold.rotation_euler.z = i*0.28
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    bun = bpy.context.object
    scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.camera_add(location=(3.1, -7, 3))
    camera = bpy.context.object
    camera.name = 'Studio camera'
    camera.rotation_euler = (Vector((0, 0, 0.85))-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type, camera.data.ortho_scale = 'ORTHO', 5.8
    scene.camera = camera
    airborne = set()
    for frame in range(0, args.frames, 2):
        # Two hops on the default 48-frame timeline. Durations scale with --frames.
        beat = (frame*48/args.frames) % 24
        flight = max(0, math.sin(math.pi*(beat-6)/10)) if 6 < beat < 16 else 0
        squash = 0.18 if beat in (2, 4, 16, 18) else 0
        stretch = 0.10*flight
        scale_z = 1-squash+stretch
        scale_xy = 1/math.sqrt(scale_z)
        height = 0.85*flight
        if height > 0.01:
            airborne.add(frame)
        set_stepped_keyframe(bun, 'location', frame, (0, 0, height))
        set_stepped_keyframe(bun, 'scale', frame, (scale_xy, scale_xy, scale_z))
    args.out.mkdir(parents=True, exist_ok=True)
    checks = []
    for frame in range(0, args.frames, 2):
        scene.frame_set(frame)
        report = check_grounding_and_framing(scene, camera, [bun])
        report['expected_airborne'] = frame in airborne
        checks.append(report)
    fatal = [(r['frame'], item['issues']) for r in checks for item in r['objects']
             if any(issue != 'floating' for issue in item['issues'])
             or ('floating' in item['issues'] and not r['expected_airborne'])]
    qa = {'fps': 24, 'frames': args.frames, 'seed': args.seed, 'ready_to_render': not fatal,
          'note': 'Floating during expected_airborne is intentional. All 8 bbox corners are checked.',
          'checks': checks}
    (args.out/'qa_geometry.json').write_text(json.dumps(qa, indent=2)+'\n', encoding='utf-8')
    if fatal:
        raise RuntimeError(f'Geometry QA failed before rendering. See {args.out}/qa_geometry.json')
    scene.frame_set(0)
    scene.render.filepath = str((args.out/'frame_').resolve())
    bpy.ops.wm.save_as_mainfile(filepath=str((args.out/'clay_demo.blend').resolve()))
    bpy.ops.render.render(animation=True)
    print(f'Rendered {args.frames} PNG frames and geometry QA to {args.out}')


if __name__ == '__main__':
    main()
