"""由今日縣級界線拼合約 1920 年代的省區，輸出 tools/by-regions.json，供 build-geo.mjs 使用。
做法：以今日省界為骨幹，只在需要拆分的省內按縣界切開，因此相鄰省區的邊界完全吻合。
來源：阿里雲 DataV.GeoAtlas、Natural Earth。用法：python3 tools/build-by-regions.py（需 shapely）"""
import json, os, subprocess, sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union, polygonize
import shapely
from shapely import make_valid
RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
os.makedirs(RAW + '/dv', exist_ok=True)
def get(path, url):
    f = f'{RAW}/{path}'
    if not os.path.exists(f): subprocess.run(['curl', '-sf', '-m', '120', '-o', f, url], check=True)
    return json.load(open(f, encoding='utf8'))['features']
DV = 'https://geo.datav.aliyun.com/areas_v3/bound/'
fix = lambda g: make_valid(shape(g)).buffer(0)
cn = {str(f['properties']['adcode']): fix(f['geometry']) for f in get('cn.json', DV + '100000_full.json')}
def sub(code):
    """某地下一級的名稱及圖形"""
    return {f['properties']['name']: fix(f['geometry']) for f in get(f'dv/{code}.json', f'{DV}{code}_full.json')}
def pick(code, names=None, but=None):
    d = sub(code)
    for n in (names or []) + (but or []):
        if n not in d: sys.exit(f'{code} 沒有 {n}：{list(d)}')
    return [g for n, g in d.items() if (n in names if names else n not in (but or []))]
def whole(code, names):
    """省內的整個地級市"""
    return pick(code, names)

# 今日省級代碼 → 預設歸屬
BASE = {'110000': 'jz', '120000': 'zl', '130000': 'zl', '140000': 'sx', '150000': 'sy', '210000': 'ft', '220000': 'jl', '230000': 'hl', '310000': 'js', '320000': 'js',
        '330000': 'zj', '340000': 'ah', '350000': 'fj', '360000': 'jx', '370000': 'sd', '410000': 'ha', '420000': 'hb', '430000': 'hn', '440000': 'gd', '450000': 'gx',
        '460000': 'gd', '500000': 'sc', '510000': 'sc', '520000': 'gz', '530000': 'yn', '540000': 'xz', '610000': 'sn', '620000': 'gs', '630000': 'qh', '640000': 'gs', '650000': 'xj',
        '710000': 'tw', '810000': 'hk', '820000': 'mo'}
# 省內例外：(省, 歸屬, 圖形)
CUT = [
    ('110000', 'zl', pick('110000', ['延庆区'])),
    ('120000', 'jz', pick('120000', ['武清区', '宝坻区', '蓟州区'])),
    ('130000', 'jz', pick('131000', but=['大城县', '文安县']) + pick('130600', ['涿州市'])),
    ('130000', 'rh', pick('130800', but=['兴隆县'])),
    ('130000', 'ch', pick('130700', ['张北县', '康保县', '沽源县', '尚义县'])),
    ('130000', 'ha', pick('130400', ['武安市', '涉县', '临漳县'])),
    ('130000', 'sd', pick('130400', ['馆陶县']) + pick('130500', ['临西县'])),
    ('150000', 'ch', whole('150000', ['锡林郭勒盟']) + pick('150900', ['集宁区', '化德县', '商都县', '兴和县', '凉城县', '察哈尔右翼前旗', '察哈尔右翼中旗', '察哈尔右翼后旗', '丰镇市'])),
    ('150000', 'rh', whole('150000', ['赤峰市']) + pick('150500', ['开鲁县', '库伦旗', '奈曼旗', '扎鲁特旗'])),
    ('150000', 'ft', pick('150500', but=['开鲁县', '库伦旗', '奈曼旗', '扎鲁特旗']) + pick('152200', but=['扎赉特旗'])),
    ('150000', 'hl', whole('150000', ['呼伦贝尔市']) + pick('152200', ['扎赉特旗'])),
    ('150000', 'gs', whole('150000', ['阿拉善盟']) + pick('150800', ['磴口县'])),
    ('210000', 'kd', pick('210200', but=['瓦房店市', '庄河市'])),
    ('210000', 'rh', whole('210000', ['朝阳市']) + pick('210900', but=['彰武县']) + pick('211400', ['建昌县'])),
    ('220000', 'ft', whole('220000', ['通化市', '辽源市', '白城市']) + pick('220300', but=['伊通满族自治县']) + pick('220100', ['公主岭市']) + pick('220600', but=['靖宇县']) + pick('222400', ['安图县'])),
    ('230000', 'jl', whole('230000', ['牡丹江市', '鸡西市', '七台河市', '双鸭山市']) + pick('230100', but=['松北区', '呼兰区', '巴彦县', '木兰县', '通河县']) + pick('230800', but=['汤原县'])),
    ('320000', 'ah', pick('321300', ['泗洪县']) + pick('320800', ['盱眙县'])),
    ('330000', 'js', pick('330900', ['嵊泗县'])),
    ('340000', 'js', pick('341300', ['砀山县', '萧县'])),
    ('360000', 'ah', pick('361100', ['婺源县'])),
    ('370000', 'zl', pick('371700', ['东明县']) + pick('371400', ['宁津县', '庆云县'])),
    ('410000', 'zl', pick('410900', ['濮阳县', '华龙区', '清丰县', '南乐县']) + pick('410700', ['长垣市'])),
    ('410000', 'sd', pick('410900', ['范县', '台前县'])),
    ('420000', 'ah', pick('421100', ['英山县'])),
    ('440000', 'gx', pick('441200', ['怀集县'])),
    ('450000', 'gd', whole('450000', ['钦州市', '北海市', '防城港市'])),
    ('510000', 'cb', whole('510000', ['甘孜藏族自治州'])),
    ('630000', 'gs', whole('630000', ['西宁市', '海东市']) + pick('632200', ['门源回族自治县']) + pick('632300', ['同仁市', '尖扎县']) + pick('632500', ['贵德县'])),
]
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def tidy(g, eps):
    """除去縫隙及幼條"""
    return g.buffer(eps, join_style=2).buffer(-2 * eps, join_style=2).buffer(eps, join_style=2)
