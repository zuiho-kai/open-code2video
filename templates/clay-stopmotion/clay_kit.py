"""Small deterministic Blender helpers. Importable in ordinary Python."""
import math


def make_clay_material(name, color, roughness=0.58, bump_strength=0.14,
                       subsurface=0.18, seed=0):
    """Create matte clay with fine grain and faint fingerprint rings."""
    import bpy

    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = tuple(color) if len(color) == 4 else (*color, 1.0)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    for names, value in [(('Subsurface Weight', 'Subsurface'), subsurface),
                         (('Subsurface Radius',), (1.0, 0.45, 0.2)),
                         (('Subsurface Scale',), 0.08)]:
        socket = next((shader.inputs.get(n) for n in names if shader.inputs.get(n)), None)
        if socket is not None:
            socket.default_value = value
    coords = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = 48
    noise.inputs['Detail'].default_value = 2
    noise.inputs['Roughness'].default_value = 0.65
    noise.inputs['W'].default_value = (int(seed) % 100000) * 0.173
    rings = nodes.new('ShaderNodeTexWave')
    rings.wave_type = 'RINGS'
    rings.rings_direction = 'Z'
    rings.inputs['Scale'].default_value = 34
    rings.inputs['Distortion'].default_value = 3
    blend = nodes.new('ShaderNodeMixRGB')
    blend.blend_type = 'MIX'
    blend.inputs[0].default_value = 0.12
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = 0.025
    links.new(coords.outputs['Generated'], noise.inputs['Vector'])
    links.new(coords.outputs['Generated'], rings.inputs['Vector'])
    links.new(noise.outputs['Fac'], blend.inputs[1])
    links.new(rings.outputs['Color'], blend.inputs[2])
    links.new(blend.outputs[0], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return material


def set_stepped_keyframe(obj, data_path, frame, value, step=2):
    """Snap down to a zero-based cadence and hold each pose until the next."""
    if not isinstance(step, int) or step < 1 or not math.isfinite(frame):
        raise ValueError('Use a positive integer step and a finite frame')
    snapped = math.floor(frame / step) * step
    parent_path, _, attribute = data_path.rpartition('.')
    owner = obj.path_resolve(parent_path) if parent_path else obj
    setattr(owner, attribute, value)
    obj.keyframe_insert(data_path=data_path, frame=snapped)
    action = obj.animation_data.action
    curves = list(getattr(action, 'fcurves', []))
    # Blender 4.4+ stores curves in layered action channel bags.
    for layer in getattr(action, 'layers', []):
        for strip in layer.strips:
            for bag in getattr(strip, 'channelbags', []):
                curves.extend(bag.fcurves)
    for curve in curves:
        if curve.data_path == data_path:
            for key in curve.keyframe_points:
                key.interpolation = 'CONSTANT'
    return snapped


def setup_stage(backdrop_color=(0.14, 0.25, 0.28, 1.0),
                floor_color=(0.82, 0.62, 0.42, 1.0), shadow_catcher=False):
    """Add a floor, seamless cyclorama, world fill, and three area lights."""
    import bpy
    from mathutils import Vector

    scene = bpy.context.scene
    world = bpy.data.worlds.new('Clay studio world')
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 0.83, 0.69, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.22
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
    floor = bpy.context.object
    floor.name = 'Tabletop'
    floor.data.materials.append(make_clay_material('Warm tabletop', floor_color, bump_strength=0.03))
    floor.is_shadow_catcher = bool(shadow_catcher)
    profile = [(2 + 2 * math.sin(i * math.pi / 48),
                2 - 2 * math.cos(i * math.pi / 48)) for i in range(25)]
    profile.append((4, 8))
    vertices = [(x, y, z) for y, z in profile for x in (-12, 12)]
    faces = [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(profile)-1)]
    mesh = bpy.data.meshes.new('Cyclorama mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    backdrop = bpy.data.objects.new('Curved studio backdrop', mesh)
    scene.collection.objects.link(backdrop)
    backdrop.data.materials.append(make_clay_material('Teal backdrop', backdrop_color, bump_strength=0.02))
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    lights = []
    for name, position, power, size, color in [
        ('Warm key', (-3.5, -4.5, 6), 650, 4, (1, 0.78, 0.58)),
        ('Soft fill', (4, -2, 3.5), 320, 4, (0.74, 0.86, 1)),
        ('Amber rim', (1, 3, 5), 800, 3, (1, 0.68, 0.42)),
    ]:
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.size, data.color = power, size, color
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = position
        light.rotation_euler = (Vector((0, 0, 0.7)) - light.location).to_track_quat('-Z', 'Y').to_euler()
        lights.append(light)
    return {'floor': floor, 'backdrop': backdrop, 'lights': lights}


def check_grounding_and_framing(scene, camera, objects, floor_z=0.0, margin=0.05):
    """Return JSON-safe bbox QA for the current frame, with 1 cm ground tolerance.

    Floating is a report, including intentional jumps. Pass complete assemblies,
    not raised face details. Evaluated bounds include modifiers and parenting.
    """
    import bpy
    from mathutils import Vector
    from bpy_extras.object_utils import world_to_camera_view

    if not 0 <= margin < 0.5:
        raise ValueError('margin must be in [0, 0.5)')
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    tolerance = 0.01
    results = []
    for original in objects:
        obj = original.evaluated_get(depsgraph)
        if obj.type not in {'MESH', 'CURVE', 'SURFACE', 'FONT', 'META'}:
            raise ValueError(f'{original.name} has no supported geometry bounds')
        corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        projected = [world_to_camera_view(scene, camera, corner) for corner in corners]
        min_z = min(p.z for p in corners)
        issues = []
        if min_z > floor_z + tolerance:
            issues.append('floating')
        if min_z < floor_z - tolerance:
            issues.append('floor_clipping')
        if any(p.z < camera.data.clip_start or p.z > camera.data.clip_end
               or not 0 <= p.x <= 1 or not 0 <= p.y <= 1 for p in projected):
            issues.append('out_of_frame')
        if any(not margin <= p.x <= 1-margin or not margin <= p.y <= 1-margin for p in projected):
            issues.append('margin_violation')
        results.append({'object': original.name, 'min_z': float(min_z), 'issues': issues,
                        'world_corners': [list(p) for p in corners],
                        'camera_corners': [list(p) for p in projected]})
    return {'frame': scene.frame_current, 'floor_z': floor_z, 'tolerance': tolerance,
            'margin': margin, 'ok': all(not r['issues'] for r in results), 'objects': results}
