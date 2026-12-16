#!/usr/bin/env node
// Lean Bulk OS 的 agent 写入工具：直接改云端 data.json（唯一主数据），不再往 index.html 写 seed。
// 每次写：GET（拿 sha）→ 校验结构 → 在云端那份上改 → 内容有变才带 sha PUT；409 / 422（别人刚写过，或读到旧内容）→ 重新 GET 再改，最多 6 次。
// 营养计算和 app 用同一份 core.js，算出来的一样。所有写入都能重复跑：同一个 --id 的加餐 / 训练是「有就替换」，不会重复。
//
// 用法（日期 YYYY-MM-DD；餐 pre / bfast / lunch / dinner）：
//   node tools/lb.mjs show 2026-12-10                       看这天：每餐、加餐、合计
//   node tools/lb.mjs meal 2026-12-10 dinner '[["cb",200],["rice",250],["v_broc",150],["oil",5]]'   整顿覆盖并打勾（--undone 不打勾）
//   node tools/lb.mjs extra 2026-12-10 '{"n":"Skyr 碗","items":[["skyr",200],["ban",1]]}' --id 1210-snack1
//   node tools/lb.mjs extra 2026-12-10 '{"n":"蛋白棒","p":20,"c":22,"f":7,"k":230}' --id 1210-bar
//   node tools/lb.mjs rmextra 2026-12-10 1210-bar
//   node tools/lb.mjs traindays 2,4,5,6,0                     健身日（0 = 周日）
//   node tools/lb.mjs set 2026-12-10 water 2000              字段：w water creatine vitd train tpl
//   node tools/lb.mjs done 2026-12-10 lunch false
//   node tools/lb.mjs session 2026-12-10 D2 '{"d2a":[[40,8],[40,8],[40,7]],"d2h":{"L":[[10,12]],"R":[[10,11]]}}' --id 1210-t --name "Full Body B"
//   node tools/lb.mjs run 2026-12-17 --file run.csv --id 1217-run      跑步：读 Polar CSV / TCX / GPX，按那天的计划判断类型（4×4 自动找 4 段快跑）
//   node tools/lb.mjs run 2026-12-17 '{"min":43,"km":7.2,"hr":158,"hrMax":184}' --id 1217-run   没有文件（只有截图）就直接写数字；--kind easy|int|long|test|race 覆盖类型，--note 备注
//   node tools/lb.mjs runfix 2026-12-14 hk-2026-12-14_2054 '{"km":3.9,"note":"跑步机 7.5 km/h"}'   改已记跑步的几个字段（原 km 存进 kmWatch）
//   node tools/lb.mjs rmrun 2026-12-17 1217-run
//   node tools/lb.mjs inbox [文件夹] [--dry]                   收手机快捷指令导出的跑步（默认 iCloud Drive/Shortcuts/LBOS）：没记过的都记进去，按那天的计划判断类型
//   node tools/lb.mjs recovery [文件夹] [--vault 目录] [--redo] [--dry]   --redo = 改了算法后按原文件全部重算   收早上的 recovery 导出（默认 iCloud Drive/Shortcuts/LBOS/recovery）：打分写进 data.json 的 recovery，睡眠小时写进天复盘 睡眠h
//   node tools/lb.mjs renex 2026-12-11 'sx:Bulgarian Split Squat' d3h   （课表换动作后把旧记录挪到新 id）
//   node tools/lb.mjs hrmax 192                               设最大心率（算 4×4 区间和心率区间用）
//   node tools/lb.mjs backup backups/                        存一份云端快照
//   node tools/lb.mjs audit backups/data_cloud_x.json        和备份逐天对比：有任何一天比备份少就报出来（退出码 1）
// 加 --dry 只打印改动不写。环境变量 LB_API / LB_TOKEN 只给测试用。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFile as readHr } from './hr.mjs';
import { parseExport, buildDay, localDate } from './recovery.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = vm.createContext({ console });
vm.runInContext(fs.readFileSync(path.join(here, '..', 'core.js'), 'utf8') +
  '\n;var S=null;this.K={FOOD,UNI:typeof UNI!=="undefined"?UNI:null,PLAN,ALT,runPlan,paceStr,metersPerBeat,snackEntry,sumItems,totals,meal,getItems,defaultDay,normalizeDoc,validateDoc,stripLocal,deq,jclone,daySummary,setS:d=>{S=d}};', ctx);
