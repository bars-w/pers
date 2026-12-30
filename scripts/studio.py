"""Build a four-scene, 20-actor studio. Run from repository root with Blender 4.3."""
import bpy
import os
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
folder = os.path.abspath('design/build-v15')
groups = [
    ('01 • Штурмовики', ['Iskra','Vetrik','Vulkano','Aurel','Raizen'], [1.206,.415,.761,-.713,.376], 1.24),
    ('02 • Защитники', ['Brum','Mokh','Solar','Fjord','Inferno'], [-.46,.669,-.832,-.578,.19], 1.13),
    ('03 • Поддержка', ['Neri','Blik','Vesper','Levia','Kitsune'], [-.31,.662,-.175,.287,-.222], .935),
    ('04 • Контроль', ['Zik','Tuman','Nimb','Buzz','Sumrak'], [-.149,-.735,-.197,.412,-.26], 1.125)
]

def addmat(name, color, metallic=.0, rough=.55):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    s = m.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value = (*color, 1)
    s.inputs['Metallic'].default_value = metallic
    s.inputs['Roughness'].default_value = rough
    return m

bronze = addmat('Brushed gold', (.701, .315, .069), .87, .31)
slate = addmat('Smoked basalt', (.071, .054, .115), .18, .43)
floor = addmat('Nightfall', (.032, .027, .067), .0, .92)
floor.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.05

def point(o, target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name, pos, color, energy, size, target=(0,0,1.25)):
    bpy.ops.object.light_add(type='AREA',location=pos)
    o=bpy.context.object
    o.name=name
    o.data.energy=energy
    o.data.color=color
    o.data.shape='DISK'
    o.data.size=size
    point(o,target)


for index, (title, names, angles, radius) in enumerate(groups):
    sc=bpy.data.scenes.new(title) if index else bpy.context.scene
    bpy.context.window.scene=sc
    sc.name=title
    sc.render.engine = 'CYCLES'
    sc.render.resolution_x = 3000
    sc.render.resolution_y = 900
    sc.render.resolution_percentage = int(os.getenv('SCALE', '100'))
    sc.cycles.samples = int(os.getenv('SAMPLES', '32'))
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    sc.cycles.sample_clamp_indirect=1.5
    sc.cycles.sample_clamp_direct=8.0
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 2
    sc.render.fps = 30
    sc.render.image_settings.file_format = 'PNG'
    sc.frame_start = 0
    sc.frame_end = 99
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = -0.07
    sc.world = bpy.data.worlds.new('Studio sky')
    sc.world.color = (.135, .166, .255)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.107))
    bpy.context.object.data.materials.append(floor)
    for i, (name, angle) in enumerate(zip(names,angles)):
        x=(i-2)*3.23
        bpy.ops.import_scene.gltf(filepath=os.path.join(folder, 'models', name+'.glb'))
        mesh = bpy.data.objects[name]
        rig = mesh.parent
        assert rig.type == 'ARMATURE' and len(rig.animation_data.nla_tracks) == 11
        rig.location.x = x
        rig.rotation_mode = "XYZ"
        rig.rotation_euler.z = angle
        rig.hide_set(True)
        for m in mesh.data.materials:
            if m.name.startswith(('Fibre','Brushed fur','Brocade')):
                s = m.node_tree.nodes.get('Principled BSDF')
                s.inputs['Specular IOR Level'].default_value = .202
                s.inputs['Sheen Weight'].default_value = .075
        bpy.ops.mesh.primitive_cylinder_add(vertices=144, radius=radius, depth=.104, location=(x,0,-.055))
        plinth=bpy.context.object
        plinth.name=name+'.Base'
        plinth.data.materials.append(slate)
        bevel=plinth.modifiers.new('Bevel','BEVEL')
        bevel.width=.025
        bevel.segments=3
        for ring,z,t in [(radius-.049,-.003,.009),(radius-.096,-.003,.004),(radius,-.046,.009)]:
            bpy.ops.mesh.primitive_torus_add(major_radius=ring,minor_radius=t,major_segments=144,minor_segments=6,location=(x,0,z))
            bpy.context.object.data.materials.append(bronze)
    lamp('Warm key',(-3.7,-5.7,5.1),(1,.805,.664),1050,4.2)
    lamp('Cool fill',(5.2,-4.4,4.1),(.62,.764,1),845,4.4)
    lamp('Edge',(-1,2.1,4.55),(1,.538,.331),1250,3.2)
    lamp('Cool edge',(4,1.33,2.8),(.407,.577,1),560,2.2,(3.4,0,1.4))
    lamp('Silk',(-5.4,1.56,2.5),(.749,.631,1),320,2.6,(-3,0,1.1))
    lamp('Sky',(0,8,6.5),(.458,.376,1),1370,8,(0,7,0))
    bpy.ops.object.camera_add(location=(0,-16,3.28))
    o=bpy.context.object
    point(o,(0,0,1.24))
    o.data.type='ORTHO'
    o.data.ortho_scale=16.95
    sc.camera=o
    sc.frame_set(4)
    sc.render.filepath=f'//lineup-{index+1}.png'

bpy.context.window.scene=bpy.data.scenes[groups[0][0]]
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder,'BeastBreak.blend'),compress=True)
if not os.getenv('SCENE_ONLY'):
    for title, *_ in groups:
        bpy.context.window.scene=bpy.data.scenes[title]
        bpy.ops.render.render(write_still=True)
