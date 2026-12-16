// 合并引擎单元测试（node，不开浏览器）：node tests/unit.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({ console });
vm.runInContext(fs.readFileSync(new URL('../core.js', import.meta.url), 'utf8') +
  ';var S={};this.K={pruneDefaultDays,merge3,normalizeDoc,validateDoc,patchInPlace,deq,defaultDay,hasRealData,jclone,snackEntry,stripLocal};this.PLAN=PLAN;this.ALT=ALT;this.UNI=UNI;this.R={runPlan,RUN_WEEKS,metersPerBeat,paceStr,daySummary}', ctx);
const K = ctx.K, P = x => JSON.parse(JSON.stringify(x));
const out = [];
const ok = (n, c, info) => out.push((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ← ' + JSON.stringify(info)));
const doc = days => K.normalizeDoc({ v: 1, days: P(days), sessions: [], custom: [], settings: { prot: 165, kcal: 2500, fat: 65, trainDays: [1, 2, 4, 5] } }, false);
const m = (b, l, r, p = 'l') => P(K.merge3(P(b), P(l), P(r), p));

// 1. 只有一边改 → 用改的那边；两边改不同字段 → 都留下
const B = doc({ '2026-12-01': { w: 70, water: 1000, done: { lunch: true } } });
let L = P(B), R = P(B); L.days['2026-12-01'].water = 1500; R.days['2026-12-01'].w = 70.4;
let M = m(B, L, R);
ok('两边改不同字段，都留下', M.days['2026-12-01'].water === 1500 && M.days['2026-12-01'].w === 70.4, M.days['2026-12-01']);

// 2. 删除不复活：本机取消打勾 / 删体重 / 减喝水，云端没动
L = P(B); R = P(B); delete L.days['2026-12-01'].done.lunch; delete L.days['2026-12-01'].w; L.days['2026-12-01'].water = 500;
M = m(B, L, R);
ok('取消打勾不复活', !M.days['2026-12-01'].done.lunch, M.days['2026-12-01'].done);
ok('删掉的体重不复活', M.days['2026-12-01'].w === undefined, M.days['2026-12-01'].w);
ok('减少的喝水留着', M.days['2026-12-01'].water === 500, M.days['2026-12-01'].water);
// 反过来：云端删了，本机没动
M = m(B, R, L);
ok('云端那边的删除也传过来', !M.days['2026-12-01'].done.lunch && M.days['2026-12-01'].w === undefined, M.days['2026-12-01']);

// 3. 加餐按 id 合并：两边各加一条 → 两条；一边删一条 → 删掉
const B2 = doc({ '2026-12-02': { extras: [{ id: 'x1', n: '香蕉', k: 105 }, { id: 'x2', n: '苹果', k: 95 }] } });
L = P(B2); R = P(B2);
L.days['2026-12-02'].extras.push({ id: 'xL', n: '杏仁', k: 175 });
R.days['2026-12-02'].extras.push({ id: 'xR', n: 'Skyr 碗', k: 400 });
L.days['2026-12-02'].extras = L.days['2026-12-02'].extras.filter(x => x.id !== 'x1');
M = m(B2, L, R);
const ns = M.days['2026-12-02'].extras.map(x => x.n);
ok('两台设备各加一条加餐，都在', ns.includes('杏仁') && ns.includes('Skyr 碗'), ns);
ok('删掉的加餐不复活', !ns.includes('香蕉') && ns.includes('苹果') && ns.length === 3, ns);

// 4. 同一字段两边都改 → prefer 那边赢（平时本机）
L = P(B); R = P(B); L.days['2026-12-01'].water = 2000; R.days['2026-12-01'].water = 2500;
ok('同一字段冲突：本机赢', m(B, L, R, 'l').days['2026-12-01'].water === 2000);
ok('同一字段冲突：prefer=r 云端赢', m(B, L, R, 'r').days['2026-12-01'].water === 2500);

// 5. 本机只是「看过」生成的默认天，不会盖掉云端（agent）写的那天
const D0 = K.defaultDay('2026-12-10', { trainDays: [1, 2, 4, 5] });
L = doc({}); L.days['2026-12-10'] = P(D0);
R = doc({ '2026-12-10': { ...P(D0), meals: { lunch: { src: 'cb' }, dinner: { src: 'pm5', items: [['pm5', 200]] } }, done: { dinner: true } } });
M = m(doc({}), L, R);
ok('默认天不盖掉云端写的晚餐', M.days['2026-12-10'].meals.dinner.src === 'pm5' && M.days['2026-12-10'].done.dinner && M.days['2026-12-10'].meals.dinner.items, M.days['2026-12-10']);
// 云端没有这天、本机只是默认 → 合并结果里不出现（不推噪音）
M = P(K.pruneDefaultDays(K.merge3(doc({}), P(L), doc({}), 'l')));
ok('只看过的默认天不推上去', !M.days['2026-12-10'], Object.keys(M.days));

// 6. 没有基线（第一次 / 被清过）：两边并集，什么都不丢
L = doc({ '2026-12-03': { water: 750 } }); R = doc({ '2026-12-04': { w: 71 }, '2026-12-03': { w: 70.8 } });
M = m({}, L, R, 'r');
ok('没有基线：并集', M.days['2026-12-03'].water === 750 && M.days['2026-12-03'].w === 70.8 && M.days['2026-12-04'].w === 71, M.days);

// 7. 旧数据（没有 id）两台设备算出同样的 id → 不会重复
const a = doc({ '2026-12-05': { extras: [{ n: '香蕉', k: 105 }, { n: '香蕉', k: 105 }] } });
const b = doc({ '2026-12-05': { extras: [{ n: '香蕉', k: 105 }, { n: '香蕉', k: 105 }] } });
ok('同内容旧加餐得到同样的 id', P(a.days['2026-12-05'].extras.map(x => x.id)).join() === P(b.days['2026-12-05'].extras.map(x => x.id)).join());
ok('同一天两根香蕉是两条', new Set(P(a.days['2026-12-05'].extras.map(x => x.id))).size === 2);
M = m({}, a, b, 'r');
ok('无基线合并旧加餐不重复', M.days['2026-12-05'].extras.length === 2, M.days['2026-12-05'].extras.length);
// 新加的（fresh=true）给随机 id，两台设备各加一根香蕉 → 两条
const c1 = doc({}), c2 = doc({}); c1.days['2026-12-06'] = { extras: [{ n: '香蕉', k: 105 }] }; c2.days['2026-12-06'] = { extras: [{ n: '香蕉', k: 105 }] };
K.normalizeDoc(c1, true); K.normalizeDoc(c2, true);
M = m(doc({}), c1, c2);
ok('两台设备各加一根香蕉 = 两根', M.days['2026-12-06'].extras.length === 2, M.days['2026-12-06'].extras);

// 8. 训练按 id 合并，删除不复活，按日期排序
const B3 = doc({}); B3.sessions = [{ id: 's1', date: '2026-12-01', day: 'D1', sets: { d1a: { w: 30, r: 8 } } }];
L = P(B3); R = P(B3); L.sessions.push({ id: 's3', date: '2026-12-03', day: 'D3', sets: {} }); R.sessions.push({ id: 's2', date: '2026-12-02', day: 'D2', sets: {} });
M = m(B3, L, R);
ok('两边各加一次训练，按日期排', M.sessions.map(x => x.id).join() === 's1,s2,s3', M.sessions.map(x => x.id));
L = P(B3); L.sessions = []; M = m(B3, L, P(B3));
ok('删掉的训练不复活', M.sessions.length === 0, M.sessions);
L = P(B3); R = P(B3); L.sessions[0].sets.d1a.w = 32.5; R.sessions[0].sets.d1b = { w: 50, r: 10 };
M = m(B3, L, R);
ok('同一次训练两边改不同动作，都留下', M.sessions[0].sets.d1a.w === 32.5 && M.sessions[0].sets.d1b.w === 50, M.sessions[0].sets);

// 9. 本机专用字段不参与合并
L = P(B); L.born = 'X'; L.updatedAt = '2099'; L._lid = 'L1'; R = P(B); R.born = 'Y'; R.updatedAt = '2000';
M = m(B, L, R);
ok('born / updatedAt / _lid 不进合并结果', M.born === undefined && M.updatedAt === undefined && M._lid === undefined, M);

// 10. 校验：坏文件拒绝
ok('{} 不合法', !!K.validateDoc({}));
ok('days 是数组不合法', !!K.validateDoc({ days: [] }));
ok('日期 key 不对不合法', !!K.validateDoc({ days: { 'abc': {} } }));
ok('训练没日期不合法', !!K.validateDoc({ days: {}, sessions: [{ sets: {} }] }));
ok('正常文件合法', K.validateDoc(B) === '', K.validateDoc(B));

// 11. patchInPlace 保留对象身份（界面拿着的引用不失效）
const T = doc({ '2026-12-01': { water: 100, extras: [{ id: 'e1', n: 'a' }] } });
const Dref = T.days['2026-12-01'], Eref = Dref.extras[0], Xref = Dref.extras;
const Src = P(T); Src.days['2026-12-01'].water = 900; Src.days['2026-12-01'].extras[0].n = 'b'; Src.days['2026-12-02'] = { w: 70 };
K.patchInPlace(T, Src, ['born']);
ok('patch 后数值更新', T.days['2026-12-01'].water === 900 && T.days['2026-12-02'].w === 70);
ok('patch 后同一个天对象、同一个加餐对象', T.days['2026-12-01'] === Dref && Dref.extras === Xref && Dref.extras[0] === Eref && Eref.n === 'b');

// 12. 合并是幂等的、对称的（没有冲突时）
L = P(B); R = P(B); L.days['2026-12-01'].water = 1800; R.days['2026-12-09'] = { w: 73 }; K.normalizeDoc(R, false);
const M1 = m(B, L, R), M2 = m(B, R, L);
ok('无冲突时合并对称', K.deq(M1, M2), [M1, M2]);
ok('合并结果再合并不变', K.deq(m(B, M1, M1), M1));

// 13. STRONG_MAP 体检（2026-12-13 加：d1e 删掉后 index.html 里的映射没跟着改，成了死映射；
//     'Lying Leg Curl (Machine)' 还写了两遍，后一条静默盖掉前一条。两种都查。）
{
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const body = html.slice(html.indexOf('const STRONG_MAP={') + 'const STRONG_MAP={'.length);
  const src = body.slice(0, body.indexOf('\n};'));
  const pairs = [...src.matchAll(/'([^']+)'\s*:\s*'([A-Za-z0-9_]+)'/g)].map(m => [m[1], m[2]]);
  ok('STRONG_MAP 解析出条目', pairs.length > 30, pairs.length);

  // 所有合法动作 id = PLAN 里的 + ALT 里的替代动作
  const ids = new Set();
  for (const d of Object.values(ctx.PLAN)) for (const e of d.ex) ids.add(e[0]);
  for (const [base, alts] of Object.entries(ctx.ALT)) { ids.add(base); for (const a of alts) ids.add(a[0]) }

  const dead = pairs.filter(([, id]) => !ids.has(id));
  ok('STRONG_MAP 没有指向不存在动作的死映射', dead.length === 0, dead);

  const seen = new Map(), dup = [];
  for (const [k, v] of pairs) { if (seen.has(k) && seen.get(k) !== v) dup.push([k, seen.get(k), v]); seen.set(k, v) }
  ok('STRONG_MAP 没有同名不同值的重复键', dup.length === 0, dup);

  // UNI 里的 id 必须真的存在，否则单侧计数会悄悄失效
  const ghostUni = [...ctx.UNI].filter(id => !ids.has(id));
  ok('UNI 里没有不存在的动作 id', ghostUni.length === 0, ghostUni);
}

// 14. 跑步计划和数据（2026-12-13 加）
{
  const R = ctx.R;
  ok('计划 21 周、每周三跑', R.RUN_WEEKS.length === 21 && R.RUN_WEEKS.every(w => w.length === 3), R.RUN_WEEKS.length);
  const p1 = R.runPlan('2026-12-16');
  ok('第 1 周周三是 4×4 间歇', p1 && p1.w === 1 && p1.kind === 'int' && p1.reps === 4, p1);
  ok('周二、周四、周五、周六没有跑', ['2026-12-15', '2026-12-17', '2026-12-18', '2026-12-19'].every(d => R.runPlan(d) === null));
  ok('开始前没有计划', R.runPlan('2026-12-13') === null);
  ok('第 1 周周一是轻松跑', R.runPlan('2026-12-14') && R.runPlan('2026-12-14').kind === 'easy');
  ok('第 1 周周日是长跑', R.runPlan('2026-12-20').kind === 'long');
  ok('减量周周三是 3×4', R.runPlan('2027-01-06').reps === 3, R.runPlan('2027-01-06'));
  // 英国 3 月底换夏令时，日期计算不能差一天
  ok('夏令时之后周次还对（第 16 周周三）', R.runPlan('2027-03-31').w === 16 && R.runPlan('2027-03-31').kind === 'int', R.runPlan('2027-03-31'));
  ok('测试周周三是轻松跑、周日是测试', R.runPlan('2027-03-17').kind === 'easy' && R.runPlan('2027-03-21').kind === 'test');
  ok('比赛日', R.runPlan('2027-05-09').kind === 'race' && R.runPlan('2027-05-09').w === 21, R.runPlan('2027-05-09'));
  ok('比赛之后没有计划', R.runPlan('2027-05-11') === null);
  ok('原周四（现周三）的稳跑都挪到了周日', R.RUN_WEEKS.every(w => !/稳跑|目标配速/.test(w[1])));
  ok('配速格式', R.paceStr(43, 7.2) === '5:58' && R.paceStr(30, 6) === '5:00', [R.paceStr(43, 7.2), R.paceStr(30, 6)]);
  ok('米/心跳', Math.abs(R.metersPerBeat({ km: 6, hr: 140, min: 40 }) - 6000 / 5600) < 1e-9);

  const D0 = doc({});
  ok('新文档有 runs 数组', Array.isArray(D0.runs) && D0.runs.length === 0, D0.runs);
  ok('runs 不是数组 → 不合法', K.validateDoc({ days: {}, runs: {} }) !== '');
  ok('跑步没日期 → 不合法', K.validateDoc({ days: {}, runs: [{ min: 30 }] }) !== '');
  const Br = doc({}); Br.runs = [{ id: 'r1', date: '2026-12-15', kind: 'easy', min: 25 }];
  let Lr = P(Br), Rr = P(Br);
  Lr.runs.push({ id: 'r2', date: '2026-12-17', kind: 'int', min: 43 });
  Rr.runs.push({ id: 'r3', date: '2026-12-20', kind: 'long', min: 35 });
  let Mr = m(Br, Lr, Rr);
  ok('两边各记一次跑步 → 都留下且按日期排', Mr.runs.map(x => x.id).join() === 'r1,r2,r3', Mr.runs);
  Lr = P(Br); Lr.runs = []; Rr = P(Br);
  ok('本机删掉的跑步不复活', m(Br, Lr, Rr).runs.length === 0);
  ok('有跑步就算有真数据', K.hasRealData({ days: {}, runs: [{ date: '2026-12-15' }] }));
  ok('备份摘要包含跑步', JSON.stringify(R.daySummary(Mr).runs['2026-12-17']) === JSON.stringify(['int:43::']), R.daySummary(Mr).runs);
}

const fails = out.filter(x => x.startsWith('FAIL'));
console.log(out.join('\n') + `\n\n${out.length - fails.length}/${out.length} PASS`);
process.exit(fails.length ? 1 : 0);
