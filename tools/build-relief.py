"""由 Natural Earth 地勢陰影（SR_LR.tif，公有領域）重新投影，輸出半透明 WebP。
台灣地圖比例較大，改以 SRTM 高程資料（公有領域）計算陰影：把 N20–N27、E116–E124 各格的 .hgt.gz 存於 tools/raw/srtm/，
來源 https://s3.amazonaws.com/elevation-tiles-prod/skadi/N23/N23E121.hgt.gz 等。
先執行 npm run geo，再把 https://naciscdn.org/naturalearth/10m/raster/SR_LR.zip 解壓至 tools/raw/sr/。"""
import glob, gzip, os, re, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = np.asarray(Image.open(root + '/tools/raw/sr/SR_LR.tif').convert('L')).astype(np.float32)
H, W = src.shape
def bilinear(src, x, y):
    H, W = src.shape
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    g = lambda j, i: src[np.clip(j, 0, H - 1), i % W]
    return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy
def srtm(q, n=600, lon=(116, 125), lat=(20, 28)):
    dem = np.zeros(((lat[1] - lat[0]) * n, (lon[1] - lon[0]) * n), np.float32)
    for f in glob.glob(root + '/tools/raw/srtm/*.hgt.gz'):
        a, o = map(int, re.search(r'N(\d+)E(\d+)', f).groups())
        t = np.frombuffer(gzip.open(f).read(), '>i2').reshape(3601, 3601)[:3600, :3600].astype(np.float32)
        t = np.where(t < 0, 0, t).reshape(n, 3600 // n, n, 3600 // n).mean((1, 3))
        j, i = (lat[1] - 1 - a) * n, (o - lon[0]) * n
        dem[j:j + n, i:i + n] = t
    m = 111320 / n; dy, dx = np.gradient(dem); dx /= m * np.cos(np.radians(24)); dy /= m
    z = 1.6; nz = 1 / np.sqrt(1 + (z * dx) ** 2 + (z * dy) ** 2)
    shade = ((z * dx + z * dy) * nz * .5 + nz * np.sqrt(.5)) / np.sqrt(.5)  # 光源在西北，高度角 45°；平地為 1
    return bilinear(np.clip(shade, 0, 1.2) * 205, (q[..., 0] - lon[0]) * n - .5, (lat[1] - q[..., 1]) * n - .5)
os.makedirs(root + '/img', exist_ok=True)
for f in glob.glob(root + '/tools/raw/inv-*.f32'):
    k, w, h = re.search(r'inv-(\w+)-(\d+)x(\d+)', f).groups()
    if sys.argv[1:] and k not in sys.argv[1:]: continue
    w, h = int(w), int(h)
    q = np.fromfile(f, np.float32).reshape(h, w, 2)
    x = (q[..., 0] + 180) / 360 * W - .5
    y = (90 - q[..., 1]) / 180 * H - .5
    v = srtm(q) if k == 'tw' else bilinear(src, x, y)
    base = 205.0  # 平地灰度
    d = v - base
    a = np.where(d < -4, np.clip(-(d + 4) / 205 * 1.2, 0, .8), 0)  # 只取陰影面，檔案較小
    rgb = np.broadcast_to(np.array([58, 46, 40]), (h, w, 3))
    im = np.dstack([rgb, a * 255]).astype(np.uint8)
    out = f'{root}/img/relief-{k}.webp'
    Image.fromarray(im, 'RGBA').save(out, quality=58, alpha_quality=60, method=6)
    print(k, w, h, os.path.getsize(out) // 1024, 'KB', 'median', np.median(v), 'p95', np.percentile(v, 95))
