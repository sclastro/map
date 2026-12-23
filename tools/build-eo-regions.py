"""由今日行政區界線拼合歐洲歷史地區，輸出 tools/eo-regions.json，供 build-geo.mjs 使用。
做法：一般國家直接合併今日一級行政區；德、荷、比、奧、波、捷、拉脫維亞以國界為骨幹，再按縣級界線切開，令邊界互相吻合。
來源：Natural Earth（公有領域）；NUTS 2021 © EuroGeographics（歐盟統計局 GISCO）。用法：python3 tools/build-eo-regions.py（需 shapely、pyshp）"""
import json, os, subprocess, sys, warnings, zipfile, collections
import shapefile, shapely
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = HERE + '/raw'
def fetch(name, url):
    f = f'{RAW}/{name}'
    if not os.path.exists(f): subprocess.run(['curl', '-sfL', '-m', '300', '-o', f, url], check=True)
    return f
z = fetch('a1.zip', 'https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces.zip')
if not os.path.exists(RAW + '/a1'): zipfile.ZipFile(z).extractall(RAW + '/a1')
nuts = json.load(open(fetch('nuts3.json', 'https://gisco-services.ec.europa.eu/distribution/v2/nuts/geojson/NUTS_RG_10M_2021_4326_LEVL_3.geojson')))['features']
fix = lambda g: shapely.make_valid(g).buffer(0)
A = collections.defaultdict(list)  # 國家 → [(名稱, 地區, 圖形)]
for s in shapefile.Reader(RAW + '/a1/ne_10m_admin_1_states_provinces.shp', encoding='utf8').iterShapeRecords():
    p = s.record.as_dict(); A[p['adm0_a3']].append((p['name'] or '', p['geonunit'] or '', fix(shape(s.shape.__geo_interface__))))

