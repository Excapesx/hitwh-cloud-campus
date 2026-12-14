import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


LAYER_ORDER = {
    "地形": "01 地形",
    "道路": "02 道路",
    "园路": "03 园路",
    "水面": "04 水面",
    "校园建筑": "05 校园建筑",
    "主楼中轴景观": "06 主楼中轴景观",
    "运动场地": "07 运动场地",
    "园林": "08 园林与附属设施",
    "树木": "09 树木",
    "校外背景": "10 校外背景",
    "机位": "11 机位",
    "树种近景母版": "12 树种近景母版",
}


def link_only(obj, collection):
    collection.objects.link(obj)
    for previous in list(obj.users_collection):
        if previous != collection:
            previous.objects.unlink(obj)


def collect_layers(scene):
    roots = sorted(
        (obj for obj in scene.objects if obj.get("collection")),
        key=lambda obj: LAYER_ORDER.get(obj["collection"], obj.name),
    )
    for root in roots:
        layer = root["collection"]
        collection = bpy.data.collections.new(LAYER_ORDER.get(layer, layer))
        scene.collection.children.link(collection)
        link_only(root, collection)
        for child in root.children:
            destination = collection
            if child.type == "EMPTY" and layer != "树种近景母版":
                destination = bpy.data.collections.new(child.name)
                collection.children.link(destination)
            link_only(child, destination)
            for descendant in child.children_recursive:
                link_only(descendant, destination)
        if layer == "树种近景母版":
            collection.hide_viewport = True
            collection.hide_render = True
    for collection in list(bpy.data.collections):
        if len(collection.objects) == 0 and len(collection.children) == 0:
            bpy.data.collections.remove(collection)


