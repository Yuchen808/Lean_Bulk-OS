// Lean Bulk OS 全部测试：node tests/run.mjs          （首次：cd tests && npm i）
//   1. 合并引擎单元测试（tests/unit.mjs）
//   2. 界面回归（legacy_seeds.js 造数据 → flows.js）
//   3. 同步场景：本机 http://localhost 起站点（secure context，sw 和自动重载都会跑），GitHub API 用内存里的 mock（带 sha、409）
//   4. agent 写入工具 tools/lb.mjs 对同一个 mock
// 线上复测：node tests/run.mjs --url https://yuchen808.github.io/Lean_Bulk-OS/ （只跑同步场景，GitHub 仍是 mock，不碰真数据）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const LIVE = argv.includes('--url') ? argv[argv.indexOf('--url') + 1] : null;
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const CHROME = process.env.CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'
].find(p => fs.existsSync(p));
const out = [];
const ok = (n, c, info) => { if (process.env.LIVELOG) console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ← ' + JSON.stringify(info)?.slice(0, 300))); out.push((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ← ' + JSON.stringify(info)?.slice(0, 400))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// 不看 key 顺序的序列化（合并后字段顺序可能不同，内容一样就算一样）
const stable = x => Array.isArray(x) ? '[' + x.map(stable).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}' : JSON.stringify(x);

/* ---------- mock GitHub contents API ---------- */
const gh = {
  text: null, sha: 'sha0', n: 0, puts: 0, gets: 0, hookPut: null, delayGet: 0, history: [],
  set(doc) { this.text = typeof doc === 'string' ? doc : JSON.stringify(doc); this.sha = 'sha' + (++this.n) },
  doc() { return JSON.parse(this.text) },
  async handle(method, body) {
    if (method === 'GET') {
      this.gets++; if (this.delayGet) await sleep(this.delayGet);
      if (this.text === null) return [404, { message: 'Not Found' }];
      return [200, { sha: this.sha, size: Buffer.byteLength(this.text), content: Buffer.from(this.text, 'utf8').toString('base64') }];
    }
    if (method === 'PUT') {
      this.puts++; const b = JSON.parse(body);
      if (this.hookPut) { const h = this.hookPut; this.hookPut = null; const r = await h(b); if (r) return r }
      if (this.text !== null && b.sha !== this.sha) return [409, { message: 'sha mismatch' }];
      if (this.text === null && b.sha) return [422, { message: 'sha given for new file' }];
      this.text = Buffer.from(b.content, 'base64').toString('utf8'); this.sha = 'sha' + (++this.n); this.history.push(this.sha);
      return [200, { content: { sha: this.sha } }];
    }
    return [405, {}];
  }
};
async function routeGH(route) {
  const req = route.request();
  const [status, body] = await gh.handle(req.method(), req.postData());
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } });
}

/* ---------- 本地站点（可以切换「线上新版本」） ---------- */
const SERVE = { variant: '' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/gh')) { let b = ''; q.on('data', c => b += c); q.on('end', async () => { const [st, body] = await gh.handle(q.method, b); s.writeHead(st, { 'content-type': 'application/json' }); s.end(JSON.stringify(body)) }); return }
  let f = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return }
  let data = fs.readFileSync(f);
  if (f.endsWith('index.html') && SERVE.variant) data = Buffer.from(data.toString('utf8').replace('</html>', '<!-- ' + SERVE.variant + ' -->\n</html>'));
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); s.end(data);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const URL0 = LIVE || `http://localhost:${PORT}/`;

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const errors = [];
async function device(name, o = {}) {
  const ctx = await browser.newContext({ serviceWorkers: o.sw ? 'allow' : 'block', timezoneId: 'Europe/London' });
  await ctx.route('https://api.github.com/**', routeGH);
  await ctx.addInitScript(({ token, pre }) => {
    if (token && !localStorage.getItem('lbos.ghtoken')) localStorage.setItem('lbos.ghtoken', 'test_tok');
    sessionStorage.setItem('lbos.skipgate', '1');
    if (pre && !sessionStorage.getItem('pre_done')) { sessionStorage.setItem('pre_done', '1'); for (const k in pre) localStorage.setItem(k, pre[k]) }
    // 写满模拟：window.__full = true 之后，写本机数据就抛 QuotaExceededError
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (window.__full && /^lbos\.(v1|base)$/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v) };
  }, { token: o.token !== false, pre: o.pre || null });
  if (o.clock) await ctx.clock.install({ time: o.clock });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('dialog', d => d.accept());
  await page.goto(o.url || URL0);
  if (o.token !== false) await idle(page);
  return { ctx, page, name };
}
async function idle(page, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const busy = await page.evaluate(() => typeof SYNC === 'undefined' || SYNC.busy || !!SYNC.timer).catch(() => true);
    if (!busy) return true; await sleep(100);
  }
  return false;
}
const ev = (d, fn, arg) => d.page.evaluate(fn, arg);
const sync = d => ev(d, () => syncNow());
const setVis = (d, v) => ev(d, v => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, v);
const dd = (doc, d) => doc.days[d] || (doc.days[d] = {});
const cloudDay = d => gh.doc().days[d] || {};
const legacy = fs.readFileSync(path.join(ROOT, 'tests', 'legacy_seeds.js'), 'utf8');
const flows = fs.readFileSync(path.join(ROOT, 'tests', 'flows.js'), 'utf8');

/* ---------- 0. 造测试数据：干净页面跑一遍冻结的旧 seed ---------- */
let FIX;
{
  const d = await device('fixture', { token: false });
  const n0 = await ev(d, () => Object.keys(S.days).length);
  ok('启动时不再跑任何 seed（干净页面没有数据）', n0 <= 1, n0);
  await d.page.addScriptTag({ content: legacy + '\nrunLegacySeeds();normalizeDoc(S,true);save();render();' });
  FIX = await ev(d, () => JSON.stringify(stripLocal(S)));
  const fx = JSON.parse(FIX);
  ok('测试数据：旧 seed 造出 30+ 天、15+ 次训练', Object.keys(fx.days).length >= 30 && fx.sessions.length >= 15, [Object.keys(fx.days).length, fx.sessions.length]);
  // 2. 界面回归
  if (!LIVE && (!ONLY || ONLY === 'ui')) {
    await d.page.addScriptTag({ content: flows });
    await d.page.waitForSelector('#test-result', { timeout: 20000 }).catch(() => { });
    const res = await d.page.$eval('#test-result', e => e.textContent).catch(() => 'FAIL 界面回归没跑出结果');
    for (const l of res.split('\n').filter(Boolean)) out.push(l.replace(/^(PASS|FAIL) /, '$1 界面 · '));
  }
  // iOS 聚焦小于 16px 的输入框会放大页面（12/11 他报的「一填数字屏幕就跳」）
  const small = await ev(d, async () => { const bad = [];
    for (const t of ['today', 'train', 'set']) { TAB = t; render(); await new Promise(r => setTimeout(r, 50));
      document.querySelectorAll('input:not([type=file]):not([type=checkbox]):not([type=radio]),select,textarea').forEach(e => { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 16) bad.push(t + ' ' + (e.id || e.className) + ' ' + f) }) }
    TAB = 'today'; render(); return bad });
  ok('所有输入框字号 ≥16px（iOS 聚焦不放大）', small.length === 0, small);
  await d.ctx.close();
}
const fresh = () => { gh.set(JSON.parse(FIX)); gh.puts = 0; gh.gets = 0; gh.hookPut = null; gh.delayGet = 0 };
const want = name => !ONLY || ONLY === name;

