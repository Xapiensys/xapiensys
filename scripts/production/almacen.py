"""Escena original de expedición. Blender 4.3 en segundo plano."""
import bpy as b
from math import pi
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=8
s.cycles.max_bounces=3
s.cycles.use_denoising=False
s.render.resolution_x=960
s.render.resolution_y=540
s.render.resolution_percentage=100
s.render.fps=15
s.frame_end=90
s.world=b.data.worlds.new('Noche')
s.world.color=(.035,.06,.11)
s.view_settings.look='AgX - Medium High Contrast'
def mat(name,c,metal=0,emit=0):
 m=b.data.materials.new(name)
 m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Metallic'].default_value=metal
 p.inputs['Roughness'].default_value=.31
 if emit:
  p.inputs['Emission Color'].default_value=(*c,1)
  p.inputs['Emission Strength'].default_value=emit
 return m
navy=mat('Acero',(0.034,.055,.089),.7)
paper=mat('Cartón',(.69,.31,.103))
tape=mat('Precinto',(.96,.6,.25))
white=mat('Etiqueta',(.98,.98,.87))
mint=mat('Lector',(.02,1,.72),0,4)
amber=mat('Aviso',(1,.19,.03),0,3)
rail=mat('Rodillo',(.24,.305,.39),.8)
def box(p,d,m,edge=.025,parent=None):
 b.ops.mesh.primitive_cube_add(size=1,location=p)
 o=b.context.object
 o.dimensions=d
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 if edge:
  a=o.modifiers.new('Canto','BEVEL')
  a.width=edge
  a.segments=3
 o.parent=parent
 return o
def animate(o,first,last):
 for frame,pos in [(1,first),(90,last)]:
  o.location=pos
  o.keyframe_insert(data_path='location',frame=frame)
 for c in o.animation_data.action.fcurves:
  for k in c.keyframe_points:k.interpolation='LINEAR'
box((0,0,-1),(60,60,.15),navy)
for i in range(-18,19):
 b.ops.mesh.primitive_cylinder_add(vertices=32,radius=.135,depth=2.45,location=(i*.29,0,0),rotation=(pi/2,0,0))
 b.context.object.data.materials.append(rail)
for sign in [-1,1]:
 box((0,sign*1.3,-.04),(13,.2,.35),navy)
 box((0,sign*1.405,.02),(13,.012,.025),mint,0)
 box((1.14,sign*1.39,1.21),(.36,.36,2.8),navy,.06)
 box((.95,sign*1.39,1.22),(.025,.08,2.48),mint,.005)
box((1.14,0,2.58),(.36,3.14,.36),navy,.055)
box((.949,0,2.58),(.022,2.92,.08),mint)
for i in range(-1,3):
 b.ops.object.empty_add()
 o=b.context.object
 box((0,0,.934),(1.88,1.56,1.59),paper,.035,o)
 box((0,0,1.73),(1.86,.25,.01),tape,.003,o)
 box((0,-.785,1.035),(1.06,.008,.57),white,.002,o)
 for j in range(22):
  box((-.43+j*.041,-.794,1.05),(.009+(j*j%7)*.004,.007,.34),navy,0,o)
 box((.948,0,1.49),(.015,.25,.44),tape,0,o)
 animate(o,(-2.48+i*3.05,0,0),(1.35+i*3.05,0,0))
for i in range(-6,7):
 box((i*1.3,4.2,1),(.94,1,4),navy)
 box((i*1.3,3.68,1.65),(.6,.015,.02),amber if i%3 else mint)
def aim(o,p):
 o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,color,power in [((-3,-4,6),(1,.72,.51),600),((3,2,4),(.06,.85,1),850),((0,0,6),(.8,.93,1),320)]:
 b.ops.object.light_add(type='AREA',location=pos)
 lamp=b.context.object
 lamp.data.energy=power
 lamp.data.color=color
 lamp.data.size=4
 aim(lamp,(0,0,.8))
b.ops.object.camera_add()
s.camera=c=b.context.object
c.data.lens=49
c.data.dof.use_dof=True
c.data.dof.aperture_fstop=3.2
for f,loc,point in [(1,(-5.7,-4.3,2.4),(-1.5,0,1)),(90,(-1.8,-7.9,4.5),(.46,0,1))]:
 c.location=loc
 aim(c,point)
 c.data.dof.focus_distance=(Vector(point)-c.location).length
 c.data.dof.keyframe_insert(data_path='dof.focus_distance',frame=f)
 c.keyframe_insert(data_path='rotation_euler',frame=f)
 c.keyframe_insert(data_path='location',frame=f)
