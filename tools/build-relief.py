"""由 Natural Earth 地勢陰影（SR_LR.tif，公有領域）重新投影，輸出半透明 WebP。
先執行 npm run geo，再把 https://naciscdn.org/naturalearth/10m/raster/SR_LR.zip 解壓至 tools/raw/sr/。"""
import glob, os, re
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = np.asarray(Image.open(root + '/tools/raw/sr/SR_LR.tif').convert('L')).astype(np.float32)
H, W = src.shape
os.makedirs(root + '/img', exist_ok=True)
for f in glob.glob(root + '/tools/raw/inv-*.f32'):
    k, w, h = re.search(r'inv-(\w+)-(\d+)x(\d+)', f).groups()
    w, h = int(w), int(h)
    q = np.fromfile(f, np.float32).reshape(h, w, 2)
    x = (q[..., 0] + 180) / 360 * W - .5
    y = (90 - q[..., 1]) / 180 * H - .5
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    g = lambda j, i: src[np.clip(j, 0, H - 1), i % W]
    v = (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy
    flat = np.bincount(np.clip(src, 0, 255).astype(np.uint8).ravel(), minlength=256)
    base = 205.0  # 平地灰度
    d = v - base
    a = np.where(d < -4, np.clip(-(d + 4) / 205 * 1.2, 0, .8), 0)  # 只取陰影面，檔案較小
    rgb = np.broadcast_to(np.array([58, 46, 40]), (h, w, 3))
    im = np.dstack([rgb, a * 255]).astype(np.uint8)
    out = f'{root}/img/relief-{k}.webp'
    Image.fromarray(im, 'RGBA').save(out, quality=58, alpha_quality=60, method=6)
    print(k, w, h, os.path.getsize(out) // 1024, 'KB', 'median', np.median(v), 'p95', np.percentile(v, 95))
