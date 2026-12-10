// 用真实云端数据演练一次「手机打开新版本」：只读。
// 打开站点（默认线上），用 gh 的 token 真的 GET data.json；所有 PUT 都被拦下来、不发出去，只拿来检查。
// 检查：恢复出来的天数、训练数和云端一样；如果它想写，写的内容和备份逐天对比一样都没少。
// 用法：node tests/real_dryrun.mjs [站点地址] [备份.json]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL0 = process.argv[2] || 'https://yuchen808.github.io/Lean_Bulk-OS/';
const BAK = process.argv[3];
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const tok = execSync('gh auth token', { encoding: 'utf8' }).trim();
const ctx0 = vm.createContext({ console });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'core.js'), 'utf8') + ';var S={};this.K={normalizeDoc,daySummary,deq,stripLocal,pruneDefaultDays}', ctx0);
const K = ctx0.K;

const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Europe/London' });
const puts = [], errs = [];
await ctx.route('https://api.github.com/**', async route => {
  const q = route.request();
  if (q.method() === 'GET') return route.continue();
  puts.push(JSON.parse(q.postData()));
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: { sha: 'dryrun' } }) });
});
// MIGRATE=1：本机先放一份旧格式数据（= 手机现在的样子：云端那份 + born / seed 标记 / updatedAt），模拟手机第一次打开新版本
const OLD = process.env.MIGRATE ? execSync('gh api repos/Yuchen808/Lean_Bulk-Data/contents/data.json -H "Accept: application/vnd.github.raw"', { encoding: 'utf8', maxBuffer: 1 << 26 }) : null;
await ctx.addInitScript(([t, old]) => { localStorage.setItem('lbos.ghtoken', t); if (old && !sessionStorage.getItem('m')) { sessionStorage.setItem('m', 1); localStorage.setItem('lbos.v1', old) } }, [tok, OLD]);
const page = await ctx.newPage();
page.on('pageerror', e => errs.push(e.message));
await page.goto(URL0);
for (let i = 0; i < 80; i++) { if (await page.evaluate(() => typeof SYNC !== 'undefined' && !SYNC.busy && !SYNC.timer && !!SYNC.st.at).catch(() => false)) break; await new Promise(r => setTimeout(r, 250)) }
const st = await page.evaluate(() => ({ days: Object.keys(S.days).length, sessions: S.sessions.length, err: SYNC.st.err, warn: (document.querySelector('.syncwarn') || {}).textContent || '', doc: JSON.stringify(stripLocal(S)) }));
const cloud = JSON.parse(execSync('gh api repos/Yuchen808/Lean_Bulk-Data/contents/data.json -H "Accept: application/vnd.github.raw"', { encoding: 'utf8', maxBuffer: 1 << 26 }));
const out = [];
const ok = (n, c, i) => out.push((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ← ' + JSON.stringify(i).slice(0, 500)));
ok('真实云端：恢复出来的天数和训练数一样', st.days >= Object.keys(cloud.days).length && st.sessions === cloud.sessions.length, [st.days, Object.keys(cloud.days).length, st.sessions, cloud.sessions.length]);
ok('真实云端：没有同步错误、没有红条', !st.err && !st.warn, [st.err, st.warn]);
const same = (a, b) => { const x = K.daySummary(K.normalizeDoc(JSON.parse(JSON.stringify(a)), false)), y = K.daySummary(K.normalizeDoc(JSON.parse(JSON.stringify(b)), false)); return JSON.stringify(x) === JSON.stringify(y) };
ok('真实云端：本机这份和云端逐天一样', same(JSON.parse(st.doc), cloud));
ok('真实云端：新设备打开不往云端写（' + puts.length + ' 次 PUT 被拦下）', puts.length === 0, puts.map(p => p.message));
for (const p of puts) { const doc = JSON.parse(Buffer.from(p.content, 'base64').toString('utf8')); ok('被拦下的 PUT 内容和云端逐天一样', same(doc, cloud)) }
if (BAK) { const bak = JSON.parse(fs.readFileSync(BAK, 'utf8')); const a = K.daySummary(K.normalizeDoc(JSON.parse(st.doc), false)), b = K.daySummary(K.normalizeDoc(bak, false));
  const lost = Object.keys(b.days).filter(d => !a.days[d] || (b.days[d].w != null && a.days[d].w !== b.days[d].w) || (b.days[d].water && !(a.days[d].water >= b.days[d].water)) || b.days[d].done.split(',').some(k => k && !a.days[d].done.split(',').includes(k)) || b.days[d].extras.split('|').filter(Boolean).length > a.days[d].extras.split('|').filter(Boolean).length);
  ok('和备份比，没有任何一天变少', lost.length === 0, lost) }
ok('页面没有 JS 报错', errs.length === 0, errs);
await browser.close();
console.log(out.join('\n'));
process.exit(out.some(x => x.startsWith('FAIL')) ? 1 : 0);
