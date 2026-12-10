# Lõi render bao bì Noben (Blender Cycles, GPU). Claude viết 1 lần; chạy hàng loạt chỉ đổi tham số.
# blender -b --factory-startup -P noben_render.py -- --sp chai|tui --nhan <ảnh> [--nhan-sau <ảnh>] --ten <slug> [--thu]
# Kích thước thật (mm) theo thuysannoben/brand/bo-nhan-T/kich-thuoc.json. Mọi tỷ lệ bố cục/ánh sáng lấy từ φ.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector

PHI = 1.61803
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
SP = arg('--sp', 'chai')
NHAN = arg('--nhan'); NHAN_SAU = arg('--nhan-sau')
TEN = arg('--ten', 'sp')
OUT = arg('--out', os.path.dirname(os.path.abspath(__file__)))
THU = '--thu' in argv
# clip máy quay xoắn ốc: --quay <số khung> [--tu a --den b]  (8 s × 24 = 192 khung, Fibonacci 8)
QUAY = int(arg('--quay', 0)); Q_TU = int(arg('--tu', 1)); Q_DEN = int(arg('--den', QUAY or 1))
RES = 640 if THU else (1080 if QUAY else 2000)
SAMPLES = 64 if THU else (128 if QUAY else 512)
GOC_SAU = float(arg('--goc-sau', 0.846))   # chai: tâm mặt thông tin (u của nhãn quấn) quay ra trước khi chụp mặt sau

# ---------- cảnh trống ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def gpu_setup():
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    the = os.environ.get('GPU', '')
    for t in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = t
        except TypeError:
            continue
        prefs.get_devices()
        ds = [d for d in prefs.devices if d.type == t]
        if ds:
            for d in prefs.devices:
                d.use = d.type == t and (not the or the in d.name or len(ds) == 1)
            if not any(d.use for d in prefs.devices):
                ds[0].use = True
            sc.cycles.device = 'GPU'
            print('GPU:', t, [d.name for d in prefs.devices if d.use])
            return
    raise SystemExit('Không thấy GPU NVIDIA — không render bằng CPU.')
gpu_setup()

r = sc.render
r.resolution_x = r.resolution_y = RES
r.resolution_percentage = 100
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.denoising_use_gpu = True
except Exception: pass
sc.cycles.max_bounces = 12; sc.cycles.transparent_max_bounces = 16
# màu kiểu điện ảnh: AgX + tương phản vừa-cao, highlight cuộn mềm, không cháy
for vt in ('AgX', 'Filmic', 'Standard'):
    try: sc.view_settings.view_transform = vt; break
    except TypeError: pass
for lk in ('AgX - Medium High Contrast', 'Medium High Contrast', 'None'):
    try: sc.view_settings.look = lk; break
    except TypeError: pass
sc.view_settings.exposure = -1 / PHI ** 2

def node(nt, typ):
    return nt.nodes.new(typ)
def mat_new(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def setin(b, names, v):
    for n in names:
        if n in b.inputs: b.inputs[n].default_value = v; return

def link_obj(o):
    sc.collection.objects.link(o); return o

def smooth(o, angle=None):
    for p in o.data.polygons: p.use_smooth = True
    if angle:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        try: bpy.ops.object.shade_auto_smooth(angle=angle)
        except Exception:
            try: bpy.ops.object.shade_smooth_by_angle(angle=angle)
            except Exception: pass
        o.select_set(False)

def load_img(p, ten):
    im = bpy.data.images.load(p, check_existing=False); im.name = ten
    im.colorspace_settings.name = 'sRGB'
    return im

# ---------- vật liệu ----------
def mat_hdpe():
    m, nt, b = mat_new('HDPE trắng')
    setin(b, ['Base Color'], (0.83, 0.83, 0.82, 1))
    setin(b, ['Roughness'], 0.52)
    setin(b, ['Subsurface Weight', 'Subsurface'], 0.25)
    setin(b, ['Subsurface Scale'], 0.004)
    setin(b, ['Subsurface Radius'], (1.0, 0.9, 0.75))
    setin(b, ['Specular IOR Level', 'Specular'], 0.32)
    # vân nhựa rất nhẹ
    tc = node(nt, 'ShaderNodeTexCoord'); nz = node(nt, 'ShaderNodeTexNoise'); bm = node(nt, 'ShaderNodeBump')
    nz.inputs['Scale'].default_value = 900; bm.inputs['Strength'].default_value = 0.04
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], bm.inputs['Height'])
    nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_in(img, rough, ten, alpha=False):
    m, nt, b = mat_new(ten)
    t = node(nt, 'ShaderNodeTexImage'); t.image = img; t.interpolation = 'Cubic'
    t.extension = 'CLIP' if alpha else 'EXTEND'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alpha: nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    setin(b, ['Roughness'], rough)
    setin(b, ['Specular IOR Level', 'Specular'], 0.36)
    setin(b, ['Coat Weight'], 0.06); setin(b, ['Coat Roughness'], 0.38)
    return m

