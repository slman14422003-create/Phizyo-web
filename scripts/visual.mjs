// Visual regression helper (Playwright).
//   node scripts/visual.mjs capture <dir>      screenshots of key screens, 6 palettes x light/dark
//   node scripts/visual.mjs diff <dirA> <dirB>  pixel comparison, prints changed screens
// Animations are disabled (reduce motion) so captures are deterministic.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [mode, A, B] = process.argv.slice(2);
const ROOT = path.resolve('dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.log('visual: skipped (playwright is not installed)');
  process.exit(0);
}
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  console.log('visual: skipped (no browser)');
  process.exit(0);
}

if (mode === 'diff') {
  const names = fs.readdirSync(A).filter(f => f.endsWith('.png'));
  const page = await browser.newPage();
  let changed = 0;
  const rows = [];
  for (const n of names) {
    if (!fs.existsSync(path.join(B, n))) {
      rows.push(n + ': missing in B');
      changed++;
      continue;
    }
    const a = fs.readFileSync(path.join(A, n)).toString('base64');
    const b = fs.readFileSync(path.join(B, n)).toString('base64');
    const r = await page.evaluate(async ([x, y]) => {
      const load = async s => createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] };
      const c = new OffscreenCanvas(ia.width, ia.height).getContext('2d', { willReadFrequently: true });
      c.drawImage(ia, 0, 0);
      const da = c.getImageData(0, 0, ia.width, ia.height).data;
      c.clearRect(0, 0, ia.width, ia.height);
      c.drawImage(ib, 0, 0);
      const db = c.getImageData(0, 0, ia.width, ia.height).data;
      let diff = 0;
      let minY = 1e9;
      let maxY = 0;
      for (let i = 0; i < da.length; i += 4) {
        if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) {
          diff++;
          const y = Math.floor(i / 4 / ia.width);
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      return { diff, total: da.length / 4, minY, maxY };
    }, [a, b]);
    if (r.size) {
      rows.push(n + ': size ' + r.size.join('x'));
      changed++;
    } else if (r.diff) {
      rows.push(n + ': ' + r.diff + ' px differ (' + ((r.diff / r.total) * 100).toFixed(2) + '%) rows ' + r.minY + '-' + r.maxY);
      changed++;
    }
  }
  console.log(rows.join('\n') || 'no differences');
  console.log(names.length + ' screens compared, ' + changed + ' differ');
  await browser.close();
  process.exit(0);
}

const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const base = 'http://localhost:' + server.address().port + '/';
fs.mkdirSync(A, { recursive: true });

const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'Asia/Riyadh', locale: 'ar' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => {
  const fixed = new Date('2026-03-10T09:00:00+03:00').getTime();
  const R = Date;
  // eslint-disable-next-line no-global-assign
  Date = class extends R {
    constructor(...a) {
      super(...(a.length ? a : [fixed]));
    }
    static now() {
      return fixed;
    }
  };
});
await page.goto(base);
await page.waitForFunction(() => typeof db !== 'undefined' && document.querySelector('#app')?.children.length > 0);
await page.evaluate(async () => {
  const day = 86400000;
  const now = Date.now();
  const names = ['سلمان العتيبي', 'Nora Haddad', 'محمد الزهراني', 'Layla Hassan', 'خالد القحطاني', 'Sara Khan', 'عبدالله المطيري', 'Rana Youssef'];
  db.patients = names.map((n, i) => upgradePatient({
    id: 'seed' + i, name: n, phone: '05000000' + i + i, diagnosis: i % 2 ? 'Low back pain' : 'ألم أسفل الظهر', favorite: i < 2,
    sessions: [0, 1, 2].map(k => ({ id: 's' + i + k, date: now - (i * 2 + k) * day, status: 'done', painBefore: 7 - k, painAfter: 4 - k, fee: 80, notes: 'note' })),
    payments: [{ id: 'pay' + i, amount: i * 40, date: now - i * day }],
    appointments: [{ id: 'a' + i, at: now + (i + 1) * 3600000 * 5 }]
  }));
  db.settings.onboarded = true;
  db.settings.clinicName = 'Phizyo';
  db.settings.reduceMotion = 'reduce';
  document.documentElement.dataset.motion = 'reduce';
  save();
  await flushSave();
  render();
});
await page.reload();
await page.waitForFunction(() => typeof db !== 'undefined' && db.patients.length === 8 && document.querySelector('#app')?.children.length > 0);

const PALETTES = ['terracotta', 'ocean', 'emerald', 'violet', 'rose', 'graphite'];
const SCREENS = [
  ['home', () => goPage('home')],
  ['patients', () => goPage('patients')],
  ['schedule', () => goPage('schedule')],
  ['cases', () => goPage('treatment', 'protocols')],
  ['programs', () => goPage('treatment', 'programs')],
  ['settings', () => goPage('settings')],
  ['detail', () => openPatient('seed1')],
  ['sheet', () => { goPage('home'); openQuickAdd(); }],
  ['more', () => { goPage('home'); openHomeMore(); }],
  ['finance', () => { openPatient('seed1'); detailTab = 'finance'; render(); }],
  ['lock', () => { if (window.lockNow) window.lockNow(); }],
  ['empty', () => { window.__bk = db.patients; db.patients = []; goPage('patients'); db.patients = window.__bk; }],
  ['error', () => { phizyoTest.failList('patients'); goPage('patients'); phizyoTest.failList('patients', false); }]
];
for (const pal of PALETTES) {
  for (const theme of ['light', 'dark']) {
    await page.evaluate(([p, th]) => {
      db.settings.palette = p;
      db.settings.theme = th;
      setTheme();
    }, [pal, theme]);
    for (const [name, fn] of SCREENS) {
      await page.evaluate(() => {
        while (modalStack.length) closeModal(modalStack[modalStack.length - 1]);
        qaClose();
        const lk = document.querySelector('.lock-screen[open]');
        if (lk) { lk.removeAttribute('open'); }
      });
      await page.waitForTimeout(60);
      await page.evaluate(fn);
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(A, `${pal}-${theme}-${name}.png`), fullPage: name !== 'sheet' });
    }
  }
}
await page.evaluate(() => {
  db.settings.language = 'en';
});
await page.evaluate(async () => {
  await setLang('en');
  db.settings.palette = 'terracotta';
  db.settings.theme = 'light';
  setTheme();
});
for (const [name, fn] of SCREENS) {
  await page.evaluate(() => {
    while (modalStack.length) closeModal(modalStack[modalStack.length - 1]);
    qaClose();
  });
  await page.waitForTimeout(60);
  await page.evaluate(fn);
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(A, `ltr-en-${name}.png`), fullPage: name !== 'sheet' });
}
await browser.close();
server.close();
console.log('visual: captured ' + fs.readdirSync(A).length + ' screens' + (errors.length ? ', page errors: ' + [...new Set(errors)].join('; ') : ''));
