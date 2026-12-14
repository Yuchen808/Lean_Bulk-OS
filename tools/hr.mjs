#!/usr/bin/env node
// 跑步心率文件 → 一条跑步记录的摘要（给 tools/lb.mjs run --file 用，也可以单独跑来看）。
// 认得：Polar Flow 导出的 CSV（上面一行摘要 + 下面逐秒 "Sample rate,Time,HR (bpm),…,Distances (m)"）、TCX、带心率扩展的 GPX，
// 以及任何有「时间 / 心率（/ 距离）」列的 CSV，
// 以及 iPhone 快捷指令从「健康」导出的 lbos-health 文本（Apple Watch + H10）：
//   hr,<ISO 时间>,<bpm>                                一行一个心率点
//   dist,<ISO 开始>,<ISO 结束>,<数值>,<单位 km|m|mi>    一行一段距离
//
//   node tools/hr.mjs run.csv                 摘要：时长、距离、配速、平均 / 最高心率、各心率区间分钟数
//   node tools/hr.mjs run.tcx --reps 4        另外找出 4 段 4 分钟快跑：每段后 2 分钟的平均心率、最高心率、配速
//   --hrmax 192                               用这个最大心率算区间（不给就用文件里的最高心率，偏低）
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const num = v => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null };
const hms = s => { const p = String(s).trim().split(':').map(Number); if (p.some(x => !Number.isFinite(x))) return null; return p.reduce((a, b) => a * 60 + b, 0) };
function hav(a, b) { const R = 6371000, r = x => x * Math.PI / 180; const dl = r(b[0] - a[0]), dn = r(b[1] - a[1]);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }

