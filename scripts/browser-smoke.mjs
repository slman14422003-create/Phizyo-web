// Browser smoke tests (Playwright): multi-tab safety, Safe Mode and snapshot restore.
// Skips with exit 0 when Playwright or a browser is unavailable.   node scripts/browser-smoke.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve('dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const skip = why => {
  console.log('browser-smoke: skipped (' + why + ')');
  process.exit(0);
};
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  skip('playwright is not installed');
}
if (!fs.existsSync(path.join(ROOT, 'index.html'))) skip('dist/ is missing');
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  skip('no browser: ' + String(e.message).split('\n')[0]);
}
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const base = 'http://localhost:' + server.address().port + '/';

let failed = 0;
const check = (name, ok, extra) => {
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + (extra || '')));
  if (!ok) failed++;
};
const ready = p => p.waitForFunction(() => typeof db !== 'undefined' && document.querySelector('#app')?.children.length > 0, null, { timeout: 30000 });
const open = async ctx => {
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(base);
  await ready(p);
  return p;
};
const addPatient = (p, name) =>
  p.evaluate(n => {
    db.settings.onboarded = true;
    db.patients.push(upgradePatient({ name: n, phone: '0500000000' }));
    save();
    return flushSave().then(() => db.patients.length);
  }, name);

/* ---------- multi-tab ---------- */
{
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const a = await open(ctx);
  await addPatient(a, 'First');
  const b = await open(ctx);
  check('tab B sees the data saved by tab A', (await b.evaluate(() => db.patients.length)) === 1);

  await addPatient(a, 'Second (from A)');
  await b.waitForFunction(() => db.patients.length === 2, null, { timeout: 8000 }).then(
    () => check('idle tab B reloads automatically after A saves', true),
    () => check('idle tab B reloads automatically after A saves', false)
  );

  /* B has an open modal: it must show the banner instead of reloading. */
  await b.evaluate(() => openModal('x', '<input id="probe">'));
  await addPatient(a, 'Third (from A)');
  await b.waitForSelector('#storeBanner', { timeout: 8000 }).then(
    () => check('banner instead of reload while a modal is open', true),
    () => check('banner instead of reload while a modal is open', false)
  );
  check('B kept its in-memory data while the modal was open', (await b.evaluate(() => db.patients.length)) === 2);

  /* B edits on stale data: the write must be refused. */
  const before = await a.evaluate(() => db.patients.length);
  await b.evaluate(() => {
    db.patients.push(upgradePatient({ name: 'Stale write' }));
    save();
    return flushSave();
  });
  const stored = await a.evaluate(async () => (await PhzStore.load(idbKv)).db.patients.map(p => p.name));
  check('stale tab could not overwrite newer data', stored.length === before && !stored.includes('Stale write'), JSON.stringify(stored));
  check('stale tab shows the unsaved banner', (await b.evaluate(() => document.getElementById('storeBanner')?.dataset.kind)) === 'unsaved');
  await b.evaluate(() => reloadState(false));
  check('reload brings B up to date and unblocks saving', (await b.evaluate(() => db.patients.length)) === before && !(await b.evaluate(() => staleBlocked)));
  check('no JS errors in either tab', a.errors.length + b.errors.length === 0, a.errors.concat(b.errors).join('; '));
  await ctx.close();
}

/* ---------- snapshots and restore ---------- */
{
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const a = await open(ctx);
  await addPatient(a, 'Keep 1');
  await addPatient(a, 'Keep 2');
  await a.evaluate(() => PhzStore.snapshotNow(idbKv, pState, 'manual'));
  await a.evaluate(() => {
    db.patients = [];
    save();
    return flushSave();
  });
  const snaps = await a.evaluate(() => PhzStore.listSnapshots(idbKv).then(l => l.map(s => s.reason + ':' + s.counts.patients)));
  check('snapshots exist after a manual snapshot and a mass delete', snaps.length >= 1, snaps.join(','));
  await a.evaluate(async () => {
    const list = await PhzStore.listSnapshots(idbKv);
    const target = list.find(s => s.counts.patients === 2);
    const raw = await PhzStore.readSnapshot(idbKv, target.ts);
    db = migrate(PhzStore.snapshotToDb(raw));
    await writeNow('pre-restore');
  });
  await a.reload();
  await ready(a);
  check('restored data survives a reload', (await a.evaluate(() => db.patients.length)) === 2);
  await ctx.close();
}

/* ---------- safe mode ---------- */
{
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const a = await open(ctx);
  await addPatient(a, 'Safe 1');
  await a.evaluate(() => PhzStore.snapshotNow(idbKv, pState, 'manual'));
  await a.evaluate(() => localStorage.setItem('myphizyo.bootfail', '2'));
  await a.reload();
  await a.waitForSelector('#safeMode', { timeout: 15000 }).then(
    () => check('two failed boots show Safe Mode (never a blank screen)', true),
    () => check('two failed boots show Safe Mode (never a blank screen)', false)
  );
  const buttons = await a.locator('#safeMode button').count();
  check('Safe Mode offers export, report and snapshot actions', buttons >= 5, 'buttons=' + buttons);
  await a.locator('#safeMode #smRetry').click();
  await ready(a);
  check('"Try normal start" clears the counter and boots', (await a.evaluate(() => localStorage.getItem('myphizyo.bootfail'))) === null);
  await ctx.close();
}

