/* 把網站檔案複製至 dist/，供 Cloudflare 等平台部署 */
import fs from 'fs';
const root = new URL('../', import.meta.url).pathname;
fs.rmSync(root + 'dist', { recursive: true, force: true });
for (const f of ['index.html', 'css', 'js', 'data', 'img']) fs.cpSync(root + f, `${root}dist/${f}`, { recursive: true });
console.log('已生成 dist/');