// 统一成 [{t 秒（从 0 起）, hr, d 累计米或 null}]，外加 start（ISO 时间，有的话）
export function parseText(txt, name = '') {
  const low = name.toLowerCase();
  if (/<TrainingCenterDatabase/i.test(txt) || low.endsWith('.tcx')) return parseXml(txt, /<Trackpoint>([\s\S]*?)<\/Trackpoint>/g,
    b => ({ time: (b.match(/<Time>([^<]+)<\/Time>/) || [])[1], hr: num((b.match(/<HeartRateBpm>\s*<Value>([^<]+)<\/Value>/) || [])[1]), d: num((b.match(/<DistanceMeters>([^<]+)<\/DistanceMeters>/) || [])[1]) }));
  if (/<gpx/i.test(txt) || low.endsWith('.gpx')) {
    const r = parseXml(txt, /<trkpt([^>]*)>([\s\S]*?)<\/trkpt>/g, (b, m) => ({ time: (b.match(/<time>([^<]+)<\/time>/) || [])[1], hr: num((b.match(/<(?:\w+:)?hr>([^<]+)<\/(?:\w+:)?hr>/) || [])[1]),
      ll: [num((m[1].match(/lat="([^"]+)"/) || [])[1]), num((m[1].match(/lon="([^"]+)"/) || [])[1])] }), true);
    return r;
  }
  if (/^\s*#\s*(hrt|hrv)\s*$/m.test(txt)) return parseHealth(columnsToRows(txt));
  if (/^\s*(#\s*lbos-health|hr,\d{4}-)/m.test(txt)) return parseHealth(txt);
  return parseCsv(txt);
}
// 快捷指令 v2（不用循环，几秒导完）：按列导出，#hrt 时间 / #hrv 心率 / #ds #de 距离起止 / #dv 距离 / #du 单位（可省，默认 km），一行一个值，同一节内顺序一一对应
function columnsToRows(txt) {
  const col = {}; let cur = null;
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.trim(); if (!l) continue;
    const h = l.match(/^#\s*(hrt|hrv|ds|de|dv|du)\s*$/i);
    if (h) { cur = h[1].toLowerCase(); col[cur] = col[cur] || []; continue }
    if (l.startsWith('#')) { cur = null; continue }
    if (cur) col[cur].push(l);
  }
  const hrt = col.hrt || [], hrv = col.hrv || [];
  if (hrt.length !== hrv.length) throw new Error(`心率时间 ${hrt.length} 条，心率值 ${hrv.length} 条，对不上`);
  const ds = col.ds || [], de = col.de || [], dv = col.dv || [], du = col.du || [];
  if (ds.length !== de.length || ds.length !== dv.length) throw new Error(`距离起 ${ds.length} / 止 ${de.length} / 值 ${dv.length} 条，对不上`);
  const out = ['# lbos-health v1'];
  hrt.forEach((t, i) => out.push(`hr,${t},${hrv[i]}`));
  ds.forEach((a, i) => out.push(`dist,${a},${de[i]},${dv[i]},${du[i] || du[0] || 'km'}`));
  return out.join('\n');
}
// 快捷指令导出：心率点 + 距离段 → 逐点 {t, hr, d}（每段距离按时间线性摊开）
function parseHealth(txt) {
  const hr = [], ds = [];
  for (const l of txt.split(/\r?\n/)) {
    const c = l.split(',').map(x => x.trim());
    if (c[0] === 'hr') { const ms = Date.parse(c[1]), v = num(c[2]); if (Number.isFinite(ms) && v) hr.push([ms, v]) }
    else if (c[0] === 'dist') {
      const a = Date.parse(c[1]), b = Date.parse(c[2]); let v = num(c[3]); const u = (c[4] || 'km').toLowerCase();
      if (!Number.isFinite(a) || !Number.isFinite(b) || v == null) continue;
      v *= u.startsWith('mi') ? 1609.344 : u === 'm' ? 1 : 1000; ds.push([a, Math.max(b, a + 1), v]);
    }
  }
  if (!hr.length) throw new Error('快捷指令文件里没有心率（hr,…）行');
  hr.sort((a, b) => a[0] - b[0]); ds.sort((a, b) => a[0] - b[0]);
  // 导出窗口可能混进同一天的力量训练 / 走路：距离按「隔 5 分钟以上就断开」分段，只留距离最多的那段（= 跑步），心率也裁到这段 ±60 秒
  if (ds.length) {
    const cl = [[ds[0]]]; for (const x of ds.slice(1)) { const last = cl[cl.length - 1]; if (x[0] - last[last.length - 1][1] > 300e3) cl.push([x]); else last.push(x) }
    const run = cl.reduce((a, b) => b.reduce((s, x) => s + x[2], 0) > a.reduce((s, x) => s + x[2], 0) ? b : a);
    const lo = run[0][0] - 60e3, hi = run[run.length - 1][1] + 60e3;
    ds.splice(0, ds.length, ...run); const keep = hr.filter(([ms]) => ms >= lo && ms <= hi); hr.splice(0, hr.length, ...keep);
    if (!hr.length) throw new Error('跑步那段时间里没有心率');
    // 2026-12-14 真机：距离段会把跑前走路连进来（跑 32 分钟被算成 62 分钟、心率断 30 分钟）。体能训练开着时心率是逐秒的，
    // 平时几分钟一条：取心率间隔都 ≤ 120 秒的最长一段当作这次训练，距离按时间比例裁到同一窗口
    let b0 = 0, b1 = 0, s0 = 0;
    for (let i = 1; i < hr.length; i++) { if (hr[i][0] - hr[i - 1][0] > 120e3) s0 = i; if (i - s0 > b1 - b0) { b0 = s0; b1 = i } }
    if (b1 - b0 >= 60 && b1 - b0 + 1 < hr.length) {
      const w0 = hr[b0][0], w1 = hr[b1][0];
      hr.splice(0, hr.length, ...hr.slice(b0, b1 + 1));
      const clip = ds.flatMap(([a, b, v]) => { const x = Math.max(a, w0), y = Math.min(b, w1); return y > x ? [[x, y, v * (y - x) / (b - a)]] : [] });
      ds.splice(0, ds.length, ...clip);
    }
  }
  const cum = []; let s = 0; for (const [a, b, v] of ds) { cum.push([a, s]); s += v; cum.push([b, s]) }
  const dAt = ms => { if (!cum.length) return null; if (ms <= cum[0][0]) return 0;
    for (let i = 1; i < cum.length; i++) if (ms <= cum[i][0]) { const [t0, d0] = cum[i - 1], [t1, d1] = cum[i]; return d0 + (d1 - d0) * ((ms - t0) / ((t1 - t0) || 1)) }
    return s };
  const t0 = hr[0][0];
  return { start: new Date(t0).toISOString(), pts: hr.map(([ms, v]) => ({ t: (ms - t0) / 1000, hr: v, d: dAt(ms) })) };
}
function parseXml(txt, re, pick, gpx) {
  const pts = []; let m, t0 = null, start = null, d = 0, prev = null;
  while ((m = re.exec(txt))) {
    const o = pick(gpx ? m[2] : m[1], m); if (!o.time) continue; const ms = Date.parse(o.time); if (!Number.isFinite(ms)) continue;
    if (t0 === null) { t0 = ms; start = o.time }
    if (gpx) { if (o.ll && o.ll[0] != null) { if (prev) d += hav(prev, o.ll); prev = o.ll } o.d = prev ? d : null }
    pts.push({ t: (ms - t0) / 1000, hr: o.hr, d: o.d });
  }
  return { start, pts };
}
function parseCsv(txt) {
  const lines = txt.split(/\r?\n/).filter(l => l.trim()); const cells = l => l.split(/[,;\t]/).map(x => x.trim().replace(/^"|"$/g, ''));
  // Polar Flow：找逐秒数据的表头
  let hi = lines.findIndex(l => /^Sample rate\s*[,;]/i.test(l));
  let start = null;
  if (hi > 0) { const h0 = cells(lines[0]), v0 = cells(lines[1] || ''); const di = h0.findIndex(x => /^Date$/i.test(x)), ti = h0.findIndex(x => /^Start time$/i.test(x));
    if (di >= 0 && ti >= 0 && v0[di]) { const [dd, mm, yy] = v0[di].split(/[-./]/); start = yy && yy.length === 4 ? `${yy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}T${v0[ti]}` : `${v0[di]}T${v0[ti]}` } }
  else hi = lines.findIndex(l => /(hr|heart)/i.test(l) && /(time|sec)/i.test(l));
  if (hi < 0) throw new Error('CSV 里找不到「时间 + 心率」的表头');
  const head = cells(lines[hi]).map(x => x.toLowerCase());
  const tc = head.findIndex(x => /^time|^sec|elapsed|timestamp/.test(x)), hc = head.findIndex(x => /^hr|heart/.test(x)), dc = head.findIndex(x => /^distance|^distances/.test(x));
  if (tc < 0 || hc < 0) throw new Error('CSV 表头里没有时间列或心率列：' + lines[hi]);
  const pts = []; let t0 = null;
  for (const l of lines.slice(hi + 1)) { const c = cells(l); const raw = c[tc]; let t = /:/.test(raw) ? hms(raw) : num(raw);
    if (t == null) { const ms = Date.parse(raw); if (!Number.isFinite(ms)) continue; t = ms / 1000; if (!start) start = raw }
    if (t0 === null) t0 = t; pts.push({ t: t - t0, hr: num(c[hc]), d: dc >= 0 ? num(c[dc]) : null }) }
  return { start, pts };
}

const r1 = v => Math.round(v * 10) / 10;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
// 时间加权：每个点代表到下一个点之间的那段
function stats(pts, from, to) {
  let w = 0, s = 0, mx = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const lo = Math.max(a.t, from), hi = Math.min(b.t, to); if (hi <= lo || a.hr == null || a.hr < 30) continue; w += hi - lo; s += a.hr * (hi - lo); if (a.hr > mx) mx = a.hr }
  return { hr: w ? s / w : null, hrMax: mx || null };
}
function distAt(pts, t) { // 线性插值的累计距离
  let prev = null; for (const p of pts) { if (p.d == null) continue; if (p.t >= t) { if (!prev) return p.d; const k = (t - prev.t) / ((p.t - prev.t) || 1); return prev.d + (p.d - prev.d) * k } prev = p } return prev ? prev.d : null }

// 找 n 段 4 分钟快跑：有距离就按速度找，没有就按心率找；每次取最高的一段，再排除它前后 6 分钟
function findReps(pts, n, len = 240) {
  const end = pts[pts.length - 1].t, hasD = pts.some(p => p.d != null) && (distAt(pts, end) || 0) > 200;
  const score = s => hasD ? (distAt(pts, s + len) - distAt(pts, s)) : (stats(pts, s + 60, s + len).hr || 0);
  const cand = []; for (let s = 0; s + len <= end; s += 5) cand.push([s, score(s)]);
  const pick = [];
  for (let k = 0; k < n; k++) { let best = null; for (const c of cand) if (!pick.some(p => Math.abs(p - c[0]) < len + 120) && (!best || c[1] > best[1])) best = c; if (!best) break; pick.push(best[0]) }
  return pick.sort((a, b) => a - b).map(s => { const st = stats(pts, s + 120, s + len), whole = stats(pts, s, s + len); const d = hasD ? distAt(pts, s + len) - distAt(pts, s) : null;
    // 心率恢复：这段结束时的心率 − 结束后 60 秒的心率（越大 = 恢复越快）
    const at = x => { let b = null; for (const p of pts) { if (p.hr == null) continue; if (Math.abs(p.t - x) <= 15 && (!b || Math.abs(p.t - x) < Math.abs(b.t - x))) b = p } return b ? b.hr : null };
    const h0 = at(s + len), h1 = at(s + len + 60);
    return { at: r1(s / 60), min: len / 60, hr: st.hr ? Math.round(st.hr) : null, hrMax: whole.hrMax, km: d != null ? Math.round(d) / 1000 : null, hrr: h0 && h1 ? Math.round(h0 - h1) : null } });
}

export function summarize(parsed, { reps = 0, hrmax = null } = {}) {
  const pts = parsed.pts.filter(p => Number.isFinite(p.t)); if (pts.length < 10) throw new Error('数据点太少（' + pts.length + '），文件可能不对');
  const end = pts[pts.length - 1].t, all = stats(pts, 0, end), km = distAt(pts, end);
  const out = { min: r1(end / 60), hr: all.hr ? Math.round(all.hr) : null, hrMax: all.hrMax };
  if (km != null && km > 50) out.km = Math.round(km) / 1000;
  if (parsed.start) out.start = parsed.start;
  const M = hrmax || all.hrMax;
  if (M) { const z = [0, 0, 0, 0, 0]; // 区间按最大心率 50/60/70/80/90%
    for (let i = 0; i < pts.length - 1; i++) { const h = pts[i].hr; if (h == null) continue; const f = h / M; const k = f >= .9 ? 4 : f >= .8 ? 3 : f >= .7 ? 2 : f >= .6 ? 1 : f >= .5 ? 0 : -1; if (k >= 0) z[k] += pts[i + 1].t - pts[i].t }
    out.zones = z.map(s => r1(s / 60)); out.zoneBase = M }
  if (reps) out.reps = findReps(pts, reps);
  // 数据能不能信：心率断档（相邻两点隔超过 20 秒）、乱跳（5 秒内变化超过 25）
  let gap = 0, spikes = 0; const hs = pts.filter(p => p.hr != null && p.hr >= 30);
  for (let i = 1; i < hs.length; i++) { const dt = hs[i].t - hs[i - 1].t; if (dt > 20) gap += dt; else if (dt <= 5 && Math.abs(hs[i].hr - hs[i - 1].hr) > 25) spikes++ }
  if (gap >= 20) out.gapS = Math.round(gap); if (spikes) out.spikes = spikes;
  return out;
}
export function readFile(f, opt) { return summarize(parseText(fs.readFileSync(f, 'utf8'), f), opt) }

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const a = process.argv.slice(2), opt = {}; const f = a.find(x => !x.startsWith('--') && !/^\d+$/.test(x));
  const i = a.indexOf('--reps'); if (i >= 0) opt.reps = +a[i + 1]; const j = a.indexOf('--hrmax'); if (j >= 0) opt.hrmax = +a[j + 1];
  if (!f) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); }
  else { try { console.log(JSON.stringify(readFile(f, opt), null, 1)) } catch (e) { console.error('错误：' + e.message); process.exitCode = 2 } }
}
