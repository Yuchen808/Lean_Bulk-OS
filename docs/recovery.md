# Recovery 打分：WHOOP 怎么做，我们用什么替代

代码：`tools/recovery.mjs`（纯函数），`tools/lb.mjs recovery`（收文件、写云端、写天复盘），测试 `tests/recovery.mjs`。

标注规则：**WHOOP 公开说过的** 带出处；**我们的推断** 明写「推断」，不能当成 WHOOP 官方。

## 一、WHOOP 公开说过的

| 项 | WHOOP 怎么说 | 出处 |
|---|---|---|
| Recovery 的输入 | HRV、静息心率、睡眠表现、呼吸频率；新版还算血氧和皮肤温度 | [How does WHOOP Recovery work](https://www.whoop.com/thelocker/how-does-whoop-recovery-work-101/)；[社区答疑](https://www.community.whoop.com/t/what-is-the-recovery-score-and-how-is-it-calculated/107) |
| 什么时候量 | 睡眠时量 HRV 和静息心率；HRV 取最后一段慢波睡眠（深睡）的 5 分钟 | [WHOOP Recovery: taking HRV to the next level](https://www.whoop.com/thelocker/whoop-recovery-taking-hrv-to-the-next-level/) |
| 权重 | HRV 占大部分预测力；静息心率和睡眠的信息和 HRV 重叠多，贡献小得多（2019 版，之后加了呼吸频率） | [Podcast 40: Recovery](https://www.whoop.com/thelocker/podcast-40-whoop-recovery-maximize-readiness/) |
| 基线 | 个人化；头 4 天分数是灰的，在学你的正常范围 | 同上 |
| 分区 | 绿 67–100% 可以高 strain；黄 34–66% 中等；红 0–33% 休息或主动恢复 | [How does WHOOP Recovery work](https://www.whoop.com/thelocker/how-does-whoop-recovery-work-101/) |
| 呼吸频率 | 每晚很稳定，大变化可能是要生病 | 同上 |
| Strain | 0–21，对数刻度，越往上越难加；按学到的静息心率和最大心率把心率个人化；21 = 24 小时都在最大心率 | [How does WHOOP Strain work](https://www.whoop.com/thelocker/how-does-whoop-strain-work-101/)；[WHOOP 白皮书](https://discover.whoop.com/wp-content/uploads/2018/04/The-Advantage-of-Continuous-Physiological-Monitoring.pdf) |
| Strain 的具体公式 | 没公开。第三方猜是「区间时间 × 区间权重」 | [the5krunner](https://the5krunner.com/2022/05/24/whoop-strain-everything/) |

## 二、Apple 手表给的和 WHOOP 的差别

| WHOOP | Apple 健康里有的 | 差别 |
|---|---|---|
| HRV = RMSSD，深睡末尾 5 分钟 | HRV = **SDNN**，手表一晚上零星量几次 | SDNN 混了慢变化，不是纯副交感指标；RMSSD 要逐拍数据，健康 app 不给。我们只拿 SDNN 跟**自己的** SDNN 基线比，不和别人的 RMSSD 数值比。出处：[Marco Altini](https://medium.com/@marco_alt/how-to-make-sense-of-your-apple-watch-heart-rate-variability-hrv-data-89bf4a510438) |
| 睡眠里的静息心率 | 心率（睡着时几分钟一条）+ Apple 每天一个「静息心率」 | Apple 的静息心率是全天算的、有时醒来后才写进去。我们自己算：睡着时滑 30 分钟，平均最低那段；Apple 的另存 `rhrApple` 做对照 |
| 睡眠表现 = 睡着 / 需要 | 睡眠分析（核心 / 深度 / REM / 清醒 / 在床上） | 一样能算；要开睡眠追踪 |
| 呼吸频率、皮肤温度、血氧 | 有（睡眠中呼吸频率、睡眠手腕温度、血氧） | 只做「明显偏高 → 扣分 + 提示」 |

## 三、我们的算法（推断）

**一晚的指标**（`nightMetrics`，日期 = 醒来那天）：
- 主睡眠：前一晚 18:00 到当天 14:00 的「睡着」片段（核心 / 深度 / REM / 睡眠），隔 90 分钟以上算两段，取最长的一组。手表和手机都写的重叠部分只算一次。
- HRV：主睡眠里（前后放宽 15 分钟）所有 SDNN 的几何平均。
- 静息心率：主睡眠里滑 30 分钟、至少 3 个点、平均最低的一段。没睡眠数据时拿 00:00–05:30 估。
- 呼吸频率、血氧：主睡眠里的平均；手腕温度：醒前后最近一条。

**基线**：今天之前 30 天，每项至少 4 天才算（照 WHOOP 的头 4 天）。HRV 取对数再算平均和标准差（HRV 偏态分布，研究里都这样做）；标准差设下限（HRV 对数 0.10、静息心率 2 bpm），免得基线太稳时一点波动就打满。

**打分**（`score`）：
1. z 分数：HRV 高 = 好，静息心率低 = 好，各截在 ±3。
2. 睡眠表现 = 睡着小时 / 需要小时；85% 算 0 分，每差 10% 一个 z，上限 +1.5。
3. 加权平均：**HRV 0.6、静息心率 0.2、睡眠 0.2**（推断：照 WHOOP 说的「HRV 占大头」）。缺哪项就在剩下几项里重新分权重；没有 HRV 时标 `partial`。
4. 呼吸频率比基线高 2 个标准差以上、手腕温度高 0.5°C 以上，各扣 0.5（推断：大概率是要生病）；血氧 < 94% 只提示。
5. 分数 = 正态分布累计 Φ(0.8 × s) × 100，截在 1–99。平均状态 ≈ 50；各项都低 1 个标准差 ≈ 21（红），只是 HRV 略低是黄。2026-12-15 从 1.25 放缓到 0.8。
6. 一晚 HRV 少于 3 个点时 HRV 的 z 减半（Series 9 一晚常常只量 2 次）；只有 1 次时卡片上提示「参考价值低」。
7. 分区和 WHOOP 一样：≥67 绿、34–66 黄、≤33 红。

**睡眠需要量**（推断）：基础 8h + 昨天 strain 每高于 8 一分加 0.1h（最多 +1h）+ 前一晚欠的一半（最多 +1h）。

**Strain**（推断）：心率储备比例 f = (心率 − 静息) / (最大 − 静息)，50–60% 权重 1，60–70% 2，70–80% 3，80–90% 4，≥90% 5（Edwards TRIMP 的五档）；每个点代表到下一个点的时间，最多 10 分钟。strain = 21 × ln(1+TRIMP) / ln(1+7200)，7200 = 整天最大心率的 TRIMP，所以上限正好是 21。拿一天真实数据（4×4 + 平常活动）试算，结果比 WHOOP 用户报的同类日子偏低，等有两周数据再校。

**和训练联动**：绿 = 4×4 照做，力量可以加重量；黄 = 4×4 改 3×4 或 Z2，不冲新重量；红 = Z2 30 分钟或休息，力量每个动作少一组。

## 四、数据怎么流

醒来（iOS 睡眠「起床时」自动化，05:45 兜底）→ 快捷指令「LBOS Recovery」把过去 2 天心率、过去 1 天 HRV / 静息心率 / 睡眠 / 呼吸 / 温度 / 血氧按列存成 `LBOS/recovery/yyyy-MM-dd HHmm.txt`（`# lbos-health v3 recovery`）→ iCloud 同步到电脑 → Windows 任务 `LBOS Recovery`（05:15–07:45 每 5 分钟，开机补跑）跑 `lb.mjs recovery` → 云端 data.json 的 `recovery[日期]` + 天复盘 `睡眠h` → 手机 app 今天页的 recovery 卡。

同一天有好几份导出时用文件名最晚那份重算。私人健康数据只进私有仓库 Lean_Bulk-Data，不进这个公开仓库。
