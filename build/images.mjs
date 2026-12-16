// Draws the icons of the installed page and the picture shown when its link is sent: node build/images.mjs
// Both use the font of the verses and the colours of the page. Run it only after changing this file
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, flags } from './browser.mjs';
const at = p => fileURLToPath(new URL('../' + p, import.meta.url));
const NIGHT = '#17254f', GOLD = '#e8bd5a', INK = '#eef1fa', BAR = '#3a4c86';

// A letter on its shade, as the page shows it. The letter stays inside the circle that Android may cut
const icon = `<svg width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${NIGHT}"/><rect x="126" width="260" height="512" fill="${GOLD}"/>
  <text x="256" y="372" font-size="420" fill="${NIGHT}" text-anchor="middle">ق</text></svg>`;

// Surah Qaf, verse 1, as it is in the source text, with its letter shaded and the letter counts of the whole Quran under it
const lines = readFileSync(at('source-text/quran-simple.txt'), 'utf8').split('\n').map(l => /^(\d+)\|(\d+)\|(.+)$/.exec(l)).filter(Boolean)
  .map(([, s, a, t]) => ({ s: +s, a: +a, t: a === '1' && s !== '1' && s !== '9' ? t.split(' ').slice(4).join(' ') : t }));
const verse = lines.find(l => l.s === 50 && l.a === 1).t, all = lines.map(l => l.t).join('').replace(/[أإآ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const counts = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'].map(c => [c, all.split(c).length - 1]), most = Math.max(...counts.map(c => c[1]));
const preview = `<style>
  body{width:1200px;height:630px;position:relative;padding-top:26px;box-sizing:border-box;background:${NIGHT};color:${INK};text-align:center;direction:rtl}
  p{position:relative;margin:0;width:1200px;font-size:150px;line-height:250px;height:250px;white-space:nowrap}
  i{position:absolute;top:18px;height:214px;background:${GOLD};z-index:-1}
  h1{margin:4px 0 0;font-size:62px;line-height:92px;font-weight:400}
  div{position:absolute;inset:auto 60px 0;height:236px;display:flex;gap:10px;align-items:flex-end}
  span{flex:1;background:${BAR};position:relative}
  b{position:absolute;inset:auto -60px calc(100% + 26px);font-size:44px;line-height:50px;font-weight:400;color:${GOLD}}
</style><p>${verse}</p><h1>حروف القرآن الكريم وكلماته</h1>
<div>${counts.map(([c, n]) => `<span style="height:${n / most * 100}%${c === 'ق' ? `;background:${GOLD}` : ''}">${c === 'ق' ? `<b>${n.toLocaleString('en-US')}</b>` : ''}</span>`).join('')}</div>
<script>document.fonts.load('150px Q','ق').then(()=>{
  const p=document.querySelector('p'),t=p.firstChild,x=p.getBoundingClientRect().left;
  [...t.data].forEach((c,i)=>{if(c!=='ق')return;
    let e=i+1;while(/\\p{M}/u.test(t.data[e]||''))e++;
    const r=document.createRange();r.setStart(t,i);r.setEnd(t,e);const b=r.getBoundingClientRect(),m=document.createElement('i');
    m.style.cssText='left:'+(b.left-x)+'px;width:'+b.width+'px';p.append(m);
  });
  /* The letter itself is dark on its shade, as on the icon: the same line again, seen only through the shades */
  const over=p.cloneNode(true),marks=[...p.querySelectorAll('i')].map(m=>[m.offsetLeft,m.offsetLeft+m.offsetWidth]);
  over.querySelectorAll('i').forEach(m=>m.remove());
  for(const [a,b] of marks){const o=over.cloneNode(true);o.style.cssText='position:absolute;top:26px;left:0;color:${NIGHT};clip-path:inset(0 '+(p.offsetWidth-b)+'px 0 '+a+'px)';document.body.append(o)}
});</script>`;

const font = readFileSync(at('source-font/ScheherazadeNew-Regular.woff2')).toString('base64');
const work = mkdtempSync(join(tmpdir(), 'quran-images-'));
mkdirSync(at('images'), { recursive: true });
for (const [name, body, width, height, size] of [['icon-512', icon, 512, 512, 512], ['icon-192', icon, 512, 512, 192], ['icon-180', icon, 512, 512, 180], ['preview', preview, 1200, 630, 1200]]) {
  const html = join(work, name + '.html'), png = at(`images/${name}.png`);
  writeFileSync(html, `<!DOCTYPE html><meta charset="utf-8"><style>@font-face{font-family:Q;src:url(data:font/woff2;base64,${font})}body{margin:0;font-family:Q;overflow:hidden}svg{display:block}</style><body>${body}`);
  execFileSync(browser, [...flags, '--hide-scrollbars', '--virtual-time-budget=4000', `--window-size=${width},${height}`, `--force-device-scale-factor=${size / width}`, '--user-data-dir=' + join(work, 'profile'), '--screenshot=' + png, 'file:///' + html.replaceAll('\\', '/')], { stdio: 'ignore' });
  const b = readFileSync(png);
  console.log(`images/${name}.png ${b.readUInt32BE(16)}x${b.readUInt32BE(20)}, ${Math.round(b.length / 1024)} KB`);
}
try { rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* a leftover in the temporary folder does no harm */ }