# ---------- CHAI HDPE 1 L (Ø86 × 238 mm) ----------

def spin_profile(pts, seg, ten, mat):
    bm = bmesh.new()
    vs = [bm.verts.new((rr, 0, z)) for rr, z in pts]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=seg, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(ten); bm.to_mesh(me); bm.free()
    o = link_obj(bpy.data.objects.new(ten, me)); o.data.materials.append(mat)
    return o

def arc(c, rad, a0, a1, n):
    return [(c[0] + rad * math.cos(a0 + (a1 - a0) * i / n), c[1] + rad * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def dung_chai(img):
    R = 0.043; H = 0.2385
    asp = img.size[0] / img.size[1]
    Rn = R + 0.00035
    hn = 2 * math.pi * Rn / asp            # nhãn quấn kín đúng 1 vòng
    z0 = 0.0205; z1 = z0 + hn
    zv = z1 + 0.0018                        # hết thân thẳng → vai
    pts = [(0.0, 0.0032), (0.020, 0.0026), (0.034, 0.0008)]
    pts += arc((R - 0.0045, 0.0045), 0.0045, -math.pi / 2, 0, 8)[1:]
    # gờ vòng dưới thân như chai thật
    pts += [(R, 0.0105), (R - 0.0009, 0.0125), (R - 0.0012, 0.0140), (R - 0.0009, 0.0155), (R, 0.0175)]
    pts += [(R, z0 - 0.001), (R, zv)]
    rc = 0.0178; hv = 0.2125 - zv           # vai tròn kiểu vòm
    for i in range(1, 25):
        t = math.pi / 2 * i / 24
        pts.append((rc + (R - rc) * math.cos(t), zv + hv * math.sin(t) ** 0.85))
    pts += [(rc, 0.2140), (0.0207, 0.2142), (0.0209, 0.2160), (0.0207, 0.2178), (rc, 0.2180), (rc, 0.2360), (0.0, 0.2360)]
    hdpe = mat_hdpe()
    than = spin_profile(pts, 160, 'than_chai', hdpe); smooth(than, 0.9)

    # nắp vặn có khía: đai niêm (trơn) + thân khía dọc + mép trên bo tròn
    rn = 0.0222
    cp = [(rc - 0.0002, 0.2165), (rn - 0.0004, 0.2165), (rn - 0.0002, 0.2168), (rn - 0.0002, 0.2203),
          (rn - 0.0009, 0.2207), (rn - 0.0009, 0.2213), (rn, 0.2217), (rn, 0.2360)]
    cp += arc((rn - 0.0022, 0.2360), 0.0022, 0, math.pi / 2, 6)[1:]
    cp += [(0.010, 0.2382), (0.0, 0.2384)]
    nap = spin_profile(cp, 240, 'nap', hdpe)
    for v in nap.data.vertices:                                  # 120 khía dọc
        x, y, z = v.co
        if 0.2219 <= z <= 0.2362:
            a = math.atan2(y, x); k = 0.5 + 0.5 * math.cos(a * 120)
            s = 1 + (0.0007 * k ** 3) / math.hypot(x, y)
            v.co.x *= s; v.co.y *= s
    smooth(nap, 0.7)

    # nhãn quấn: trụ mỏng, u = 0.5 hướng về máy ảnh (−Y)
    bm = bmesh.new(); seg = 256; ny = 2
    uvl = bm.loops.layers.uv.new()
    ring = [[bm.verts.new((Rn * math.cos(-math.pi / 2 + 2 * math.pi * (i / seg - 0.5)),
                           Rn * math.sin(-math.pi / 2 + 2 * math.pi * (i / seg - 0.5)), z0 + hn * j / (ny - 1)))
             for i in range(seg + 1)] for j in range(ny)]
    for j in range(ny - 1):
        for i in range(seg):
            f = bm.faces.new((ring[j][i], ring[j][i + 1], ring[j + 1][i + 1], ring[j + 1][i]))
            for l, (uu, vv) in zip(f.loops, ((i / seg, j / (ny - 1)), ((i + 1) / seg, j / (ny - 1)),
                                             ((i + 1) / seg, (j + 1) / (ny - 1)), (i / seg, (j + 1) / (ny - 1)))):
                l[uvl].uv = (uu, vv)
    me = bpy.data.meshes.new('nhan'); bm.to_mesh(me); bm.free()
    nh = link_obj(bpy.data.objects.new('nhan', me)); nh.data.materials.append(mat_in(img, 0.32, 'nhan_in'))
    smooth(nh)
    sol = nh.modifiers.new('day', 'SOLIDIFY'); sol.thickness = 0.00012; sol.offset = -1
    goc = bpy.data.objects.new('CHAI', None); link_obj(goc)
    for o in (than, nap, nh): o.parent = goc
    return goc, H

# ---------- TÚI ZIP ĐỨNG 227 g (170 × 220 mm) ----------
def bo_goc(img, r_mm, w_mm):
    """bo nhẹ 2 góc trên + khoét khấc xé (tam giác trắng ở mép) bằng alpha"""
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    rp = r_mm * w / w_mm
    yy, xx = np.mgrid[0:h, 0:w]; top = h - 1 - yy                         # top: tính từ mép trên
    for cx, vung in ((rp, xx < rp), (w - 1 - rp, xx > w - 1 - rp)):
        px[..., 3][vung & (top < rp) & (np.hypot(xx - cx, top - rp) > rp)] = 0
    band = (top > 0.045 * h) & (top < 0.095 * h) & ((xx < 0.03 * w) | (xx > 0.97 * w))
    wht = (px[..., 0] > 0.85) & (px[..., 1] > 0.85) & (px[..., 2] > 0.85)
    px[..., 3][band & wht] = 0
    img.pixels.foreach_set(px.ravel()); img.alpha_mode = 'STRAIGHT'
    return img

def dung_tui(img_t, img_s, bac=False):
    W, H = 0.170, 0.220
    D = 0.026                      # nửa bề dày đáy (túi đứng đáy vuông)
    zs = 0.190                     # trên đây là mép hàn + zip, phẳng
    nx, nz = (233, 301) if bac else (120, 160)
    def d(x, z):
        a = abs(x) / (W / 2 - 0.0055)
        fx = max(0.0, 1 - a * a) ** 0.55
        fz = math.cos(math.pi / 2 * z / zs) ** 0.618 if z < zs else 0.0
        zp = 0.0009 * (math.exp(-((z - 0.1972) / 0.0011) ** 2) + math.exp(-((z - 0.1938) / 0.0011) ** 2)) if bac and abs(x) < W / 2 - 0.004 else 0.0  # gờ zip
        return D * fx * fz + zp
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new()
    luoi = {}
    for mat_i, sgn in ((0, -1), (1, 1)):
        g = [[bm.verts.new((-W / 2 + W * i / nx, sgn * (d(-W / 2 + W * i / nx, H * j / nz) + 0.0004), H * j / nz))
              for i in range(nx + 1)] for j in range(nz + 1)]
        luoi[sgn] = g
        for j in range(nz):
            for i in range(nx):
                q = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])
                if sgn > 0: q = q[::-1]
                f = bm.faces.new(q); f.material_index = mat_i; f.smooth = True
                for l in f.loops:
                    x, _, z = l.vert.co
                    u = (x + W / 2) / W if sgn < 0 else (W / 2 - x) / W
                    l[uvl].uv = (u, z / H)
    # đáy: nối mép dưới trước–sau
    a, b = luoi[-1][0], luoi[1][0]
    for i in range(nx):
        f = bm.faces.new((a[i + 1], a[i], b[i], b[i + 1])); f.material_index = 2
    # mép hàn dày 0,8 mm: khép 2 cạnh bên + mép trên (không gộp đỉnh để 2 mặt in không đè nhau)
    for j in range(nz):
        for i in (0, nx):
            q = (a_ := luoi[-1][j][i], luoi[-1][j + 1][i], luoi[1][j + 1][i], luoi[1][j][i])
            f = bm.faces.new(q if i == 0 else q[::-1]); f.material_index = 2
    for i in range(nx):
        f = bm.faces.new((luoi[-1][nz][i], luoi[-1][nz][i + 1], luoi[1][nz][i + 1], luoi[1][nz][i])); f.material_index = 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('tui'); bm.to_mesh(me); bm.free()
    o = link_obj(bpy.data.objects.new('TUI', me))
    if bac:
        mask = bpy.data.images.new('khuon', 680, 880, alpha=True); mask.pixels.foreach_set(np.ones(680 * 880 * 4, np.float32))
        bo_goc(mask, 6, 170)
        for im, t, rect in ((img_t, 'decal_truoc', DECAL[0]), (img_s, 'decal_sau', DECAL[1])):
            o.data.materials.append(mat_bac(mask, im, rect, W, H, t))
        o.data.materials.append(mat_bac(None, None, None, W, H, 'day_bac'))
    else:
        for im, t in ((img_t, 'tui_truoc'), (img_s, 'tui_sau')):
            o.data.materials.append(mat_in(bo_goc(im, 6, 170), 0.24, t, alpha=True))
        m, nt, bsdf = mat_new('day_tui'); setin(bsdf, ['Base Color'], (0.075, 0.25, 0.28, 1)); setin(bsdf, ['Roughness'], 0.3)
        o.data.materials.append(m)
    # nếp nhăn: nhiễu mềm theo pháp tuyến + (túi bạc) nếp gấp nhôm sắc Voronoi crackle, dịch theo Y để 2 lớp mép hàn không xuyên nhau
    def tron(a, b, t):
        t = min(1.0, max(0.0, (t - a) / (b - a))); return t * t * (3 - 2 * t)
    nhom = {k: o.vertex_groups.new(name=k) for k in (('nhan_nheo', 'tren', 'mep', 'day') if bac else ('nhan_nheo',))}
    for v in me.vertices:
        x, y, z = v.co
        w8 = min(1.0, abs(y) / (D * 0.35)); dc = 1.0
        if bac:
            for (cx, z0_, dw, dh) in DECAL:
                if abs(x - cx) < dw / 2 + 0.002 and z0_ - 0.002 < z < z0_ + dh + 0.002: dc = 1 / PHI ** 5   # decal dán phẳng
            zip_ = 1 - 0.618 * math.exp(-((z - 0.1965) / 0.0022) ** 2)
            nhom['tren'].add([v.index], tron(0.146, 0.178, z) * zip_ * dc, 'REPLACE')
            nhom['mep'].add([v.index], tron(W / 2 - 0.026, W / 2 - 0.004, abs(x)) * dc, 'REPLACE')
            nhom['day'].add([v.index], (1 - tron(0.0, 0.034, z)) * dc, 'REPLACE')
        nhom['nhan_nheo'].add([v.index], w8 * dc, 'REPLACE')
    def lop(ten, nhom_, sz, st, s=(1, 1, 1), huong='NORMAL', basis=None):
        tx = bpy.data.textures.new('nhieu_' + ten, 'CLOUDS'); tx.noise_scale = sz; tx.noise_depth = 1
        if basis: tx.noise_basis = basis
        dm = o.modifiers.new(ten, 'DISPLACE'); dm.texture = tx; dm.strength = st; dm.mid_level = 0.5
        dm.vertex_group = nhom_; dm.direction = huong; dm.texture_coords = 'OBJECT'
        e = link_obj(bpy.data.objects.new('keo_' + ten, None)); e.scale = s; dm.texture_coords_object = e
    if bac:
        lop('lon', 'nhan_nheo', 0.032, 0.0030); lop('than', 'nhan_nheo', 0.011, 0.0006, (1, 1, PHI), 'Y')
        lop('tren', 'tren', 0.0090, 0.0010, (PHI ** 4, 1, 1), 'Y')          # sóng ngang mềm quanh zip
        lop('tren_nho', 'tren', 0.0026, 0.0003, (PHI ** 2, 1, 1), 'Y')
        lop('mep', 'mep', 0.0068, 0.0012, (1, 1, PHI ** 3), 'Y', 'VORONOI_F2_F1')            # nếp dọc theo mép hàn
        lop('day', 'day', 0.0068, 0.0011, (PHI ** 2, 1, 1), 'Y')
    else:
        lop('lon', 'nhan_nheo', 0.045, 0.003); lop('nho', 'nhan_nheo', 0.012, 0.0006)
    return o, H

