/* 由內政部「直轄市、縣市界線」生成台灣 22 縣市，輸出 tools/tw-regions.json，供 build-geo.mjs 使用。
   來源：政府資料開放平臺 data.gov.tw/dataset/7442（政府資料開放授權條款），取其 TopoJSON 版本 taiwan-atlas：
   npm pack taiwan-atlas，把 counties-10t.json 解壓至 tools/raw/taiwan-atlas/。東沙、太平島等遠離主體的島嶼不在原檔之內。 */
import fs from 'node:fs';
import { feature } from 'topojson-client';
const root = new URL('.', import.meta.url).pathname;
const T = JSON.parse(fs.readFileSync(root + 'raw/taiwan-atlas/counties-10t.json', 'utf8'));
const ID = { 台北市: 'taipei', 新北市: 'newtaipei', 基隆市: 'keelung', 桃園市: 'taoyuan', 新竹市: 'hsinchucity', 新竹縣: 'hsinchu', 宜蘭縣: 'yilan', 苗栗縣: 'miaoli', 台中市: 'taichung', 彰化縣: 'changhua', 南投縣: 'nantou', 雲林縣: 'yunlin', 嘉義市: 'chiayicity', 嘉義縣: 'chiayi', 台南市: 'tainan', 高雄市: 'kaohsiung', 屏東縣: 'pingtung', 花蓮縣: 'hualien', 台東縣: 'taitung', 澎湖縣: 'penghu', 金門縣: 'kinmen', 連江縣: 'lienchiang' };
const round = (c) => (typeof c[0] === 'number' ? c.map((n) => +n.toFixed(5)) : c.map(round));
const out = feature(T, T.objects.counties).features.map((f) => ({ type: 'Feature', properties: { id: ID[f.properties.COUNTYNAME] }, geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) } }));
if (out.length !== 22 || out.some((f) => !f.properties.id)) throw new Error('縣市名稱不符');
fs.writeFileSync(root + 'tw-regions.json', JSON.stringify({ type: 'FeatureCollection', features: out }));
console.log('tw', out.length, '個縣市', fs.statSync(root + 'tw-regions.json').size >> 10, 'KB');