/* ---------- 3. 同步场景 ---------- */
// 本机被清后恢复：空设备 + token → 全部回来，云端一个字不动
if (want('restore')) {
  fresh(); const sha0 = gh.sha;
  const d = await device('清过的手机');
  const n = await ev(d, () => Object.keys(S.days).length), nf = Object.keys(JSON.parse(FIX).days).length;
  ok('本机被清：打开就从云端恢复全部天数', n === nf, [n, nf]);
  ok('本机被清：恢复时不往云端写（云端 sha 没变）', gh.sha === sha0 && gh.puts === 0, [gh.sha, gh.puts]);
  const ex = await ev(d, () => S.days['2026-11-08'].extras.length), exf = JSON.parse(FIX).days['2026-11-08'].extras.length;
  ok('seed 标记全丢也不重跑：加餐条数和云端一样', ex === exf, [ex, exf]);
  // 再清一次、云端去掉所有 seed 标记，还是不重复
  const noflags = JSON.parse(FIX); for (const k in noflags) if (/^(seed|restore|fix)/.test(k)) delete noflags[k]; gh.set(noflags);
  await ev(d, () => { localStorage.clear(); localStorage.setItem('lbos.ghtoken', 'test_tok') }); await d.page.reload(); await idle(d.page);
  const tot = await ev(d, () => Object.values(S.days).reduce((a, D) => a + D.extras.length, 0));
  const totf = Object.values(JSON.parse(FIX).days).reduce((a, D) => a + (D.extras || []).length, 0);
  ok('云端没有 seed 标记、本机清空：加餐总数不变（没有重复）', tot === totf, [tot, totf]);
  await d.ctx.close();
}

// 两台设备同时改 + 409 合并
if (want('two')) {
  fresh();
  const A = await device('手机'), B = await device('电脑');
  await ev(A, () => { VIEW = '2026-12-01'; TAB = 'today'; render(); document.querySelector('[data-a=water][data-v="500"]').click() });
  await ev(B, () => { const D = day('2026-12-01'); D.w = 71.2; D.extras.push({ n: '测试香蕉', k: 105, p: 1 }); save() });
  await Promise.all([idle(A.page), idle(B.page)]); await sync(A); await sync(B); await sync(A);
  const c = cloudDay('2026-12-01');
  ok('两台设备同时改同一天：喝水、体重、加餐都在云端', c.water >= 500 && c.w === 71.2 && (c.extras || []).some(x => x.n === '测试香蕉'), c);
  const [a, b] = await Promise.all([A, B].map(d => ev(d, () => pruneDefaultDays(stripLocal(jclone(S))))));
  const diff = Object.keys({ ...a.days, ...b.days }).filter(k => stable(a.days[k]) !== stable(b.days[k]));
  ok('两台设备最后数据一样', stable(a) === stable(b), { diff, a: diff.map(k => a.days[k]), b: diff.map(k => b.days[k]), top: Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])) });
  // 409：PUT 的一瞬间别的写入方（agent）改了云端
  await ev(A, () => { day('2026-12-02').creatine = true; save() });
  gh.hookPut = async () => { const doc = gh.doc(); doc.days['2026-12-02'] = doc.days['2026-12-02'] || {}; doc.days['2026-12-02'].vitd = true; gh.set(doc); return [409, { message: 'conflict' }] };
  await idle(A.page); await sync(A);
  const c2 = cloudDay('2026-12-02');
  ok('409：重新读、合并、再写，两边的改动都在', c2.creatine === true && c2.vitd === true, c2);
  await A.ctx.close(); await B.ctx.close();
}

// 编辑熬过拉取：GET 还在路上时点了喝水；离线改动联网后合并
if (want('edit')) {
  fresh();
  const A = await device('手机');
  gh.delayGet = 1200;
  const p = sync(A); await sleep(300);
  await ev(A, () => { day('2026-12-03').water = 1750; save() });
  // 同时另一台设备改了云端
  const doc = gh.doc(); dd(doc, '2026-12-03').w = 70.9; gh.set(doc);
  await p; gh.delayGet = 0; await idle(A.page); await sync(A);
  const c = cloudDay('2026-12-03');
  ok('拉取途中的改动不被冲掉', c.water === 1750 && c.w === 70.9, c);
  ok('本机也拿到了别人的改动', (await ev(A, () => S.days['2026-12-03'].w)) === 70.9);
  // 离线：PUT 失败 → 改动留在本机 + 红条 → 联网后推上去
  await A.ctx.route('https://api.github.com/**', r => r.abort());
  await ev(A, () => { VIEW = '2026-12-04'; TAB = 'today'; render(); document.querySelector('[data-a=water][data-v="500"]').click() });
  await idle(A.page); await sync(A);
  const warn = await ev(A, () => (document.querySelector('.syncwarn') || {}).textContent || '');
  ok('离线时亮红条', /同步失败/.test(warn), warn);
  ok('离线时改动还在本机', (await ev(A, () => JSON.parse(localStorage.getItem('lbos.v1')).days['2026-12-04'].water)) >= 500);
  await A.ctx.unroute('https://api.github.com/**'); await A.ctx.route('https://api.github.com/**', routeGH);
  await sync(A);
  ok('联网后推上去', cloudDay('2026-12-04').water >= 500, cloudDay('2026-12-04'));
  // 拉下来的新数据不冲掉正在输入的体重
  await ev(A, () => { VIEW = '2026-12-05'; TAB = 'today'; render(); const w = document.querySelector('#w'); w.focus(); w.value = '72.3' });
  const d2 = gh.doc(); dd(d2, '2026-12-05').water = 2222; gh.set(d2);
  await sync(A);
  ok('拉取不冲掉正在输入的体重', (await ev(A, () => document.querySelector('#w').value)) === '72.3');
  await ev(A, () => document.querySelector('[data-a=w]').click()); await idle(A.page); await sync(A);
  ok('输入完保存后两边都在', cloudDay('2026-12-05').w === 72.3 && cloudDay('2026-12-05').water === 2222, cloudDay('2026-12-05'));
  await A.ctx.close();
}

