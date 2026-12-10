#!/usr/bin/env node
'use strict';
// Dựng chai Noben 1 lít bằng 3D thật (three.js, vật liệu PBR, đèn studio, bóng đổ), nhãn quấn 161,8 × 100 mm.
//   node noben3d.js --labels a.png[,b.png,...] --out file.png [--shot front|duo|line] [--w 2400 --h 3200]
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const opt = (f, d) => { const i = args.indexOf(f); return i > -1 ? args[i + 1] : d; };
const LABELS = opt('--labels', '').split(',').filter(Boolean);
const OUT = opt('--out', 'chai3d.png');
const SHOT = opt('--shot', 'front');
const W = +opt('--w', 2400), H = +opt('--h', 3200);
const THREE_JS = path.join(__dirname, '..', '..', 'public', 'js', 'vendor', 'three-0.149.0.min.js');

function scene() {
  /* global THREE, TEX, CFG */
  THREE.ColorManagement.legacyMode = false;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: !!CFG.alpha });
  r.setPixelRatio(1); r.setSize(CFG.W, CFG.H);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.84;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.physicallyCorrectLights = true;
  document.body.appendChild(r.domElement);
  const s = new THREE.Scene();
  const BG = 0xe7e9ec;
  s.background = new THREE.Color(BG); s.fog = new THREE.Fog(BG, 150, 420);

  // Môi trường phản chiếu: phòng studio xám sáng với 3 softbox lớn (phản chiếu mềm trên nhựa)
  const env = new THREE.Scene(); env.background = new THREE.Color(0x9a9da2);
  const box = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 10, 0); env.add(m); };
  box(70, 110, -90, 50, 60, 3.6); box(55, 90, 95, 40, 50, 1.7); box(140, 40, 0, 120, 10, 2.4); box(400, 400, 0, -80, 0, 0.7); box(60, 80, 0, 30, -120, 1.6);
  const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(env, 0.035).texture;

  const tex = (img) => { const t = new THREE.Texture(img); t.encoding = THREE.sRGBEncoding; t.anisotropy = r.capabilities.getMaxAnisotropy(); t.needsUpdate = true; return t; };

  // Sàn + phông liền (cyclorama) và bóng tiếp xúc mềm
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: BG, roughness: 0.92, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  if (CFG.alpha) { s.background = null; s.fog = null; floor.visible = false; } // ALPHA=1: nền trong suốt để ghép banner
  function contact(x, z) {
    if (CFG.alpha) return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
    const g = c.createRadialGradient(256, 256, 20, 256, 256, 250); g.addColorStop(0, 'rgba(30,36,48,.55)'); g.addColorStop(.45, 'rgba(30,36,48,.22)'); g.addColorStop(1, 'rgba(30,36,48,0)');
    c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z + 0.6); s.add(m);
  }
  s.add(new THREE.HemisphereLight(0xffffff, 0xcfd3d8, 0.38));
  const key = new THREE.DirectionalLight(0xfffaf4, 2.2); key.position.set(-42, 130, 70); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 22; key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 70, bottom: -20, near: 10, far: 320 }); s.add(key);
  const fill = new THREE.DirectionalLight(0xeef3ff, 0.9); fill.position.set(80, 35, 60); s.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1); rim.position.set(25, 60, -110); s.add(rim);

  // ---- Chai HDPE 1 lít, đúng dáng chai Noben: thân trụ Ø92, vai cong, cổ có gờ, nắp vặn có gân + vòng chống tháo
  const hdpe = new THREE.MeshPhysicalMaterial({ color: 0xf1f1ee, roughness: 0.5, clearcoat: 0.14, clearcoatRoughness: 0.55, sheen: 0.2, sheenRoughness: 0.8, envMapIntensity: 0.9 });
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0xfbfbfa, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.9 });
  // CHAI500=2: chai HDPE 500 ml dáng thấp mập theo ảnh chai thật anh gửi 10/12 (IMG_4811): Ø81 × cao ~166 mm,
  // thân trụ, 2 gờ ngang dưới vai, vai tròn ngắn, cổ thẳng, nắp vặn to có khía
  function bottleNho(img) {
    const g = new THREE.Group(), R = 4.05;
    const pts = [[0, 0], [R - 0.7, 0], [R - 0.25, 0.06], [R - 0.05, 0.3], [R, 0.6], [R, 9.1],
      [R + 0.06, 9.18], [R + 0.06, 9.45], [R - 0.06, 9.55], [R - 0.06, 9.62], [R + 0.04, 9.72], [R + 0.04, 10.0], [R, 10.1]];
    for (let i = 1; i <= 18; i++) { const t = (i / 18) * Math.PI / 2; pts.push([1.95 + (R - 1.95) * Math.cos(t), 10.1 + 3.1 * Math.sin(t)]); }
    pts.push([1.95, 13.5]); // cổ rất ngắn: vai lên sát vòng niêm như chai thật
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 192), hdpe);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    // vòng niêm chân nắp: dải trơn, hơi hẹp hơn nắp, có rãnh tách với thân nắp (giống ảnh IMG_4811)
    const seal = new THREE.Mesh(new THREE.LatheGeometry([[1.95, 0], [2.4, 0], [2.44, 0.05], [2.44, 0.4], [2.38, 0.46], [1.95, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 128), hdpe);
    seal.position.y = 13.5; seal.castShadow = true; g.add(seal);
    // thân nắp: trụ thẳng, mặt trên phẳng, mép trên vát nhẹ
    const CY = 14.0, CH = 1.85, CR = 2.5;
    const cp = [[0, CH], [CR - 0.12, CH], [CR - 0.03, CH - 0.04], [CR, CH - 0.12], [CR, 0.04], [CR - 0.04, 0], [1.95, 0]];
    const capMat2 = capMat.clone(); capMat2.side = THREE.DoubleSide; capMat2.color.set(0xf6f6f3); capMat2.roughness = 0.55; capMat2.clearcoat = 0.1;
    const cap = new THREE.Mesh(new THREE.LatheGeometry(cp.map(([x, y]) => new THREE.Vector2(x, y)), 160), capMat2);
    cap.position.y = CY; cap.castShadow = true; g.add(cap);
    // khía dọc mịn, dày (khoảng 130 khía) chạy gần hết chiều cao thành nắp
    const ribG = new THREE.BoxGeometry(0.05, CH - 0.22, 0.07);
    for (let i = 0; i < 130; i++) { const a = (i / 130) * Math.PI * 2; const rb = new THREE.Mesh(ribG, capMat2); rb.position.set(Math.sin(a) * (CR + 0.015), CY + 0.08 + (CH - 0.22) / 2, Math.cos(a) * (CR + 0.015)); rb.rotation.y = a; g.add(rb); }
    // mặt nắp: vòng tròn dập nổi + họa tiết nổi mờ ở giữa
    const emb = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.035, 8, 160), capMat2); emb.rotation.x = Math.PI / 2; emb.position.y = CY + CH; g.add(emb);
    [[-0.6, 0.2, 1.3, 0.5], [0.3, -0.3, 1.1, -0.9], [0.1, 0.5, 0.9, 1.9], [-0.2, -0.6, 0.8, 0.2]].forEach(([x, z, l, r]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.03, 0.07), capMat2); m.position.set(x, CY + CH + 0.012, z); m.rotation.y = r; g.add(m); });
    const len = (2 * Math.PI * (R + 0.012) - 0.02) / (R + 0.012);
    const lg = new THREE.CylinderGeometry(R + 0.012, R + 0.012, CFG.lh || 8.4, 220, 1, true, -len / 2, len);
    const lbl = new THREE.Mesh(lg, new THREE.MeshPhysicalMaterial({ map: tex(img), roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.5, envMapIntensity: 0.62 }));
    lbl.position.y = CFG.ly || 4.75; lbl.receiveShadow = true; g.add(lbl);
    return g;
  }
  function bottle(img) {
    if (CFG.nho) return bottleNho(img);
    const g = new THREE.Group();
    // CHAI500=1: chai HDPE 500 ml dáng thon theo ảnh mẫu anh gửi 10/12 (Ø68 × 190 mm), nhãn 159,4 × 80 mm quấn quanh
    const sr = CFG.k500 ? 3.4 / 4.3 : 1, sy = CFG.k500 ? 19 / 23.78 : 1;
    const R0 = 4.3, R = R0 * sr, pts = [[0, 0], [R0 - 0.9, 0], [R0 - 0.4, 0.1], [R0 - 0.1, 0.38], [R0, 0.9], [R0, 15.4]]; // chai 1 lít BVT2: Ø86 × cao 238 mm
    for (let i = 1; i <= 18; i++) { const t = (i / 18) * Math.PI / 2; pts.push([2.2 + (R0 - 2.2) * Math.cos(t), 15.4 + 4.3 * Math.sin(t)]); }
    pts.push([2.2, 20.1], [2.52, 20.2], [2.52, 20.5], [2.12, 20.6], [2.12, 22.4]);
    const V = (a) => a.map(([x, y]) => new THREE.Vector2(x * sr, y * sy));
    const body = new THREE.Mesh(new THREE.LatheGeometry(V(pts), 192), hdpe);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    // đường ghép khuôn rất mờ ở hai bên (chi tiết nhỏ làm chai thật hơn)
    // vòng chống tháo
    const ring = new THREE.Mesh(new THREE.LatheGeometry(V([[2.12, 0], [2.5, 0.03], [2.52, 0.34], [2.44, 0.4], [2.12, 0.4]]), 128), capMat);
    ring.position.y = 20.68 * sy; ring.castShadow = true; g.add(ring);
    // nắp: mép trên bo tròn
    const cp = [[0, 2.62], [2.05, 2.62], [2.26, 2.56], [2.38, 2.42], [2.42, 2.22], [2.42, 0.06], [2.36, 0], [2.12, 0]];
    const cap = new THREE.Mesh(new THREE.LatheGeometry(V(cp), 128), capMat);
    cap.position.y = 21.16 * sy; cap.castShadow = true; g.add(cap);
    const ribG = new THREE.BoxGeometry(0.085 * sr, 2.0 * sy, 0.09 * sr);
    for (let i = 0; i < 80; i++) { const a = (i / 80) * Math.PI * 2; const rb = new THREE.Mesh(ribG, capMat); rb.position.set(Math.sin(a) * 2.44 * sr, (21.16 + 1.12) * sy, Math.cos(a) * 2.44 * sr); rb.rotation.y = a; rb.castShadow = false; g.add(rb); }
    // nhãn giấy: dày 0,1 mm, bóng mờ nhẹ
    // NHAN=1.236 (2/φ): phóng nhãn đều 2 chiều, giữ tỉ lệ φ:1, đặt giữa phần thân thẳng của chai
    const LS = CFG.ls, len = (CFG.wrap ? 2 * Math.PI * (R + 0.012) - 0.02 : (CFG.k500 ? 15.94 : 16.18) * LS) / (R + 0.012); // WRAP=1: nhãn đã nối kín chu vi
    const lg = new THREE.CylinderGeometry(R + 0.012, R + 0.012, CFG.lh || (CFG.k500 ? 8 : 10) * LS, 220, 1, true, -len / 2, len); // NHANH: cao nhãn (cm) khi có viền trắng
    const lbl = new THREE.Mesh(lg, new THREE.MeshPhysicalMaterial({ map: tex(img), roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.5, envMapIntensity: 0.62 }));
    lbl.position.y = (CFG.ly || (LS === 1 ? 8.3 : 8.15)) * sy; lbl.receiveShadow = true; g.add(lbl); // NHANY: tâm nhãn (cm)
    return g;
  }

  const cam = new THREE.PerspectiveCamera(CFG.shot === 'line' ? 24 : 21, CFG.W / CFG.H, 1, 2000);
  const n = TEX.length;
  if (CFG.shot === 'duo') {
    const a = bottle(TEX[0]); a.position.set(-3.6, 0, 3); a.rotation.y = 0.1; s.add(a); contact(-3.6, 3);
    const b = bottle(TEX[1] || TEX[0]); b.position.set(6.6, 0, -6.5); b.rotation.y = -1.18; s.add(b); contact(6.6, -6.5);
    cam.position.set(-6, 16.5, 82); cam.lookAt(1.2, 11.4, 0);
  } else if (CFG.shot === 'line') {
    const gap = 11.6;
    TEX.forEach((t, i) => { const b = bottle(t); const x = (i - (n - 1) / 2) * gap; b.position.set(x, 0, 0); b.rotation.y = -x * 0.008; s.add(b); contact(x, 0); });
    cam.position.set(0, 15.5, 42 + n * 11.5); cam.lookAt(0, 11.6, 0);
  } else if (CFG.shot === 'sau') { // mặt sau: 2 chai xoay hai bên để thấy 2 phần thông tin của nhãn
    const k = CFG.nho ? 0.7 : CFG.k500 ? 0.8 : 1;
    // mỗi chai quay đúng tâm một mặt thông tin về phía máy ảnh (trái: thành phần, phải: hướng dẫn), hai chai đứng thẳng, không chồng nhau
    const RR = CFG.nho ? 4.05 : CFG.k500 ? 3.4 : 4.3, ang = CFG.nho ? 5.22 / (RR + 0.012) : CFG.ls === 1 && !CFG.wrap ? 1.02 : CFG.wrap ? ((CFG.k500 ? 2.47 + 5.5 : 3.09 + 5) * CFG.ls - RR * 1.1) / (RR + 0.012) : ((CFG.k500 ? 2.47 + 2.75 : 3.09 + 2.5) * CFG.ls) / (RR + 0.012), dx = RR * 1.3;
    const a = bottle(TEX[0]); a.position.set(-dx, 0, 0); a.rotation.y = ang; s.add(a); contact(-dx, 0);
    const b = bottle(TEX[0]); b.position.set(dx, 0, 0); b.rotation.y = -ang; s.add(b); contact(dx, 0);
    if (CFG.nho) { cam.position.set(0, 26, 66 * CFG.zoom); cam.lookAt(0, 7.6, 0); }
    else { cam.position.set(0, 15.5 * k, 92 * k * CFG.zoom); cam.lookAt(0, 11.4 * k, 0); }
  } else {
    const k = CFG.nho ? 0.7 : CFG.k500 ? 0.8 : 1;
    const a = bottle(TEX[0]); a.rotation.y = 0.0; s.add(a); contact(0, 0);
    if (CFG.nho) { cam.position.set(0, 26, 60 * CFG.zoom); cam.lookAt(0, 7.6, 0); } // nhìn hơi từ trên như ảnh chai thật, thấy mặt nắp
    else { cam.position.set(0, 14 * k, 84 * k * CFG.zoom); cam.lookAt(0, 11.6 * k, 0); }
  }
  r.render(s, cam);
  return r.domElement.toDataURL('image/png');
}

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
  await page.setContent('<!doctype html><html><body style="margin:0"></body></html>');
  await page.addScriptTag({ path: THREE_JS });
  const data = LABELS.map((f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
  await page.evaluate(async (T) => {
    window.TEX = await Promise.all(T.map((src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; })));
  }, data);
  const url = await page.evaluate(`(() => { window.CFG = ${JSON.stringify({ alpha: process.env.ALPHA === '1', k500: !!process.env.CHAI500 && process.env.CHAI500 !== '0', nho: process.env.CHAI500 === '2', zoom: +(process.env.ZOOM || 1), ls: +(process.env.NHAN || 1), wrap: process.env.WRAP === '1', ly: +(process.env.NHANY || 0), lh: +(process.env.NHANH || 0), W, H, shot: SHOT })}; return (${scene.toString()})(); })()`);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64'));
  console.log('saved', OUT, W + '×' + H);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