R = {}
for code, home in BASE.items():
    X = cn[code]
    if code == '460000':  # 南海諸島不繪入此圖
        X = unary_union([p for p in parts(X) if p.centroid.y > 18])
    cuts = [(to, tidy(unary_union([g.buffer(0.004) for g in gs]), 0.02)) for c, to, gs in CUT if c == code]
    left, got = X, []
    for to, g in cuts:
        piece = left.intersection(g.buffer(0.012)); left = left.difference(piece); got.append([to, piece])
    # 餘下的窄條併入最近的一塊；切出的碎塊歸還
    if got:
        keep = tidy(left, 0.02).intersection(left)
        keep = unary_union([p for p in parts(keep) if p.area > 0.004] or [keep])
        for p in parts(left.difference(keep)):
            if p.area < 1e-9: continue
            near = [g for g in got if g[1].distance(p) < 1e-6]
            if near and p.buffer(1e-6).intersection(keep).area < p.buffer(1e-6).intersection(near[0][1]).area * 3 and p.area < 0.05: near[0][1] = near[0][1].union(p)
            else: keep = keep.union(p)
        left = keep
    R.setdefault(home, []).append(left)
    for to, g in got: R.setdefault(to, []).append(g)
R['wm'] = [fix(next(f for f in get('ne_10m_admin_0_countries.json', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson') if f['properties']['ADM0_A3'] == 'MNG')['geometry'])]
# 重新分面，令相鄰省區共用同一組頂點
area = {k: unary_union(v) for k, v in R.items()}
net = shapely.union_all([g.boundary for g in area.values()], grid_size=1e-5)
faces = {k: [] for k in area}
from shapely.strtree import STRtree
keys = list(area); tree = STRtree([area[k] for k in keys])
for f in polygonize(net):
    q = f.representative_point()
    hit = [i for i in tree.query(q) if area[keys[i]].contains(q)]
    if hit: faces[keys[min(hit, key=lambda i: keys[i] == 'wm')]].append(f)
out = []
for k, fs in faces.items():
    g = unary_union(fs)
    if g.area < area[k].area * 0.99:  # 邊界自觸的區域不能分面，改用原圖形並對齊格網
        g = shapely.set_precision(area[k], 1e-5)
    ps = [p for q in getattr(g, 'geoms', [g]) for p in parts(q)]  # 只保留多邊形
    g = shapely.MultiPolygon(ps)
    out.append({'type': 'Feature', 'properties': {'id': k}, 'geometry': mapping(g)})
    print(k, '面積 %.2f／%.2f' % (g.area, area[k].area), 'parts', len(ps), 'pts', sum(len(p.exterior.coords) for p in ps))
def rnd(c): return [round(c[0], 5), round(c[1], 5)] if isinstance(c[0], (int, float)) else [rnd(x) for x in c]
for f in out: f['geometry'] = {'type': f['geometry']['type'], 'coordinates': rnd(f['geometry']['coordinates'])}
json.dump({'type': 'FeatureCollection', 'features': out}, open(os.path.join(os.path.dirname(RAW), 'by-regions.json'), 'w'), separators=(',', ':'))
