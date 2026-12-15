#!/usr/bin/env node
// 早上的 recovery 打分（借 WHOOP 的做法，权重是我们的推断，不是 WHOOP 官方；说明见 docs/recovery.md）。
// 输入：手机快捷指令「LBOS Recovery」导出的 lbos-health v3 文本（按列，见 parseExport），也认 v2 跑步导出（只有心率）。
//
//   node tools/recovery.mjs <文件>                  打印这份导出算出来的当天指标 + 昨天的 strain（没有基线，只看原始值）
//   node tools/recovery.mjs <文件> --hist data.json 用 data.json 里的 recovery 历史当基线，打出分数
//
// 纯函数都 export 出去，lb.mjs recovery 和 tests 共用。
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TZ = 'Europe/London';
const MIN = 60e3, HOUR = 3600e3;
const num = v => { const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null };
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
const r2 = v => v == null ? null : Math.round(v * 100) / 100;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sd = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) };
const clip = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const localDate = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
// 某个本地日期某个本地钟点对应的 ms（London 只有 0 / +1 两种偏移，试两次就对）
export function localMs(date, hh = 0, mm = 0) {
  for (const off of [0, 1]) { const ms = Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`) - off * HOUR;
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    const g = t => p.find(x => x.type === t).value; if (`${g('year')}-${g('month')}-${g('day')}` === date && +g('hour') === hh) return ms }
  return Date.parse(`${date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`);
}
export const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 86400e3).toISOString().slice(0, 10);

// ---------- 解析 ----------
// v3 按列：一节一个 #标题，下面一行一个值；同一种数据的「时间列」和「值列」行数必须一样。
//   #hrt / #hrv   心率 时间 / 值（沿用 v2 的名字：hrv 在这里是心率值，不是 HRV）
//   #vt  / #vv    HRV（Apple 的 SDNN，毫秒）
//   #rt  / #rv    静息心率（Apple 每天算一次）
//   #st / #se / #sv   睡眠分析 开始 / 结束 / 阶段（Core 核心、Deep 深度、REM、Awake 清醒、In Bed 在床上、Asleep 睡眠）
//   #bt  / #bv    呼吸频率（次/分）
//   #tt  / #tv    睡眠手腕温度（°C）
//   #ot  / #ov    血氧（0.97 或 97）
//   #ds #de #dv [#du]  距离（v2 的，打分不用）
const PAIRS = { hr: ['hrt', 'hrv'], hrv: ['vt', 'vv'], rhr: ['rt', 'rv'], resp: ['bt', 'bv'], temp: ['tt', 'tv'], spo2: ['ot', 'ov'] };
export function parseExport(txt) {
  const col = {}; let cur = null, ver = null, kind = null;
  for (const raw of String(txt).split(/\r?\n/)) {
    const l = raw.trim(); if (!l) continue;
    const v = l.match(/^#\s*lbos-health\s+v(\d+)\s*(\w+)?/i); if (v) { ver = +v[1]; kind = (v[2] || '').toLowerCase() || null; cur = null; continue }
    const h = l.match(/^#\s*([a-z]{2,3})\s*$/i);
    if (h) { cur = h[1].toLowerCase(); col[cur] = col[cur] || []; continue }
    if (l.startsWith('#')) { cur = null; continue }
    if (cur) col[cur].push(l);
  }
  if (!ver) throw new Error('不是 lbos-health 导出（第一行应是 # lbos-health v3 recovery）');
  const out = { ver, kind, warn: [] };
  for (const [k, [tc, vc]] of Object.entries(PAIRS)) {
    const t = col[tc] || [], v = col[vc] || [];
    if (t.length !== v.length) { out.warn.push(`${k}：时间 ${t.length} 条、值 ${v.length} 条，对不上，丢掉这一项`); out[k] = []; continue }
    out[k] = t.map((x, i) => [Date.parse(x), num(v[i])]).filter(([ms, y]) => Number.isFinite(ms) && y != null).sort((a, b) => a[0] - b[0]);
  }
  out.spo2 = out.spo2.map(([ms, y]) => [ms, y <= 1 ? y * 100 : y]);
  out.hr = out.hr.filter(([, y]) => y >= 25 && y <= 230);
  out.hrv = out.hrv.filter(([, y]) => y > 0 && y < 400);
  const st = col.st || [], se = col.se || [], sv = col.sv || [];
  if (st.length !== se.length || st.length !== sv.length) { out.warn.push(`睡眠：开始 ${st.length} / 结束 ${se.length} / 阶段 ${sv.length} 条，对不上，丢掉睡眠`); out.sleep = [] }
  else out.sleep = st.map((x, i) => [Date.parse(x), Date.parse(se[i]), stage(sv[i])]).filter(([a, b, s]) => Number.isFinite(a) && Number.isFinite(b) && b > a && s).sort((a, b) => a[0] - b[0]);
  return out;
}
// 快捷指令给的睡眠阶段是文字，跟手机语言走；也可能是 HealthKit 的数字代码
export function stage(v) {
  const s = String(v).trim().toLowerCase();
  if (/^\d$/.test(s)) return ['inbed', 'asleep', 'awake', 'core', 'deep', 'rem'][+s] || null;
  if (/rem|快速|眼动/.test(s)) return 'rem';
  if (/deep|深/.test(s)) return 'deep';
  if (/core|核心|浅/.test(s)) return 'core';
  if (/awake|清醒|醒/.test(s)) return 'awake';
  if (/in ?bed|在床|卧床/.test(s)) return 'inbed';
  if (/asleep|sleep|睡/.test(s)) return 'asleep';
  return null;
}

// ---------- 一晚的指标 ----------
const ASLEEP = new Set(['asleep', 'core', 'deep', 'rem']);
function union(iv) { const a = iv.slice().sort((x, y) => x[0] - y[0]), out = [];
  for (const [s, e] of a) { const l = out[out.length - 1]; if (l && s <= l[1]) l[1] = Math.max(l[1], e); else out.push([s, e]) } return out }
const total = iv => union(iv).reduce((s, [a, b]) => s + b - a, 0);
// 主睡眠：醒来那天的前一晚 18:00 到当天 14:00 之间，睡着的片段按「隔 90 分钟以上算两段」分组，取最长的一组
export function mainSleep(sleep, date) {
  const lo = localMs(addDays(date, -1), 18), hi = localMs(date, 14);
  const segs = sleep.filter(([a, b, s]) => ASLEEP.has(s) && b > lo && a < hi).map(([a, b, s]) => [Math.max(a, lo), Math.min(b, hi), s]);
  if (!segs.length) return null;
  const groups = [[segs[0]]]; let end = segs[0][1];
  for (const x of segs.slice(1)) { if (x[0] - end > 90 * MIN) groups.push([x]); else groups[groups.length - 1].push(x); end = Math.max(end, x[1]) }
  const g = groups.reduce((a, b) => total(b) > total(a) ? b : a);
  const start = Math.min(...g.map(x => x[0])), stop = Math.max(...g.map(x => x[1]));
  const st = {}; for (const k of ['core', 'deep', 'rem', 'asleep']) { const t = total(g.filter(x => x[2] === k)); if (t) st[k] = Math.round(t / MIN) }
  const awake = total(sleep.filter(([a, b, s]) => s === 'awake' && a < stop && b > start).map(([a, b]) => [Math.max(a, start), Math.min(b, stop)]));
  return { start, end: stop, asleepMs: total(g), stagesMin: st, awakeMin: Math.round(awake / MIN) };
}
// 睡着时的静息心率：窗口里滑 30 分钟，至少 3 个点，取平均最低的一段（WHOOP 也是用睡眠里的心率）；点太少就取 10% 分位
export function sleepingRhr(hr, a, b) {
  const pts = hr.filter(([ms]) => ms >= a && ms <= b); if (pts.length < 5) return null;
  let best = null;
  for (let i = 0; i < pts.length; i++) { const w = []; for (let j = i; j < pts.length && pts[j][0] - pts[i][0] <= 30 * MIN; j++) w.push(pts[j][1]);
    if (w.length >= 3) { const m = mean(w); if (best == null || m < best) best = m } }
  if (best == null) { const s = pts.map(p => p[1]).sort((x, y) => x - y); best = s[Math.floor(s.length * 0.1)] }
  return r1(best);
}
// date = 醒来那天（本地日期）。返回这一晚的原始指标（不打分）
export function nightMetrics(ex, date) {
  const sl = mainSleep(ex.sleep || [], date);
  const out = { date };
  let a, b;
  if (sl) { a = sl.start; b = sl.end; out.sleepH = r2(sl.asleepMs / HOUR); out.bed = new Date(a).toISOString(); out.wake = new Date(b).toISOString(); out.stagesMin = sl.stagesMin; out.awakeMin = sl.awakeMin }
  else { a = localMs(date, 0); b = localMs(date, 5, 30); out.sleepGuess = true } // 没有睡眠数据：拿 00:00–05:30 当作睡着的时间，只用来算静息心率
  const win = ([ms]) => ms >= a - 15 * MIN && ms <= b + 15 * MIN;
  const hrv = (ex.hrv || []).filter(win).map(x => x[1]);
  if (hrv.length) { out.hrv = r1(Math.exp(mean(hrv.map(Math.log)))); out.hrvN = hrv.length }
  const rhr = sleepingRhr(ex.hr || [], a, b); if (rhr != null) out.rhr = rhr;
  const ap = (ex.rhr || []).filter(([ms]) => localDate(ms) === date || localDate(ms) === addDays(date, -1)).pop(); if (ap) out.rhrApple = ap[1];
  const resp = (ex.resp || []).filter(win).map(x => x[1]); if (resp.length) out.resp = r1(mean(resp));
  const tw = (ex.temp || []).filter(([ms]) => ms >= a - 2 * HOUR && ms <= b + 6 * HOUR).pop(); if (tw) out.temp = r2(tw[1]);
  const o2 = (ex.spo2 || []).filter(win).map(x => x[1]); if (o2.length) out.spo2 = r1(mean(o2));
  out.hrN = (ex.hr || []).filter(win).length;
  return out;
}

// ---------- strain（一天的心血管负荷，0–21，对数刻度）----------
// 心率储备比例 f = (心率 − 静息) / (最大 − 静息)；区间权重 50–60% → 1 … ≥90% → 5（Edwards TRIMP 的权重，套在心率储备上）
// 每个点代表到下一个点的时间，最多算 10 分钟（白天心率几分钟才一条）。TRIMP 分钟 → strain = 21 × ln(1+T) / ln(1+7200)
// 7200 = 全天 24 小时都在最大心率（权重 5 × 1440 分钟）：WHOOP 说 21 就是这个极限。刻度形状是我们的推断。
export function strain(hr, date, { rhr = 60, hrmax = 190 } = {}) {
  const a = localMs(date, 0), b = localMs(addDays(date, 1), 0);
  const pts = hr.filter(([ms]) => ms >= a && ms < b); if (pts.length < 10) return null;
  let T = 0, cov = 0;
  for (let i = 0; i < pts.length; i++) {
    const dt = Math.min((i + 1 < pts.length ? pts[i + 1][0] : b) - pts[i][0], 10 * MIN); cov += dt;
    const f = (pts[i][1] - rhr) / ((hrmax - rhr) || 1); const w = f >= .9 ? 5 : f >= .8 ? 4 : f >= .7 ? 3 : f >= .6 ? 2 : f >= .5 ? 1 : 0;
    T += w * dt / MIN;
  }
  return { date, strain: r1(21 * Math.log(1 + T) / Math.log(1 + 7200)), trimp: Math.round(T), coverH: r1(cov / HOUR) };
}

// ---------- 打分 ----------
// hist = 以前每天的 nightMetrics（含 date），取今天之前 30 天当基线；每项至少 4 天才算（WHOOP 头 4 天也是灰的）
export const W = { hrv: 0.6, rhr: 0.2, sleep: 0.2 }; // 我们的推断：WHOOP 说 HRV 占大头，静息心率和睡眠信息和 HRV 重叠多
export const SLEEP_BASE_H = 8;
// 分数 = Φ(SPREAD × 加权 z)。2026-12-15 从 1.25 改成 0.8：各项都低 1 个标准差才进红区（≈21），只低 0.65 是黄
export const SPREAD = 0.8;
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p };
export function baseline(hist, date, key, tf = x => x) {
  const lo = addDays(date, -30); const v = hist.filter(h => h.date < date && h.date >= lo && h[key] != null).map(h => tf(h[key]));
  return { n: v.length, mean: mean(v), sd: sd(v) };
}
// 睡眠需要量（小时）：基础 8h + 昨天 strain 每高于 8 一分 +0.1h（最多 +1h）+ 前一晚欠的一半（最多 +1h）。全是推断
export function sleepNeed(prevNight, prevStrain, base = SLEEP_BASE_H) {
  let need = base; const why = [];
  if (prevStrain != null && prevStrain > 8) { const x = Math.min(1, (prevStrain - 8) * 0.1); need += x; why.push(`昨天 strain ${prevStrain} +${r1(x)}h`) }
  if (prevNight && prevNight.sleepH != null && prevNight.need != null && prevNight.sleepH < prevNight.need) { const x = Math.min(1, (prevNight.need - prevNight.sleepH) / 2); need += x; why.push(`前一晚欠 ${r1(prevNight.need - prevNight.sleepH)}h 补一半 +${r1(x)}h`) }
  return { need: r2(need), why };
}
export function score(today, hist, { prevStrain = null } = {}) {
  const prev = hist.find(h => h.date === addDays(today.date, -1));
  const { need, why } = sleepNeed(prev, prevStrain);
  const out = { need, needWhy: why, parts: {}, flags: [] };
  const z = {};
  const bH = baseline(hist, today.date, 'hrv', Math.log), bR = baseline(hist, today.date, 'rhr');
  if (today.hrv != null) { out.parts.hrv = { v: today.hrv, base: bH.n ? r1(Math.exp(bH.mean)) : null, n: bH.n };
    if (bH.n >= 4) { z.hrv = clip((Math.log(today.hrv) - bH.mean) / Math.max(bH.sd || 0, 0.10), -3, 3);
      // 一晚 HRV 少于 3 个点：偶然性大，z 减半并标出来（2026-12-15：一晚只有 2 个点就判了红）
      if (today.hrvN != null && today.hrvN < 3) { z.hrv /= 2; if (today.hrvN <= 1) out.lowData = `HRV 昨晚只量到 ${today.hrvN} 次，今天的分数参考价值低` } /* Series 9 一晚通常只量 2 次，2 次就天天提示没意义，只在 ≤1 次时说 */ } }
  if (today.rhr != null) { out.parts.rhr = { v: today.rhr, base: bR.n ? r1(bR.mean) : null, n: bR.n };
    if (bR.n >= 4) z.rhr = clip(-(today.rhr - bR.mean) / Math.max(bR.sd || 0, 2), -3, 3) }
  if (today.sleepH != null) { const perf = today.sleepH / need; out.parts.sleep = { v: today.sleepH, need, perf: Math.round(perf * 100) };
    z.sleep = clip((perf - 0.85) / 0.10, -3, 1.5) } // 睡眠表现不需要基线，和需要量比
  for (const k in z) out.parts[k].z = r2(z[k]);
  const keys = Object.keys(z).filter(k => k !== 'sleep'); // 至少要有一项生理指标（HRV 或静息心率）过了基线才出分
  if (today.hrv == null && today.rhr == null) { out.score = null; out.status = 'nodata'; return out }
  if (!keys.length) { out.score = null; out.status = 'baseline'; out.baseDays = Math.max(bH.n, bR.n); return out }
  let s = 0, w = 0; for (const k in z) { s += W[k] * z[k]; w += W[k] } s /= w;
  const bB = baseline(hist, today.date, 'resp'); if (today.resp != null && bB.n >= 4) { const zb = (today.resp - bB.mean) / Math.max(bB.sd || 0, 0.5); if (zb > 2) { s -= 0.5; out.flags.push(`呼吸频率 ${today.resp} 比平时高（${r1(bB.mean)}）`) } }
  const bT = baseline(hist, today.date, 'temp'); if (today.temp != null && bT.n >= 4 && today.temp - bT.mean > 0.5) { s -= 0.5; out.flags.push(`手腕温度高了 ${r1(today.temp - bT.mean)}°C`) }
  if (today.spo2 != null && today.spo2 < 94) out.flags.push(`血氧 ${today.spo2}% 偏低`);
  out.score = Math.round(clip(100 * Phi(s * SPREAD), 1, 99));
  out.zone = out.score >= 67 ? 'green' : out.score >= 34 ? 'yellow' : 'red';
  out.status = z.hrv != null ? 'ok' : 'partial'; // partial = 没有 HRV，只靠静息心率 + 睡眠
  out.advice = ADVICE[out.zone];
  return out;
}
export const ADVICE = {
  green: '可以上强度：4×4 照做，力量可以加重量',
  yellow: '照计划但收着：4×4 改 3×4 或 Z2，力量不冲新重量',
  red: '今天降为轻松：Z2 30 分钟或休息，力量每个动作少一组',
};

// 一份导出 → 今天的完整记录（给 lb.mjs recovery 用）。hist = data.json 里 recovery 的数组（按日期）
export function buildDay(ex, date, hist = [], { hrmax = 190, src = '' } = {}) {
  const m = nightMetrics(ex, date);
  const rb = baseline(hist, date, 'rhr'); const rest = rb.n >= 4 ? rb.mean : (m.rhr || 60);
  const st = strain(ex.hr || [], addDays(date, -1), { rhr: rest, hrmax });
  const sc = score(m, hist, { prevStrain: st ? st.strain : null });
  const rec = { ...m, ...sc, src }; if (st) rec.strainPrev = st;
  return rec;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const a = process.argv.slice(2); const f = a.find(x => !x.startsWith('--'));
  if (!f) console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
  else {
    const ex = parseExport(fs.readFileSync(f, 'utf8'));
    const hi = a.indexOf('--hist'); const doc = hi >= 0 ? JSON.parse(fs.readFileSync(a[hi + 1], 'utf8')) : null;
    const hist = doc && doc.recovery ? Object.values(doc.recovery) : [];
    const di = a.indexOf('--date'); const last = [...ex.hr, ...ex.sleep.map(s => [s[1]])].reduce((m, x) => Math.max(m, x[0]), 0);
    const date = di >= 0 ? a[di + 1] : localDate(last);
    console.log(JSON.stringify(buildDay(ex, date, hist, { hrmax: (doc && doc.settings && doc.settings.hrmax) || 190 }), null, 1));
    if (ex.warn.length) console.error(ex.warn.join('\n'));
  }
}
