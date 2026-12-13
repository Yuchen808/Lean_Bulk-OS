// 推送并确认上线（2026-12-13 立的规矩：推完不确认线上版本，就不能说「上线了」）
// 用法：node tools/deploy.mjs
//   1. 本地测试（unit + run）不全过就停
//   2. git push origin main
//   3. 盯 GitHub Pages：发布失败自动重跑（最多 2 次），直到线上 sw.js 的版本号 = 本地
//   4. 对线上跑一遍 tests/run.mjs --url
// 只有最后打印「LIVE OK lbos-vN」才算上线。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'Yuchen808/Lean_Bulk-OS';
const URL = 'https://yuchen808.github.io/Lean_Bulk-OS/';
const sh = (cmd, args, o = {}) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', ...o });
const die = m => { console.error('DEPLOY FAIL: ' + m); process.exit(1) };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function live() { try { const r = await fetch(URL + 'sw.js?' + Date.now(), { cache: 'no-store' }); return ((await r.text()).match(/lbos-v\d+/) || [])[0] } catch { return null } }
const want = (fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/lbos-v\d+/) || [])[0];
if (!want) die('sw.js 里找不到 lbos-vN');

if (!process.argv.includes('--skip-local')) {
  for (const t of ['tests/unit.mjs', 'tests/run.mjs']) {
    const r = sh('node', [t]); const last = (r.stdout || '').trim().split('\n').pop();
    console.log(t + ': ' + last);
    if (r.status !== 0 || /FAIL/.test(r.stdout)) die(t + ' 没全过');
  }
}

// 改了 app 文件却没升 sw 版本：手机不会更新，下面的「线上版本号对上」也会假通过
sh('git', ['fetch', '-q', 'origin', 'main']);
const changed = sh('git', ['diff', '--name-only', 'origin/main..HEAD']).stdout.split(/\r?\n/).filter(f => /^(index\.html|core\.js|sw\.js|manifest)/.test(f));
const liveNow = await live();
if (changed.length && liveNow === want) die(`改了 ${changed.join(', ')}，sw.js 还是 ${want}（线上也是）：先升版本号`);
let head = sh('git', ['rev-parse', 'HEAD']).stdout.trim();
const p = sh('git', ['push', 'origin', 'main']);
if (p.status !== 0) die('git push: ' + p.stderr);
console.log(`pushed ${head.slice(0, 7)}，等线上变成 ${want}`);

function run() {
  const r = sh('gh', ['run', 'list', '-R', REPO, '-L', '5', '--json', 'databaseId,status,conclusion,headSha,createdAt']);
  try { return JSON.parse(r.stdout).find(x => x.headSha === head) || null } catch { return null }
}

const t0 = Date.now(); let reruns = 0, seen = null;
while (Date.now() - t0 < 25 * 60e3) {
  const v = await live();
  if (v === want) break;
  const r = run();
  if (r && r.status === 'completed' && r.conclusion !== 'success' && r.databaseId !== seen) {
    if (reruns >= 2) die(`Pages 发布失败 ${reruns + 1} 次（run ${r.databaseId}），线上还是 ${v}`);
    seen = r.databaseId; reruns++;
    console.log(`Pages 发布失败（${r.conclusion}），重跑第 ${reruns} 次`);
    sh('gh', ['run', 'rerun', String(r.databaseId), '-R', REPO]);
  }
  // 重跑在队列里卡太久：推一个空提交换一次新构建
  if (r && r.status === 'queued' && Date.now() - Date.parse(r.createdAt) > 8 * 60e3 && reruns < 3) {
    console.log('发布排队超过 8 分钟，推空提交触发新构建'); reruns++;
    sh('git', ['commit', '--allow-empty', '-m', 'ci: 重新触发 Pages 发布']); sh('git', ['push', 'origin', 'main']); head = sh('git', ['rev-parse', 'HEAD']).stdout.trim();
  }
  console.log(`线上 ${v || '?'}，Pages ${r ? r.status + ' ' + (r.conclusion || '') : '还没开始'}（${Math.round((Date.now() - t0) / 1000)}s）`);
  await sleep(20e3);
}
if ((await live()) !== want) die(`25 分钟后线上还不是 ${want}`);

const lt = sh('node', ['tests/run.mjs', '--url', URL], { timeout: 10 * 60e3 });
const last = (lt.stdout || '').trim().split('\n').pop();
if (lt.status !== 0 || /FAIL/.test(lt.stdout)) die('线上测试没过：' + last);
console.log(`LIVE OK ${want} · ${last}`);
