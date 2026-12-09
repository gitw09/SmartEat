# 智食光 SmartEat 优化方案

| 项目 | 内容 |
|---|---|
| 方案编号 | PLAN-2026-1209-01 |
| 依据 | [SCAN-REPORT.md](SCAN-REPORT.md)（P0×2 / P1×10 / P2×6） |
| 目标 | 消除数据丢失与越权风险，把工程从"能跑"提升到"可交付" |
| 总工期 | **5–8 人日**（分三期，每期可独立交付、独立回滚） |
| 前置约束 | 不引入新框架、不做 UI 重设计、不开发新功能 |

---

## 0.0 执行进度（2026-12-09 更新）

**阶段一已落地**，提交 `7db44b7`（42 个文件变更，工作区已干净）。

| 任务 | 状态 | 验证方式 |
|---|---|---|
| T1-1 userId 断链 | ✅ 完成 | 底层兜底 + 4 入口传参；全库 `getUserId(` 调用点核对一致 |
| T1-2 死代码清理 | ✅ 完成 | 空目录、`common/baidu-config.js`、5 个模板 schema 已删；全库无残留引用 |
| T1-3 日志治理 | ✅ 完成 | `console.log` 全库 0 处（uni_modules 除外） |
| T1-4 Git 快照 | ✅ 完成 | `git status` 干净，提交 `7db44b7` |
| T3-1 权限精简 | ✅ 完成 | 14 项 → 4 项权限 + 2 项 feature |
| T3-5 导出补全 | ✅ 完成 | 导出含 profile / plan / records / water / exercise |
| T2-2 TDEE 收敛 | 🟡 部分 | 客户端 2 份合并为 1 份（`utils.calcBMR`）；云函数保留 1 份作为服务端真源 |

### 第二轮整体优化（2026-12-09 追加）

| 项 | 内容 | 验证 |
|---|---|---|
| 首页性能 | 4 个数据源由串行改为 `Promise.all` 并发拉取（`refreshAll`） | 代码审查 |
| 食物搜索 | 700+ 条关键字搜索预建小写索引，自定义食物变更时失效重算 | 代码审查 |
| 数据一致性 | 食谱页添加记录改走 `addFoodRecord`，与首页/知识库/条码/语音统一，断网也不丢 | 代码审查 |
| 表单可用性 | 「我的」页昵称/年龄/身高/体重/目标体重改为「标签 + 输入 + 单位」行 | 预览截图 |
| 清空数据 | 「清空记录」补上饮水/运动缓存与今日汇总 | 代码审查 |
| 文案 | AI 页副标题缩短，避免 375 宽下换行挤压 | 预览截图 |
| 界面预览 | 新增 `preview/`：静态渲染 6 个页面 + 2 张预览图 | 截图核对 |
| 修复 | 食谱餐次显示英文（改用 `MEAL_NAMES`） | 预览截图 |

### 第三轮：界面视觉体系（2026-12-09）

参考 GitHub 上热度最高的几个移动端 UI 体系，抽取共同设计语言后落到项目上：

