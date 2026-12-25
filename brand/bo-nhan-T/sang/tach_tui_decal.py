"""Ảnh túi Noben CHUẨN = túi bạc dán nhãn decal (anh chốt khoá 25/12/2026). Không dùng ảnh túi in toàn thân.
Nguồn: bộ đã duyệt 10-11/12, nhánh origin/claude/project-thread-v7eg2r flow-ref/san-pham.
Tách nền theo viền túi rồi lưu out-chuan/ANH-TUI-DECAL/<mã>.png. Chạy: python tach_tui_decal.py <thư mục ảnh nguồn>"""
import sys, cv2, numpy as np
from pathlib import Path
G = Path(sys.argv[1]); RA = Path(__file__).resolve().parent / 'out-chuan/ANH-TUI-DECAL'; RA.mkdir(exist_ok=True)
def doc(p, f=1): return cv2.imdecode(np.fromfile(str(p), np.uint8), f)
def vien(q, w, h):
    m = np.zeros((h * 3, w * 3), np.uint8); cv2.fillPoly(m, [(np.array(q, np.float32) * 3).astype(np.int32)], 255)
    return cv2.GaussianBlur(cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA), (3, 3), 0)
def luu(k, im, al):
    x, y, w, h = cv2.boundingRect((al > 24).astype(np.uint8))
    cv2.imencode('.png', np.dstack([im, al])[y:y + h, x:x + w])[1].tofile(str(RA / f'{k}.png')); print(k, w, h)
# viền bao có quai 3-5 kg và túi bạc (toạ độ lấy từ live-noben/tach_chuan.py)
BAO = [(11,30),(330,24),(700,14),(1262,12),(1263,900),(1262,1450),(1253,1532),(1246,1700),(1239,1780),(1225,1787),(1000,1786),(700,1780),(400,1779),(200,1786),(168,1786),(150,1722),(139,1668),(126,1594),(115,1487),(104,1400),(92,1300),(83,1175),(73,1050),(60,900),(53,860),(48,780),(43,680),(39,600),(36,500),(31,400),(25,300),(18,200)]
TUI = [(178,39),(500,37),(820,38),(834,46),(838,62),(838,98),(832,106),(838,114),(836,180),(826,300),(818,420),(812,560),(806,700),(801,830),(800,912),(790,926),(740,939),(640,951),(500,954),(360,951),(262,940),(212,926),(199,912),(198,830),(192,700),(186,560),(180,420),(172,300),(164,180),(162,114),(166,106),(162,98),(162,60),(166,46)]
for k, t in (('bio-premix', '5kg'), ('edta-99', '3kg'), ('kia-c-tat', '5kg')):
    a = doc(G / f'{k}_{t}_tach-nen_bao_truoc.png', -1); luu(k, a[..., :3], np.minimum(a[..., 3], vien(BAO, 1272, 1820)))
# túi 500 g là cùng phôi, hẹp hơn quanh trục giữa
for k, t, r in (('pro-alga-new', '227g', 1), ('bacpower', '227g', 1), ('prawnzyme', '227g', 1), ('pro-aq', '500g', .8935), ('prozym', '500g', .8935)):
    a = doc(G / f'{k}_{t}_decal_truoc.jpg'); luu(k, a, vien([((500 + (x - 500) * r) * 2, y * 2) for x, y in TUI], 2000, 2000))
