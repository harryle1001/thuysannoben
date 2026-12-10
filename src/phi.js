'use strict';
// Thang token φ dùng chung cho mọi code (server, script, game). Số thiết kế mới lấy từ đây, không viết số tùy tiện.
// CSS tương ứng: các biến --phi, thang chữ/khoảng cách/thời lượng trong :root của file CSS chính.
const PHI = 1.61803;
const PHI_INV = 1 / PHI; // 0.618

const SPACE = [6, 10, 16, 26, 42, 68, 110, 178, 288, 466];      // px, mỗi bậc ×φ
const TYPE = [10, 16, 26, 42, 68, 110];               // px cỡ chữ
const DURATION = [100, 162, 262, 424, 686, 1110];     // ms animation
const BREAKPOINT = [420, 680, 1100, 1780];            // px, mỗi bậc ×φ
const LINE_HEIGHT = PHI;
const SPLIT = { major: 61.8, minor: 38.2 };           // % chia cột/vùng/màu
const RATIO = { landscape: PHI, portrait: PHI_INV };  // khung hình 1.618:1
const FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];

// Bậc n của thang φ từ một giá trị gốc (n âm thì nhỏ dần).
const step = (base, n) => Math.round(base * PHI ** n);
// Game: XP/độ khó nhân φ mỗi cấp (cấp 1 = base).
const xpForLevel = (level, base = 100) => step(base, level - 1);
// Chia một độ dài theo 61.8/38.2.
const split = (total) => { const major = Math.round(total * PHI_INV); return [major, total - major]; };

module.exports = { PHI, PHI_INV, SPACE, TYPE, DURATION, BREAKPOINT, LINE_HEIGHT, SPLIT, RATIO, FIB, step, xpForLevel, split };
