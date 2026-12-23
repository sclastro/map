# 輿圖：中國與歐洲

中英對照的互動地圖集，用以系統地記憶地名、位置及歷史人物。

- 三層地圖：全圖 → 分區 → 省區／國家 → 重點城市
- 內容：84 個區域、312 個城市、614 位歷史人物、108 項山脈、河流、湖海及地形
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

## 資料來源

- 歐洲國界、河流、湖泊、海域及地勢陰影：Natural Earth（公有領域）
- 中國省界：阿里雲 DataV.GeoAtlas
- 粵拼：to-jyutping，另以 `tools/jyutping-fix.js` 修正多音字

地圖只供學習，界線經簡化，並不代表對任何領土爭議的立場。