# 地區 id → [(國家, 名稱以逗號分隔；* 為全國；=X 為 geonunit)]
NE = {
 'idf': [('FRA', "Paris,Seien-et-Marne,Yvelines,Essonne,Hauts-de-Seine,Seine-Saint-Denis,Val-de-Marne,Val-d'Oise,Oise,Aisne,Loiret,Loir-et-Cher,Eure-et-Loir,Cher,Indre")],
 'pic': [('FRA', 'Somme,Pas-de-Calais,Nord')], 'nor': [('FRA', 'Calvados,Manche,Orne,Eure,Seine-Maritime')],
 'bre': [('FRA', "Finistère,Côtes-d'Armor,Morbihan,Ille-et-Vilaine,Loire-Atlantique")], 'anj': [('FRA', 'Maine-et-Loire,Sarthe,Mayenne,Indre-et-Loire')],
 'aqu': [('FRA', 'Gironde,Dordogne,Lot-et-Garonne,Landes,Pyrénées-Atlantiques,Gers,Hautes-Pyrénées')], 'poi': [('FRA', 'Vienne,Deux-Sèvres,Vendée,Charente,Charente-Maritime,Haute-Vienne,Corrèze,Creuse')],
 'auv': [('FRA', 'Allier,Puy-de-Dôme,Cantal,Haute-Loire,Loire,Rhône')], 'cha': [('FRA', 'Marne,Aube,Ardennes,Haute-Marne')], 'bur': [('FRA', "Côte-d'Or,Saône-et-Loire,Yonne,Nièvre")],
 'fra': [('FRA', 'Doubs,Jura,Haute-Saône,Territoire de Belfort')], 'lor': [('FRA', 'Meurthe-et-Moselle,Meuse,Moselle,Vosges')], 'als': [('FRA', 'Haute-Rhin,Bas-Rhin')],
 'dau': [('FRA', 'Isère,Drôme,Hautes-Alpes,Ain')], 'pro': [('FRA', 'Bouches-du-Rhône,Var,Vaucluse,Alpes-de-Haute-Provence')],
 'lan': [('FRA', 'Haute-Garonne,Tarn,Tarn-et-Garonne,Aude,Hérault,Gard,Lozère,Ardèche,Ariège,Aveyron,Lot')], 'cor': [('FRA', 'Haute-Corse,Corse-du-Sud')],
 'sav': [('FRA', 'Savoie,Haute-Savoie,Alpes-Maritimes'), ('MCO', '*'), ('ITA', 'Turin,Cuneo,Asti,Alessandria,Vercelli,Novara,Biella,Verbano-Cusio-Ossola,Aoste')],
 'eng': [('GBR', '=England')], 'wal': [('GBR', '=Wales')], 'sco': [('GBR', '=Scotland')], 'ire': [('IRL', '*'), ('GBR', '=Northern Ireland')],
 'swi': [('CHE', '*'), ('LIE', '*')], 'sty': [('SVN', '*')],
 'cas': [('ESP', 'Burgos,Soria,Segovia,Ávila,La Rioja,Cantabria,Palencia,Valladolid,Toledo,Madrid,Guadalajara,Cuenca,Ciudad Real,Álava,Bizkaia,Gipuzkoa')],
 'leo': [('ESP', 'León,Zamora,Salamanca,Asturias,La Coruña,Lugo,Orense,Pontevedra')], 'and': [('ESP', 'Sevilla,Córdoba,Huelva,Cádiz,Jaén,Badajoz,Cáceres,Murcia,Albacete')],
 'gra': [('ESP', 'Granada,Málaga,Almería')], 'val': [('ESP', 'Valencia,Castellón,Alicante,Baleares')], 'ara': [('ESP', 'Huesca,Zaragoza,Teruel')],
 'cat': [('ESP', 'Barcelona,Gerona,Lérida,Tarragona'), ('FRA', 'Pyrénées-Orientales'), ('AND', '*')], 'nav': [('ESP', 'Navarra')], 'por': [('PRT', '-Madeira,Azores')],
 'mil': [('ITA', 'Milano,Monza e Brianza,Lecco,Lodi,Como,Varese,Sondrio,Bergamo,Brescia,Cremona,Mantova,Pavia')], 'gen': [('ITA', 'Genova,Savona,Imperia,La Spezia')],
 'ven': [('ITA', 'Venezia')], 'vto': [('ITA', 'Padova,Rovigo,Treviso,Belluno,Vicenza,Verona,Udine,Pordenone,Gorizia,Trieste'), ('HRV', 'Istarska')],
 'emi': [('ITA', 'Piacenza,Parma,Reggio Emilia,Modena')], 'tus': [('ITA', 'Firenze,Prato,Pistoia,Lucca,Massa-Carrara,Pisa,Livorno,Siena,Arezzo,Grosseto')],
 'pap': [('ITA', 'Roma,Viterbo,Rieti,Frosinone,Latina,Perugia,Terni,Ancona,Macerata,Fermo,Ascoli Piceno,Pesaro e Urbino,Bologna,Ferrara,Ravenna,Forlì-Cesena,Rimini'), ('SMR', '*'), ('VAT', '*')],
 'nap': [('ITA', "Napoli,Caserta,Benevento,Avellino,Salerno,L'Aquila,Teramo,Pescara,Chieti,Campobasso,Isernia,Foggia,Barletta-Andria Trani,Bari,Brindisi,Lecce,Taranto,Matera,Potenza,Cosenza,Crotene,Catanzaro,Reggio Calabria,Vibo Valentia")],
 'sic': [('ITA', 'Trapani,Messina,Palermo,Agrigento,Caltanissetta,Ragusa,Siracusa,Catania,Enna'), ('MLT', '*')], 'sar': [('ITA', 'Carbonia-Iglesias,Sassari,Nuoro,Olbia-Tempio,Oristrano,Medio Campidano,Cagliari,Ogliastra')],
 'tyr': [('ITA', 'Bozen,Trento')],
 'den': [('DNK', '*'), ('FRO', '*')], 'sca': [('SWE', 'Skåne,Halland,Blekinge')], 'swe': [('SWE', '-Skåne,Halland,Blekinge')], 'nwy': [('NOR', '-Svalbard,Bouvet Island')], 'ice': [('ISL', '*')], 'fin': [('FIN', '*'), ('ALD', '*')],
 'liv': [('EST', '*')], 'ltu': [('LTU', '-Klaipedos')], 'pru': [('LTU', 'Klaipedos'), ('RUS', 'Kaliningrad')],
 'gal': [('UKR', "L'viv,Ternopil',Ivano-Frankivs'k")], 'vol': [('UKR', "Volyn,Rivne,Khmel'nyts'kyy,Vinnytsya,Zhytomyr")], 'kie': [('UKR', 'Kiev,Kiev City,Cherkasy,Chernihiv,Poltava,Sumy')],
 'whi': [('BLR', '*')], 'smo': [('RUS', 'Smolensk,Bryansk')], 'nov': [('RUS', "Novgorod,Pskov,Leningrad,City of St. Petersburg,Karelia,Arkhangel'sk,Vologda,Murmansk,Nenets,Komi")],
 'mos': [('RUS', "Moskva,Moskovskaya,Vladimir,Ivanovo,Yaroslavl',Kostroma,Tver',Nizhegorod,Tula,Kaluga,Ryazan'")],
 'vlg': [('RUS', "Tatarstan,Chuvash,Mariy-El,Udmurt,Kirov,Perm',Ul'yanovsk,Samara,Mordovia,Penza,Bashkortostan,Orenburg")],
 'ste': [('UKR', "Kherson,Zaporizhzhya,Dnipropetrovs'k,Donets'k,Luhans'k,Kharkiv,Kirovohrad,Mykolayiv,Odessa"), ('RUS', "Belgorod,Voronezh,Kursk,Rostov,Volgograd,Saratov,Astrakhan',Kalmyk,Lipetsk,Tambov,Orel,Stavropol',Krasnodar,Adygey")],
 'cri': [('RUS', "Crimea,Sevastopol"), ('UKR', 'Crimea,Sevastopol')], 'geo': [('GEO', '*')],
 'hun': [('HUN', '*'), ('SVK', '*'), ('UKR', 'Transcarpathia'), ('SRB', 'Severno-Backi,Zapadno-Backi,Južno-Backi,Severno-Banatski,Srednje-Banatski,Južno-Banatski,Sremski')],
 'tra': [('ROU', 'Cluj,Alba,Hunedoara,Sibiu,Brasov,Mures,Harghita,Covasna,Bistrita-Nasaud,Salaj,Satu Mare,Maramures,Bihor,Arad,Timis,Caras-Severin')],
 'vla': [('ROU', 'Mehedinti,Dolj,Gorj,Vâlcea,Olt,Arges,Teleorman,Giurgiu,Dâmbovita,Prahova,Ilfov,Bucharest,Calarasi,Ialomita,Buzau,Braila')],
 'mol': [('ROU', 'Botosani,Suceava,Iasi,Neamt,Bacau,Vaslui,Vrancea,Galati'), ('MDA', '*'), ('UKR', 'Chernivtsi')],
 'cro': [('HRV', '-Istarska,Zadarska,Šibensko-Kninska,Splitsko-Dalmatinska,Dubrovacko-Neretvanska')], 'dal': [('HRV', 'Zadarska,Šibensko-Kninska,Splitsko-Dalmatinska,Dubrovacko-Neretvanska')],
 'bos': [('BIH', '*')], 'ser': [('SRB', '-Severno-Backi,Zapadno-Backi,Južno-Backi,Severno-Banatski,Srednje-Banatski,Južno-Banatski,Sremski'), ('KOS', '*'), ('MNE', '*')],
 'bul': [('BGR', '*'), ('ROU', 'Constanta,Tulcea')], 'alb': [('ALB', '*')], 'mac': [('MKD', '*'), ('GRC', 'Dytiki Makedonia,Kentriki Makedonia,Anatoliki Makedonia kai Thraki,Ayion Oros,Thessalia'), ('TUR', 'Edirne,Kirklareli,Tekirdag')],
 'con': [('TUR', 'Istanbul')], 'gre': [('GRC', 'Ipeiros,Stereá Elláda,Attiki,Peloponnisos,Dytiki Ellada,Ionioi Nisoi')], 'aeg': [('GRC', 'Kriti,Notio Aigaio,Voreio Aigaio')],
 'cyp': [('CYP', '*'), ('CYN', '*'), ('ESB', '*'), ('WSB', '*')],
 'nic': [('TUR', 'Çanakkale,Balikesir,Bursa,Yalova,Kocaeli,Sakarya,Bilecik,Izmir,Manisa,Aydin,Mugla,Denizli,Usak,Kütahya,Düzce,Zinguldak,Bartın,Bolu')],
 'rum': [('TUR', 'Afyonkarahisar,Eskisehir,Ankara,Konya,Karaman,Antalya,Isparta,Burdur,Aksaray,Nevsehir,Nigde,Kirsehir,Kinkkale,Yozgat,Çankiri,Çorum,Karabük,Kastamonu,Sinop,Amasya,Tokat,Sivas,Kayseri,Mersin,Samsun')],
}
# 以縣級界線切開的國家：NUTS 前綴 → 地區；長者優先
NU = {
 'DEU': ('DE', {'DEA': 'wes', 'DE944': 'wes', 'DE94E': 'wes', 'DE949': 'wes', 'DE94B': 'wes', 'DEB': 'rhe', 'DEC': 'rhe', 'DE125': 'rhe', 'DE126': 'rhe', 'DE128': 'rhe', 'DE7': 'hes', 'DE24': 'fnk', 'DE25': 'fnk', 'DE26': 'fnk', 'DE11B': 'fnk',
   'DE1': 'swa', 'DE27': 'swa', 'DE21': 'bav', 'DE22': 'bav', 'DE23': 'bav', 'DED': 'msx', 'DEG': 'msx', 'DEE08': 'msx', 'DEE0E': 'msx', 'DE9': 'bru', 'DE5': 'bru', 'DEE09': 'bru', 'DEE': 'brb', 'DE3': 'brb', 'DE4': 'brb',
   'DE80L': 'pom', 'DE80N': 'pom', 'DE80': 'mec', 'DEF': 'hst', 'DE6': 'hst'}),
 'NLD': ('NL', {'NL41': 'bra', 'NL3': 'hol', 'NL2': 'gel', 'NL1': 'gel', 'NL42': 'gel'}),
 'BEL': ('BE', {'BE23': 'fla', 'BE25': 'fla', 'BE32': 'fla', 'BE35': 'fla', 'BE1': 'bra', 'BE21': 'bra', 'BE24': 'bra', 'BE31': 'bra', 'BE33': 'lie', 'BE22': 'lie', 'BE34': 'lux'}),
 'LUX': ('LU', {'LU': 'lux'}),
 'AUT': ('AT', {'AT11': 'hun', 'AT12': 'aus', 'AT13': 'aus', 'AT31': 'aus', 'AT21': 'sty', 'AT22': 'sty', 'AT32': 'sal', 'AT33': 'tyr', 'AT34': 'tyr'}),
 'CZE': ('CZ', {'CZ': 'boh', 'CZ080': 'sil'}),
 'POL': ('PL', {'PL51': 'sil', 'PL52': 'sil', 'PL22': 'sil', 'PL43': 'brb', 'PL42': 'pom', 'PL636': 'pom', 'PL637': 'pom', 'PL62': 'pru', 'PL63': 'pru', 'PL41': 'gpo', 'PL61': 'gpo', 'PL71': 'gpo', 'PL9': 'maz', 'PL84': 'maz', 'PL21': 'lpo', 'PL72': 'lpo', 'PL81': 'lpo', 'PL82': 'gal'}),
 'LVA': ('LV', {'LV': 'liv', 'LV003': 'kur', 'LV009': 'kur'}),
}
R, used = collections.defaultdict(list), collections.defaultdict(set)
for rid, items in NE.items():
    for c, spec in items:
        L = A[c]
        if spec == '*': hit = range(len(L))
        elif spec[0] == '=': hit = [i for i, u in enumerate(L) if u[1] == spec[1:]]
        else:
            names = spec.lstrip('-').split(',')
            for n in names:
                if not any(u[0] == n for u in L) and rid != 'cri': print('缺', rid, c, n)
            hit = [i for i, u in enumerate(L) if (u[0] in names) != (spec[0] == '-')]
        if not hit and rid != 'cri': print('空', rid, c, spec[:30])
        for i in hit:
            if i in used[c]: print('重複', rid, c, L[i][0])
            used[c].add(i); R[rid].append(L[i][2])
