// Tách nền ảnh tôm bằng BiRefNet trong ComfyUI (cổng 8188), ra PNG nền trong suốt.
//   node sang/tach-nen.mjs <vao.png> <ra.png>
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY || 'http://127.0.0.1:8188';
const OUTDIR = 'D:/ComfyUI (1)/ComfyUI/output';
const [inp, out] = process.argv.slice(2);

const fd = new FormData();
fd.append('image', new Blob([fs.readFileSync(inp)]), 'tach-' + path.basename(inp));
fd.append('overwrite', 'true');
const up = await (await fetch(HOST + '/upload/image', { method: 'POST', body: fd })).json();

const prefix = 'tach-nen/' + path.basename(out, '.png');
const graph = {
  1: { class_type: 'LoadImage', inputs: { image: up.name } },
  2: { class_type: 'LoadBackgroundRemovalModel', inputs: { bg_removal_name: 'birefnet.safetensors' } },
  3: { class_type: 'RemoveBackground', inputs: { bg_removal_model: ['2', 0], image: ['1', 0] } },
  4: { class_type: 'InvertMask', inputs: { mask: ['3', 0] } },
  5: { class_type: 'JoinImageWithAlpha', inputs: { image: ['1', 0], alpha: ['4', 0] } },
  6: { class_type: 'SaveImage', inputs: { images: ['5', 0], filename_prefix: prefix } },
};
const r = await (await fetch(HOST + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: graph }) })).json();
if (!r.prompt_id) { console.error('lỗi', JSON.stringify(r)); process.exit(1); }
for (;;) {
  await new Promise((s) => setTimeout(s, 1000));
  const e = (await (await fetch(`${HOST}/history/${r.prompt_id}`)).json())[r.prompt_id];
  if (!e) continue;
  if (e.status?.status_str === 'error') { console.error('lỗi chạy', JSON.stringify(e.status)); process.exit(1); }
  const img = Object.values(e.outputs || {}).flatMap((o) => o.images || [])[0];
  if (!img) continue;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.copyFileSync(path.join(OUTDIR, img.subfolder, img.filename), out);
  console.log('ok', out);
  break;
}