# ---------- TÚI BẠC + DECAL (cắt từ nhãn chuẩn 3 khối) ----------
def cat_nhan(img, doan, ten):
    """ghép các đoạn ngang [(u0,u1),...] của nhãn quấn thành 1 decal"""
    w, h = img.size
    px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    ph_ = np.concatenate([px[:, round(a * w):round(b * w)] for a, b in doan], axis=1)
    out = bpy.data.images.new(ten, ph_.shape[1], h, alpha=True); out.pixels.foreach_set(ph_.ravel())
    out.colorspace_settings.name = 'sRGB'
    return out

def mat_bac(mask, decal, rect, W, H, ten):
    m, nt, b = mat_new(ten)
    setin(b, ['Base Color'], (0.62, 0.62, 0.63, 1)); setin(b, ['Metallic'], 0.9); setin(b, ['Roughness'], 0.34)
    if decal is None:
        return m
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    uv = node(nt, 'ShaderNodeUVMap')
    cx, z0_, dw, dh = rect
    sub = node(nt, 'ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'
    sub.inputs[1].default_value = ((cx + W / 2 - dw / 2) / W, z0_ / H, 0)
    div = node(nt, 'ShaderNodeVectorMath'); div.operation = 'DIVIDE'; div.inputs[1].default_value = (dw / W, dh / H, 1)
    nt.links.new(uv.outputs['UV'], sub.inputs[0]); nt.links.new(sub.outputs['Vector'], div.inputs[0])
    td = node(nt, 'ShaderNodeTexImage'); td.image = decal; td.extension = 'CLIP'; td.interpolation = 'Cubic'
    nt.links.new(div.outputs['Vector'], td.inputs['Vector'])
    dec = node(nt, 'ShaderNodeBsdfPrincipled')
    nt.links.new(td.outputs['Color'], dec.inputs['Base Color'])
    setin(dec, ['Roughness'], 0.5); setin(dec, ['Specular IOR Level', 'Specular'], 0.3)
    mx = node(nt, 'ShaderNodeMixShader'); nt.links.new(td.outputs['Alpha'], mx.inputs[0])
    nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(dec.outputs[0], mx.inputs[2])
    tm = node(nt, 'ShaderNodeTexImage'); tm.image = mask; tm.extension = 'EXTEND'
    nt.links.new(uv.outputs['UV'], tm.inputs['Vector'])
    tr = node(nt, 'ShaderNodeBsdfTransparent'); m2 = node(nt, 'ShaderNodeMixShader')
    nt.links.new(tm.outputs['Alpha'], m2.inputs[0]); nt.links.new(tr.outputs[0], m2.inputs[1]); nt.links.new(mx.outputs[0], m2.inputs[2])
    nt.links.new(m2.outputs[0], out.inputs['Surface'])
    return m

def bo_tron(img, rf=0.034):
    w, h = img.size; r = rf * w
    px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    cx = np.clip(xx, r, w - r); cy = np.clip(yy, r, h - r)
    px[..., 3] = np.clip(r - np.hypot(xx - cx, yy - cy) + 0.5, 0, 1)
    out = bpy.data.images.new(img.name + '_tron', w, h, alpha=True); out.pixels.foreach_set(px.ravel()); out.pack()
    return out

# decal chiếm 1/φ diện tích mặt phẳng trong mép hàn, dưới zip; đặt giữa vùng mặt
def tinh_decal(asp_t, asp_s, W=0.170):
    mw, z_lo, z_hi = W - 0.012, 0.008, 0.186
    S = mw * (z_hi - z_lo) / PHI
    out = []
    for asp in (asp_t, asp_s):
        dh = math.sqrt(S / asp); dw = dh * asp
        if dw > mw * 0.94: dw = mw * 0.94; dh = dw / asp
        out.append((0.0, (z_lo + z_hi) / 2 - dh / 2, dw, dh))
    return out

# ---------- phông studio + đèn (tỷ lệ φ) ----------
def phong():
    pts = [(-3.0, 0.0), (0.25, 0.0)] + arc((0.25, 0.618), 0.618, -math.pi / 2, 0, 24)[1:] + [(0.868, 3.0)]
    bm = bmesh.new()
    rows = [[bm.verts.new((x, y, z)) for (y, z) in pts] for x in (-3.0, 3.0)]
    for i in range(len(pts) - 1):
        bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    me = bpy.data.meshes.new('phong'); bm.to_mesh(me); bm.free()
    o = link_obj(bpy.data.objects.new('PHONG', me)); smooth(o)
    m, nt, b = mat_new('phong'); setin(b, ['Base Color'], (0.62, 0.625, 0.64, 1) if SP == 'tui-bac' else (0.36, 0.345, 0.33, 1)); setin(b, ['Roughness'], 0.9)   # túi bạc: nền xám sáng như ảnh mẫu
    o.data.materials.append(m)
    return o

def den(ten, loc, size, power, sx=None, mau=(1, 1, 1)):
    ld = bpy.data.lights.new(ten, 'AREA'); ld.energy = power; ld.shape = 'RECTANGLE'; ld.color = mau
    ld.size = size; ld.size_y = sx or size
    o = link_obj(bpy.data.objects.new(ten, ld)); o.location = loc
    tt = o.constraints.new('TRACK_TO'); tt.target = tam; tt.track_axis = 'TRACK_NEGATIVE_Z'; tt.up_axis = 'UP_Y'
    return o

# ---------- dựng ----------
if SP == 'chai':
    sp, H = dung_chai(load_img(NHAN, 'nhan'))
    W_sp = 0.086
elif SP == 'tui-bac':
    goc_nhan = load_img(NHAN, 'nhan')
    dt = bo_tron(goc_nhan); ds = bo_tron(load_img(NHAN_SAU, 'nhan_sau'))   # decal cắt từ ảnh mẫu đã duyệt
    DECAL = [(0.0, 0.014, 0.79 * 0.170, 0.79 * 0.170 * dt.size[1] / dt.size[0]),
             (0.0, 0.016, 0.83 * 0.170, 0.83 * 0.170 * ds.size[1] / ds.size[0])]
    sp, H = dung_tui(dt, ds, bac=True)
    W_sp = 0.170
else:
    sp, H = dung_tui(load_img(NHAN, 'truoc'), load_img(NHAN_SAU or NHAN, 'sau'))
    W_sp = 0.170
tam = bpy.data.objects.new('tam', None); link_obj(tam); tam.location = (0, 0, H * 0.5)
ph = phong()
if QUAY:   # quay 360° thì phông cong lộ lưng → bỏ, thay sàn tròn tối + nền tối ấm (kiểu điện ảnh)
    ph.hide_render = True
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=4.236, fill_type='NGON')
    san = bpy.context.active_object
    ms, _, bs = mat_new('san'); setin(bs, ['Base Color'], (0.16, 0.15, 0.14, 1)); setin(bs, ['Roughness'], 0.62)
    san.data.materials.append(ms)