{
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 412, height: 860 } });
  const a = await open(ctx);
  await addPatient(a, 'State 1');
  await a.evaluate(() => { db.settings.onboarded = true; document.querySelector('#onboard')?.remove(); document.querySelector('#splash')?.remove(); syncInert(); goPage('home'); });
  await a.waitForSelector('[data-action=home-more]');
  await a.locator('[data-action=home-more]').click();
  await a.waitForSelector('#qaRoot .qa-sheet');
  const items = await a.locator('#qaRoot .qa-item').allTextContents();
  check('More sheet lists four destinations', items.length === 4, items.join('|'));
  check('More sheet is a labelled modal dialog', await a.evaluate(() => { const s = document.querySelector('#qaRoot .qa-sheet'); return s.getAttribute('role') === 'dialog' && s.getAttribute('aria-modal') === 'true' && !!s.getAttribute('aria-label'); }));
  await a.keyboard.press('Escape');
  check('Escape closes the More sheet', await a.evaluate(() => !document.querySelector('#qaRoot')));
  await a.evaluate(() => { qaClose(); const bk = db.patients; db.patients = []; goPage('patients'); window.__bk = bk; });
  await a.waitForSelector('#results .empty-art-wrap, #results .empty', { timeout: 5000 }).catch(() => {});
  check('empty patients list shows an empty state with an action', await a.evaluate(() => !!document.querySelector('#results .empty-art-wrap .big-btn, #results .empty:not(.is-error) .btn')));
  await a.evaluate(() => { db.patients = window.__bk; phizyoTest.failList('patients'); goPage('patients'); });
  await a.waitForSelector('[data-state=error]', { timeout: 5000 }).catch(() => {});
  check('forced list failure shows an alert error state', await a.evaluate(() => document.querySelector('[data-state=error]')?.getAttribute('role') === 'alert'));
  await a.evaluate(() => LIST_FAIL.delete('patients')); // clear the fault without re-rendering, so the retry button is what recovers
  await a.locator('[data-state=error] [data-action=list-retry]').click();
  await a.waitForSelector('[data-state=error]', { state: 'detached', timeout: 5000 }).catch(() => {});
  check('retry recovers the list', await a.evaluate(() => !document.querySelector('[data-state=error]')));
  await a.evaluate(() => toast('Announced'));
  await a.waitForTimeout(200);
  const live = await a.evaluate(() => { const l = document.getElementById('toastLive'); return [l.getAttribute('role'), l.getAttribute('aria-live'), l.textContent]; });
  check('toast text is announced through the persistent live region', live[0] === 'status' && live[1] === 'polite' && live[2].includes('Announced'), live.join('|'));
  await a.emulateMedia({ reducedMotion: 'reduce' });
  await a.evaluate(() => { db.settings.reduceMotion = 'system'; document.documentElement.dataset.motion = 'system'; toast('Quiet'); });
  check('reduced motion makes toast animation instant', await a.evaluate(() => getComputedStyle(document.querySelector('.toast')).animationName === 'none'));
  await a.evaluate(() => { document.documentElement.dataset.motion = 'full'; toast('Loud'); });
  check('data-motion=full overrides the OS reduced-motion setting', await a.evaluate(() => getComputedStyle(document.querySelector('.toast')).animationName !== 'none'));
  check('no page errors in state flows', a.errors.length === 0, a.errors.join('; '));
  await ctx.close();
}

/* ---------- backup export / restore ---------- */
{
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 412, height: 860 }, acceptDownloads: true });
  const a = await open(ctx);
  await addPatient(a, 'Backup One');
  await a.evaluate(() => { document.querySelector('#onboard')?.remove(); syncInert(); goPage('home'); });
  const toastOf = () => a.evaluate(() => document.querySelector('.toast .toast-msg')?.textContent || '');
  await a.evaluate(() => restoreFile(new File([''], 'empty.json')));
  check('empty backup file is rejected with a message', (await toastOf()) !== '');
  await a.evaluate(() => restoreFile(new File(['{not json'], 'bad.json')));
  await a.waitForTimeout(300);
  check('corrupt JSON is rejected and data is untouched', (await a.evaluate(() => db.patients.length)) === 1);
  await a.evaluate(() => restoreFile(new File([JSON.stringify({ patients: 'x', cases: [], programs: [] })], 'wrong.json')));
  await a.waitForTimeout(300);
  check('wrong-shaped backup is rejected and data is untouched', (await a.evaluate(() => db.patients.length)) === 1);
  const json = await a.evaluate(() => JSON.stringify({ ...db, patients: [...db.patients, upgradePatient({ name: 'From backup' })] }));
  await a.evaluate(j => restoreFile(new File([j], 'ok.json')), json);
  await a.waitForSelector('.modal.is-confirm [data-ok]', { timeout: 5000 });
  await a.locator('.modal.is-confirm [data-ok]').click();
  await a.waitForFunction(() => db.patients.length === 2, null, { timeout: 5000 }).then(
    () => check('valid backup replaces the data after confirmation', true),
    () => check('valid backup replaces the data after confirmation', false)
  );
  check('no page errors during backup flows', a.errors.length === 0, a.errors.join('; '));
  await ctx.close();
}

await browser.close();
server.close();
if (failed) {
  console.error('browser-smoke: ' + failed + ' check(s) failed');
  process.exit(1);
}
console.log('browser-smoke passed');
