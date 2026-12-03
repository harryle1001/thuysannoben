// Con tôm vẽ bằng mã (vector, nét mảnh), dùng chung cho bộ nhãn "sang".
// shrimpSvg({stroke, width, fill}) → chuỗi <svg viewBox="10 0 400 255">.
// Thân là cung tròn từ đuôi (trái dưới) lên đầu (phải); độ dày đốt tăng dần về đầu.
function shrimpPaths() {
  const cx = 200, cy = 215, R = 138; // tâm và bán kính cung sống lưng
  const a0 = Math.PI * 1.02, a1 = Math.PI * 1.62; // góc đuôi → góc nối đầu
  const N = 6; // 6 đốt bụng
  const pt = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const f = (n) => n.toFixed(1);
  const out = [];
  const thick = (t) => 16 + 30 * Math.pow(t, 0.8);
  const top = [], bot = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = a0 + (a1 - a0) * t, h = thick(t);
    top.push(pt(a, R + h * 0.5)); bot.push(pt(a, R - h * 0.5));
  }
  out.push(`M${top.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L')} L${bot.reverse().map((p) => f(p[0]) + ' ' + f(p[1])).join(' L')} Z`);
  for (let k = 1; k < N; k++) {
    const t = k / N, a = a0 + (a1 - a0) * t, h = thick(t);
    const [x1, y1] = pt(a, R + h * 0.5), [x2, y2] = pt(a, R - h * 0.5), [xm, ym] = pt(a - 0.05, R);
    out.push(`M${f(x1)} ${f(y1)} Q${f(xm)} ${f(ym)} ${f(x2)} ${f(y2)}`);
  }
  for (let k = 1; k <= 5; k++) {
    const t = (k - 0.3) / N, a = a0 + (a1 - a0) * t, h = thick(t);
    const [x1, y1] = pt(a, R - h * 0.5), [x2, y2] = pt(a - 0.02, R - h * 0.5 - 18 - k * 2);
    out.push(`M${f(x1)} ${f(y1)} Q${f(x1 + 6)} ${f((y1 + y2) / 2)} ${f(x2 + 4)} ${f(y2)}`);
  }
  const [tx, ty] = pt(a0, R);
  const tip = (ang, len) => [tx + len * Math.cos(ang), ty + len * Math.sin(ang)];
  for (const [ang, len] of [[Math.PI * 0.72, 40], [Math.PI * 0.52, 46], [Math.PI * 0.32, 40]]) {
    const [ex, ey] = tip(ang, len), [lx, ly] = tip(ang + 0.34, len * 0.62), [rx, ry] = tip(ang - 0.34, len * 0.62);
    out.push(`M${f(tx)} ${f(ty)} Q${f(lx)} ${f(ly)} ${f(ex)} ${f(ey)} Q${f(rx)} ${f(ry)} ${f(tx)} ${f(ty)} Z`);
  }
  const [, hy] = pt(a1, R), h1 = thick(1);
  const [ux, uy] = pt(a1, R + h1 * 0.5), [lx2, ly2] = pt(a1, R - h1 * 0.5);
  const L = 100;
  out.push(`M${f(ux)} ${f(uy)} C${f(ux + L * 0.45)} ${f(uy - 4)} ${f(ux + L * 0.85)} ${f(uy + 4)} ${f(ux + L)} ${f(hy + 2)} C${f(ux + L * 0.8)} ${f(ly2 + 4)} ${f(lx2 + L * 0.4)} ${f(ly2 + 8)} ${f(lx2)} ${f(ly2)}`);
  const rx0 = ux + L - 4, ry0 = hy - 2;
  out.push(`M${f(rx0 - 30)} ${f(uy + 9)} L${f(rx0 - 22)} ${f(uy + 4)} L${f(rx0 - 16)} ${f(uy + 9)} L${f(rx0 - 8)} ${f(uy + 5)} L${f(rx0 + 38)} ${f(ry0 - 3)} L${f(rx0 + 2)} ${f(ry0 + 4)}`);
  out.push(`M${f(rx0 - 14)} ${f(hy + 2)} m-4.5 0 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0`);
  out.push(`M${f(rx0 - 6)} ${f(hy + 8)} C${f(rx0 + 40)} ${f(hy + 26)} ${f(rx0 + 44)} ${f(uy - 52)} ${f(cx)} ${f(uy - 42)} C${f(cx - 60)} ${f(uy - 38)} ${f(cx - 100)} ${f(uy - 26)} ${f(cx - 128)} ${f(uy - 16)}`);
  out.push(`M${f(rx0 - 10)} ${f(hy + 10)} C${f(rx0 + 32)} ${f(hy + 34)} ${f(rx0 + 36)} ${f(uy - 40)} ${f(cx + 10)} ${f(uy - 32)} C${f(cx - 40)} ${f(uy - 28)} ${f(cx - 76)} ${f(uy - 18)} ${f(cx - 100)} ${f(uy - 10)}`);
  for (let k = 0; k < 5; k++) {
    const x = lx2 + 12 + k * 13, y = ly2 - 2 + k * 0.6;
    out.push(`M${f(x)} ${f(y)} Q${f(x + 10)} ${f(y + 16)} ${f(x + 6 + k)} ${f(y + 30 + k * 1.5)}`);
  }
  return out;
}

function shrimpSvg({ stroke = '#fff', width = 2.6, fill = 'none', extra = '' } = {}) {
  const d = shrimpPaths();
  return `<svg viewBox="10 0 400 255" xmlns="http://www.w3.org/2000/svg" ${extra}><g fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d.map((p) => `<path d="${p}"/>`).join('')}</g></svg>`;
}

module.exports = { shrimpSvg };

if (require.main === module) {
  require('fs').writeFileSync(process.argv[2] || 'tom.svg', shrimpSvg({ stroke: '#7a1220', width: 2.6 }).replace('<svg ', '<svg style="background:#fff" width="840" height="520" '));
}
