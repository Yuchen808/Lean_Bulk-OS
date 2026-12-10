# Lean Bulk OS

极简增肌记录：晨重 → 7 天均重，A/B 餐模板一键勾选算蛋白，double progression 力量记录，周日一句结论。

## 数据
- 主数据在一个私有仓库的 `data.json`（GitHub Contents API）。app 里的数据只是本机副本：每次改动马上推上去，打开 / 切回前台时拉下来。
- 合并是三方合并（上次对齐的那份 / 本机 / 云端），逐字段；加餐、训练等按 id 合并；删除会同步，不会复活；不依赖设备时钟。云端文件坏了绝不覆盖。
- token 只存在设备本机，不进这个仓库。

## 文件
- `index.html`：界面和同步。`core.js`：食物表、营养计算、合并引擎（app 和写入工具共用）。`sw.js`：离线缓存（只缓存本站文件）。
- `tools/lb.mjs`：agent / 命令行写入工具（GET → 改 → 带 sha PUT，409 自动重试）。`node tools/lb.mjs` 看用法。
- `tests/`：`cd tests && npm i` 后 `node tests/run.mjs`（单元 + 界面 + 多设备同步场景 + 写入工具，GitHub 用内存 mock）。`tests/legacy_seeds.js` 是冻结的旧 seed，只给测试造数据。