const K = ctx.K;
const API = process.env.LB_API || 'https://api.github.com/repos/Yuchen808/Lean_Bulk-Data/contents/data.json';
const TOKEN = process.env.LB_TOKEN || (() => { try { return execSync('gh auth token', { encoding: 'utf8' }).trim() } catch { return '' } })();
const H = { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'lean-bulk-tool' };
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf('--' + n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, v && !v.startsWith('--') ? 2 : 1); return v && !v.startsWith('--') ? v : true };
const DRY = !!flag('dry');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// 不直接 process.exit：Windows 上 fetch 的连接还在关时 exit 会触发 libuv 断言崩溃
const die = (m, code = 2) => { console.error('错误：' + m); const e = new Error(m); e.exitCode = code; throw e };
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const plain = x => JSON.parse(JSON.stringify(x)); // vm 里的对象转成本地对象再比较

async function get() {
  const r = await fetch(API + (API.includes('?') ? '&' : '?') + 't=' + Date.now(), { headers: H });
  if (r.status === 404) die('云端没有 data.json（或 token 没权限）。不会新建，先检查。');
  if (!r.ok) die('GET 失败 ' + r.status);
  const j = await r.json();
  let txt = j.content ? Buffer.from(j.content, 'base64').toString('utf8') : '';
  if (!txt && j.size > 0) { const r2 = await fetch(API, { headers: { ...H, Accept: 'application/vnd.github.raw+json' } }); if (!r2.ok) die('raw GET 失败 ' + r2.status); txt = await r2.text() }
  let doc; try { doc = JSON.parse(txt) } catch { die('云端 data.json 不是合法 JSON，不写（先修云端文件）') }
  const why = K.validateDoc(doc); if (why) die('云端 data.json 结构不对：' + why + '，不写');
  return { sha: j.sha, doc };
}
async function put(doc, sha, msg) {
  const body = { message: msg, content: Buffer.from(JSON.stringify(doc, null, 1), 'utf8').toString('base64'), sha };
  const r = await fetch(API, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return null;
  if (!r.ok) die('PUT 失败 ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return (await r.json()).content.sha;
}
// 在云端那份上改：mutate(doc) 返回给人看的说明
async function write(msg, mutate) {
  for (let i = 0; i < 6; i++) {
    const { sha, doc } = await get();
    K.normalizeDoc(doc, false);
    const before = plain(doc);
    K.setS(doc);
    const note = mutate(doc);
    K.normalizeDoc(doc, true);
    const after = plain(doc);
    if (K.deq(before, after)) { console.log('无变化（已经是这样了）'); return }
    if (DRY) { console.log('[dry] ' + msg + (note ? '\n' + note : '')); return }
    const out = { ...after, updatedAt: new Date().toISOString() };
    const ns = await put(out, sha, msg);
    if (ns === null) { await sleep(1000 * (i + 1)); continue }
    console.log('已写入云端：' + msg + (note ? '\n' + note : ''));
    return;
  }
  die('6 次都撞上并发写入（409），没写进去');
}
function day(doc, d) { if (!isDate(d)) die('日期格式要 YYYY-MM-DD：' + d); if (!doc.days[d]) doc.days[d] = K.defaultDay(d, doc.settings); return doc.days[d] }
const parseJ = (s, what) => { try { return JSON.parse(s) } catch { die(what + ' 不是合法 JSON：' + s) } };
function checkItems(items) {
  if (!Array.isArray(items)) die('items 要是数组');
  for (const it of items) {
    if (!Array.isArray(it) || typeof it[1] !== 'number') die('每个食材写成 [键, 数量] 或 ["cx", 克数, {n,p,c,f,k}]：' + JSON.stringify(it));
    if (it[0] === 'cx') { const v = it[2]; if (!v || !v.n || [v.p, v.c, v.f, v.k].some(x => typeof x !== 'number')) die('cx 食材要有 n、p、c、f、k（每 100g）：' + JSON.stringify(it)) }
    else if (!K.FOOD[it[0]]) die('不认识的食材键 ' + it[0] + '（键表见 core.js FOOD；没有的写成 cx）');
  }
}
const r1 = v => Math.round(v * 10) / 10;
const st = a => ({ w: r1(a.reduce((x, y) => x + y[0], 0) / a.length), r: r1(a.reduce((x, y) => x + y[1], 0) / a.length), n: a.length, all: a });
function fmtRun(r) {
  const p = K.paceStr(r.min, r.km), mpb = K.metersPerBeat(r);
  let s = `跑步 ${r.kind}：${r.min ?? '—'} 分钟${r.km ? ' · ' + r.km + ' km · ' + p + '/km' : ''}${r.hr ? ' · 平均心率 ' + r.hr : ''}${r.hrMax ? ' · 最高 ' + r.hrMax : ''}${mpb ? ' · ' + mpb.toFixed(2) + ' 米/心跳' : ''}  (id ${r.id})`;
  const NL = '\n    ';
  if (r.reps) s += NL + r.reps.map((x, i) => `第 ${i + 1} 段 ${x.hr ?? '—'} bpm（峰 ${x.hrMax ?? '—'}）${x.km ? ' · ' + K.paceStr(x.min, x.km) + '/km' : ''}`).join(NL);
  if (r.zones) s += NL + `心率区间（分钟，按 ${r.zoneBase}）：Z1 ${r.zones[0]} · Z2 ${r.zones[1]} · Z3 ${r.zones[2]} · Z4 ${r.zones[3]} · Z5 ${r.zones[4]}`;
  if (r.note) s += NL + '备注：' + r.note; return s;
}
function fmtDay(doc, d) {
  const D = doc.days[d]; if (!D) return d + '：没有记录';
  K.setS(doc);
  const { t } = K.totals(D); const lines = [`${d}  tpl ${D.tpl} · 训练日 ${D.train ? '是' : '否'} · 体重 ${D.w ?? '—'} · 喝水 ${D.water ?? 0} ml · 肌酸 ${D.creatine ? '是' : '否'} · 维 D ${D.vitd ? '是' : '否'}`];
  for (const k of ['pre', 'bfast', 'lunch', 'dinner']) { if (k === 'pre' && !D.train) continue; const m = K.meal(D, k); lines.push(`  ${D.done[k] ? '[x]' : '[ ]'} ${m.n}：${m.d} ≈ ${Math.round(m.k)} kcal · 蛋白 ${Math.round(m.p)}g`) }
  if (D.tpl === 'A') lines.push(`  ${D.done.snack ? '[x]' : '[ ]'} Skyr 150g`);
  for (const e of D.extras) lines.push(`  + ${e.n} ≈ ${Math.round(e.k || 0)} kcal · 蛋白 ${Math.round(e.p || 0)}g  (id ${e.id})`);
  lines.push(`  合计（打勾的 + 加餐）：${Math.round(t.k)} kcal · 蛋白 ${Math.round(t.p)}g · 碳水 ${Math.round(t.c)}g · 脂肪 ${Math.round(t.f)}g`);
  const ss = doc.sessions.filter(x => x.date === d); for (const s of ss) lines.push(`  训练 ${s.day} ${s.name || ''}：${Object.keys(s.sets).join(', ')}  (id ${s.id})`);
  const rp = K.runPlan(d); if (rp) lines.push(`  跑步计划 第 ${rp.w} 周：${rp.t}`);
  for (const r of (doc.runs || []).filter(x => x.date === d)) lines.push('  ' + fmtRun(r));
  return lines.join('\n');
}
function fmtRec(r) {
  const P = r.parts || {}; const z = k => P[k] && P[k].base != null ? `（基线 ${P[k].base}，${P[k].n} 天）` : '（还没有基线）';
  const L = [`${r.date} recovery ${r.score != null ? r.score + '%（' + { green: '绿', yellow: '黄', red: '红' }[r.zone] + (r.status === 'partial' ? '，没有 HRV' : '') + '）' : (r.status === 'nodata' ? '—（这晚没有数据）' : '—（基线不足，已有 ' + (r.baseDays || 0) + ' 天，满 4 天出分）')}`];
  if (r.sleepH != null) L.push(`  睡眠 ${r.sleepH} h / 需要 ${r.need} h（${P.sleep ? P.sleep.perf : '—'}%）${r.stagesMin ? ' · 深 ' + (r.stagesMin.deep || 0) + ' · REM ' + (r.stagesMin.rem || 0) + ' 分钟' : ''}`); else L.push('  睡眠：没有数据（手表没戴 / 没开睡眠追踪）');
  L.push(`  HRV ${r.hrv ?? '—'} ms${r.hrv != null ? z('hrv') : ''} · 睡眠静息心率 ${r.rhr ?? '—'}${r.rhr != null ? z('rhr') : ''}${r.resp != null ? ' · 呼吸 ' + r.resp : ''}${r.spo2 != null ? ' · 血氧 ' + r.spo2 + '%' : ''}`);
  if (r.strainPrev) L.push(`  昨天 strain ${r.strainPrev.strain}（TRIMP ${r.strainPrev.trimp}，心率覆盖 ${r.strainPrev.coverH} h）`);
  if (r.lowData) L.push('  ' + r.lowData); for (const x of r.flags || []) L.push('  注意：' + x); if (r.advice) L.push('  今天：' + r.advice);
  return L.join('\n');
}
// 备份对比：任何一天的体重 / 喝水 / 肌酸 / 维 D / 打勾 / 加餐 / 餐内容 / 训练 比备份少，都算丢
function audit(cur, bak) {
  const a = plain(K.daySummary(cur)), b = plain(K.daySummary(bak)); const bad = [];
  for (const d in b.days) {
    const x = a.days[d], y = b.days[d];
    if (!x) { bad.push(d + ' 整天不见了'); continue }
    if (y.w != null && x.w !== y.w) bad.push(`${d} 体重 ${y.w} → ${x.w}`);
    if (y.water != null && !(x.water >= y.water)) bad.push(`${d} 喝水 ${y.water} → ${x.water}`);
    if (y.creatine && !x.creatine) bad.push(d + ' 肌酸打卡丢了'); if (y.vitd && !x.vitd) bad.push(d + ' 维 D 打卡丢了');
    for (const k of y.done.split(',').filter(Boolean)) if (!x.done.split(',').includes(k)) bad.push(`${d} ${k} 的打勾丢了`);
    const xe = x.extras.split('|'); for (const n of y.extras.split('|').filter(Boolean)) { const i = xe.indexOf(n); if (i < 0) bad.push(`${d} 加餐「${n}」丢了`); else xe.splice(i, 1) }
    for (const f of ['meals', 'bf', 'pre']) if (x[f] !== y[f]) bad.push(`${d} ${f} 内容变了`);
  }
  for (const d in b.sessions) { const x = a.sessions[d] || []; for (const s of b.sessions[d]) if (!x.includes(s)) bad.push(`${d} 训练 ${s} 丢了或变了`) }
  for (const d in b.runs || {}) { const x = (a.runs || {})[d] || []; for (const s of b.runs[d]) if (!x.includes(s)) bad.push(`${d} 跑步 ${s} 丢了或变了`) }
  return bad;
}

const [cmd, ...rest] = args;
try {
const MEALS = ['pre', 'bfast', 'lunch', 'dinner'];
switch (cmd) {
  case 'show': { const { doc } = await get(); K.normalizeDoc(doc, false); const ds = rest.length ? rest : [Object.keys(doc.days).sort().pop()]; for (const d of ds) console.log(fmtDay(doc, d)); break }
  case 'meal': {
    const [d, k, js] = rest; if (!MEALS.includes(k)) die('餐只能是 ' + MEALS.join(' / '));
    const items = parseJ(js, 'items'); checkItems(items); const undone = !!flag('undone');
    await write(`记入 ${d} ${k}`, doc => { const D = day(doc, d);
      if (k === 'pre') { D.pre = items; D.train = true } else if (k === 'bfast') { D.bf = items; doc.lastBf = K.jclone(items) } else D.meals[k].items = items;
      if (undone) delete D.done[k]; else D.done[k] = true; return fmtDay(doc, d) });
    break }
  case 'extra': {
    const [d, js] = rest; const id = flag('id'); if (!id || id === true) die('加餐要给一个稳定的 --id（例如 1210-snack1），重复跑才不会加两次');
    const o = parseJ(js, '加餐'); if (!o.n) die('加餐要有名字 n');
    let e; if (o.items) { checkItems(o.items); e = plain(K.snackEntry({ n: o.n, items: o.items, snack: 1 })) } else { if ([o.p, o.c, o.f, o.k].some(x => typeof x !== 'number')) die('没有 items 时要直接给 p、c、f、k（整份）'); e = { ...o } }
    e.id = 'agent:' + id;
    await write(`记入 ${d} 加餐 ${o.n}`, doc => { const D = day(doc, d); const i = D.extras.findIndex(x => x.id === e.id); if (i >= 0) D.extras[i] = e; else D.extras.push(e); return fmtDay(doc, d) });
    break }
  case 'rmextra': { const [d, id] = rest; await write(`删掉 ${d} 加餐 ${id}`, doc => { const D = day(doc, d); const n = D.extras.length; D.extras = D.extras.filter(x => x.id !== id && x.id !== 'agent:' + id); if (D.extras.length === n) die('这天没有 id 为 ' + id + ' 的加餐'); return fmtDay(doc, d) }); break }
  case 'set': {
    const [d, f, v] = rest; const ok = { w: 'num', water: 'num', creatine: 'bool', vitd: 'bool', train: 'bool', tpl: 'tpl', wEst: 'bool' }[f]; if (!ok) die('字段只能是 w / water / creatine / vitd / train / tpl / wEst');
    let val = v === 'null' ? null : ok === 'num' ? Number(v) : ok === 'bool' ? v === 'true' : v;
    if (ok === 'num' && val !== null && !(val >= 0)) die('数值不对：' + v); if (ok === 'tpl' && !['A', 'B'].includes(val)) die('tpl 只能是 A / B');
    if (f === 'w' && val !== null && !(val > 30 && val < 200)) die('体重 kg 不对：' + v);
    await write(`${d} ${f} = ${v}`, doc => { const D = day(doc, d); if (val === null || val === false && (f === 'creatine' || f === 'vitd' || f === 'wEst')) delete D[f]; else D[f] = val; return fmtDay(doc, d) });
    break }
  case 'done': { const [d, k, v] = rest; if (![...MEALS, 'snack'].includes(k)) die('餐只能是 ' + MEALS.join(' / ') + ' / snack'); await write(`${d} ${k} 打勾 = ${v}`, doc => { const D = day(doc, d); if (v === 'false') delete D.done[k]; else D.done[k] = true; return fmtDay(doc, d) }); break }
  case 'session': {
    const [d, dc, js] = rest; const id = flag('id'), name = flag('name'); if (!id || id === true) die('训练要给一个稳定的 --id（例如 1210-t）');
    if (!K.PLAN[dc] && dc !== 'S') die('课表日只能是 ' + Object.keys(K.PLAN).join(' / ') + ' 或 S'); const raw = parseJ(js, 'sets'); const sets = {};
    for (const ex in raw) { const v = raw[ex];
      if (Array.isArray(v)) { if (!v.length || v.some(s => !Array.isArray(s) || s.length < 2)) die(ex + ' 的组写成 [[重量, 次数], …]'); sets[ex] = st(v) }
      else if (v && v.L && v.R) { const L = st(v.L), R = st(v.R); sets[ex] = { w: L.w, r: L.r, wR: R.w, rR: R.r } }
      else die(ex + ' 写成 [[重量, 次数], …] 或 {"L":[…],"R":[…]}') }
    const rec = { id: 'agent:' + id, date: d, day: dc, src: 'agent', sets }; if (name && name !== true) rec.name = name;
    await write(`记入 ${d} 训练 ${dc}`, doc => { const i = doc.sessions.findIndex(x => x.id === rec.id); if (i >= 0) doc.sessions[i] = rec; else doc.sessions.push(rec); day(doc, d).train = true; return fmtDay(doc, d) });
    break }
  case 'run': {
    const [d, js] = rest; const id = flag('id'), file = flag('file'), kindF = flag('kind'), note = flag('note');
    if (!isDate(d)) die('日期格式要 YYYY-MM-DD：' + d); if (!id || id === true) die('跑步要给一个稳定的 --id（例如 1217-run）');
    const KINDS = ['easy', 'int', 'long', 'test', 'race']; if (kindF && !KINDS.includes(kindF)) die('--kind 只能是 ' + KINDS.join(' / '));
    const plan = K.runPlan(d); const kind = kindF || (plan && plan.kind) || 'easy';
    let o;
    if (file && file !== true) { const { doc } = await get(); const hrmax = doc.settings && doc.settings.hrmax;
      try { o = readHr(file, { reps: kind === 'int' ? (plan && plan.reps) || 4 : 0, hrmax }) } catch (e) { die('读心率文件失败：' + e.message) } }
    else { if (!js) die('给 --file 心率文件，或直接给 JSON：{"min":43,"km":7.2,"hr":158}'); o = parseJ(js, '跑步') }
    for (const f of ['min', 'km', 'hr', 'hrMax']) if (o[f] != null && !(typeof o[f] === 'number' && o[f] >= 0)) die(f + ' 要是数字：' + o[f]);
    if (o.min == null) die('至少要有时长 min（分钟）');
    const rec = { ...o, id: 'agent:' + id, date: d, kind, src: file && file !== true ? 'file' : 'agent' }; if (plan) rec.plan = plan.t; if (note && note !== true) rec.note = note;
    await write(`记入 ${d} 跑步 ${kind}`, doc => { const i = doc.runs.findIndex(x => x.id === rec.id); if (i >= 0) doc.runs[i] = rec; else doc.runs.push(rec); return fmtDay(doc, d) });
    break }
  // 手机「快捷指令」在体能训练结束后把健康里的心率 / 距离存进 iCloud Drive/Shortcuts/LBOS/*.txt；这里把没记过的都记进去
  case 'inbox': {
    const dir = rest[0] || path.join(process.env.USERPROFILE || process.env.HOME || '', 'iCloudDrive', 'iCloud~is~workflow~my~workflows', 'LBOS');
    if (!fs.existsSync(dir)) die('找不到文件夹 ' + dir + '（快捷指令还没存过文件，或 iCloud 还没同步）');
    const files = fs.readdirSync(dir).filter(f => /\.txt$/i.test(f)).sort();
    const { doc } = await get(); const hrmax = doc.settings && doc.settings.hrmax; const have = new Set((doc.runs || []).map(r => r.id));
    const recs = [];
    for (const f of files) {
      const id = 'agent:hk-' + f.replace(/\.txt$/i, '').replace(/[^\w-]+/g, '_'); if (have.has(id)) continue;
      if (/^\s*#\s*lbos-health\s+v\d+\s+recovery/i.test(fs.readFileSync(path.join(dir, f), 'utf8').slice(0, 200))) continue; // 早上的 recovery 导出归 recovery 命令
      let o; try { o = readHr(path.join(dir, f), {}) } catch (e) { console.log('跳过 ' + f + '：' + e.message); continue }
      if (o.min < 5) { console.log('跳过 ' + f + '：只有 ' + o.min + ' 分钟，不像跑步'); continue }
      const d = new Date(o.start).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
      const plan = K.runPlan(d); const kind = (plan && plan.kind) || 'easy';
      o = readHr(path.join(dir, f), { reps: kind === 'int' ? (plan && plan.reps) || 4 : 0, hrmax });
      const rec = { ...o, id, date: d, kind, src: 'health' }; if (plan) rec.plan = plan.t; recs.push(rec);
      console.log(`${f} → ${d} ${kind} ${o.min} 分钟${o.km ? ' ' + o.km + ' km' : ''} 平均 ${o.hr}${o.gapS ? ' · 心率断了 ' + o.gapS + ' 秒' : ''}${o.spikes ? ' · 乱跳 ' + o.spikes + ' 次' : ''}`);
    }
    if (!recs.length) { console.log('没有新的跑步（' + files.length + ' 个文件都记过了）'); break }
    if (flag('dry')) { console.log('--dry：没写'); break }
    await write(`从快捷指令收 ${recs.length} 次跑步`, doc => { for (const rec of recs) { const i = doc.runs.findIndex(x => x.id === rec.id); if (i >= 0) doc.runs[i] = rec; else doc.runs.push(rec) } return recs.map(r => fmtDay(doc, r.date)).join('\n') });
    break }
  // 早上醒来手机自动导出的一晚数据（lbos-health v3 recovery）→ 打分 → data.json 的 recovery[日期]；同一天有好几份就用最晚那份
  case 'recovery': {
    const HOME = process.env.USERPROFILE || process.env.HOME || '';
    const dir = (rest[0] && !rest[0].startsWith('--') ? rest[0] : null) || path.join(HOME, 'iCloudDrive', 'iCloud~is~workflow~my~workflows', 'LBOS', 'recovery');
    const vaultF = flag('vault'); const vault = vaultF && vaultF !== true ? vaultF : path.join(HOME, 'iCloudDrive', 'iCloud~md~obsidian', 'YW_ICloud_知识库', '00 人生OS', 'TRACKING', '天复盘');
    if (!fs.existsSync(dir)) { console.log('还没有 recovery 导出（找不到 ' + dir + '）'); break }
    const files = fs.readdirSync(dir).filter(f => /\.txt$/i.test(f)).sort();
    const { doc } = await get(); const hrmax = (doc.settings && doc.settings.hrmax) || 190; const R = { ...(doc.recovery || {}) };
    const REDO = !!flag('redo'); if (REDO) for (const d in R) if (R[d] && R[d].src && fs.existsSync(path.join(dir, R[d].src.replace(/ \d{4}-\d{2}-\d{2}$/, '')))) delete R[d]; // --redo：算法改了，按原文件全部重算
    const todo = [];
    for (const f of files) {
      let ex; try { ex = parseExport(fs.readFileSync(path.join(dir, f), 'utf8')) } catch (e) { console.log('跳过 ' + f + '：' + e.message); continue }
      // 回填（文件名带 backfill / 回填）：一份文件里有很多晚，每个有睡眠或夜里心率的日子都算；只填还没有记录的天，不盖掉每天早上的
      if (/backfill|回填/i.test(f)) { const ds = [...new Set([...ex.sleep.filter(x => x[2] !== 'inbed' && x[2] !== 'awake').map(x => localDate(x[1])), ...ex.hr.filter(([ms]) => { const h = +new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' }); return h >= 1 && h < 5 }).map(x => localDate(x[0]))])].sort();
        for (const d of ds) if (!R[d] || /backfill|回填/i.test(R[d].src || '') && R[d].src < f + ' ' + d) todo.push([d, f + ' ' + d, ex]); continue }
      const m = f.match(/(\d{4}-\d{2}-\d{2})/); const last = Math.max(0, ...ex.hr.map(x => x[0]), ...ex.sleep.map(x => x[1]));
      const d = m ? m[1] : last ? localDate(last) : null; if (!d) { console.log('跳过 ' + f + '：认不出日期'); continue }
      if (R[d] && R[d].src && !/backfill|回填/i.test(R[d].src) && R[d].src >= f) continue; // 记过这份或更晚的（回填算出来的会被当天早上的导出盖掉）
      todo.push([d, f, ex]);
    }
    // 回填补进了更早的天：之前因为「基线不足」没出分的天，用它自己的文件重算一次
    if (todo.length) { const lo = todo.reduce((m, x) => x[0] < m ? x[0] : m, '9999');
      for (const d in R) { const x = R[d]; if (!x || x.score != null || d <= lo || todo.some(t => t[0] === d) || !x.src || /backfill|回填/i.test(x.src)) continue;
        const fp = path.join(dir, x.src); if (fs.existsSync(fp)) { try { todo.push([d, x.src, parseExport(fs.readFileSync(fp, 'utf8'))]) } catch {} } } }
    if (!todo.length) { console.log('没有新的 recovery 导出（' + files.length + ' 个文件都算过了）'); break }
    todo.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1);
    const recs = {};
    for (const [d, f, ex] of todo) { if (/backfill|回填/i.test(f) && R[d] && R[d].src && !/backfill|回填/i.test(R[d].src)) continue; const hist = Object.values(R).filter(x => x && x.date && x.date < d); const rec = buildDay(ex, d, hist, { hrmax, src: f }); R[d] = rec; recs[d] = rec;
      for (const w of ex.warn) console.log('  注意 ' + f + '：' + w); }
    for (const d in recs) console.log(fmtRec(recs[d]));
    if (DRY) { console.log('--dry：没写'); break }
    await write(`recovery ${Object.keys(recs).join(', ')}`, doc => { doc.recovery = doc.recovery || {}; for (const d in recs) doc.recovery[d] = recs[d]; return '' });
    // 睡眠小时写进天复盘 frontmatter（只填空的，不覆盖他手写的）
    for (const d in recs) { const h = recs[d].sleepH; if (h == null) continue; const f = path.join(vault, d + '.md'); if (!fs.existsSync(f)) { console.log('天复盘 ' + d + ' 还没建，睡眠h 没写'); continue }
      const t = fs.readFileSync(f, 'utf8'); const fm = t.match(/^---\r?\n([\s\S]*?)\r?\n---/); if (!fm) continue;
      const line = fm[1].match(/^睡眠h:[ \t]*(.*)$/m);
      if (line && line[1].trim() && line[1].trim() !== 'null') { console.log(`天复盘 ${d} 已经有 睡眠h ${line[1].trim()}，不动`); continue }
      const nf = line ? fm[1].replace(/^睡眠h:[ \t]*.*$/m, '睡眠h: ' + h) : fm[1] + '\n睡眠h: ' + h;
      fs.writeFileSync(f, t.replace(fm[1], nf)); console.log(`天复盘 ${d}：睡眠h = ${h}`) }
    break }
  // 改一次已记的跑步的几个字段（不重读文件、不丢心率分析）：跑步机读数修正手表估的距离、加备注 / 估算；原来的 km 存进 kmWatch
  case 'runfix': {
    const [d, rid, js] = rest; if (!isDate(d)) die('日期格式要 YYYY-MM-DD：' + d); if (!rid) die('要给跑步的 id');
    const o = parseJ(js, '跑步修正'); const id = rid.startsWith('agent:') ? rid : 'agent:' + rid;
    for (const f of ['min', 'km', 'hr', 'hrMax']) if (o[f] != null && !(typeof o[f] === 'number' && o[f] >= 0)) die(f + ' 要是数字：' + o[f]);
    await write(`修正 ${d} 跑步 ${id}`, doc => { const r = doc.runs.find(x => x.id === id && x.date === d); if (!r) die('找不到这次跑步：' + d + ' ' + id);
      if (o.km != null && r.km != null && r.kmWatch == null && r.km !== o.km) r.kmWatch = r.km; Object.assign(r, o); return fmtDay(doc, d) });
    break }
  case 'rmrun': { const [d, id] = rest; await write(`删掉 ${d} 跑步 ${id}`, doc => { const n = doc.runs.length; doc.runs = doc.runs.filter(x => !(x.date === d && (x.id === id || x.id === 'agent:' + id))); if (doc.runs.length === n) die('这天没有 id 为 ' + id + ' 的跑步'); return fmtDay(doc, d) }); break }
  // 换动作 id（课表改名后把旧记录挪过去，进度接着算）：renex DATE 旧id 新id
  case 'renex': { const [d, a, b] = rest; if (!d || !a || !b) die('用法：renex DATE 旧id 新id');
    await write(`${d} 训练 ${a} → ${b}`, doc => { let n = 0; for (const s of doc.sessions) if (s.date === d && s.sets[a]) { if (s.sets[b]) die(d + ' 已经有 ' + b); s.sets[b] = s.sets[a]; delete s.sets[a]; n++ }
      if (!n) die(d + ' 没有 ' + a); return fmtDay(doc, d) }); break }
  case 'hrmax': { const v = Number(rest[0]); if (!(v > 120 && v < 230)) die('最大心率不对：' + rest[0]); await write(`最大心率 = ${v}`, doc => { doc.settings.hrmax = v; return '最大心率 ' + v }); break }
  // 健身日：traindays 2,4,5,6,0（0 = 周日）。今天及以后已建的天，没记训练的按新设置改「训练日」
  case 'traindays': { const v = String(rest[0] || '').split(',').map(Number); if (!v.length || v.some(x => !(x >= 0 && x <= 6))) die('用法：traindays 2,4,5,6,0（0 = 周日）');
    await write(`健身日 = ${v.join(',')}`, doc => { doc.settings.trainDays = v; const t = K.TODAY ? K.TODAY() : new Date().toISOString().slice(0, 10); let n = 0;
      for (const d of Object.keys(doc.days)) if (d >= t && !doc.sessions.some(x => x.date === d)) { const w = new Date(d + 'T12:00:00Z').getUTCDay(); const tr = v.includes(w); if (doc.days[d].train !== tr) { doc.days[d].train = tr; n++ } }
      return '健身日 ' + v.join(',') + '；改了 ' + n + ' 天' }); break }
  case 'backup': { const dir = rest[0] || path.join(here, '..', 'backups'); fs.mkdirSync(dir, { recursive: true }); const { doc, sha } = await get();
    const f = path.join(dir, 'data_cloud_' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 13) + '.json'); fs.writeFileSync(f, JSON.stringify(doc, null, 1)); console.log('已存 ' + f + '（sha ' + sha + '，' + Object.keys(doc.days).length + ' 天）'); break }
  case 'audit': { const bak = JSON.parse(fs.readFileSync(rest[0], 'utf8')); K.normalizeDoc(bak, false); const { doc } = await get(); K.normalizeDoc(doc, false);
    const bad = audit(doc, bak); if (bad.length) { console.log('比备份少了（「内容变了」可能是他自己后来改的，逐条看）：\n' + bad.join('\n')); process.exitCode = 1; break } console.log(`和备份逐天对比：${Object.keys(bak.days).length} 天、${bak.sessions.length} 次训练，一样都没少`); break }
  default: console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}
} catch (e) { if (e.exitCode) process.exitCode = e.exitCode; else throw e }