def restore_material_detail(material):
    if not material.node_tree:
        return
    shader = next((node for node in material.node_tree.nodes
                   if node.type == "BSDF_PRINCIPLED"), None)
    if shader is None:
        return
    nodes, links = material.node_tree.nodes, material.node_tree.links
    grass = material.get("blenderGrass")
    if grass:
        material.diffuse_color = (.13, .225, .065, 1) if grass == "pitch" else (.17, .225, .075, 1)
        texture = next((node for node in nodes if node.type == "TEX_IMAGE"), None)
        if texture:
            geometry = nodes.new("ShaderNodeNewGeometry")
            geometry.location = (-940, 260)
            scale = nodes.new("ShaderNodeVectorMath")
            scale.operation = "SCALE"
            scale.inputs["Scale"].default_value = .37
            scale.location = (-690, 260)
            links.new(geometry.outputs["Position"], scale.inputs[0])
            links.new(scale.outputs["Vector"], texture.inputs["Vector"])
        return
    if material.get("treeFoliage"):
        channels = material.name.rsplit(" · ", 1)[-1][:6]
        if len(channels) == 6 and all(c in "0123456789abcdef" for c in channels.lower()):
            values = [(int(channels[i:i+2], 16)/255)**2.2 for i in (0, 2, 4)]
            material.diffuse_color = (*values, 1)
    surface = material.get("blenderSurface")
    water = material.get("water")
    if not surface and not water:
        return
    geometry = nodes.new("ShaderNodeNewGeometry")
    geometry.location = (-760, -80)
    grain = nodes.new("ShaderNodeTexNoise")
    grain.location = (-490, -80)
    grain.inputs["Scale"].default_value = 3.6 if water else 32
    grain.inputs["Detail"].default_value = 2
    links.new(geometry.outputs["Position"], grain.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.location = (-180, -270)
    bump.inputs["Distance"].default_value = .026 if water else .018 if surface == "asphalt" else .009
    bump.inputs["Strength"].default_value = .28 if water else .35
    links.new(grain.outputs["Fac"], bump.inputs["Height"])
    if surface == "paving":
        paving = nodes.new("ShaderNodeTexBrick")
        paving.location = (-500, 185)
        paving.offset = 0
        paving.inputs["Scale"].default_value = 1
        paving.inputs["Brick Width"].default_value = .72
        paving.inputs["Row Height"].default_value = 1.25
        paving.inputs["Mortar Size"].default_value = .008
        paving.inputs["Mortar Smooth"].default_value = .004
        links.new(geometry.outputs["Position"], paving.inputs["Vector"])
        grout = nodes.new("ShaderNodeBump")
        grout.location = (15, -200)
        grout.invert = True
        grout.inputs["Strength"].default_value = .42
        grout.inputs["Distance"].default_value = .015
        links.new(paving.outputs["Fac"], grout.inputs["Height"])
        links.new(bump.outputs["Normal"], grout.inputs["Normal"])
        links.new(grout.outputs["Normal"], shader.inputs["Normal"])
    else:
        links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def setup_cameras_and_lighting(scene):
    cameras = [obj for obj in scene.objects if obj.type == "CAMERA"]
    camera = next(obj for obj in cameras if obj.name == "全校总览")
    scene.camera = camera
    scene.frame_start = 1
    scene.frame_end = len(cameras)
    remaining = sorted((obj for obj in cameras if obj != camera), key=lambda obj: obj.name)
    for i, obj in enumerate([camera, *remaining], 1):
        marker = scene.timeline_markers.new(obj.name, frame=i)
        marker.camera = obj
    scene.frame_set(1)
    lighting = bpy.data.collections.new("13 灯光")
    scene.collection.children.link(lighting)
    data = bpy.data.lights.new("日光", "SUN")
    data.energy = 2.6
    data.angle = math.radians(4.5)
    data.color = (1, .93, .82)
    sun = bpy.data.objects.new("日光", data)
    sun.rotation_euler = Vector((.6, .43, -.76)).to_track_quat("-Z", "Y").to_euler()
    lighting.objects.link(sun)
    world = bpy.data.worlds.new("威海日间天空")
    world.use_nodes = True
    background = next(node for node in world.node_tree.nodes if node.type == "BACKGROUND")
    background.inputs["Color"].default_value = (.32, .43, .54, 1)
    background.inputs["Strength"].default_value = .6
    scene.world = world
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        scene.render.engine = "CYCLES"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.unit_settings.system = "METRIC"
    bpy.context.view_layer.update()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.clip_end = 6500
            space.shading.type = "SOLID"
            space.shading.color_type = "MATERIAL"
            space.overlay.show_floor = False
            space.overlay.show_axis_x = False
            space.overlay.show_axis_y = False
            space.overlay.show_extras = False
            space.overlay.show_relationship_lines = False
            space.region_3d.view_perspective = "PERSP"
            space.region_3d.view_location = Vector((-14, -48, 7))
            space.region_3d.view_distance = 810
            space.region_3d.view_rotation = camera.matrix_world.to_quaternion()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--preview", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    output = args.output.resolve()
    preview = args.preview.resolve() if args.preview else None
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(args.input.resolve()), loglevel=3)
    scene = bpy.context.scene
    scene.name = "哈工大威海校园"
    collect_layers(scene)
    for material in bpy.data.materials:
        restore_material_detail(material)
    for obj in scene.objects:
        if obj.type == "MESH" and obj.name.startswith("外围山体"):
            for material in obj.data.materials:
                material.diffuse_color = (.13, .183, .071, 1)
    reference = Path(__file__).resolve().parents[1] / "assets" / "campus-map.png"
    image = bpy.data.images.load(str(reference))
    image.name = "校园总平面参考图"
    image.pack()
    setup_cameras_and_lighting(scene)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    named_sites = sum(1 for obj in scene.objects if obj.get("landmark_id"))
    trees = sum(1 for obj in scene.objects if obj.get("campus_tree"))
    cameras = sum(1 for obj in scene.objects if obj.type == "CAMERA")
    print(f"Campus verification: {named_sites} campus sites, {trees} editable trees, {cameras} cameras")
    if preview:
        scene.render.resolution_percentage = 62
        scene.render.filepath = str(preview)
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
