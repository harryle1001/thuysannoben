"""Nối dài nền 2 mép ngoài nhãn chai cho kín chu vi (nhãn quấn kín, không hở trắng).
  python3 sang/noi_nhan_kin.py nhan.png out.png rong_mm phong R_mm"""
import sys, math
import numpy as np
from PIL import Image
src, out, LW, p, R = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
a = np.asarray(Image.open(src).convert('RGB'))
CV = 2 * math.pi * R
pad = max(0, int(round((CV / (LW * p) - 1) / 2 * a.shape[1])))
e = max(2, a.shape[1] // 100)
a = np.concatenate([np.repeat(a[:, e:e + 1], pad, 1), a, np.repeat(a[:, -e - 1:-e], pad, 1)], 1)
Image.fromarray(a).save(out); print(out, a.shape)