# máy ảnh: SP cao ≈ 1/√φ khung (gần kín khung), nhìn hơi cao 1/φ⁵ rad
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 100; cam_d.sensor_width = 36
cam = link_obj(bpy.data.objects.new('cam', cam_d))
khung = max(H, W_sp) / ((1 / PHI ** 0.25) if SP == 'tui-bac' and not QUAY else (1 / math.sqrt(PHI)))
dist = khung / (36 / 100)
el = 1 / PHI ** 5
cam.location = (0, -dist * math.cos(el), H * 0.5 + dist * math.sin(el))
tt = cam.constraints.new('TRACK_TO'); tt.target = tam; tt.track_axis = 'TRACK_NEGATIVE_Z'; tt.up_axis = 'UP_Y'
sc.camera = cam

# đèn: chính (trái, 38,2°) : phụ (phải) = φ² ; 2 dải viền sau giữ mép SP trắng trên nền sáng; đèn đỉnh mềm
k = (1.0 if SP == 'chai' else 0.85) / PHI ** 2
def cuc(az, el_, R_):
    a, e = math.radians(az), math.radians(el_)
    return (R_ * math.sin(a), -R_ * math.cos(a) * math.cos(e), H * 0.5 + R_ * math.sin(e))
AM, LANH = (1.0, 0.92, 0.82), (0.86, 0.92, 1.0)   # key ấm, fill lạnh nhẹ
den('chinh', cuc(-38.2, 38.2, 1.0), PHI, 55 * k, mau=AM)              # softbox lớn → bóng mềm, không chói
den('phu', cuc(61.8, 23.6, 1.2), PHI ** 2, 55 * k / PHI ** 3, mau=LANH)
den('vien_trai', cuc(-123.6, 14.6, 0.7), 0.16, 26 * k / PHI, 0.618, mau=AM)
den('vien_phai', cuc(123.6, 14.6, 0.7), 0.16, 26 * k / PHI, 0.618, mau=LANH)
if QUAY: den('chinh_sau', cuc(180 - 38.2, 38.2, 1.0), PHI, 55 * k / PHI, mau=AM)
den('dinh', (0, 0.05, H + 0.618), 0.382, 18 * k / PHI)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.8, 0.8, 0.82, 1); bg.inputs['Strength'].default_value = 0.146

