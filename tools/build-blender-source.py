"""Build the editable Blender catalog and a five-clip skeleton timeline from the runtime GLBs."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
models = root / "public" / "assets" / "models"
bpy.ops.wm.read_factory_settings(use_empty=True)
catalog = bpy.context.scene
catalog.name = "Model catalog"

def add_model(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    items = set(bpy.data.objects) - before
    return items, [obj for obj in items if obj.parent not in items]

for index, path in enumerate(sorted(models.glob("*.glb"))):
    objects, roots = add_model(path)
    for obj in roots:
        obj.location += Vector(((index % 5) * 14, -(index // 5) * 12, 0))

motion = bpy.data.scenes.new("Skeleton motion")
bpy.context.window.scene = motion
motion.render.fps = 60
body, _ = add_model(models / "boss_skeleton.glb")
_, blades = add_model(models / "boss_cleaver_flame.glb")
socket = next(obj for obj in body if obj.name.startswith("WeaponAnchor"))
for blade in blades:
    blade.parent = socket
    # Three.js Z rotation becomes Blender -Y.
    blade.rotation_mode = "XYZ"
    blade.rotation_euler.y = .29
starts = {"idle": 1, "windup": 86, "slam": 135, "recover": 171, "death": 214}
used = set()
for obj in body:
    anim = obj.animation_data
    if not anim:
        continue
    anim.action = None
    for track in anim.nla_tracks:
        name = track.name.split(".")[0]
        if name not in starts:
            continue
        track.mute = False
        used.add(name)
        for strip in track.strips:
            strip.frame_start_ui = starts[name]
            strip.extrapolation = "NOTHING"
for name, frame in starts.items():
    motion.timeline_markers.new(name, frame=frame)
assert used == set(starts), f"Missing animation tracks: {set(starts) - used}"
motion.frame_end = starts["death"] + 72
motion.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.region_3d.view_distance = 12
        space.region_3d.view_location = (0, 0, 3.5)
        space.region_3d.view_rotation = Vector((-0.4, 1, -.35)).to_track_quat("-Z", "Y")
        space.shading.color_type = "VERTEX"
        space.overlay.show_floor = False
        space.overlay.show_extras = False
bpy.ops.object.select_all(action="DESELECT")
out = root / "art-source" / "mob-rush.blend"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)
