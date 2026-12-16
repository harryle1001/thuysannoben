# Đo tỷ lệ diện tích màu trên nhãn: gán mỗi điểm ảnh vào màu gần nhất trong bảng (chủ đạo / phụ / nhấn / chữ).
import sys, json
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
bang = json.loads(sys.argv[2])
im = Image.open(sys.argv[1]).convert("RGB").resize((800,494))
dem = {k:0 for k in bang}
cols = {k:[hx(c) for c in v] for k,v in bang.items()}
for p in im.getdata():
    best=min(((sum((a-b)**2 for a,b in zip(p,c)),k) for k,cs in cols.items() for c in cs))
    dem[best[1]]+=1
n=sum(dem.values())
print(sys.argv[1], ' · '.join(f"{k} {100*v/n:.1f}%" for k,v in dem.items()))
