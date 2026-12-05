// Endurance test (Playwright). Seeds 2000 patients, then loops through navigation,
// add / edit / delete and backup / restore, and fails on JS errors, growing heap
// or growing DOM node counts.
//
//   npm run build && npm run test:endurance
//
// Environment:  ENDURANCE_MIN=3 (minutes, default 2)   ENDURANCE_PATIENTS=2000
// The script exits 0 with a message when Playwright or a browser is unavailable.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const MINUTES = Number(process.env.ENDURANCE_MIN || 2);
const PATIENTS = Number(process.env.ENDURANCE_PATIENTS || 2000);
const ROOT = path.resolve('dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' };

function skip(why) {
  console.log('endurance: skipped (' + why + ')');
  process.exit(0);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  skip('playwright is not installed');
}
if (!fs.existsSync(path.join(ROOT, 'index.html'))) skip('dist/ is missing, run npm run build first');

let browser;
try {
  browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
} catch (e) {
  skip('no browser available: ' + String(e.message).split('\n')[0]);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const base = 'http://localhost:' + server.address().port + '/';

const context = await browser.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});

const ready = () => page.waitForFunction(() => typeof db !== 'undefined' && !!document.querySelector('#app')?.children.length, null, { timeout: 30000 });

await page.goto(base);
await ready();

/* Seed through the legacy single-blob path, so the verified migration runs as well. */
await page.evaluate(async count => {
  const mk = i => ({
    id: 'seed' + i,
    name: 'Patient ' + i,
    phone: '0' + (500000000 + i),
    sessions: [0, 1, 2].map(k => ({ id: 's' + i + '_' + k, date: Date.now() - (i + k) * 86400000, status: 'done', painBefore: 6, painAfter: 3, fee: 50, notes: 'note ' + k, protocol: 'p' })),
    payments: [{ id: 'pay' + i, amount: 50, date: Date.now() - i * 86400000 }],
    assignments: []
  });
  const data = { schemaVersion: 2, patients: Array.from({ length: count }, (_, i) => mk(i)), cases: [], programs: [], favorites: [], files: [], settings: { onboarded: true, language: 'ar' } };
  await new Promise((res, rej) => {
    const r = indexedDB.open('myphizyo');
    r.onsuccess = () => {
      const d = r.result;
      const tx = d.transaction('kv', 'readwrite');
      const st = tx.objectStore('kv');
      st.clear();
      st.put({ schemaVersion: 2, savedAt: Date.now(), data }, 'main');
      tx.oncomplete = () => {
        d.close();
        res();
      };
      tx.onerror = () => rej(tx.error);
    };
    r.onerror = () => rej(r.error);
  });
}, PATIENTS);
await page.reload();
await ready();
const seeded = await page.evaluate(() => db.patients.length);
if (seeded < PATIENTS) {
  console.error('endurance: seeding failed, found ' + seeded + ' patients');
  process.exit(1);
}

const PAGES = ['home', 'patients', 'schedule', 'treatment', 'files', 'settings'];
const snapshot = () =>
  page.evaluate(() => ({
    nodes: document.getElementsByTagName('*').length,
    heap: performance.memory ? performance.memory.usedJSHeapSize : 0,
    patients: db.patients.length
  }));

async function cycle(i) {
  for (const p of PAGES) {
    await page.evaluate(name => goPage(name), p);
    await page.waitForTimeout(40);
  }
  await page.evaluate(n => {
    const p = upgradePatient({ name: 'Endurance ' + n, phone: '0500000000', sessions: [{ id: uid(), date: Date.now(), status: 'done', painBefore: 5, painAfter: 2, fee: 10 }] });
    db.patients.unshift(p);
    save();
    render();
  }, i);
  await page.evaluate(n => {
    const p = db.patients.find(x => x.name === 'Endurance ' + n);
    if (p) p.name = 'Edited ' + n;
    save();
    render();
  }, i);
  await page.evaluate(n => {
    const k = db.patients.findIndex(x => x.name === 'Edited ' + n);
    if (k >= 0) db.patients.splice(k, 1);
    save();
    render();
  }, i);
  if (i % 5 === 0) {
    await page.evaluate(async () => {
      await flushSave();
      const copy = JSON.stringify(db);
      db = migrate(JSON.parse(copy));
      save();
      render();
      await flushSave();
    });
  }
  await page.evaluate(() => goPage('home'));
  await page.waitForTimeout(60);
}

const deadline = Date.now() + MINUTES * 60000;
const samples = [];
let i = 0;
let baseline = null;
while (Date.now() < deadline) {
  await cycle(i++);
  if (i % 5 === 0) {
    await page.evaluate(() => window.gc && window.gc());
    const s = await snapshot();
    samples.push(s);
    if (!baseline && samples.length === 3) baseline = s;
    process.stdout.write(`\r#${i} nodes=${s.nodes} heap=${(s.heap / 1048576).toFixed(1)}MB patients=${s.patients}   `);
  }
  if (errors.length) break;
}
process.stdout.write('\n');

/* The data must also have survived the writes. */
await page.evaluate(() => flushSave());
await page.reload();
await ready();
const after = await page.evaluate(() => db.patients.length);

await browser.close();
server.close();

const fails = [];
if (errors.length) fails.push('JS errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
if (after !== PATIENTS) fails.push(`patient count changed: ${PATIENTS} -> ${after}`);
if (baseline && samples.length > 4) {
  const last = samples[samples.length - 1];
  if (last.nodes > baseline.nodes * 1.25 + 200) fails.push(`DOM nodes grew: ${baseline.nodes} -> ${last.nodes}`);
  if (baseline.heap && last.heap > baseline.heap * 1.6 + 30 * 1048576) fails.push(`JS heap grew: ${(baseline.heap / 1048576).toFixed(1)}MB -> ${(last.heap / 1048576).toFixed(1)}MB`);
}
if (fails.length) {
  console.error('endurance FAILED after ' + i + ' cycles\n' + fails.join('\n'));
  process.exit(1);
}
console.log(`endurance passed: ${i} cycles, ${PATIENTS} patients, no errors, stable memory and DOM`);