// 删除不复活
if (want('delete')) {
  fresh();
  const A = await device('手机'), B = await device('电脑');
  const d = '2026-11-08', n0 = await ev(A, d => S.days[d].extras.length, d);
  await ev(A, d => { VIEW = d; TAB = 'today'; render(); document.querySelector('[data-a=rmx][data-i="0"]').click(); const D = S.days[d]; delete D.done.dinner; D.water = 0; save() }, d);
  await idle(A.page); await sync(A);
  // B 还是旧数据，改一个不相关的字段再同步
  await ev(B, () => { day('2026-11-09').vitd = true; save() }); await idle(B.page); await sync(B);
  const c = cloudDay(d);
  ok('删掉的加餐不复活（另一台旧设备同步之后）', c.extras.length === n0 - 1, [c.extras.length, n0]);
  ok('取消的打勾不复活', !c.done.dinner, c.done);
  ok('清零的喝水不复活', !c.water, c.water);
  ok('旧设备也跟着删了', (await ev(B, d => S.days[d].extras.length, d)) === n0 - 1);
  ok('旧设备的改动也在', cloudDay('2026-11-09').vitd === true);
  await A.ctx.close(); await B.ctx.close();
}

// 云端文件损坏 / 为空 / 结构不对：绝不覆盖
if (want('corrupt')) {
  for (const [label, txt] of [['损坏', '{"days":{"2026-12-01":'], ['为空', ''], ['只有 {}', '{}'], ['days 是数组', '{"days":[]}']]) {
    fresh(); const A = await device('手机'); gh.set(txt); const s0 = gh.sha; gh.puts = 0;
    await ev(A, () => { day('2026-12-06').water = 500; save() }); await idle(A.page); await sync(A);
    const warn = await ev(A, () => { TAB = 'today'; render(); return (document.querySelector('.syncwarn') || {}).textContent || '' });
    ok(`云端${label}：不写、亮红条`, gh.puts === 0 && gh.sha === s0 && gh.text === txt && /不会覆盖|同步已停/.test(warn), [gh.puts, warn]);
    ok(`云端${label}：本机数据还在`, (await ev(A, () => S.days['2026-12-06'].water)) === 500);
    await A.ctx.close();
  }
  // 云端文件被删了（以前同步过）→ 不重建
  fresh(); const A = await device('手机'); gh.text = null; gh.puts = 0;
  await ev(A, () => { day('2026-12-06').water = 500; save() }); await idle(A.page); await sync(A);
  ok('云端文件不见了：不偷偷重建', gh.puts === 0 && gh.text === null, gh.puts);
  await A.ctx.close();
  // 本机数据损坏：另存一份，从云端恢复，不覆盖云端
  fresh(); const sha0 = gh.sha;
  const C = await device('本机坏了', { pre: { 'lbos.v1': '{"days":{"2026-1' } });
  const st = await ev(C, () => ({ n: Object.keys(S.days).length, corrupt: Object.keys(localStorage).filter(k => k.startsWith('lbos.v1.corrupt.')).length, warn: (document.querySelector('.syncwarn') || {}).textContent || '' }));
  ok('本机数据损坏：坏副本另存、从云端恢复、亮红条', st.corrupt === 1 && st.n === Object.keys(JSON.parse(FIX).days).length && /读不出来/.test(st.warn), st);
  ok('本机数据损坏：云端没被动', gh.sha === sha0, [gh.sha, sha0]);
  await C.ctx.close();
}

// 写满（quota）：亮红条，改动照样推到云端
if (want('quota')) {
  fresh(); const A = await device('满了的手机');
  await ev(A, () => { window.__full = true; VIEW = '2026-12-07'; TAB = 'today'; render(); document.querySelector('[data-a=water][data-v="750"]').click() });
  await idle(A.page); await sync(A);
  const warn = await ev(A, () => { render(); return (document.querySelector('.syncwarn') || {}).textContent || '' });
  ok('写满：亮红条说存不进', /存不进/.test(warn), warn);
  ok('写满：改动还是推到了云端', cloudDay('2026-12-07').water >= 750, cloudDay('2026-12-07'));
  await A.ctx.close();
}

// 跨午夜：停在今天的页面第二天切回来，喝水记到新的一天
if (want('midnight')) {
  const A = await device('跨午夜', { token: false, clock: new Date('2026-12-10T23:58:00Z') });
  ok('午夜前 VIEW 是 12/10', (await ev(A, () => VIEW)) === '2026-12-10');
  await setVis(A, 'hidden'); await A.page.clock.fastForward('05:00'); await setVis(A, 'visible');
  const v = await ev(A, () => { document.querySelector('[data-a=water][data-v="500"]').click(); return { VIEW, w11: (S.days['2026-12-11'] || {}).water, w10: (S.days['2026-12-10'] || {}).water } });
  ok('过了午夜切回来跳到 12/11，喝水记在 12/11', v.VIEW === '2026-12-11' && v.w11 === 500 && !v.w10, v);
  // 一直开着跨午夜
  await A.page.clock.fastForward('24:00:00');
  ok('一直开着过午夜也会跳', (await ev(A, () => VIEW)) === '2026-12-12', await ev(A, () => VIEW));
  // 停在过去某天的不跳
  await ev(A, () => { VIEW = '2026-12-01'; render() }); await setVis(A, 'hidden'); await A.page.clock.fastForward('24:00:00'); await setVis(A, 'visible');
  ok('停在过去某天的不跳', (await ev(A, () => VIEW)) === '2026-12-01');
  await A.ctx.close();
}

// 自动重载不打断编辑；sw 不缓存 GitHub / 带 query 的请求
if (want('reload') && !LIVE) {
  fresh(); SERVE.variant = '';
  const A = await device('重载', { token: false });
  A.page.on('console', m => process.env.LIVELOG && console.log('con', m.text()));
  await A.page.waitForFunction(() => VER.base !== null);
  await ev(A, () => { window.__mark = 1; VER.at = 0 });
  await ev(A, () => { TAB = 'train'; VIEW = '2026-12-10'; render(); DIRTY = true });
  SERVE.variant = 'v2'; await ev(A, () => { window.__vt = []; const o = verText; verText = async () => { const h = await o(); window.__vt.push(h); return h } }); await setVis(A, 'visible'); await sleep(800);
  ok('有没保存的训练草稿：新版本不重载', (await ev(A, () => window.__mark)) === 1 && (await ev(A, () => VER.pending)) === true, await ev(A, () => ({ m: window.__mark, VER, SECURE, busy: busyUI(), vis: document.visibilityState, vt: window.__vt })));
  const nav = A.page.waitForEvent('load', { timeout: 5000 }).catch(() => null);
  await setVis(A, 'hidden'); const reloaded = await nav;
  ok('切到后台时再重载', !!reloaded && (await ev(A, () => window.__mark)) === undefined);
  // 没在编辑：切回来就重载
  await A.page.waitForFunction(() => VER.base !== null);
  await ev(A, () => { window.__mark = 1; VER.at = 0 }); SERVE.variant = 'v3';
  const nav2 = A.page.waitForEvent('load', { timeout: 5000 }).catch(() => null);
  await setVis(A, 'visible');
  ok('没在编辑：切回前台检测到新版本就重载', !!(await nav2));
  // 弹层打开时不重载
  await A.page.waitForFunction(() => VER.base !== null);
  await ev(A, () => { window.__mark = 1; VER.at = 0; TAB = 'today'; render(); document.querySelector('[data-a=edit][data-k=lunch]').click() }); SERVE.variant = 'v4';
  await setVis(A, 'visible'); await sleep(800);
  ok('编辑一餐的弹层开着：不重载', (await ev(A, () => window.__mark)) === 1);
  await A.ctx.close(); SERVE.variant = '';

  const W = await device('sw', { token: false, sw: true });
  await W.page.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => 1), null, { timeout: 8000 }).catch(() => { });
  await W.page.reload(); await sleep(500);
  const r = await ev(W, async () => {
    await fetch('./index.html?_=' + Date.now()); await fetch('./core.js?_=1');
    await fetch('http://127.0.0.1:' + location.port + '/manifest.json').catch(() => { }); // 跨域
    await fetch('./manifest.json', { method: 'POST' }).catch(() => { });
    await new Promise(r => setTimeout(r, 300));
    const keys = []; for (const n of await caches.keys()) for (const q of await (await caches.open(n)).keys()) keys.push(q.url);
    return { ctl: !!navigator.serviceWorker.controller, keys };
  });
  ok('sw 在 localhost 注册并接管', r.ctl, r);
  ok('sw 不缓存带 query 的、跨域的请求', r.keys.length > 0 && !r.keys.some(u => u.includes('?') || u.includes('127.0.0.1')), r.keys);
  await W.ctx.close();
}

