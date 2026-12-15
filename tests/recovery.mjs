// recovery 打分单元测试（纯函数，不开浏览器）：node tests/recovery.mjs
import * as R from '../tools/recovery.mjs';
const out = [];
const ok = (n, c, info) => out.push((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ← ' + JSON.stringify(info)?.slice(0, 400)));
const iso = ms => new Date(ms).toISOString();

// 造一晚：date = 醒来那天。23:00 睡到 06:00（跨午夜），HR 每 5 分钟一条，SDNN 每小时一条
function night(date, { hr = 58, hrv = 55, sleepH = 7, resp = 14.5, temp = 35.6, spo2 = 0.97, noHrv = false, noSleep = false, noWatch = false, lang = 'zh', dayHr = null } = {}) {
  const C = { hrt: [], hrv: [], vt: [], vv: [], rt: [], rv: [], st: [], se: [], sv: [], bt: [], bv: [], tt: [], tv: [], ot: [], ov: [] };
  const bed = R.localMs(R.addDays(date, -1), 23), wake = bed + sleepH * 3600e3;
  if (!noWatch) {
    // 前一天白天：每 5 分钟一条 75，中间 30 分钟 165（一次训练）
    const d0 = R.localMs(R.addDays(date, -1), 7);
    for (let t = d0; t < bed; t += 300e3) { C.hrt.push(iso(t)); C.hrv.push(String(dayHr ?? 75)) }
    for (let t = d0 + 10 * 3600e3; t < d0 + 10.5 * 3600e3; t += 5e3) { C.hrt.push(iso(t)); C.hrv.push('165') }
    for (let t = bed; t < wake; t += 300e3) { C.hrt.push(iso(t)); C.hrv.push(String(hr + ((t / 300e3) % 3))) }
    if (!noHrv) for (let t = bed + 1800e3; t < wake; t += 3600e3) { C.vt.push(iso(t)); C.vv.push(String(hrv)) }
    if (!noSleep) {
      const names = lang === 'zh' ? ['核心睡眠', '深度睡眠', '快速动眼睡眠', '清醒'] : ['Core', 'Deep', 'REM', 'Awake'];
      C.st.push(iso(bed - 600e3)); C.se.push(iso(wake + 300e3)); C.sv.push(lang === 'zh' ? '在床上' : 'In Bed');
      for (let t = bed, i = 0; t < wake; t += 1800e3, i++) { C.st.push(iso(t)); C.se.push(iso(Math.min(t + 1800e3, wake))); C.sv.push(names[i % 3]) }
      C.st.push(iso(bed + 3 * 3600e3)); C.se.push(iso(bed + 3 * 3600e3 + 300e3)); C.sv.push(names[3]);
    }
    C.bt.push(iso(bed + 3600e3)); C.bv.push(String(resp)); C.tt.push(iso(wake + 600e3)); C.tv.push(temp + ' °C'); C.ot.push(iso(bed + 7200e3)); C.ov.push(String(spo2));
    C.rt.push(iso(wake + 900e3)); C.rv.push(String(hr + 4));
  }
  return '# lbos-health v3 recovery\n' + Object.entries(C).map(([k, v]) => '#' + k + '\n' + v.join('\n')).join('\n');
}

// 1. 解析：中文阶段名、跨午夜、温度带单位、血氧 0.97 → 97
{ const ex = R.parseExport(night('2026-12-15'));
  ok('v3 解析：认出 v3 recovery', ex.ver === 3 && ex.kind === 'recovery', [ex.ver, ex.kind]);
  ok('v3 解析：中文睡眠阶段都认得', ex.sleep.every(s => s[2]) && ex.sleep.some(s => s[2] === 'deep') && ex.sleep.some(s => s[2] === 'inbed') && ex.sleep.some(s => s[2] === 'awake'), ex.sleep.map(s => s[2]));
  ok('v3 解析：温度带「°C」也读成数字、血氧 0.97 → 97', ex.temp[0][1] === 35.6 && ex.spo2[0][1] === 97, [ex.temp, ex.spo2]);
  const m = R.nightMetrics(ex, '2026-12-15');
  ok('睡眠跨午夜：23:00–06:00 算成 7 小时（在床上 / 清醒不算睡着）', Math.abs(m.sleepH - 7) < 0.01, m);
  ok('睡眠阶段分钟数加起来 = 420', Object.values(m.stagesMin).reduce((a, b) => a + b, 0) === 420, m.stagesMin);
  ok('HRV（SDNN）取睡着时的几何平均', m.hrv === 55 && m.hrvN === 7, m);
  ok('睡着的静息心率 ≈ 最低 30 分钟平均（58–60）', m.rhr >= 58 && m.rhr <= 60, m.rhr);
  ok('Apple 静息心率另存一份', m.rhrApple === 62, m.rhrApple); }
// 英文阶段名、HealthKit 数字代码
ok('阶段名：英文和数字代码', R.stage('Core') === 'core' && R.stage('REM') === 'rem' && R.stage('4') === 'deep' && R.stage('In Bed') === 'inbed' && R.stage('Asleep') === 'asleep' && R.stage('快速动眼睡眠') === 'rem', '');
{ const m = R.nightMetrics(R.parseExport(night('2026-12-15', { lang: 'en' })), '2026-12-15'); ok('英文手机：一样算出 7 小时', Math.abs(m.sleepH - 7) < 0.01, m) }

// 2. 缺字段
{ const m = R.nightMetrics(R.parseExport(night('2026-12-15', { noHrv: true })), '2026-12-15');
  ok('SDNN 缺失：没有 hrv，其他照算', m.hrv == null && m.rhr != null && m.sleepH > 6, m); }
{ const m = R.nightMetrics(R.parseExport(night('2026-12-15', { noSleep: true })), '2026-12-15');
  ok('没开睡眠追踪：没有睡眠小时，静息心率按 00:00–05:30 估', m.sleepH == null && m.sleepGuess && m.rhr != null, m); }
{ const ex = R.parseExport(night('2026-12-15', { noWatch: true })); const m = R.nightMetrics(ex, '2026-12-15'); const s = R.score(m, []);
  ok('手表没戴：什么都没有，不出分、标 nodata（不说基线不足）', m.rhr == null && m.sleepH == null && m.hrv == null && s.score == null && s.status === 'nodata', [m, s]); }
{ let e = ''; try { R.parseExport('#hrt\n2026-12-15T00:00:00Z') } catch (x) { e = x.message } ok('不是 lbos-health 导出：报错', /不是 lbos-health/.test(e), e) }
{ const ex = R.parseExport('# lbos-health v3 recovery\n#vt\n2026-12-15T01:00:00Z\n2026-12-15T02:00:00Z\n#vv\n50\n#hrt\n#hrv');
  ok('时间和值条数对不上：丢掉这一项并提示，不错位', ex.hrv.length === 0 && ex.warn.some(w => /对不上/.test(w)), ex.warn); }
{ const ex = R.parseExport(night('2026-12-15').replace('# lbos-health v3 recovery', '# lbos-health v2'));
  ok('v2 跑步导出也能读（只当心率）', ex.ver === 2 && ex.hr.length > 100, ex.ver); }

// 3. 基线和打分
const hist = []; for (let i = 1; i <= 10; i++) { const d = R.addDays('2026-12-15', -i); hist.push({ date: d, hrv: 50 + (i % 3) * 3, rhr: 60 + (i % 3), sleepH: 7.5, resp: 14.5 + (i % 2) * 0.2, temp: 35.6, need: 8 }) }
{ const s = R.score({ date: '2026-12-15', hrv: 52, rhr: 61, sleepH: 7.2 }, hist.slice(0, 3));
  ok('基线不足 4 天：不出分，标 baseline', s.score == null && s.status === 'baseline' && s.baseDays === 3, s); }
{ const g = R.score({ date: '2026-12-15', hrv: 70, rhr: 55, sleepH: 8.2 }, hist), r = R.score({ date: '2026-12-15', hrv: 35, rhr: 68, sleepH: 5 }, hist), y = R.score({ date: '2026-12-15', hrv: 53, rhr: 61, sleepH: 7.0 }, hist);
  ok('HRV 高 + 心率低 + 睡够 → 绿', g.zone === 'green' && g.score >= 67, g);
  ok('HRV 低 + 心率高 + 睡 5 小时 → 红，建议降为轻松', r.zone === 'red' && r.score <= 33 && /轻松/.test(r.advice), r);
  ok('和平时一样 → 黄', y.zone === 'yellow', y);
  ok('分数在 1–99', [g, r, y].every(x => x.score >= 1 && x.score <= 99), [g.score, r.score, y.score]); }
{ const s = R.score({ date: '2026-12-15', rhr: 55, sleepH: 8 }, hist);
  ok('没有 HRV：只靠静息心率 + 睡眠出分，标 partial', s.score != null && s.status === 'partial', s); }
{ const a = R.score({ date: '2026-12-15', hrv: 53, rhr: 61, sleepH: 7.5, resp: 14.6, temp: 35.6 }, hist), b = R.score({ date: '2026-12-15', hrv: 53, rhr: 61, sleepH: 7.5, resp: 17.5, temp: 36.4 }, hist);
  ok('呼吸频率和手腕温度明显升高：扣分并提示（可能要生病）', b.score < a.score && b.flags.length === 2, [a.score, b.score, b.flags]); }
{ const s = R.score({ date: '2026-12-15', hrv: 53 }, [...hist, { date: '2026-12-15', hrv: 999, rhr: 30 }, { date: '2026-12-20', hrv: 999 }]);
  ok('基线只用今天之前的天（不偷看今天和以后）', s.parts.hrv.n === 10 && s.parts.hrv.base < 60, s.parts); }
{ const n = R.sleepNeed({ sleepH: 6, need: 8 }, 14);
  ok('睡眠需要量：昨天 strain 14 + 前一晚欠 2h → 8 + 0.6 + 1 = 9.6h', n.need === 9.6 && n.why.length === 2, n); }

{ const a = R.score({ date: '2026-12-15', hrv: 46, rhr: 61, sleepH: 7.3, hrvN: 1 }, hist), b = R.score({ date: '2026-12-15', hrv: 46, rhr: 61, sleepH: 7.3, hrvN: 8 }, hist);
  ok('HRV 只有 1 个点：z 减半、分数更靠中间、标 lowData', Math.abs(a.score - 50) < Math.abs(b.score - 50) && /只量到 1 次/.test(a.lowData) && !b.lowData, [a.score, b.score, a.lowData]); }
{ const z = R.score({ date: '2026-12-15', hrv: 49.5, sleepH: 7.0 }, hist);
  ok('只是 HRV 略低（约 −0.65 个标准差）、睡眠正常 → 黄，不是红（12/15 实测）', z.zone === 'yellow', z); }

// 4. strain
{ const ex = R.parseExport(night('2026-12-15')); const s = R.strain(ex.hr, '2026-12-14', { rhr: 58, hrmax: 192 });
  ok('strain：30 分钟 165 的训练 + 白天 75 → 有分，0–21 之间', s && s.strain > 5 && s.strain < 14, s);
  const calm = R.strain(R.parseExport(night('2026-12-15', { dayHr: 70 })).hr.filter(([, v]) => v < 100), '2026-12-14', { rhr: 58, hrmax: 192 });
  ok('strain：整天只有低心率 → 接近 0', calm && calm.strain < 1, calm);
  ok('strain：没数据 → null', R.strain([], '2026-12-14') === null, ''); }
{ const all = []; const a = R.localMs('2026-12-14', 0); for (let t = a; t < a + 86400e3; t += 60e3) all.push([t, 192]);
  ok('strain 上限：整天最大心率 = 21', R.strain(all, '2026-12-14', { rhr: 58, hrmax: 192 }).strain === 21, ''); }

// 5. 夏令时：London 3 月最后一个周日
ok('localMs：冬令时 00:00 = UTC 00:00、夏令时 00:00 = UTC 前一天 23:00', R.localMs('2026-12-15', 0) === Date.parse('2026-12-15T00:00:00Z') && R.localMs('2026-06-15', 0) === Date.parse('2026-06-14T23:00:00Z'), '');

// 6. buildDay 串起来
{ const rec = R.buildDay(R.parseExport(night('2026-12-15')), '2026-12-15', hist, { hrmax: 192, src: 'x.txt' });
  ok('buildDay：出分、带昨天 strain 和睡眠需要量', rec.score != null && rec.strainPrev && rec.strainPrev.strain > 0 && rec.need >= 8 && rec.src === 'x.txt', rec); }

console.log(out.join('\n'));
if (process.argv[1] && process.argv[1].endsWith('recovery.mjs') && out.some(x => x.startsWith('FAIL'))) process.exitCode = 1;
