import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = '/Users/duka/Work/Gin/tuvi-vn';
const font = (p) => pathToFileURL(path.join(root, 'public/fonts', p)).href;
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>
@font-face{font-family:Serif;src:url(${font('noto-serif/600-vietnamese.woff2')});font-weight:600;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:Serif;src:url(${font('noto-serif/600-latin.woff2')});font-weight:600}
@font-face{font-family:Sans;src:url(${font('be-vietnam-pro/medium-vietnamese.woff2')});font-weight:500;unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:Sans;src:url(${font('be-vietnam-pro/medium-latin.woff2')});font-weight:500}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#faf5ec;font-family:Sans;color:#2d2218;position:relative;overflow:hidden}
.frame{position:absolute;inset:28px;border:2px solid #c9a46a;border-radius:18px}
.frame:after{content:'';position:absolute;inset:10px;border:1px solid #e2cfa9;border-radius:12px}
.wheel{position:absolute;right:-90px;top:50%;transform:translateY(-50%);width:600px;height:600px;opacity:.9}
.content{position:absolute;left:92px;top:82px;width:640px}
.eyebrow{font-size:20px;letter-spacing:.24em;color:#8c6729;text-transform:uppercase}
h1{font-family:Serif;font-weight:600;font-size:84px;line-height:1.06;margin-top:18px;color:#2d2218}
h1 span{color:#9b1c1c}
p{font-size:27px;line-height:1.45;margin-top:20px;color:#544331}
.pill{display:inline-block;margin-top:28px;background:#9b1c1c;color:#fff;font-size:24px;padding:13px 28px;border-radius:12px}
.domain{position:absolute;left:92px;bottom:52px;font-size:20px;letter-spacing:.16em;color:#8c6729}
</style></head><body>
<div class="frame"></div>
<svg class="wheel" viewBox="0 0 200 200" fill="none" stroke="#b5894c">
  <circle cx="100" cy="100" r="96" stroke-width="1"/><circle cx="100" cy="100" r="78" stroke-width=".8"/>
  <circle cx="100" cy="100" r="45" stroke-width="1" stroke-dasharray="2 2"/>
  <path d="M100 4v192M4 100h192M32 32l136 136M32 168l136-136" stroke-width=".6"/>
  <polygon points="100,25 120,80 175,80 130,115 148,170 100,135 52,170 70,115 25,80 80,80" stroke-width="1"/>
</svg>
<div class="content">
  <div class="eyebrow">✦ Tử Vi Đẩu Số ✦</div>
  <h1>Lập lá số<br><span>Tử Vi</span> online</h1>
  <p>Miễn phí · Chuẩn 12 cung, 14 chính tinh,<br>đại hạn và lưu niên</p>
  <div class="pill">Lập lá số miễn phí →</div>
</div>
<div class="domain">XEMTUVIONLINE.VN</div>
</body></html>`;

const browser = await chromium.launch({ executablePath: chromium.executablePath() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, 'public/og-cover.png') });
await browser.close();
console.log('ok');
