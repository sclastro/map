"""由一級行政區界線生成美國各州、加拿大各省及地區（na）、澳洲各州及新西蘭南北二島（oc）、日本都道府縣（jp）、印度各邦（sa）及以色列、巴勒斯坦與敘利亞（me），輸出 tools/*-regions.json，供 build-geo.mjs 使用。
來源：Natural Earth（公有領域）。用法：python3 tools/build-state-regions.py（需 shapely、pyshp；原始檔由 build-eo-regions.py 下載）"""
import json, os, warnings
import shapefile, shapely
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
from shapely.affinity import translate
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__))
fix = lambda g: shapely.make_valid(g).buffer(0)
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
NI = 'AUK WKO WGN MWT TKI NTL BOP GIS HKB'.split(); SI = 'STL MBH NSN TAS WTC OTA CAN'.split()
JP = 'hokkaido aomori iwate miyagi akita yamagata fukushima ibaraki tochigi gunma saitama chiba tokyo kanagawa niigata toyama ishikawa fukui yamanashi nagano gifu shizuoka aichi mie shiga kyoto osaka hyogo nara wakayama tottori shimane okayama hiroshima yamaguchi tokushima kagawa ehime kochi fukuoka saga nagasaki kumamoto oita miyazaki kagoshima okinawa'.split()
# 較小的印度中央直轄區併入鄰邦；錫亞琴冰川（KAS）由印度控制，歸拉達克
IN = {'PY': 'tn', 'CH': 'pb', 'DH': 'gj', 'LD': 'kl', 'CT': 'cg', 'UT': 'uk'}
R = {'na': {}, 'oc': {}, 'jp': {}, 'sa': {}}
for s in shapefile.Reader(HERE + '/raw/a1/ne_10m_admin_1_states_provinces.shp', encoding='utf8').iterShapeRecords():
    p = s.record.as_dict(); c, code = p['adm0_a3'], p['iso_3166_2'] or ''
    if c not in ('USA', 'CAN', 'AUS', 'NZL', 'JPN', 'IND', 'KAS') or '~' in code and c != 'KAS' and p['name'] != 'Jervis Bay Territory': continue
    q = code[3:]; g = fix(shape(s.shape.__geo_interface__))
    if c == 'JPN':
        k, rid = 'jp', JP[int(q) - 1]
        if rid == 'okinawa':  # 原始資料誤把奄美群島劃入沖繩縣，改歸鹿兒島縣
            amami = [x for x in parts(g) if x.bounds[0] > 128.3 and x.bounds[1] > 27]
            R[k].setdefault('kagoshima', []).extend(amami); g = unary_union([x for x in parts(g) if x not in amami])
    elif c in ('IND', 'KAS'): k, rid = 'sa', 'la' if c == 'KAS' else IN.get(q, q.lower())
    elif c in ('USA', 'CAN'):
        g = unary_union([translate(x, -360) if x.bounds[0] > 100 else x for x in parts(g)])  # 阿留申群島跨越 180° 經線
        k, rid = 'na', q.lower()
    else:
        k = 'oc'
        if c == 'AUS': rid = 'nsw' if 'X02' in code else q.lower(); g = unary_union([x for x in parts(g) if x.bounds[0] < 156] or [shapely.Polygon()])  # 略去豪勳爵島
        elif q in NI: rid = 'nni'
        elif q in SI: rid = 'nsi'
        else: continue
    R[k].setdefault(rid, []).append(g)
# 中東：依聯合國安全理事會第 242 及 497 號決議，戈蘭高地歸敘利亞，東耶路撒冷歸巴勒斯坦；其餘按原始資料
load = lambda n: {(f['properties'].get('NAME'), f['properties']['ADM0_A3']): fix(shape(f['geometry'])) for f in json.load(open(f'{HERE}/raw/{n}.json'))['features']}
A = {c: g for (_, c), g in load('ne_10m_admin_0_countries').items() if c in ('ISR', 'PSX', 'SYR')}; B = {n: g for (n, _), g in load('ne_10m_admin_0_disputed_areas').items() if n}
golan = unary_union([B[n].buffer(1e-3) for n in ('Golan Heights', 'UNDOF Zone', 'Shebaa Farms')]).intersection(unary_union([A['ISR'], B['Golan Heights'], B['UNDOF Zone'], B['Shebaa Farms']]))
east = unary_union([B[n] for n in ('East Jerusalem', 'Mount Scopus', "No Man's Land (Jerusalem)", "No Man's Land (Fort Latrun)")])
R['me'] = {'il': [A['ISR'].difference(golan).difference(east.buffer(1e-4))], 'ps': [unary_union([A['PSX'], east])], 'sy': [unary_union([A['SYR'], golan])]}
for k, D in R.items():
    out = []
    for rid, gs in D.items():
        g = fix(unary_union([x.buffer(2e-4, join_style=2) for x in gs]).buffer(-2e-4, join_style=2))
        ps = [p for p in parts(g) if p.area > ({'jp': 2e-4, 'sa': 1e-4, 'me': 1e-4}.get(k, 2e-3))] or parts(g)
        out.append({'type': 'Feature', 'properties': {'id': rid}, 'geometry': mapping(shapely.set_precision(shapely.MultiPolygon(ps), 1e-4))})
    f = f'{HERE}/{k}-regions.json'
    json.dump({'type': 'FeatureCollection', 'features': out}, open(f, 'w'), separators=(',', ':'))
    print(k, len(out), '個地區', os.path.getsize(f) // 1024, 'KB', sorted(D))