for c in ['FRA', 'ESP', 'PRT', 'GBR', 'ITA', 'GRC', 'ROU', 'UKR', 'HRV', 'SRB', 'SWE', 'NOR', 'LTU']:
    left = [u[0] for i, u in enumerate(A[c]) if i not in used[c]]
    if left: print('未用', c, left)
print('俄土未用', [u[0] for c in ['RUS', 'TUR'] for i, u in enumerate(A[c]) if i not in used[c]])
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def tidy(g, e): return g.buffer(e, join_style=2).buffer(-2 * e, join_style=2).buffer(e, join_style=2)
for c, (cc, m) in NU.items():
    land = unary_union([u[2] for u in A[c] if u[2].centroid.y > 40]).buffer(1e-6)
    by = collections.defaultdict(list)
    for f in nuts:
        i = f['properties']['NUTS_ID']
        if i[:2] == cc: by[m[max((k for k in m if i.startswith(k)), key=len)]].append(fix(shape(f['geometry'])))
    left, got = land, {}
    for rid, gs in sorted(by.items(), key=lambda x: -len(x[1])):
        g = tidy(unary_union([x.buffer(0.004) for x in gs]), 0.015)
        got[rid] = [left.intersection(g)]; left = left.difference(g)
    for p in parts(left):  # 餘下的窄條併入接觸最多的一塊
        b = p.buffer(0.01); rid = max(got, key=lambda r: (sum(b.intersection(g).area for g in got[r]), -min(p.distance(g) for g in got[r]))); got[rid].append(p)
    for rid, gs in got.items(): R[rid] += gs
out = []
for rid, gs in R.items():
    g = fix(unary_union([x.buffer(2e-4, join_style=2) for x in gs]).buffer(-2e-4, join_style=2))
    ps = [p for p in parts(g) if p.area > 4e-4] or parts(g)
    ps = [shapely.Polygon(p.exterior, [h for h in p.interiors if shapely.Polygon(h).area > 2e-3]) for p in ps]
    out.append({'type': 'Feature', 'properties': {'id': rid}, 'geometry': mapping(shapely.set_precision(shapely.MultiPolygon(ps), 1e-4))})
json.dump({'type': 'FeatureCollection', 'features': out}, open(HERE + '/eo-regions.json', 'w'), separators=(',', ':'))
print(len(out), '個地區', os.path.getsize(HERE + '/eo-regions.json') // 1024, 'KB')