// 导入备份 = 合并，不覆盖；两个标签页互相跟上；#add 链接写入熬过启动拉取
if (want('misc') && !LIVE) {
  fresh(); const A = await device('手机');
  const bak = JSON.parse(FIX); bak.days['2026-12-03'] = { ...(bak.days['2026-12-03'] || {}), water: 2500, w: 70.7 }; bak.days['2026-11-08'].water = 1;
  await ev(A, () => { day('2026-11-08').water = 3000; save() }); await idle(A.page); await sync(A);
  await ev(A, () => { TAB = 'set'; render() });
  await A.page.setInputFiles('#impf', { name: 'bak.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bak)) });
  await sleep(500); await idle(A.page); await sync(A);
  ok('导入备份：备份里多的喝水 / 体重加进来', cloudDay('2026-12-03').water === 2500 && cloudDay('2026-12-03').w === 70.7, cloudDay('2026-12-03'));
  ok('导入备份：现有的值不被旧备份覆盖', cloudDay('2026-11-08').water === 3000, cloudDay('2026-11-08').water);
  // 两个标签页
  const P2 = await A.ctx.newPage(); await P2.goto(URL0); await idle(P2);
  await ev(A, () => { day('2026-12-08').water = 1234; save() }); await sleep(300);
  ok('另一个标签页马上跟上', (await P2.evaluate(() => (S.days['2026-12-08'] || {}).water)) === 1234);
  await P2.evaluate(() => { day('2026-12-08').w = 72.2; save() }); await sleep(300);
  ok('反过来也跟上，不会整份覆盖', (await ev(A, () => S.days['2026-12-08'])).w === 72.2 && (await ev(A, () => S.days['2026-12-08'])).water === 1234);
  await A.ctx.close();
  // #add 链接
  fresh(); const doc = gh.doc(); doc.updatedAt = '2099-01-01T00:00:00Z'; gh.set(doc);
  const add = Buffer.from(JSON.stringify({ d: '2026-12-09', k: 'lunch', items: [['测试午饭', 300, { p: 10, c: 20, f: 5, k: 165 }]] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  const H = await device('链接写入', { url: URL0 + '#add=' + add });
  await sync(H);
  const l = cloudDay('2026-12-09');
  ok('#add 链接写入熬过启动时的云端拉取', l.done.lunch && JSON.stringify(l.meals.lunch.items).includes('测试午饭'), l.meals);
  ok('云端其他天没被动', Object.keys(gh.doc().days).length === Object.keys(JSON.parse(FIX).days).length);
  await H.ctx.close();
  // 没 token：整页拦住
  const G = await browser.newContext(); const gp = await G.newPage(); await gp.goto(URL0);
  ok('没 token：整页拦住要粘 token', await gp.evaluate(() => !!document.querySelector('[data-a=gsave]') && !document.querySelector('[data-a=water]')));
  await G.route('https://api.github.com/**', routeGH); fresh();
  await gp.fill('#gtok', 'test_tok'); await gp.click('[data-a=gsave]'); await idle(gp);
  ok('粘上 token 一步就恢复全部记录', await gp.evaluate(n => Object.keys(S.days).length === n, Object.keys(JSON.parse(FIX).days).length));
  await G.close();
}

/* ---------- 4. agent 写入工具 ---------- */
if (want('tool') && !LIVE) {
  fresh();
  const env = { ...process.env, LB_API: `http://127.0.0.1:${PORT}/gh`, LB_TOKEN: 'test_tok' };
  // 异步起子进程：mock 服务器在这个进程里，spawnSync 会把它卡死
  const lb = (...a) => new Promise(res => { const c = spawn(process.execPath, [path.join(ROOT, 'tools', 'lb.mjs'), ...a], { env }); let so = '', se = ''; c.stdout.on('data', d => so += d); c.stderr.on('data', d => se += d); c.on('close', status => res({ status, stdout: so, stderr: se })) });
  let r = await lb('extra', '2026-12-10', JSON.stringify({ n: 'Skyr 碗测试', items: [['skyr', 200], ['ban', 1]] }), '--id', 't1');
  r = await lb('extra', '2026-12-10', JSON.stringify({ n: 'Skyr 碗测试', items: [['skyr', 200], ['ban', 1]] }), '--id', 't1');
  const ex = cloudDay('2026-12-10').extras.filter(x => x.n === 'Skyr 碗测试');
  ok('工具：同一个 id 跑两次只有一条', ex.length === 1 && /无变化/.test(r.stdout), [ex.length, r.stdout, r.stderr]);
  ok('工具：营养和 app 算法一样（200g Skyr + 1 根香蕉 ≈ 23.3 g 蛋白）', Math.abs(ex[0].p - 23.3) < 0.2, ex[0]);
  r = await lb('meal', '2026-12-10', 'dinner', '[["cb",200],["rice",250]]');
  ok('工具：写一顿并打勾', cloudDay('2026-12-10').done.dinner && cloudDay('2026-12-10').meals.dinner.items.length === 2, r.stderr);
  r = await lb('meal', '2026-12-10', 'dinner', '[["nope",200]]');
  ok('工具：不认识的食材键拒绝写', r.status === 2 && /不认识/.test(r.stderr), r.stderr);
  gh.hookPut = async () => { const d = gh.doc(); d.days['2026-12-10'].w = 72.8; gh.set(d); return [409, {}] };
  r = await lb('set', '2026-12-10', 'water', '1500');
  ok('工具：撞上 409 重新读再写，别人的改动保留', cloudDay('2026-12-10').water === 1500 && cloudDay('2026-12-10').w === 72.8, [r.stdout, r.stderr]);
  r = await lb('session', '2026-12-10', 'D2', '{"d2a":[[40,8],[40,8],[40,7]],"d2h":{"L":[[10,12]],"R":[[10,11]]}}', '--id', 't-sess');
  const s = gh.doc().sessions.find(x => x.id === 'agent:t-sess');
  ok('工具：记训练（单侧动作拆左右）', s && s.sets.d2a.w === 40 && s.sets.d2a.n === 3 && s.sets.d2h.rR === 11, s);
  // 手机拉下来，看到 agent 写的；手机删掉 agent 的加餐，工具再读也是删掉的
  const A = await device('手机');
  const seen = await ev(A, () => ({ ex: S.days['2026-12-10'].extras.map(x => x.n), d: S.days['2026-12-10'].done.dinner, s: S.sessions.some(x => x.id === 'agent:t-sess') }));
  ok('手机拉到 agent 写的加餐、晚餐、训练', seen.ex.includes('Skyr 碗测试') && seen.d && seen.s, seen);
  await ev(A, () => { const D = S.days['2026-12-10']; D.extras = D.extras.filter(x => x.n !== 'Skyr 碗测试'); save() }); await idle(A.page); await sync(A);
  r = await lb('set', '2026-12-10', 'creatine', 'true');
  ok('手机删掉 agent 的加餐，之后工具再写也不复活', !cloudDay('2026-12-10').extras.some(x => x.n === 'Skyr 碗测试') && cloudDay('2026-12-10').creatine === true, cloudDay('2026-12-10').extras);
  // 跑步：造一份 Polar Flow 格式的 4×4（热身 10 分钟 → 4 ×（4 分钟快 + 3 分钟慢）→ 放松 5 分钟），逐秒
  {
    const tmp = fs.mkdtempSync(path.join(ROOT, 'tests', '.tmp-run-')), rows = []; let dist = 0;
    const seg = []; seg.push([600, 130, 10]); for (let k = 0; k < 4; k++) { seg.push([240, 176 + k, 13.5]); seg.push([180, 140, 8]) } seg.push([300, 125, 8.5]);
    let t = 0; for (const [len, hr, kmh] of seg) for (let i = 0; i < len; i++, t++) { dist += kmh / 3.6; const h = i < 40 && hr > 150 ? 140 + (hr - 140) * i / 40 : hr;
      rows.push(`1,${String(Math.floor(t / 3600)).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')},${Math.round(h)},${kmh},,,,,${dist.toFixed(1)},,`) }
    const csv = 'Name,Sport,Date,Start time,Duration,Total distance (km),Average heart rate (bpm)\nYW,RUNNING,17-12-2026,07:02:11,00:43:00,9.1,150\n\nSample rate,Time,HR (bpm),Speed (km/h),Pace (min/km),Cadence,Altitude (m),Stride length (m),Distances (m),Temperatures (C),Power (W)\n' + rows.join('\n');
    const f = path.join(tmp, 'polar_4x4.csv'); fs.writeFileSync(f, csv);
    r = await lb('hrmax', '190');
    r = await lb('run', '2026-12-17', '--file', f, '--id', 't-run');
    const run = gh.doc().runs.find(x => x.id === 'agent:t-run');
    ok('工具：读 Polar CSV，按计划认成 4×4', run && run.kind === 'int' && run.reps && run.reps.length === 4 && Math.abs(run.min - 43) < 0.2, [run, r.stderr]);
    ok('工具：4 段快跑找对位置（第 10 / 17 / 24 / 31 分钟起）', run && run.reps.map(x => Math.round(x.at)).join() === '10,17,24,31', run && run.reps);
    ok('工具：快跑段心率取后 2 分钟、配速对', run && run.reps[0].hr === 176 && run.reps[3].hr === 179 && Math.abs(run.reps[0].km - 0.9) < 0.01, run && run.reps);
    ok('工具：心率区间按设置的最大心率', run && run.zoneBase === 190 && run.zones.length === 5, run && [run.zoneBase, run.zones]);
    r = await lb('run', '2026-12-17', '--file', f, '--id', 't-run');
    ok('工具：同一次跑步跑两次只有一条', gh.doc().runs.filter(x => x.id === 'agent:t-run').length === 1 && /无变化/.test(r.stdout), r.stdout);
    r = await lb('run', '2026-12-20', '{"min":35,"km":5.6,"hr":142}', '--id', 't-run2');
    const r2 = gh.doc().runs.find(x => x.id === 'agent:t-run2');
    ok('工具：只有截图时直接写数字，周日认成长跑', r2 && r2.kind === 'long' && r2.km === 5.6 && r2.plan === '35 分钟轻松', r2);
    r = await lb('run', '2026-12-20', '{"min":"35"}', '--id', 't-bad');
    ok('工具：时长不是数字拒绝写', r.status === 2 && !gh.doc().runs.some(x => x.id === 'agent:t-bad'), r.stderr);
    // TCX 也认
    const tcx = '<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="Running"><Lap><Track>' +
      Array.from({ length: 1201 }, (_, i) => `<Trackpoint><Time>${new Date(Date.UTC(2026, 11, 15, 7, 0, i)).toISOString()}</Time><DistanceMeters>${(i * 2.8).toFixed(1)}</DistanceMeters><HeartRateBpm><Value>${140 + (i % 3)}</Value></HeartRateBpm></Trackpoint>`).join('') +
      '</Track></Lap></Activity></Activities></TrainingCenterDatabase>';
    const ft = path.join(tmp, 'easy.tcx'); fs.writeFileSync(ft, tcx);
    r = await lb('run', '2026-12-15', '--file', ft, '--id', 't-run3');
    const r3 = gh.doc().runs.find(x => x.id === 'agent:t-run3');
    ok('工具：读 TCX（20 分钟、3.36 km、平均 141）', r3 && r3.kind === 'easy' && r3.min === 20 && Math.abs(r3.km - 3.36) < 0.01 && r3.hr === 141, [r3, r.stderr]);
    // 2026-12-14：Apple Watch + H10，手机快捷指令把健康里的心率 / 距离存成 lbos-health 文本，inbox 自动收
    const hk = path.join(tmp, 'hk'); fs.mkdirSync(hk);
    { const t0 = Date.parse('2026-12-17T07:00:00Z'), L = ['# lbos-health v1']; let s = 0, h = 120;
      const seg = [[600, 2.5, 130], ...[0, 1, 2, 3].flatMap(k => [[240, 3.8, 170], ...(k < 3 ? [[180, 2.2, 135]] : [])]), [300, 2.2, 125]];
      for (const [len, v, H] of seg) { for (let i = 0; i < len; i += 5) { const tt = s + i; h += (H - h) * .15; if (!(tt > 1500 && tt < 1530)) L.push('hr,' + new Date(t0 + tt * 1000).toISOString() + ',' + Math.round(h)) }
        for (let i = 0; i < len; i += 10) L.push('dist,' + new Date(t0 + (s + i) * 1000).toISOString() + ',' + new Date(t0 + (s + i + 10) * 1000).toISOString() + ',' + (v * 10 / 1000).toFixed(4) + ',km'); s += len }
      // 同一窗口里混进跑前的力量训练（只有心率）和走去健身房（300 m 距离），要被裁掉
      for (let tt = -3600; tt < -1200; tt += 5) L.push('hr,' + new Date(t0 + tt * 1000).toISOString() + ',110');
      for (let tt = -900; tt < -600; tt += 30) L.push('dist,' + new Date(t0 + tt * 1000).toISOString() + ',' + new Date(t0 + (tt + 30) * 1000).toISOString() + ',30,m');
      fs.writeFileSync(path.join(hk, '2026-12-17 0700.txt'), L.join('\n'));
      // 2026-12-14：v1 用循环逐条写，几千条心率要几分钟、后台会被掐；v2 按列导出（#hrt/#hrv/#ds/#de/#dv），结果必须和 v1 一样
      const { parseText, summarize } = await import('../tools/hr.mjs');
      const col = { hrt: [], hrv: [], ds: [], de: [], dv: [], du: [] };
      for (const l of L) { const c = l.split(','); if (c[0] === 'hr') { col.hrt.push(c[1]); col.hrv.push(c[2]) } if (c[0] === 'dist') { col.ds.push(c[1]); col.de.push(c[2]); col.dv.push(c[3]); col.du.push(c[4]) } }
      const v2 = ['# lbos-health v2', ...Object.entries(col).flatMap(([k, v]) => ['#' + k, ...v])].join('\n');
      const a = summarize(parseText(L.join('\n'), 'a.txt'), { reps: 4 }), b = summarize(parseText(v2, 'b.txt'), { reps: 4 });
      ok('快捷指令 v2 按列导出：和 v1 逐行导出算出来一样', JSON.stringify(a) === JSON.stringify(b) && a.reps.length === 4, [a.km, b.km]);
      // 2026-12-14 真机：跑前走路的距离和跑步连成一段，平时心率几分钟一条 → 算成 62 分钟、断档 30 分钟；要裁到体能训练（逐秒心率）那段
      { const T = Date.parse('2026-12-14T19:18:00Z'), W = ['# lbos-health v1'];
        for (let s = -2400; s < 0; s += 400) W.push('hr,' + new Date(T + s * 1000).toISOString() + ',80');
        for (let s = -2400; s < 0; s += 240) W.push('dist,' + new Date(T + s * 1000).toISOString() + ',' + new Date(T + (s + 200) * 1000).toISOString() + ',0.12,km');
        for (let s = 0; s < 1800; s += 1) W.push('hr,' + new Date(T + s * 1000).toISOString() + ',148');
        for (let s = 0; s < 1800; s += 60) W.push('dist,' + new Date(T + s * 1000).toISOString() + ',' + new Date(T + (s + 60) * 1000).toISOString() + ',0.16,km');
        const w = summarize(parseText(W.join('\n'), 'w.txt'));
        ok('快捷指令：跑前走路连成一段时，只留逐秒心率那 30 分钟（4.8 km、平均 148、没有断档）', Math.abs(w.min - 30) < 1 && Math.abs(w.km - 4.8) < .05 && w.hr === 148 && !w.gapS, w) }
      let bad = ''; try { parseText('#hrt\n2026-12-17T07:00:00Z\n#hrv\n', 'c.txt') } catch (e) { bad = e.message }
      ok('快捷指令 v2：时间和心率条数对不上时报错，不悄悄错位', /对不上/.test(bad), bad) }
    r = await lb('inbox', hk);
    const hr4 = gh.doc().runs.find(x => x.id === 'agent:hk-2026-12-17_0700');
    ok('快捷指令导出：自动认成周四 4×4，找到 4 段快跑（每段约 912 m）、心率恢复、30 秒断档；跑前的力量训练和走路被裁掉', hr4 && hr4.kind === 'int' && hr4.src === 'health' && hr4.min > 39 && hr4.min < 42 && Math.abs(hr4.km - 6.985) < .02 && hr4.reps.length === 4 && hr4.reps.every(x => Math.abs(x.km - .912) < .01 && x.hrr > 10) && hr4.gapS === 30, [hr4, r.stdout, r.stderr]);
    const nRuns = gh.doc().runs.length; r = await lb('inbox', hk);
    ok('快捷指令导出：再收一次不会重复记', gh.doc().runs.length === nRuns && /都记过了/.test(r.stdout), r.stdout);
    // 2026-12-14：手表室内估的距离偏多 → runfix 用跑步机读数改 km，原值进 kmWatch，心率分析不丢
    r = await lb('runfix', '2026-12-17', 'hk-2026-12-17_0700', '{"km":6.5,"tm":{"mainKmh":9.5},"restHr":64}');
    const fx = gh.doc().runs.find(x => x.id === 'agent:hk-2026-12-17_0700');
    ok('runfix：改 km、留下 kmWatch 和 4 段快跑、加上跑步机读数', fx && fx.km === 6.5 && Math.abs(fx.kmWatch - 6.985) < .02 && fx.reps.length === 4 && fx.tm.mainKmh === 9.5 && fx.restHr === 64, [fx && fx.km, fx && fx.kmWatch, r.stderr]);
    // 2026-12-14：早上的 recovery 导出（v3）。放在 LBOS/recovery；inbox 不能把它当跑步收
    { const R = await import('../tools/recovery.mjs'); const rdir = path.join(tmp, 'rec'), vdir = path.join(tmp, 'vault'); fs.mkdirSync(rdir); fs.mkdirSync(vdir);
      const mk = (date, hrv, rhr, sleepH) => { const C = { hrt: [], hrv: [], vt: [], vv: [], st: [], se: [], sv: [] }; const bed = R.localMs(R.addDays(date, -1), 23), wake = bed + sleepH * 3600e3;
        for (let t = bed; t < wake; t += 300e3) { C.hrt.push(new Date(t).toISOString()); C.hrv.push(String(rhr)) }
        for (let t = bed + 1800e3; t < wake; t += 3600e3) { C.vt.push(new Date(t).toISOString()); C.vv.push(String(hrv)) }
        C.st.push(new Date(bed).toISOString()); C.se.push(new Date(wake).toISOString()); C.sv.push('核心睡眠');
        return '# lbos-health v3 recovery\n' + Object.entries(C).map(([k, v]) => '#' + k + '\n' + v.join('\n')).join('\n') };
      for (let i = 6; i >= 1; i--) { const d = R.addDays('2026-12-18', -i); fs.writeFileSync(path.join(rdir, d + ' 0540.txt'), mk(d, 50 + i, 60, 7.5)) }
      fs.writeFileSync(path.join(rdir, '2026-12-18 0540.txt'), mk('2026-12-18', 30, 70, 5));
      fs.writeFileSync(path.join(vdir, '2026-12-18.md'), '---\n日期: 2026-12-18\n睡眠h: \n健身: false\n---\n\n正文\n');
      fs.writeFileSync(path.join(vdir, '2026-12-17.md'), '---\n睡眠h: 6.5\n---\n');
      fs.writeFileSync(path.join(hk, '2026-12-18 0541.txt'), mk('2026-12-18', 30, 70, 5));
      r = await lb('inbox', hk); const nR = gh.doc().runs.filter(x => /2026-12-18/.test(x.id)).length;
      ok('inbox 不把早上的 recovery 导出当跑步收', nR === 0, r.stdout);
      r = await lb('recovery', rdir, '--vault', vdir); const rc = gh.doc().recovery || {};
      ok('lb recovery：7 天都算了，第 7 天有基线、睡 5 小时 + HRV 低 → 红', Object.keys(rc).length === 7 && rc['2026-12-18'].zone === 'red' && rc['2026-12-13'].score == null && rc['2026-12-13'].status === 'baseline', [Object.keys(rc), rc['2026-12-18'], r.stdout, r.stderr]);
      ok('lb recovery：睡眠h 写进天复盘（空的才填，原来写了的不动）', /睡眠h: 5\n/.test(fs.readFileSync(path.join(vdir, '2026-12-18.md'), 'utf8')) && /睡眠h: 6.5/.test(fs.readFileSync(path.join(vdir, '2026-12-17.md'), 'utf8')) && /正文/.test(fs.readFileSync(path.join(vdir, '2026-12-18.md'), 'utf8')), fs.readFileSync(path.join(vdir, '2026-12-18.md'), 'utf8'));
      const puts = gh.puts; let puts0; r = await lb('recovery', rdir, '--vault', vdir);
      ok('lb recovery：再跑一次不重复写', gh.puts === puts && /都算过了/.test(r.stdout), r.stdout);
      fs.writeFileSync(path.join(rdir, '2026-12-18 0630.txt'), mk('2026-12-18', 58, 58, 8)); r = await lb('recovery', rdir, '--vault', vdir);
      ok('lb recovery：同一天 06:30 兜底又导出一份 → 用更晚那份重算', (gh.doc().recovery['2026-12-18'].src === '2026-12-18 0630.txt') && gh.doc().recovery['2026-12-18'].zone !== 'red', [gh.doc().recovery['2026-12-18'], r.stdout]);
      // 回填：一份文件 3 晚（12-19 已有每天的记录不能盖），只补 12-20、12-21；之后 12-21 早上的导出照样能盖掉回填的
      const bf = [12, 19, 20, 21].slice(1).map(n => mk('2026-12-' + n, 55, 59, 7.5).split('\n'));
      const col = {}; for (const L of bf) { let cur; for (const l of L.slice(1)) { if (l.startsWith('#')) { cur = l.slice(1); col[cur] = col[cur] || []; continue } if (l) col[cur].push(l) } }
      fs.writeFileSync(path.join(rdir, '2026-12-19 0540.txt'), mk('2026-12-19', 60, 57, 8)); await lb('recovery', rdir, '--vault', vdir);
      const keep19 = gh.doc().recovery['2026-12-19'].src;
      fs.writeFileSync(path.join(rdir, 'LBOS backfill 2026-12-21 2200.txt'), '# lbos-health v3 recovery\n' + Object.entries(col).map(([k, v]) => '#' + k + '\n' + v.join('\n')).join('\n'));
      r = await lb('recovery', rdir, '--vault', vdir); let rr = gh.doc().recovery;
      ok('lb recovery 回填：补上没记录的晚上，不盖掉已有的', rr['2026-12-20'] && rr['2026-12-21'] && /backfill/.test(rr['2026-12-20'].src) && rr['2026-12-19'].src === keep19, [Object.keys(rr), r.stdout, r.stderr]);
      fs.writeFileSync(path.join(rdir, '2026-12-21 0540.txt'), mk('2026-12-21', 40, 66, 6)); r = await lb('recovery', rdir, '--vault', vdir); rr = gh.doc().recovery;
      ok('lb recovery：当天早上的导出盖掉回填算的那天', rr['2026-12-21'].src === '2026-12-21 0540.txt', [rr['2026-12-21'], r.stdout]);
      puts0 = gh.puts; r = await lb('recovery', rdir, '--vault', vdir); ok('lb recovery 回填：再跑不重复写', gh.puts === puts0, r.stdout); }
    fs.rmSync(tmp, { recursive: true, force: true });
    // 手机：跑步页、今天页都能画出来
    await sync(A);
    const keep = await ev(A, () => { const x = (S.runs || []).find(r => r.id === 'agent:hk-2026-12-17_0700'); return x && { km: x.km, kmWatch: x.kmWatch, tm: x.tm } });
    ok('手机同步后跑步机读数和 kmWatch 不丢', keep && keep.km === 6.5 && keep.kmWatch && keep.tm && keep.tm.mainKmh === 9.5, keep);
    const view = await ev(A, () => { TAB = 'run'; render(); const t = document.querySelector('#app').innerText; VIEW = '2026-12-17'; TAB = 'today'; render(); const t2 = document.querySelector('#app').innerText; return { t, t2, n: (S.runs || []).length } });
    ok('手机跑步页：拉到跑步记录、画出 4×4 和计划', view.n >= 3 && /4×4/.test(view.t) && /第 \d+ \/ 21 周/.test(view.t) && /快跑段/.test(view.t), view.t.slice(0, 400));
    ok('手机今天页：周四显示 4×4 卡片和已记', /4×4 间歇/.test(view.t2) && /已记/.test(view.t2), view.t2.slice(0, 300));
    // 2026-12-14：recovery 卡。有分 → 分数、分区、三项相对基线、7 天趋势；红 + 4×4 日 → 改 Z2；基线不足 → 写清还差几天；没有任何 recovery → 不显示
    const rcv = await ev(A, () => { const keep = S.recovery; const R = {};
      for (let i = 6; i >= 1; i--) { const d = addD('2026-12-17', -i); R[d] = { date: d, score: 40 + i * 7, zone: 40 + i * 7 >= 67 ? 'green' : 'yellow', parts: { hrv: { v: 50, base: 50, n: 10 } } } }
      R['2026-12-17'] = { date: '2026-12-17', score: 22, zone: 'red', status: 'ok', hrv: 38, rhr: 66, sleepH: 5.4, advice: '今天降为轻松', parts: { hrv: { v: 38, base: 52, n: 12 }, rhr: { v: 66, base: 60, n: 12 }, sleep: { v: 5.4, need: 8.2, perf: 66 } }, strainPrev: { strain: 11.2 }, flags: ['呼吸频率 17 比平时高（14.6）'] };
      R['2026-12-16'] = { date: '2026-12-16', score: null, status: 'baseline', baseDays: 2, rhr: 60, parts: { rhr: { v: 60, base: 61, n: 2 } } };
      S.recovery = R; TAB = 'today'; VIEW = '2026-12-17'; render(); const a = document.querySelector('#app .rc'); const t = a ? a.innerText : '';
      VIEW = '2026-12-16'; render(); const t2 = (document.querySelector('#app .rc') || {}).innerText || '';
      S.recovery = {}; VIEW = '2026-12-17'; render(); const none = !document.querySelector('#app .rc');
      S.recovery = keep; VIEW = TODAY(); render(); return { t, t2, none, bars: a ? a.querySelectorAll('.tr i').length : 0, mark: !!(a && a.querySelector('.sw .mark')) } });
    ok('recovery 卡：22 / 100 红区、分区刻度、HRV 38 基线 52、静息心率 +6、睡眠 5.4/8.2、7 根趋势条、呼吸频率提示', /22\s*\/ 100/.test(rcv.t) && /红区/.test(rcv.t) && rcv.mark && /基线 52/.test(rcv.t) && /\+6/.test(rcv.t) && /5\.4/.test(rcv.t) && /8\.2/.test(rcv.t) && rcv.bars === 7 && /呼吸频率/.test(rcv.t) && /strain 11\.2/.test(rcv.t), rcv);
    ok('recovery 卡：红 + 周四 4×4 → 写「换成 Z2」', /换成 Z2/.test(rcv.t), rcv.t);
    ok('recovery 卡：基线不足写清已有几天；一条 recovery 都没有就不显示', /基线不足/.test(rcv.t2) && /已有 2 天/.test(rcv.t2) && rcv.none, rcv);
    // 2026-12-13：周日晨重不够时，今天页挂了一个红色「数据不够」框；没结论就不显示，趋势页也不用红色
    const vd = await ev(A, () => { const keep = S.days; S.days = {}; VIEW = '2026-12-13'; TAB = 'today'; render(); const a = !!document.querySelector('#app .verdict'); TAB = 'trend'; render(); const b = !!document.querySelector('#app .verdict'), c = /数据不够/.test(document.querySelector('#app').innerText); S.days = keep; TAB = 'today'; VIEW = TODAY(); render(); return { a, b, c } });
    ok('没结论时今天页没有红框、趋势页不标红', !vd.a && !vd.b && vd.c, vd);
    // 2026-12-13：跑步页比屏幕短，iPhone 主屏 app 里底部 tab 栏位置和别的页不一样；每页都要比屏幕高
    const tall = await ev(A, () => ['today', 'train', 'run', 'trend', 'set'].map(k => { TAB = k; render(); return [k, document.documentElement.scrollHeight > innerHeight] }).filter(x => !x[1]).map(x => x[0]));
    ok('每个页面都比屏幕高（底部 tab 栏位置一致）', tall.length === 0, tall);
    // 2026-12-13：点周条时页面上跳（每周行高 / 标题行高不一样，页面高度跟着变）；间歇条快慢段高度不同，看不出 4:3
    const runH = await ev(A, () => { TAB = 'run'; const hs = new Set(), ib = []; for (let n = 1; n <= 21; n++) { RW = n; render(); if (!document.querySelector('.rn.d')) hs.add(Math.round(document.querySelector('.wk').parentElement.getBoundingClientRect().height)); document.querySelectorAll('.ib i').forEach(i => ib.push(Math.round(i.getBoundingClientRect().height))) } RW = null; return { hs: [...hs], ib: [...new Set(ib)] } });
    ok('跑步页：21 周切来切去，周卡片高度不变（没记录的周）', runH.hs.length === 1, runH);
    ok('跑步页：间歇条快慢段一样高（只靠长度比 4:3）', runH.ib.length === 1, runH);
    // 2026-12-13：五天课表后，训练页 D1–D5 切换按钮被挤出屏幕。每个页面在 375 宽下都不能有东西超出右边
    await A.page.setViewportSize({ width: 375, height: 812 });
    const over = await ev(A, () => { const bad = []; VIEW = '2026-12-13'; S.days[VIEW] = S.days[VIEW] || defaultDay(VIEW, S.settings); S.days[VIEW].train = true; DRAFT = null; TD = null;
      for (const t of ['today', 'run', 'trend', 'set', ...Object.keys(PLAN).map(k => 'train:' + k)]) { TAB = t.split(':')[0]; if (t.startsWith('train:')) TD = t.slice(6); render(); const W = document.documentElement.clientWidth;
        for (const el of document.querySelectorAll('#app *')) { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1) { bad.push(t + ' ' + el.tagName + '.' + el.className + ' ' + (el.textContent || '').trim().slice(0, 20) + ' right=' + Math.round(r.right)); break } }
        // 切换条本身没出屏，但里面的按钮被挤出条外 / 文字溢出（旧版就是这样，单看屏幕边抓不到）
        for (const s of document.querySelectorAll('#app .seg')) { const sr = s.getBoundingClientRect(); if (s.scrollWidth > s.clientWidth + 1) bad.push(t + ' .seg scrollWidth=' + s.scrollWidth + ' > ' + s.clientWidth);
          for (const b of s.children) { const br = b.getBoundingClientRect(); if (br.right > sr.right + 1 || b.scrollWidth > b.clientWidth + 1) bad.push(t + ' .seg 按钮 ' + b.textContent.trim() + ' 溢出') } } }
      return bad });
    ok('375 宽下五个页面都没有东西超出屏幕右边', over.length === 0, over);
  }
  gh.set('{"days":');
  r = await lb('set', '2026-12-10', 'water', '9');
  ok('工具：云端文件坏了拒绝写', r.status === 2 && gh.text === '{"days":', r.stderr);
  await A.ctx.close();
}

ok('页面没有 JS 报错', errors.length === 0, errors);
await browser.close(); server.close();

// 单元测试
if (!LIVE && (!ONLY || ONLY === 'unit')) {
  const u = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'unit.mjs')], { encoding: 'utf8' });
  for (const l of u.stdout.split('\n')) if (/^(PASS|FAIL) /.test(l)) out.push(l.replace(/^(PASS|FAIL) /, '$1 合并 · '));
  const rv = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'recovery.mjs')], { encoding: 'utf8' });
  for (const l of rv.stdout.split('\n')) if (/^(PASS|FAIL) /.test(l)) out.push(l.replace(/^(PASS|FAIL) /, '$1 recovery · '));
  if (!rv.stdout.trim()) out.push('FAIL recovery 单元测试没跑起来  ← ' + rv.stderr.slice(0, 300));
}
const fails = out.filter(x => x.startsWith('FAIL'));
console.log(out.join('\n') + `\n\n${out.length - fails.length}/${out.length} PASS` + (LIVE ? '（线上 ' + LIVE + '）' : ''));
process.exit(fails.length ? 1 : 0);
