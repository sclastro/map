# 輿圖：中國與歐洲

中英對照的互動地圖集，用以系統地記憶地名、位置及歷史人物。

- 三層地圖：全圖 → 分區 → 省區／國家 → 重點城市
- 內容：84 個區域、312 個城市、614 位歷史人物、108 項山脈、河流、湖海及地形
- 北洋時期（1916 至 1928 年）地圖：34 個省區、109 個城市、113 位人物、20 項戰事及事件，可按八個時間點查看各派系地盤及主政者
- 歐洲歷史地圖：107 個歷史地區、359 個城市、256 位人物、32 項戰事及事件，可比較 1180、1450 及 1789 年各地的歸屬及統治者
- 發音：粵語（附粵拼）、英式英語（歐洲地名及中國省名附 IPA）
- 介面：中文、英文可隨時切換，簡介及事跡均有兩種語言
- 學習：分區循序認識 → 看圖認名測驗 → 間隔重複溫習

## 使用

直接以瀏覽器開啟 `index.html` 即可，毋須安裝。網上字型需要連線，離線時改用系統字型。

## 修改內容

地名、人物及說明存於 `data/china.js`、`data/europe.js`，為一行一項的純文字，格式見檔案開首。英文簡介及事跡存於 `data/china-en.js`、`data/europe-en.js`，次序須與中文檔案逐行對應，增刪項目時須兩邊同改，`npm test` 會核對。修改說明文字後重新載入即可；如新增或改動名稱、座標，須重新生成地圖數據：

```
npm install
npm run geo
python tools/build-relief.py
npm test
```

`npm run verify` 以 Wikidata 核對人物生卒年。`build-relief.py` 只在改動投影或範圍時才需執行（需 Pillow 及 NumPy）。

### 北洋時期地圖

內容在 `data/beiyang.js`（英文在 `data/beiyang-en.js`）。`who` 一段是各省區在八個時間點的派系及主政者，改動後重新載入即可。省界由 `python3 tools/build-by-regions.py` 以今日縣界拼合，輸出 `tools/by-regions.json`，再由 `npm run geo` 生成地圖數據。

### 歐洲歷史地圖

內容在 `data/europe-old.js`（英文在 `data/europe-old-en.js`），格式與北洋時期相同，`who` 一段是各地區在三個年份的宗主勢力及統治者。拉丁字母名稱一律用英文通用名稱，發音即據此讀出；英文史書本身沿用舊名者（如 Danzig、Breslau）保留舊名，其他舊名放在括號內。更改城市英文名稱時，須在 `js/srs.js` 的 `RENAMED` 補上新舊卡鍵，否則該城市的溫習紀錄會失去。地區由 `python3 tools/build-eo-regions.py` 以今日行政區拼合，輸出 `tools/eo-regions.json`。

疆界只屬約略。德意志、意大利等地小邦林立，合併為較大的地區，只標示其中主要的統治者；飛地及年內易手的地方未能逐一反映。例如濱海阿爾卑斯全歸薩伏依，東庇里牛斯全歸加泰羅尼亞，北布拉班特於 1789 年實屬荷蘭，愛奧尼亞群島於 1789 年實屬威尼斯。高加索大部分及安納托利亞東部未列入。

### 歷史地圖的全圖標示

全圖時合併標示各勢力，放大約 1.4 倍後才列出地區及統治者。勢力名稱在兩個歷史地圖資料檔的 `powers` 一段，可用 `@年份` 指定某年的名稱；`loose` 列出各自為政、不合併標示的類別。勢力底色在 `css/style.css` 的 `.s-*`，修改時須留意相鄰勢力是否易於分辨。戰事及事件只在年份相近的地圖上顯示。

## 部署至 Cloudflare

網站以 Cloudflare Pages 連接本儲存庫，推送後自動部署至 cc-map.pages.dev。Build command 為 `npm run build`，輸出目錄為 `dist`。`wrangler.jsonc` 供改用 Workers 部署時使用。

## 資料來源

- 北洋時期歷任軍政長官：rulers.org；派系歸屬按通行說法
- 歐洲歷史地區：Natural Earth（公有領域）及 NUTS 2021（© EuroGeographics，歐盟統計局 GISCO）的行政區界
- 歐洲國界、河流、湖泊、海域及地勢陰影：Natural Earth（公有領域）
- 中國省界：阿里雲 DataV.GeoAtlas
- 粵拼：to-jyutping，另以 `tools/jyutping-fix.js` 修正多音字

地圖只供學習，界線經簡化，並不代表對任何領土爭議的立場。
