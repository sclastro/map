"""由今日一級行政區界線拼合俄羅斯各聯邦管區（ru）及蘇聯歷史地區（su），輸出 tools/ru-regions.json 及 tools/su-regions.json，供 build-geo.mjs 使用。
來源：Natural Earth（公有領域）。用法：python3 tools/build-su-regions.py（需 shapely、pyshp；原始檔由 build-eo-regions.py 下載）"""
import json, os, collections, warnings
import shapefile, shapely
from shapely.geometry import shape, mapping, box
from shapely.ops import unary_union
from shapely.affinity import translate
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__))
fix = lambda g: shapely.make_valid(g).buffer(0)
def east(g):  # 楚科奇跨越 180° 經線：把西半球部分移至 180° 以東，拼合後不留接縫
    ps = getattr(g, 'geoms', [g])
    return unary_union([translate(p, 360) if p.bounds[0] < -100 else p for p in ps])
A = collections.defaultdict(dict)
for s in shapefile.Reader(HERE + '/raw/a1/ne_10m_admin_1_states_provinces.shp', encoding='utf8').iterShapeRecords():
    p = s.record.as_dict(); c = p['adm0_a3']
    if c in 'RUS UKR BLR MDA EST LVA LTU GEO ARM AZE KAZ KAB UZB TKM KGZ TJK'.split():
        g = east(fix(shape(s.shape.__geo_interface__))); n = p['name'] or '?'
        A[c][n] = A[c][n].union(g) if n in A[c] else g

FD = {
 'cen': "Belgorod,Bryansk,Vladimir,Voronezh,Ivanovo,Kaluga,Kostroma,Kursk,Lipetsk,Moskovskaya,Moskva,Orel,Ryazan',Smolensk,Tambov,Tver',Tula,Yaroslavl'",
 'nw': "Karelia,Komi,Arkhangel'sk,Nenets,Vologda,Kaliningrad,Leningrad,City of St. Petersburg,Murmansk,Novgorod,Pskov",
 'so': "Adygey,Kalmyk,Krasnodar,Astrakhan',Volgograd,Rostov",
 'nc': "Dagestan,Ingush,Kabardin-Balkar,Karachay-Cherkess,North Ossetia,Chechnya,Stavropol'",
 'vo': "Bashkortostan,Mariy-El,Mordovia,Tatarstan,Udmurt,Chuvash,Kirov,Nizhegorod,Orenburg,Penza,Ul'yanovsk,Samara,Saratov,Perm'",
 'ur': "Kurgan,Sverdlovsk,Tyumen',Chelyabinsk,Khanty-Mansiy,Yamal-Nenets,?",
 'si': "Gorno-Altay,Tuva,Khakass,Altay,Krasnoyarsk,Irkutsk,Kemerovo,Novosibirsk,Omsk,Tomsk",
 'fe': "Buryat,Chita,Sakha (Yakutia),Kamchatka,Primor'ye,Khabarovsk,Amur,Maga Buryatdan,Sakhalin,Yevrey,Chukchi Autonomous Okrug",
}
FD = {k: v.split(',') for k, v in FD.items()}
left = set(A['RUS']) - {n for v in FD.values() for n in v}
assert left == {'Crimea', 'Sevastopol'}, left
rus = lambda ns: [A['RUS'][n] for n in ns]
ru = {k: rus(v) for k, v in FD.items()}
WUK = ["L'viv", "Ternopil'", "Ivano-Frankivs'k", 'Volyn', 'Rivne', 'Chernivtsi']
WBL = ['Brest', 'Grodno']
sak = A['RUS']['Sakhalin']
south = box(140, 43, 160, 50).union(box(148, 43, 160, 53))  # 1905 至 1945 年以北緯 50° 為日俄邊界；千島群島則全部屬日本
su = {
 'rus': rus([n for k in ('cen', 'nw', 'so', 'nc', 'vo') for n in FD[k] if n not in ('Karelia', 'Kaliningrad')]),
 'sib': rus([n for k in ('ur', 'si') for n in FD[k] if n != 'Tuva']),
 'far': rus([n for n in FD['fe'] if n != 'Sakhalin']) + [sak.difference(south)],
 'kar': rus(['Karelia']), 'kgd': rus(['Kaliningrad']), 'tuv': rus(['Tuva']), 'skh': [sak.intersection(south)],
 'crm': rus(['Crimea', 'Sevastopol']),
 'wuk': [A['UKR'][n] for n in WUK], 'tsc': [A['UKR']['Transcarpathia']],
 'ukr': [g for n, g in A['UKR'].items() if n not in WUK + ['Transcarpathia']],
 'wbl': [A['BLR'][n] for n in WBL], 'blr': [g for n, g in A['BLR'].items() if n not in WBL],
 'mol': A['MDA'].values(), 'est': A['EST'].values(), 'lat': A['LVA'].values(), 'ltu': A['LTU'].values(),
 'geo': A['GEO'].values(), 'arm': A['ARM'].values(), 'aze': A['AZE'].values(),
 'kaz': [*A['KAZ'].values(), *A['KAB'].values()], 'uzb': A['UZB'].values(), 'tkm': A['TKM'].values(), 'kgz': A['KGZ'].values(), 'tjk': A['TJK'].values(),
}
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
for name, R in (('ru', ru), ('su', su)):
    out = []
    for rid, gs in R.items():
        g = fix(unary_union([x.buffer(2e-4, join_style=2) for x in gs]).buffer(-2e-4, join_style=2))
        ps = [p for p in parts(g) if p.area > 2e-3] or parts(g)
        ps = [shapely.Polygon(p.exterior, [h for h in p.interiors if shapely.Polygon(h).area > 2e-3]) for p in ps]
        out.append({'type': 'Feature', 'properties': {'id': rid}, 'geometry': mapping(shapely.set_precision(shapely.MultiPolygon(ps), 1e-4))})
    f = f'{HERE}/{name}-regions.json'
    json.dump({'type': 'FeatureCollection', 'features': out}, open(f, 'w'), separators=(',', ':'))
    print(name, len(out), '個地區', os.path.getsize(f) // 1024, 'KB')
