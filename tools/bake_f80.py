import bpy, re, sys, os, time
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
src = argv[0] if len(argv) > 0 else r'D:\下载文件夹\XDOWN\xdStuido_Zh\download\ferrari-f80\model.glb'
dst = argv[1] if len(argv) > 1 else os.path.join(os.environ.get('TEMP', '.'), 'f80_lite.glb')
ratio = float(argv[2]) if len(argv) > 2 else 0.12

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
print('F80_IMPORTED', len(bpy.data.objects), 'at', round(time.time()-t0,1), flush=True)

def world_bbox(ob):
    mn=[1e18]*3; mx=[-1e18]*3
    for c in ob.bound_box:
        w=ob.matrix_world @ Vector(c)
        for i in range(3):
            mn[i]=min(mn[i], w[i]); mx[i]=max(mx[i], w[i])
    return mn, mx

wheel_re = re.compile(r'(tire|brake|disc_rear|screw_rear|object4(38|41|43|44|45|46|48|50)|box00[2467]|line00[15689]|line010)', re.I)
interior_re = re.compile(r'(interior|carpet|seat_)', re.I)
deleted=[]
for ob in list(bpy.data.objects):
    if ob.type != 'MESH':
        continue
    mn,mx=world_bbox(ob)
    ctr=[(mn[i]+mx[i])/2 for i in range(3)]
    sz=[mx[i]-mn[i] for i in range(3)]
    name=ob.name
    drop=False; reason=''
    if interior_re.search(name):
        drop=True; reason='interior'
    # 轮组/刹车/卡钳/悬挂合并件都在离地 85 单位内；车头灯同名长条在 z≈95，需保留。
    if not drop and ctr[2] < 85 and wheel_re.search(name):
        drop=True; reason='wheel-hardware'
    if drop:
        deleted.append((name, reason, [round(x,1) for x in sz], [round(x,1) for x in ctr]))
        bpy.data.objects.remove(ob, do_unlink=True)

# 删除空的轮组父节点
for ob in list(bpy.data.objects):
    if ob.type == 'EMPTY' and not ob.children:
        bpy.data.objects.remove(ob, do_unlink=True)
print('F80_DELETED', len(deleted), flush=True)
for row in deleted:
    print('DEL', row, flush=True)

# 归一化：Blender glTF 导入后 x=车宽, y=-rawZ(车长), z=高度。
CX=-3102.021
GROUND=-2.326
ZMID=2724.16
S=0.00592
for ob in bpy.data.objects:
    if ob.type != 'MESH':
        continue
    mw=ob.matrix_world.copy()
    inv_parent = ob.parent is not None
    for v in ob.data.vertices:
        p=mw @ v.co
        raw_z=-p.y
        v.co = (
            (p.x-CX)*S,
            (p.z-GROUND)*S,
            (raw_z-ZMID)*S,
        )
    ob.location=(0,0,0)
    ob.rotation_euler=(0,0,0)
    ob.scale=(1,1,1)
    if inv_parent:
        ob.parent=None
        ob.matrix_parent_inverse.identity()
    ob.data.update()

# 减面：源模约 700 万三角面，保留 UV/材质；只处理大网格，小贴花不动。
kept_meshes=[ob for ob in bpy.data.objects if ob.type=='MESH']
total_before=sum(len(ob.data.polygons) for ob in kept_meshes)
for idx,ob in enumerate(kept_meshes):
    polys=len(ob.data.polygons)
    if polys > 3000:
        try:
            bpy.ops.object.select_all(action='DESELECT')
            ob.select_set(True)
            bpy.context.view_layer.objects.active=ob
            mod=ob.modifiers.new('f80_decimate','DECIMATE')
            mod.decimate_type='COLLAPSE'
            mod.ratio=ratio
            mod.use_collapse_triangulate=True
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception as e:
            print('DECIMATE_SKIP', ob.name, repr(e), flush=True)
    if idx % 10 == 0:
        print('F80_DECIMATE_PROGRESS', idx+1, '/', len(kept_meshes), flush=True)
total_after=sum(len(ob.data.polygons) for ob in bpy.data.objects if ob.type=='MESH')
print('F80_POLYS', total_before, '->', total_after, flush=True)

# 清理未使用材质/贴图数据
for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
    for item in list(block):
        if item.users == 0:
            block.remove(item)

# 输出整体包围盒
mn=[1e18]*3; mx=[-1e18]*3
for ob in bpy.data.objects:
    if ob.type!='MESH': continue
    for c in ob.bound_box:
        # 顶点已烘焙且 object transform 为 identity
        for i in range(3):
            mn[i]=min(mn[i], c[i]); mx[i]=max(mx[i], c[i])
print('F80_FINAL_BBOX', [round(x,4) for x in mn], [round(x,4) for x in mx], 'size', [round(mx[i]-mn[i],4) for i in range(3)], flush=True)

os.makedirs(os.path.dirname(dst), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=dst,
    export_format='GLB',
    export_yup=False,
    export_apply=False,
    export_materials='EXPORT',
    export_image_format='AUTO',
)
print('F80_EXPORTED', dst, os.path.getsize(dst), 'bytes', 'elapsed', round(time.time()-t0,1), flush=True)