# ---------- clip xoắn ốc ----------
if QUAY:
    nt = w.node_tree; out_w = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD')
    lp = node(nt, 'ShaderNodeLightPath'); bgc = node(nt, 'ShaderNodeBackground')
    bgc.inputs['Color'].default_value = (0.012, 0.011, 0.010, 1); bgc.inputs['Strength'].default_value = 1
    mx = node(nt, 'ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1])
    nt.links.new(bgc.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out_w.inputs['Surface'])
    r.use_motion_blur = True; r.motion_blur_shutter = 0.382
    sc.render.fps = 24; sc.frame_start = 1; sc.frame_end = QUAY
    cam.constraints.clear()
    tt = cam.constraints.new('TRACK_TO'); tt.target = tam; tt.track_axis = 'TRACK_NEGATIVE_Z'; tt.up_axis = 'UP_Y'
    el0, el1 = 1 / PHI ** 5, math.radians(23.6)          # nâng dần 5° → 23,6°
    d0, d1 = dist * PHI ** 0.146, dist * PHI ** 0.09    # giữ trọn túi trong khung, chỉ đẩy vào rất nhẹ
    for f in range(1, QUAY + 1):
        t = (f - 1) / max(1, QUAY - 1)
        e = t * t * (3 - 2 * t)                           # êm đầu/cuối
        az = 2 * math.pi * t; el_ = el0 + (el1 - el0) * e; R_ = d0 + (d1 - d0) * e
        cam.location = (R_ * math.sin(az) * math.cos(el_), -R_ * math.cos(az) * math.cos(el_), H * 0.5 + R_ * math.sin(el_))
        cam.keyframe_insert('location', frame=f)
    for fc in (cam.animation_data.action.fcurves if hasattr(cam.animation_data.action, 'fcurves') else []):
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    os.makedirs(os.path.join(OUT, 'quay'), exist_ok=True)
    r.film_transparent = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'
    for f in range(Q_TU, Q_DEN + 1):
        sc.frame_set(f)
        r.filepath = os.path.join(OUT, 'quay', f'f_{f:04d}.png')
        bpy.ops.render.render(write_still=True)
    print('XONG QUAY', Q_TU, Q_DEN)
    raise SystemExit(0)

# ---------- chụp ----------
os.makedirs(OUT, exist_ok=True)
nhan_sp = {'chai': 'chai-1L', 'tui': 'goi-227g', 'tui-bac': 'goi-227g-bac-decal'}[SP]
mat_chup = [('truoc', 0.0), ('sau', -(GOC_SAU - 0.5) * 2 * math.pi if SP == 'chai' else math.pi)]
for mat_ten, rz in (mat_chup[:1] if THU else mat_chup):
    sp.rotation_euler = (0, 0, rz)
    for kieu in ('trong-suot', 'studio'):
        trong = kieu == 'trong-suot'
        r.film_transparent = trong
        ph.visible_camera = not trong   # PNG: tách sạch, phông vẫn hắt sáng như studio
        if trong:
            r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.compression = 15
            ext = 'png'
        else:
            r.image_settings.file_format = 'JPEG'; r.image_settings.color_mode = 'RGB'; r.image_settings.quality = 92
            ext = 'jpg'
        r.filepath = os.path.join(OUT, f"{TEN}_{nhan_sp}_{mat_ten}_{kieu}{'_thu' if THU else ''}.{ext}")
        bpy.ops.render.render(write_still=True)
        print('XONG', r.filepath)