| 参考项目 | Star | 借鉴点 |
|---|---|---|
| [youzan/vant](https://github.com/youzan/vant) | 24.4k | 白卡片 + 浅灰底 + 8–12px 圆角 + Cell 分隔线 |
| [airyland/vux](https://github.com/airyland/vux) | 17.4k | 分组卡片与列表行间距节奏 |
| [jd-opensource/nutui](https://github.com/jd-opensource/nutui) | 6.5k | 胶囊按钮、渐变主色、标签 chip |
| [konstaui/konsta](https://github.com/konstaui/konsta) | 4.3k | iOS 风格的分组卡片与柔和投影 |
| [umicro/uView](https://github.com/umicro/uView) | 4.2k | 750rpx 栅格下的卡片留白与圆角取值 |

**落地规则（统一令牌）**

| 维度 | 取值 |
|---|---|
| 卡片圆角 | 24rpx（大卡 28rpx） |
| 卡片投影 | `0 8rpx 24rpx rgba(31,41,55,.06)` |
| 主色渐变 | `135deg, #667eea → #764ba2` |
| 胶囊按钮 | 999rpx |
| 列表分隔 | `1rpx solid #f1f3f8`，末项无边框 |
| 卡片间距 | 24rpx 外边距、32rpx 内边距 |

**改动内容**

- 首页：热量卡改 28rpx 圆角 + 品牌色投影；周统计三分栏带分隔线；快捷入口改 3 列栅格白卡；主 CTA 改紫色胶囊
- 食谱 / 运动 / 计划 / 我的：卡片统一白底 + 圆角 + 投影；搜索栏改浅灰胶囊；按钮统一胶囊
- tabBar：新增 5 组线稿图标（灰 / 紫两态），`tools/make-tabbar-icons.py` 可重新生成
- 修正：紫色渐变卡片（食谱用户卡）只统一圆角投影，不覆写底色

### 第四轮：液态玻璃视觉重构（2026-12-09）

用户反馈上一版配色偏"灰白"，改为 Apple Liquid Glass 风格。参考：

| 参考项目 | Star | 借鉴点 |
|---|---|---|
| [rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react) | 6.9k | Apple Liquid Glass 的 Web 实现：半透明折射、模糊、高光分层 |
| [Kyant0/AndroidLiquidGlass](https://github.com/Kyant0/AndroidLiquidGlass) | 5.0k | 玻璃层与底色的明暗关系 |
| [KuekHaoYang/KVideo](https://github.com/KuekHaoYang/KVideo) | 4.3k | Liquid Glass 设计语言的整站落地 |
| [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) | 2.9k | 玻璃控件的边缘高光处理 |
| [AndrewPrifer/liquid-dom](https://github.com/AndrewPrifer/liquid-dom) | 2.6k | 浏览器端玻璃组件结构 |
| [0kzh/glisse](https://github.com/0kzh/glisse) | 2.4k | iOS 26 风格配色与层次 |
| [naughtyduk/liquidGL](https://github.com/naughtyduk/liquidGL) | 1.1k | 折射/色散效果的近似做法 |

**设计规则**

| 维度 | 取值 |
|---|---|
| 背景 | 四角五彩光晕（紫 `#7C5CFF` / 青 `#22D3EE` / 粉 `#F472B6` / 蓝 `#60A5FA`）+ 浅底渐变 |
| 玻璃面板 | `linear-gradient(150deg, 白52% → 淡紫34% → 紫42%)` |
| 模糊 | `backdrop-filter: blur(26px) saturate(185%)` |
| 高光边 | `1rpx solid rgba(255,255,255,.72)` + `inset 0 1rpx 0 rgba(255,255,255,.92)` |
| 投影 | `0 14rpx 34rpx rgba(76,66,150,.18)` |
| 主按钮 | `#7C5CFF → #6366F1 → #A855F7` 渐变 + 内高光 |
| 导航/标签栏 | 半透明白 + 背景模糊（原生栏改为同色系浅底近似） |

**平台说明**：uni-app 没有 WebGL shader 能力，采用 CSS 近似实现。`backdrop-filter` 在 H5 与 App 的 webview 均可用；微信小程序需 iOS 完整支持、低端安卓会退化为半透明纯色面板——这种情况下界面仍可用，只是失去模糊层次。

### 第五轮：合规与功能补齐（2026-12-09）

| 项 | 内容 | 验证 |
|---|---|---|
| iOS 隐私描述 | 补 `NSCameraUsageDescription`、`NSPhotoLibraryUsageDescription`（原先只有麦克风，会导致 App Store 拒审） | manifest.json |
| 隐私同意流程 | 首次启动弹出隐私说明，同意后写入本地标记；不同意可跳转隐私政策页 | App.vue |
| 删除云端数据 | 「我的」页新增入口，按 userId 清空 4 个集合，二次确认 + 结果提示 | 代码审查 |
| 离线补同步 | 断网写入失败的记录打 `pendingSync` 标记，下次加载自动补传 | 代码审查 |
| 记录可编辑 | 首页记录行新增编辑按钮，可改名称与热量；本地与云端同步更新 | 预览 + 代码审查 |
| 图片压缩 | 上传前压缩到长边 1000px / JPEG 0.78，避免超出云函数入参上限 | 代码审查 |
| 营养数据标识 | 知识库详情页标注「营养成分按分类估算，热量为实测值」 | 预览 |
| 冒烟测试 | 新增 `tools/test-data.mjs`：13 项断言覆盖食物库完整性与 BMR/BMI/三餐分配公式 | `node tools/test-data.mjs` |

**静态校验**：33 个文件（21 个 JS + 12 个 Vue 脚本块）通过 `node --check`，0 失败。

### 与方案的三处偏差（均有原因）

| 偏差 | 原因 |
|---|---|
| 未新建 `common/logger.js` | 清理后仅剩错误路径的 `console.error/warn`，新建一个只有注释用途的模块会变成新的死代码；待接入错误上报时再建 |
| TDEE 保留客户端一份 | 离线兜底需要；已把 plan.vue 的实现替换为 `utils.calcBMR`，不再是第二套公式 |
| Git tag `v1.1.0-opt` 未创建 | 沙箱禁止写入 `.git/refs`，需在完整权限下补执行：`git tag v1.1.0-opt` |

### 待办：存量 `userId='local'` 数据清洗

执行前先备份，再按 §3.1 的二选一处理：

```js
// 只读盘点（uniCloud 控制台或云函数内执行）
const db = uniCloud.database();
const { total } = await db.collection('food_records').where({ userId: 'local' }).count();
console.log('待处理：', total);
```

---

## 0. 方案摘要

### 0.1 一句话

> 先止血（0.5 天，修掉会丢数据的 2 个洞），再建防线（2 天，把权限关进云函数），最后还技术债（3–5 天，拆大文件、立规范）。

### 0.2 三期总览

| 期 | 主题 | 内容 | 工期 | 交付物 | 可独立上线 |
|---|---|---|---|---|---|
| 一 | **止血** | userId 断链、死代码、日志、Git 快照 | 0.5 天 | 修补后的可运行版本 | ✅ |
| 二 | **安全与一致性** | 权限模型改造、TDEE 单一真源、依赖清理 | 1.5–2.5 天 | 越权不可达 + 计算一致 | ✅ |
| 三 | **工程质量** | 权限精简、页面拆分、样式体系、ESLint | 3–5 天 | 可持续维护的代码库 | ✅ |

### 0.3 为什么是这个顺序

| 顺序 | 理由 |
|---|---|
| 止血在前 | P0-2 是**正在发生**的数据丢失，每多放一天，孤儿数据多一批；且它修复成本最低（1 小时） |
| 安全在中 | 权限改造要动数据访问层，必须在止血后做，否则会同时改两个变量，问题不可归因 |
| 重构在后 | 拆页面会让 diff 变大，先做会掩盖 P0 修复的效果；且重构不改变行为，不阻塞上线 |

### 0.4 预期收益

| 指标 | 现状 | 方案完成后 |
|---|---|---|
| 用户记录静默丢失 | 4 个入口必然触发 | 0 |
| 越权读取全库 | 任何客户端可读 | 不可达（非白名单全拒） |
| 计算结果漂移源 | 3 处 TDEE 实现 | 1 处 |
| 超 800 行文件 | 4 个 | 0 |
| 硬编码色值 | 566 处 | < 50 处 |
| 静态检查 | 无 | ESLint + pre-commit |
| 死代码 / 模板残留 | 4 类 11 个文件 | 0 |

---

## 1. 优化目标与验收基线

### 1.1 功能目标

| 编号 | 目标 | 验收方式 |
|---|---|---|
| G1 | 任意录入入口写入的记录，换设备后仍可见 | 双设备登录同一 userId 测试 |
| G2 | 删除记录后云端无残留 | 云端查 `_id` 应 0 条 |
| G3 | 未授权客户端无法读写他人数据 | 用无 token 请求直接调 SDK 应被拒 |
| G4 | 计划页与首页热量目标一致 | 同一画像下两处数值相等 |
| G5 | 生产包无 debug 日志 | 全局检索 `console.` 仅剩错误上报 |

### 1.2 工程目标

| 编号 | 目标 | 验收方式 |
|---|---|---|
| E1 | 单文件 ≤ 800 行 | `Get-ChildItem -Recurse *.vue` 全量断言 |
| E2 | 颜色走变量 | 页面内 `#[0-9a-f]{3,8}` 计数 < 50 |
| E3 | 提交前自动检查 | `git commit` 时 eslint 失败即阻断 |
| E4 | 数据文件可校验 | 食物库 700 条、字段完整性的脚本断言 |

### 1.3 明确不做

- 不迁移 TypeScript（收益低于成本，团队若后续要做需单独立项）
- 不重做 UI / 视觉稿
- 不引入状态管理库（当前 Options API + 本地存储够用）
- 不接入推送、支付、社交登录等新能力

---

## 2. 优先级模型

按「影响 × 成本」四象限，只做前两象限：

|  | 低成本 | 高成本 |
|---|---|---|
| **高影响** | 🔥 **先做**：P0-2 userId、T1-2 清死代码、T1-3 日志 | 📅 **排期**：P0-1 权限、P1-8 拆页面 |
| **低影响** | ⚡ **顺手做**：转义、命名统一、tabBar 图标 | 🕐 **暂缓**：TS 迁移、国际化、主题系统 |

---

## 3. 阶段一：止血（0.5 天）

### 3.1 T1-1 修复 userId 断链 🔴

**目标**：所有录入入口写入的记录，userId 与当前用户一致。

#### 方案对比

| 方案 | 做法 | 优点 | 缺点 |
|---|---|---|---|
| A | 4 个入口各传 `userId` | 改动直观 | 治标，第 5 个入口还会漏 |
| B | `addFoodRecord` 内部兜底 userId | 集中 | 只能覆盖走该函数的入口 |
| **C（推荐）** | **底层 `local-records.js` 兜底 + 4 个入口显式传参** | 双保险，新入口自动正确 | 改动 5 个文件 |

#### 具体改动

**① 底层兜底（根治）** —— `common/local-records.js`

```diff
- import { buildRecord, startOfDayISO } from './utils';
+ import { getUserId } from './storage';
+ import { buildRecord, startOfDayISO } from './utils';

  export function addLocalFoodRecord(record) {
    const records = getLocalFoodRecords();
-   const next = [buildRecord(record, 'local'), ...records];
+   // 兜底：调用方不传 userId 时，一律取当前设备用户
+   const next = [buildRecord({ ...record, userId: record.userId || getUserId() }, ''), ...records];
    setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, next);
    return next[0];
  }
```

> 依赖检查：`storage.js` 不引用 `local-records.js`，无循环依赖。

**② 中间层用上已算出的 userId** —— `common/records.js:37`

```diff
  export async function addFoodRecord(record) {
    const userId = getUserId();
-   const localRecord = addLocalFoodRecord({ ...record, synced: false, localOnly: true });
+   const localRecord = addLocalFoodRecord({ ...record, userId, synced: false, localOnly: true });
```

**③ 4 个入口显式传参（可读性 + 防御）**

| 文件 | 行 | 改动 |
|---|---|---|
| `pages/index/index.vue` | 471 | `addFoodRecord({ ...record, userId: getUserId() })` |
| `pages/knowledge/knowledge.vue` | 337 | 同上 |
| `pages/barcode/barcode.vue` | 392 | 同上 |
| `pages/voice/voice.vue` | 339 | 同上 |

#### 存量脏数据清洗

先**只读盘点**，确认量级后再决定处置（见 §9 决策点 2）：

```js
// 在 uniCloud 控制台「数据库 - 数据查询」执行（只读）
const db = uniCloud.database();
const res = await db.collection('food_records')
  .where({ userId: 'local' })
  .count();
console.log('待处理条数：', res.total);
```

处置二选一（执行前**先导出一份 JSON 备份**）：

```js
// 选项 A：单人使用 → 认领给当前设备用户
await db.collection('food_records')
  .where({ userId: 'local' })
  .update({ userId: '<你的真实 userId>' });

// 选项 B：多人混用无法区分 → 直接清除
await db.collection('food_records')
  .where({ userId: 'local' })
  .remove();
```

**验收标准**

- [ ] 4 个入口各录 1 条 → 云端 `userId` 均为真实值
- [ ] 清缓存重新登录 → 4 条记录全部可见
- [ ] 删除任一条 → 云端 `where({_id})` 返回 0

**风险**：低。改动均在写入层，不改变读取路径。

---

### 3.2 T1-2 死代码与模板残留清理 🧹

| 对象 | 路径 | 处置 | 判定依据 |
|---|---|---|---|
| 拼写错误空目录 | `uniCloud-aliyun/cloudfunctions/recongnizeFood/` | 删除 | 0 文件，HBuilderX 会当云函数识别 |
| 未引用配置 | `uniCloud-aliyun/cloudfunctions/common/baidu-config.js` | 删除 | 无任何 `require` |
| 模板 schema ×5 | `database/foreign/local/type/opendb-contacts/unicloud-db-test.schema.json` | 删除 | 模板自带示例；3 个还带 `//` 注释 |
| 未用模块 | `uni_modules/uni-id-common/`、`uni_modules/uni-config-center/` | **暂留**（阶段二决策） | 若接 uni-id 则启用，否则删 |

执行命令（建议逐条确认后再跑）：

```powershell
Remove-Item 'uniCloud-aliyun\cloudfunctions\recongnizeFood' -Recurse -Force
Remove-Item 'uniCloud-aliyun\cloudfunctions\common\baidu-config.js' -Force
Remove-Item 'uniCloud-aliyun\database\foreign.schema.json',
            'uniCloud-aliyun\database\local.schema.json',
            'uniCloud-aliyun\database\type.schema.json',
            'uniCloud-aliyun\database\opendb-contacts.schema.json',
            'uniCloud-aliyun\database\unicloud-db-test.schema.json' -Force
```

**验收**：`uniCloud-aliyun/cloudfunctions` 下只剩 4 个函数 + 必要的 `common`；`database` 下只剩 5 个业务 schema + `db_init.json`。

---

### 3.3 T1-3 日志治理

新建统一出口，替换 15 处 `console.*`：

```js
// common/logger.js
const isDev = process.env.NODE_ENV !== 'production';

export const log = {
  info: (...args) => isDev && console.log('[SmartEat]', ...args),
  warn: (...args) => isDev && console.warn('[SmartEat]', ...args),
  // 错误在线上也要留，但统一前缀，便于后续接上报
  error: (...args) => console.error('[SmartEat]', ...args)
};
```

| 位置 | 数量 | 处置 |
|---|---|---|
| `App.vue` 生命周期 | 3 | 删除 |
| `pages/index/index.vue` | 3 | 删除或降级为 `log.info` |
| `recognizeFood/index.js` | 9 | 改为 `console.error` 仅保留异常路径 |

**验收**：生产构建后全局检索 `console.log` = 0。

---

### 3.4 T1-4 版本快照

```powershell
git add -A
git commit -m "feat: 完成 100 项优化并修复 userId 断链"
git tag v1.1.0-opt
```

**验收**：`git status` 干净；`git log --oneline` 至少 2 条。

---

## 4. 阶段二：安全与一致性（1.5–2.5 天）

### 4.1 T2-1 权限模型改造 🔴

当前问题：schema 权限全开 + userId 客户端自造，客户端 `where` 过滤不是安全边界。

#### 三套方案对比

| 方案 | 做法 | 工期 | 安全等级 | 适用 |
|---|---|---|---|---|
| **A 快速降险** | 仅关闭 `delete`/`update`，保留 read/create | 0.5 天 | ⭐☆☆ | 演示/课程作业 |
| **B 云函数代理（推荐）** | schema 权限全 `false`，所有读写走云函数 + 设备 token | 2 天 | ⭐⭐⭐ | 正式上线，无需账号体系 |
| **C 完整 uni-id** | 接入手机号/微信登录，schema 用 `auth.uid` 表达式 | 3–5 天 | ⭐⭐⭐⭐ | 有多端账号需求 |

> 推荐 B：既堵死越权，又不被迫先做登录产品（登录涉及用户协议、验证码费用、账号找回等一串需求）。

#### 方案 B 实施步骤

**步骤 1：schema 全关**

```json
// uniCloud-aliyun/database/food_records.schema.json
"permission": {
  "read": false,
  "create": false,
  "update": false,
  "delete": false
}
```

5 个业务集合统一处理。`db_init.json` 中对应的 `permission` 同步改为 `false`。

**步骤 2：新增统一数据代理云函数 `dataApi`**

```text
cloudfunctions/dataApi/
├── index.js          # 路由入口，校验 token 后分发
├── package.json
└── handlers/
    ├── record.js     # listToday / add / remove
    ├── water.js
    ├── exercise.js
    └── plan.js
```

接口契约（客户端只认这一层）：

| action | 参数 | 返回 |
|---|---|---|
| `record.listToday` | `date` | `{ list: [] }` |
| `record.add` | `record` | `{ id }` |
| `record.remove` | `id` | `{ removed: n }` |
| `water.listToday` / `add` / `remove` | … | … |
| `exercise.…` | … | … |
| `plan.save` / `get` | … | … |

**步骤 3：设备 token**

```js
// dataApi/index.js 核心逻辑（示意）
const crypto = require('crypto');

function sign(uid) {
  const ts = Date.now();
  const payload = `${uid}.${ts}`;
  const sig = crypto.createHmac('sha256', process.env.APP_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

exports.main = async (event) => {
  const { token, action, payload } = event;
  const uid = verifyToken(token);          // 验签 + 30 天有效期
  if (!uid) return { code: 401, msg: '未授权' };
  return handlers[action](uid, payload);   // uid 由服务端注入，客户端无法伪造
};
```

**步骤 4：客户端改造**

| 文件 | 改动 |
|---|---|
| `common/records.js` | 3 处 `db.collection(...)` → `uniCloud.callFunction({ name: 'dataApi', data: { action: 'record.add', payload } })` |
| `common/water-records.js` | 同上（3 处） |
| `common/exercise-records.js` | 同上（4 处） |
| `pages/plan/plan.vue` | 2 处 |
| `pages/recipe/recipe.vue` | 1 处 |
| `pages/user/user.vue` | 2 处 |
| `pages/ai-assistant/ai-assistant.vue` | 1 处 |

**验收标准**

- [ ] 用无 token 的裸请求直接调 `uniCloud.database()` → 全部返回权限错误
- [ ] 正常 App 流程全部可用（录入/查询/删除/计划保存）
- [ ] 伪造 token → 401
- [ ] 登录态过期 → 自动回到登录流程（可先只做 Toast 提示）

**风险**：中。触碰所有数据访问点，需完整回归 11 个页面。建议在新分支实施，回归通过再合并。

---

### 4.2 T2-2 TDEE 单一真源

**现状**：`common/utils.js:47`、`generatePlan/index.js:38`、`pages/plan/plan.vue:363` 三份实现。

**决策**：以**云函数为唯一真源**，客户端只展示。

```diff
// pages/plan/plan.vue
- calculateTdee(profile) { ... 30 行公式 ... }
+ async loadPlan() {
+   const res = await uniCloud.callFunction({ name: 'generatePlan', data: { profile, goalType } });
+   this.planResult = res.result.data;   // tdee / dailyCalories / macros 全部来自服务端
+ }
```

**离线降级**：断网时展示上次计划结果 + 「离线数据，可能不是最新」提示，不在本地重算。

**若必须保留本地计算**（离线优先场景），则抽出共享模块 `common/nutrition-calc.js`，云端复制一份，并加一致性测试：

```js
// scripts/check-nutrition-formula.js —— 本地跑，比对两份实现
const cases = [
  { gender: 'male',   age: 25, height: 175, weight: 70 },
  { gender: 'female', age: 30, height: 160, weight: 55 },
  { gender: 'male',   age: 45, height: 180, weight: 90 }
];
// 对每个 case 断言 |client.tdee - cloud.tdee| === 0
```

**验收**：同一画像下，计划页、首页目标、云函数返回值三处数值完全相等。

---

### 4.3 T2-3 `uni_modules` 处置

| 分支 | 条件 | 动作 |
|---|---|---|
| 走方案 C（uni-id） | 产品确认要账号体系 | 启用两个模块，配置 `uni-config-center` 的 `uni-id` 参数 |
| 走方案 B（云函数代理） | 短期不做账号 | **删除**两个模块，减少 10 个死文件 |

**验收**：`git ls-files uni_modules | wc -l` 与实际需求一致（0 或真实启用）。

---

## 5. 阶段三：工程质量（3–5 天）

### 5.1 T3-1 Android 权限精简

| 权限 | 建议 | 理由 |
|---|---|---|
| `CAMERA` | 保留 | 拍照识别 |
| `RECORD_AUDIO` | 保留 | 语音记录 |
| `INTERNET` / `ACCESS_NETWORK_STATE` | 保留 | 必需 |
| `VIBRATE` | 保留（可选） | 交互反馈 |
| `READ_LOGS` | **删除** | 无权读取他人日志，审核必问 |
| `MOUNT_UNMOUNT_FILESYSTEMS` | **删除** | 系统级权限，应用市场敏感 |
| `GET_ACCOUNTS` | **删除** | 未使用账号同步 |
| `READ_PHONE_STATE` | **删除** | 未读取设备标识 |
| `WRITE_SETTINGS` | **删除** | 未修改系统设置 |
| `CHANGE_WIFI_STATE` / `ACCESS_WIFI_STATE` | **删除** | 未做 Wi-Fi 相关功能 |
| `CHANGE_NETWORK_STATE` | **删除** | 未切换网络状态 |
| `FLASHLIGHT` | **删除** | 扫码闪光灯由 `uni.scanCode` 原生控制 |
| `WAKE_LOCK` | 视上传实现 | 若无长任务可删 |

**验收**：`manifest.json` 权限数从 14 降至 ≤ 6，重新打包无功能回归。

### 5.2 T3-2 大页面拆分

| 原文件 | 行数 | 拆分方案 |
|---|---|---|
| `recipe.vue` | 1,201 | `RecipeCard` / `RecipeDetailModal` / `RecipeSearchBar` / `PreferencePanel` + 页面壳（目标 ≤ 300 行） |
| `index.vue` | 1,133 | `TodaySummary` / `QuickActions` / `RecordList` / `WaterQuickAdd` / `AiFab` |
| `ai-assistant.vue` | 1,036 | `ChatBubble` / `QuickQuestionChips` / `TypingIndicator` |
| `barcode.vue` | 857 | `BarcodeResultCard` / `NutritionTable` / `ManualEntryForm` |

**拆分原则**

1. 一次只拆一个文件，拆完跑一遍手动回归
2. 组件只接收 props / 抛 emit，不直接读 `uniCloud`
3. 样式随组件走，类名前缀统一（`rec-` / `idx-`），避免 scoped 冲突
4. 拆分不改变 DOM 结构（便于用截图对比验证）

**验收**：4 个文件均 ≤ 800 行；页面视觉与拆分前像素级一致。

### 5.3 T3-3 样式体系（二选一，需决策）

| 方案 | 做法 | 成本 | 收益 |
|---|---|---|---|
| **A 真启用** | 页面 `<style scoped lang="scss">`，用 `$zs-*` 逐页替换 | 1.5 天 | 换主题只改 1 处；新增页面自动统一 |
| **B 删除令牌** | 删除 `uni.scss` 中 17 个 `$zs-*`，保留 uni-app 默认变量 | 0.2 天 | 消除"看起来有设计系统"的误解 |

> 建议：先做 A 的**最小闭环**——只让新建组件用 `lang="scss"`，存量页面在拆分时顺带替换（与 T3-2 合并做，边际成本低）。

**验收**：`#[0-9a-f]{3,8}` 硬编码从 566 降至 < 50。

### 5.4 T3-4 静态检查与提交钩子

```json
// package.json（新增，仅用于工程工具，不参与 uni-app 构建）
{
  "private": true,
  "scripts": {
    "lint": "eslint pages common components --ext .js,.vue",
    "lint:fix": "eslint pages common components --ext .js,.vue --fix"
  },
  "devDependencies": {
    "eslint": "^8.57.0",
    "eslint-plugin-vue": "^9.20.0",
    "vue-eslint-parser": "^9.4.0"
  }
}
```

`.eslintrc.cjs` 关键配置：

```js
module.exports = {
  env: { browser: true, es2021: true },
  extends: ['plugin:vue/vue3-recommended', 'eslint:recommended'],
  globals: { uni: 'readonly', getApp: 'readonly', uniCloud: 'readonly', plus: 'readonly' },
  rules: {
    'no-unused-vars': ['error', { args: 'after-used' }],   // ← 正是 P0-2 这类问题
    'no-console': ['warn', { allow: ['error', 'warn'] }],
    'vue/multi-word-component-names': 'off'
  }
};
```

接入 husky + lint-staged 后，`git commit` 时自动拦截。

**验收**：故意写一个未使用变量 → commit 被拒。

### 5.5 T3-5 数据导出补全

```diff
- export function getExportData() {
-   return JSON.stringify({ exportedAt: ..., records: getLocalFoodRecords() }, null, 2);
- }
+ export function getExportData() {
+   return JSON.stringify({
+     exportedAt: new Date().toISOString(),
+     profile: getUserProfile(),
+     food: getLocalFoodRecords(),
+     water: getLocalWaterRecords(),      // 新增
+     exercise: getLocalExerciseRecords(),// 新增
+     plan: getWeightPlan(),              // 新增
+     version: 2                          // 便于后续格式演进
+   }, null, 2);
+ }
```

**验收**：导出的 JSON 含 5 个区块，条数与页面显示一致。

---

## 6. 排期

| 天 | 内容 | 产出 |
|---|---|---|
| D1 上午 | T1-1 userId、T1-4 Git 快照 | 止血版本 + tag |
| D1 下午 | T1-2 死代码、T1-3 日志 | 干净仓库 |
| D2 | T2-1 步骤 1–2（schema 关闭 + dataApi 骨架） | 权限生效 |
| D3 | T2-1 步骤 3–4（token + 客户端改造）+ 全量回归 | 越权不可达 |
| D4 | T2-2 TDEE 合并 + T2-3 依赖处置 | 计算一致 |
| D5 | T3-1 权限精简 + T3-5 导出补全 | 合规 + 完整性 |
| D6–D7 | T3-2 拆分 recipe / index | 两个大文件瘦身 |
| D8 | T3-3 样式 + T3-4 ESLint | 规范落地 |

> 可根据评审结果裁剪：若只求"能安全上线"，做到 D4 即可（约 3.5 天）。

---

## 7. 风险登记

| 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|
| 权限改造后设备 token 丢失导致老用户数据不可见 | 中 | 高 | token 与 userId 一起持久化；首次升级做一次「重新绑定」引导 |
| schema 关闭后遗漏某处客户端直连，功能静默失败 | 中 | 高 | 改造期开启 DB 请求日志，逐个比对调用点；建立 `grep uniCloud.database` 清单 |
| 存量 `userId='local'` 数据误删 | 中 | 高 | 执行前导出 JSON 备份；先 count 再操作 |
| 拆页面引入回归 | 中 | 中 | 一次一个文件；用截图对比；组件只做展示不做逻辑 |
| `uni.scss` 改 SCSS 后编译变慢 | 低 | 低 | 仅新组件使用；必要时限制作用范围 |
| 无 CI 导致修改无人把关 | 高 | 中 | 至少本地 husky 钩子；后续接 GitHub Actions |

---

## 8. 验收清单（DoD）

### 阶段一

- [ ] 4 个入口记录云端 userId 正确
- [ ] 清缓存后记录可见
- [ ] 删除后云端无残留
- [ ] 空目录、死配置、模板 schema 已删除
- [ ] 生产构建无 `console.log`
- [ ] 已提交并打 tag

### 阶段二

- [ ] 5 个集合权限为 `false`（或表达式）
- [ ] 无 token 直连被拒
- [ ] 11 个页面功能全通过回归
- [ ] 计划页 / 首页 / 云函数三处热量一致
- [ ] `uni_modules` 处置完成

### 阶段三

- [ ] 权限 ≤ 6 条，重新打包无回归
- [ ] 4 个文件 ≤ 800 行
- [ ] 硬编码色值 < 50
- [ ] `npm run lint` 零 error
- [ ] commit 钩子生效
- [ ] 导出 JSON 含 5 区块

---

## 9. 需要决策的 3 件事

| # | 决策点 | 选项 | 建议 |
|---|---|---|---|
| 1 | 权限改造走哪条路 | A 快速降险 / **B 云函数代理** / C 完整 uni-id | **B**：不依赖账号体系也能达到"越权不可达" |
| 2 | 存量 `userId='local'` 数据 | A 认领给当前用户 / B 清除 / C 先备份再定 | 若为单人自用设备选 **A**；多设备混用选 **B+备份** |
| 3 | 样式体系 | **A 真启用 SCSS** / B 删令牌 | **A**，但只在拆分新组件时顺带做，不单独排期 |

---

## 10. 改动文件汇总

| 阶段 | 新增 | 修改 | 删除 |
|---|---|---|---|
| 一 | `common/logger.js` | `local-records.js`、`records.js`、4 个页面、`App.vue` | 空目录 `recongnizeFood`、`common/baidu-config.js`、5 个模板 schema |
| 二 | `cloudfunctions/dataApi/*` | 5 个 schema、`db_init.json`、7 个数据访问文件、`plan.vue` | `uni_modules` 两个模块（走方案 B 时） |
| 三 | `package.json`、`.eslintrc.cjs`、4–14 个组件、`scripts/` | `manifest.json`、`records.js`、4 个大页面、`uni.scss` | 无 |

---

*本方案与 [SCAN-REPORT.md](SCAN-REPORT.md) 配套使用：报告回答"有什么问题"，方案回答"怎么改、按什么顺序改、改到什么程度算完"。*
