# 智食光 SmartEat 代码扫描报告

| 项目 | 内容 |
|---|---|
| 报告编号 | SCAN-2026-1209-01 |
| 扫描时间 | 2026-12-09 14:47 (Asia/Shanghai) |
| 扫描对象 | `D:\programme\zhishiguang\SmartEat` |
| 工程类型 | uni-app + Vue 3 + uniCloud（阿里云）· HBuilderX 工程 |
| 扫描方式 | 静态分析（全量读码 + 交叉校验），未执行构建、未连接云端 |
| 扫描范围 | 63 个源码文件 / 12,171 行（已排除 `.git`、`unpackage`、`uni_modules`） |
| 结论 | **可运行、结构清晰，但存在 2 个 P0 数据缺陷，暂不建议上线** |

> **状态更新（2026-12-09）**：本文发现的问题已按 [OPTIMIZATION-PLAN.md](OPTIMIZATION-PLAN.md) 完成第一批修复——P0-2（userId 断链）、P1-4/P1-5（死代码与模板残留）、P1-7（Android 权限）、P1-9（日志残留）已修复，提交 `7db44b7`。P0-1（数据库权限）仍待阶段二处理。以下内容保留为扫描时基线。

---

## 0. 执行摘要

### 0.1 总体评价

该项目是一个完成度较高的课程/作品级应用：11 个页面、4 个云函数、公共模块抽象完整，100 项优化清单绝大多数真实落地，密钥管理方向正确（全部走环境变量）。

但扫描发现**两类 P0 缺陷**，都会造成"用户数据静默丢失"：

1. **数据隔离形同虚设** —— 数据库权限全开 + userId 由客户端本地生成，任何持有 appid 的客户端可读写删全库。
2. **userId 写入断链** —— 4 个录入入口写入的记录 userId 落成 `'local'`，云端查询查不到、删除也删不掉，形成永久孤儿数据。

> 这两条不是"优化项"，而是会导致线上事故的缺陷，建议优先于任何新功能。

### 0.2 风险分布

| 等级 | 数量 | 含义 |
|---|---|---|
| 🔴 P0（阻断上线） | 2 | 数据丢失 / 越权，必须修 |
| 🟡 P1（应排期） | 10 | 一致性、可维护性、合规风险 |
| 🟢 P2（可选） | 6 | 体验与工程化改进 |
| ✅ 良好实践 | 4 | 已验证做得对的地方 |

### 0.3 优先做这 5 件事

| 序 | 事项 | 原因 | 预估工作量 |
|---|---|---|---|
| 1 | 修复 `addFoodRecord` 的 userId 断链 + 4 个入口传参 | 直接导致记录丢失 | S（1 小时） |
| 2 | 收紧 schema 权限（先改表达式，再上 uni-id） | 越权访问全库 | M（1 天） |
| 3 | 清理死代码与模板残留 | 降低误解与误提交风险 | S（1 小时） |
| 4 | 合并三份 TDEE 实现 | 计算结果漂移 | S（2 小时） |
| 5 | 提交 Git 快照 | 当前 36 个改动无版本历史 | S（10 分钟） |

---

## 1. 扫描方法与边界

### 1.1 方法

- 全量枚举文件并统计体积、行数、类型分布
- 逐文件读取核心模块（`common/*`、4 个云函数、11 个页面中的关键逻辑段）
- 对关键链路做**交叉校验**：写入点 ↔ 读取点 ↔ 删除点 ↔ schema 字段
- 正则/AST 级检索：路由跳转、云函数调用、硬编码色值、日志残留、秘钥明文
- 与 `README.md`、`OPTIMIZATIONS.md` 的声称逐条核对

### 1.2 不在本次范围

| 项 | 说明 |
|---|---|
| 真实构建 / 打包 | 需 HBuilderX，未执行 |
| 真机 / 模拟器运行 | 未执行，交互类问题无法验证 |
| 云端 schema 实际生效值 | 需在 uniCloud 控制台核对，本报告依据仓库内 `*.schema.json` |
| 百度 AI / Open Food Facts 接口实测 | 需密钥与配额，未调用 |
| 视觉与 UI 走查 | 未渲染页面 |

### 1.3 如何复现关键结论

```powershell
# P0-2：检查 4 个入口是否传 userId
Select-String -Path 'pages\*\*.vue' -Pattern 'addFoodRecord\(' -Context 0,6

# 确认 addFoodRecord 中 userId 未被使用
Get-Content 'common\records.js' | Select-Object -Skip 35 -First 8

# P1-5：确认 uni.scss 变量零引用
Select-String -Path 'pages\*\*.vue','App.vue' -Pattern '\$zs-'
```

---

## 2. 工程全景

### 2.1 技术栈

| 层 | 选型 |
|---|---|
| 前端框架 | uni-app（Vue 3，Options API 风格） |
| 运行时 | app-plus / H5 / 小程序（manifest 已配置四个平台） |
| 后端 | uniCloud 阿里云版：`uniCloud.database()` 客户端直连 + 4 个云函数 |
| 第三方 | 百度 AI（食物识别 / 短语音识别）、Open Food Facts（条码查询，免 Key） |
| 鉴权 | **无**（本地 localSession，自造 userId） |
| 构建 | HBuilderX 内置编译器（无根 package.json / 无 npm scripts） |

### 2.2 规模度量

| 指标 | 数值 |
|---|---|
| 源码文件数 | 63 |
| 代码与配置总行数 | 12,171 |
| `.vue` | 13 个 / 8,187 行 |
| `.js` | 21 个 / 3,030 行 |
| 页面逻辑分布 | 模板 1,603 / 脚本 2,641 / **样式 3,729** |
| 云函数 | 4 个 / 1,336 行 |
| 数据库 schema | 10 个（业务 5 + 模板残留 5） |
| 内置食物库 | 700 条（7 类 × 100） |

> 观察：**样式行数（3,729）超过脚本行数（2,641）**，占页面总行数 46%。这些 CSS 全部内联在单文件组件里，且颜色硬编码，是后续最重的维护负担。

### 2.3 目录结构

```text
SmartEat/
├── pages/                       11 个页面（8,028 行）
│   ├── index/index.vue          首页：拍照识别 + 今日概览（1,133）
│   ├── recipe/recipe.vue        食谱推荐（1,201）
│   ├── exercise/exercise.vue    运动记录（649）
│   ├── plan/plan.vue            减脂计划（749）
│   ├── user/user.vue            我的 / 设置 / 导出（591）
│   ├── ai-assistant/            AI 营养师对话（1,036）
│   ├── knowledge/               食物知识库（707）
│   ├── barcode/                 条码记录（857）
│   ├── voice/                   语音记录（733）
│   ├── water/                   饮水记录（318）
│   └── privacy/                 隐私政策（54）
├── common/                      公共模块（11 文件 / 1,640 行）
│   ├── food-db-full.js          700 条食物数据（769）
│   ├── recipes.js               食谱数据（123）
│   ├── storage.js               存储封装 + 食物检索（146）
│   ├── records.js               食物记录：本地+云端双写（143）
│   ├── utils.js                 计算/格式化/记录构造（125）
│   ├── exercise-records.js      运动记录（113）
│   ├── water-records.js         饮水记录（70）
│   ├── constants.js             常量与 MET 表（94）
│   ├── local-records.js         本地记录（29）
│   ├── session.js               本地会话（28）
│   └── food-db.js               对 food-db-full 的再导出（1）
├── components/ai-icon/          AI 悬浮按钮（64 行）
├── uniCloud-aliyun/
│   ├── cloudfunctions/          recognizeFood / barcodeQuery / voiceRecognize / generatePlan
│   └── database/                5 业务 schema + db_init + 5 模板残留
├── App.vue / main.js / pages.json / manifest.json / uni.scss
└── README.md / OPTIMIZATIONS.md / SCAN-REPORT.md（本报告）
```

### 2.4 数据集合与云函数映射

| 集合 | 写入方 | 读取方 | schema 权限 |
|---|---|---|---|
| `food_records` | records.js、recipe.vue、ai-assistant.vue、4 个云函数回写 | index / knowledge / plan | 全开（含 delete） |
| `water_records` | water-records.js | 首页、饮水页 | 全开 |
| `exercise_records` | exercise-records.js | 首页、运动页 | 全开 |
| `users` | user.vue | plan / recipe / generatePlan | 读/建/改开，禁删 |
| `diet_plans` | plan.vue | plan.vue | 读/建/改开，禁删 |

| 云函数 | 职责 | 入参 | 出参 |
|---|---|---|---|
| `recognizeFood` | 百度菜品识别，返回菜名+热量 | `imageBase64` | `{ name, calorie, confidence }` |
| `barcodeQuery` | Open Food Facts 查询条码 | `barcode` | `{ name, caloriePer100g, nutrition }` |
| `voiceRecognize` | 百度短语音 → 文本 → 食物解析 | `audioBase64, cuid` | `{ text, items[], calorie }` |
| `generatePlan` | TDEE + 目标热量 + 三大营养素 | `goalType, profile/userId` | `{ tdee, dailyCalories, macros }` |

---

## 3. 发现详情

### 3.1 🔴 P0-1 数据库权限全开，userId 无鉴权

**位置**：`uniCloud-aliyun/database/*.schema.json`、`common/storage.js:33`

**现象**

业务集合权限配置：

| schema | read | create | update | delete |
|---|---|---|---|---|
| `food_records` | ✅ | ✅ | ✅ | ✅ |
| `exercise_records` | ✅ | ✅ | ✅ | ✅ |
| `water_records` | ✅ | ✅ | ✅ | ✅ |
| `users` | ✅ | ✅ | ✅ | ❌ |
| `diet_plans` | ✅ | ✅ | ✅ | ❌ |

`userId` 来源（`common/storage.js`）：

```js
export function getUserId() {
  // 从 localStorage 读取，不存在则用 uid('user') 生成并持久化
}
```

**影响**

- 任何持有 appid 的客户端（反编译 HBuilderX 包即可获得）可**读全库**：所有用户的饮食、体重、目标数据。
- `delete: true` 的集合可被批量删空，且服务端无任何身份校验。
- 即使前端 `where({ userId })` 过滤，攻击者只需改请求参数即可绕过 —— 过滤发生在客户端，不是安全边界。

**建议**（按成本从低到高）

1. 短期：`delete` 改为 `false`，或改为表达式 `"{doc.userId == auth.uid}"`（需配合 uni-id，否则 `auth.uid` 为 null 会全拒）。
2. 中期：接入 `uni-id-common`（项目里已有该模块但未启用），登录后以 `auth.uid` 作为唯一 userId，schema 全面改为 `auth.uid` 表达式。
3. 迁移：存量 `userId='local'` 数据需一次性认领或清理。

**工作量**：M（1 天，含迁移脚本）

---

### 3.2 🔴 P0-2 userId 断链，4 个入口写入的记录成为孤儿

**位置**：`common/records.js:37`，及 4 个调用页面

```js
// common/records.js
export async function addFoodRecord(record) {
  const userId = getUserId();            // ← 第 37 行：算出来了
  const localRecord = addLocalFoodRecord({ ...record, synced: false, localOnly: true });
  // ...下面从未使用 userId
}
```

而 `addLocalFoodRecord` 内部：

```js
// common/local-records.js:11
const next = [buildRecord(record, 'local'), ...records];   // ← userId 兜底成 'local'
```

`buildRecord` 的签名为 `buildRecord(record, userId)`，展开顺序是 `{ id, userId: userId || '', createdAt, ...record }` —— 只要调用方没显式传 `userId`，就会被兜底成 `'local'`。

**受影响的 4 个入口**（均未传 userId）：

| 入口 | 位置 | 场景 |
|---|---|---|
| 首页快捷记录 | `pages/index/index.vue:471` | 点"最近吃过"直接加 |
| 知识库记录 | `pages/knowledge/knowledge.vue:337` | 食物详情页"记一笔" |
| 条码记录 | `pages/barcode/barcode.vue:392` | 扫码后保存 |
| 语音记录 | `pages/voice/voice.vue:339` | 语音解析后保存 |

**对比**：首页拍照确认那条路径是对的（`index.vue:493` 传了 `getUserId()`），所以是**部分正确、部分错误**，测试时容易被"刚好有记录显示"掩盖。

**影响链**

```text
写入：userId = 'local' ──► 云端 food_records 落库 userId='local'
读取：where({ userId: getUserId() }) ──► 查不到（本地缓存还在，所以当场看不出来）
删除：where({ _id, userId: getUserId() }) ──► 匹配不到，云端记录删不掉
结果：换设备 / 清缓存 → 记录消失；云端孤儿数据永久累积
```

**修复建议**

```js
// common/records.js
export async function addFoodRecord(record) {
  const userId = getUserId();
  const localRecord = addLocalFoodRecord({ ...record, userId, synced: false, localOnly: true });
  ...
}

// 4 个入口统一改为
await addFoodRecord({ ...record, userId: getUserId() });
// 或者直接在 addLocalFoodRecord 内部用 getUserId() 兜底，彻底消除调用方心智负担
```

同时补一条历史数据修复：把 `food_records` 中 `userId='local'` 的存量记录按设备/时间认领或清理。

**工作量**：S（1 小时，含验证）

---

### 3.3 🟡 P1 问题清单

| # | 问题 | 证据 | 影响 | 建议 | 工作量 |
|---|---|---|---|---|---|
| P1-1 | **TDEE/BMR 公式存在三份实现**，且边界不一致：云函数用 `Math.max(...,1200)` 硬编码，`utils.js` 用 `CALORIE_FLOOR` 常量，`plan.vue` 又独立实现一套 | `common/utils.js:47`、`uniCloud-aliyun/cloudfunctions/generatePlan/index.js:38`、`pages/plan/plan.vue:363` | 三处任一处改动即产生计算结果漂移；用户会看到"计划页和目标页热量不一致" | 以云函数为唯一真源，客户端只做展示；或抽出共享公式包 | S |
| P1-2 | **食物库只有热量是真实值**，蛋白质/脂肪/碳水/纤维按分类写死默认值 | `common/food-db-full.js:732` `CATEGORY_DEFAULTS` | 700 条食物中 600+ 的营养素是估算值；若后续做营养分析会得出错误结论 | UI 上标注"营养为估算"，或补真实数据源 | M |
| P1-3 | **`uni.scss` 54 个变量零引用**（含 17 个新增 `$zs-*` 设计令牌），页面全部纯 CSS | `uni.scss`；11 个页面均为 `<style scoped>`，无 `lang="scss"` | 优化清单第 10 项"抽出主题色变量"名义完成、实际未生效；改主题色需改 75 处 | 加 `lang="scss"` 逐步替换，或删除未用变量避免误导 | M |
| P1-4 | **云函数配置三份副本 + 一个死文件**：`common/baidu-config.js` 无人 `require`，另两份哈希不同；存在空目录 `recongnizeFood`（拼写错误） | `uniCloud-aliyun/cloudfunctions/` | HBuilderX 会把空目录识别为云函数并报错；三份配置易漏改 | 删空目录、删死文件，配置统一到 `uni-config-center` | S |
| P1-5 | **数据库目录 5 个模板残留**：`foreign`/`local`/`type`（带 `//` 注释，非严格 JSON）、`opendb-contacts`、`unicloud-db-test` | `uniCloud-aliyun/database/` | 同步到云端会创建 5 个无意义空集合；带注释的文件可能导入失败 | 直接删除 | S |
| P1-6 | **`uni_modules` 中 `uni-id-common` + `uni-config-center` 未被任何云函数引用**，但已入 Git | 全库检索无 `require` 引用 | 10 个文件、若干 KB 的死依赖；让后来者误以为已接入登录 | 删除或真正接入 | S |
| P1-7 | **Android 权限申请过宽**：`READ_LOGS`、`MOUNT_UNMOUNT_FILESYSTEMS`、`GET_ACCOUNTS`、`READ_PHONE_STATE`、`WRITE_SETTINGS`、`CHANGE_WIFI_STATE` | `manifest.json:25-42` | 应用商店审核需逐条说明用途，多数用不到会被拒或降权；用户会看到过量权限提示 | 只保留 CAMERA / RECORD_AUDIO / INTERNET / VIBRATE | S |
| P1-8 | **单文件组件过大**：`recipe.vue` 1,201 行、`index.vue` 1,133、`ai-assistant.vue` 1,036、`barcode.vue` 857 | 页面体量表（§4.1） | 改动风险高、复用困难、IDE 卡顿 | 抽出 `food-card`、`record-list`、`nutrition-form` 等组件 | L |
| P1-9 | **`console.log` 残留 15 处**（App.vue 3 / index.vue 3 / recognizeFood 9） | `App.vue:4,19,22` 等 | 生产包泄露内部信息、日志噪音 | 统一走 logger 或构建时剔除 | S |
| P1-10 | **无静态检查**：没有根 `package.json`、ESLint、CI | 仓库根目录 | P0-2 这类"变量算了没用"的问题本可被 `no-unused-vars` 直接拦下 | 引入 ESLint（哪怕是 HBuilderX 外部跑）+ pre-commit | M |

### 3.4 🟢 P2 建议项

| # | 观察 | 说明 |
|---|---|---|
| P2-1 | 数据导出只含食物记录 | `common/records.js:138` `getExportData()` 仅导出 `localFoodRecords`，饮水/运动/计划均未导出 —— 用户点"导出数据"会以为拿到全部 |
| P2-2 | tabBar 无图标 | `pages.json:86-107` 五项均无 `iconPath`，App/H5 呈现纯文字底栏，观感偏简陋 |
| P2-3 | 写入路径不统一 | `recipe.vue:607` 绕过 `records.js` 直接 `db.add()`，不写本地缓存，离线场景与其他入口表现不一致 |
| P2-4 | 命名不一致 | 语音链路用户标识叫 `cuid`（`voice.vue:251`、`voiceRecognize/index.js:409`），其余全叫 `userId` |
| P2-5 | 隐私政策页仅 54 行 | 需法务核对是否覆盖个人信息收集、第三方 SDK（百度 AI）告知、数据出境等合规要点 |
| P2-6 | `getTodayLocalRecords` 时区处理 | `startOfDayISO()` 用本地午夜转 UTC 字符串再比较，逻辑自洽但跨时区旅行时有边界风险，建议存本地日期字符串 |

### 3.5 ✅ 已验证的良好实践

| 项 | 证据 |
|---|---|
| **密钥管理正确** | 三个云函数均 `process.env.BAIDU_API_KEY`，仓库无明文；`.env.example` 为占位符；`.gitignore` 排除 `.env*` 但放行示例 |
| **构建产物未入库** | `.gitignore` 含 `unpackage/`、`.hbuilderx/`；`git ls-files unpackage` 返回 0 |
| **路由零死链** | `pages.json` 声明 11 页，全库 8 个 `navigateTo` 目标 100% 命中 |
| **样式单位统一** | 1,086 处 `rpx`，0 处 `px`，未出现响应式单位混用 |

---

## 4. 代码度量

### 4.1 页面体量表（单位：行）

| 页面 | 合计 | 模板 | 脚本 | 样式 | 评价 |
|---|---|---|---|---|---|
| recipe.vue | 1,201 | 360 | 273 | 563 | ⚠️ 样式占 47% |
| index.vue | 1,133 | 176 | 343 | 609 | ⚠️ 样式占 54% |
| ai-assistant.vue | 1,036 | 181 | 379 | 471 | ⚠️ 脚本最重 |
| barcode.vue | 857 | 161 | 280 | 411 | ⚠️ |
| plan.vue | 749 | 145 | 392 | 207 | ⚠️ 脚本占 52% |
| voice.vue | 733 | 85 | 293 | 350 | 可接受 |
| knowledge.vue | 707 | 179 | 171 | 352 | 可接受 |
| exercise.vue | 649 | 151 | 185 | 308 | 可接受 |
| user.vue | 591 | 93 | 241 | 252 | 可接受 |
| water.vue | 318 | 49 | 82 | 182 | ✅ |
| privacy.vue | 54 | 23 | 2 | 24 | ✅ |
| **合计** | **8,028** | **1,603** | **2,641** | **3,729** | — |

### 4.2 样式硬编码

| 指标 | 数值 |
|---|---|
| `uni.scss` 定义变量 | 54 个 |
| 页面实际引用变量 | **0 处** |
| 硬编码色值 | 566 处 / 67 种 |
| 最高频色值 | `#667eea` 75 次（恰好等于 `$zs-primary`） |
| `rpx` / `px` | 1,086 / 0（✅ 统一） |

### 4.3 其他度量

| 指标 | 数值 |
|---|---|
| 内置食物条目 | 700（7 类 × 100，格式 `名称\|别名\|热量`） |
| 食物营养字段 | 仅热量逐条真实，其余按分类默认 |
| 运动 MET 类型 | 12 种 |
| 日志残留 | 15 处 |
| 云函数平均体量 | 266 行/个（4 个函数共 1,062 行） |
| 最大云函数 | `voiceRecognize/index.js` 463 行 |

---

## 5. 文档与实现一致性核对

| 文档声称 | 实际情况 | 结论 |
|---|---|---|
| README："内置 7 大类、**700 种**本地食物知识库" | 实为 700 条（7×100） | ✅ 准确 |
| README："条形码接入 Open Food Facts 并支持手动兜底" | `barcodeQuery/index.js` 有本地测试条码兜底 | ✅ 准确 |
| README："按身体数据生成个性化食谱方案" | 云端 `generatePlan` + 本地 `utils.calcBMR` 两套并存 | ⚠️ 功能在，实现重复 |
| OPTIMIZATIONS 第 10 项："uni.scss 抽出主题色、间距、圆角变量" | 变量已定义，**页面零引用** | ❌ 名义完成 |
| OPTIMIZATIONS 第 97 项："密钥改为环境变量并移除硬编码" | 三个函数均已 `process.env` | ✅ 准确 |
| OPTIMIZATIONS 第 99 项："schema 字段与代码对齐" | 基本对齐，但代码写入的 `localOnly`/`synced` 未在 schema 声明 | ⚠️ 部分准确 |
| OPTIMIZATIONS 第 100 项："收紧数据库权限并补充用户隔离" | 权限**未收紧**（仍全开），隔离仅前端过滤 | ❌ 与描述不符 |
| OPTIMIZATIONS 结尾："正式上线前建议接入 uni-id" | 与本次扫描结论一致，建议提升为 P0 | ✅ 判断正确 |

---

## 6. 版本控制状态

| 项 | 状态 |
|---|---|
| 提交数 | 1（`3b72fe9 Initial commit`） |
| 未提交改动 | 36 个（M 17 / ?? 19，含本报告） |
| 未跟踪的关键内容 | 整个 `common/`、`components/`、5 个新页面、`.editorconfig`、`README.md`、`OPTIMIZATIONS.md` |

> 风险：本轮 100 项优化的成果**全部只存在于工作区**，一次误操作即可丢失。

---

## 7. 修复路线图

### 第一期：止血（0.5 天）

- [ ] P0-2 修复 userId 断链（`records.js:37` + 4 个入口）
- [ ] 清理存量 `userId='local'` 脏数据
- [ ] P1-4 删除空目录 `recongnizeFood` 与死文件 `common/baidu-config.js`
- [ ] P1-5 删除 5 个模板 schema
- [ ] P1-9 清理 `console.log`
- [ ] **提交一次 Git 快照**

### 第二期：安全与一致性（1.5 天）

- [ ] P0-1 收紧 schema 权限（`delete` 先关，再改表达式）
- [ ] P0-1 接入 `uni-id`（复用已有 `uni_modules`），userId 统一为 `auth.uid`
- [ ] P1-1 合并 TDEE 三份实现，客户端只留展示
- [ ] P1-6 启用或删除 `uni-id-common` / `uni-config-center`

### 第三期：工程质量（3–5 天）

- [ ] P1-7 精简 Android 权限，重新核对应用市场要求
- [ ] P1-8 拆分 4 个大页面（优先 `recipe`、`index`）
- [ ] P1-3 `uni.scss` 令牌真正生效（`lang="scss"`）或删除
- [ ] P1-10 引入 ESLint + pre-commit
- [ ] P2-1 数据导出补全饮水/运动/计划

---

## 8. 附录

### 8.1 完整源码文件清单

| 文件 | 行数 | 说明 |
|---|---|---|
| `pages/recipe/recipe.vue` | 1,201 | 食谱推荐 |
| `pages/index/index.vue` | 1,133 | 首页 |
| `pages/ai-assistant/ai-assistant.vue` | 1,036 | AI 营养师 |
| `pages/barcode/barcode.vue` | 857 | 条码记录 |
| `common/food-db-full.js` | 769 | 700 条食物数据 |
| `pages/plan/plan.vue` | 749 | 减脂计划 |
| `pages/voice/voice.vue` | 733 | 语音记录 |
| `pages/knowledge/knowledge.vue` | 707 | 食物知识库 |
| `pages/exercise/exercise.vue` | 649 | 运动记录 |
| `pages/user/user.vue` | 591 | 我的 |
| `uniCloud-aliyun/cloudfunctions/voiceRecognize/index.js` | 463 | 语音识别 |
| `pages/water/water.vue` | 318 | 饮水记录 |
| `uniCloud-aliyun/cloudfunctions/voiceRecognize/food-map.js` | 274 | 语音食物映射 |
| `uniCloud-aliyun/cloudfunctions/barcodeQuery/index.js` | 231 | 条码查询 |
| `uniCloud-aliyun/cloudfunctions/recognizeFood/index.js` | 197 | 食物识别 |
| `uniCloud-aliyun/cloudfunctions/generatePlan/index.js` | 171 | 计划生成 |
| `common/storage.js` | 146 | 存储封装 |
| `common/records.js` | 143 | 食物记录 |
| `common/utils.js` | 125 | 工具与计算 |
| `common/recipes.js` | 123 | 食谱数据 |
| `common/exercise-records.js` | 113 | 运动记录 |
| `pages.json` | 109 | 路由与 tabBar |
| `common/constants.js` | 94 | 常量与 MET 表 |
| `App.vue` | 93 | 全局样式与生命周期 |
| `common/water-records.js` | 70 | 饮水记录 |
| `manifest.json` | 77 | 应用配置 |
| `pages/privacy/privacy.vue` | 54 | 隐私政策 |
| `common/local-records.js` | 29 | 本地记录 |
| `common/session.js` | 28 | 本地会话 |
| `OPTIMIZATIONS.md` | 129 | 优化清单 |
| `README.md` | 86 | 项目说明 |
| `uni.scss` | 80 | 设计变量（未生效） |

### 8.2 检查项覆盖矩阵

| 检查维度 | 覆盖 | 结论 |
|---|---|---|
| 秘钥与敏感信息 | ✅ | 无明文，全环境变量 |
| 路由完整性 | ✅ | 11 页全部可达，无死链 |
| 数据隔离 | ✅ | P0-1 不通过 |
| 写入/读取/删除一致性 | ✅ | P0-2 不通过 |
| 重复实现 | ✅ | TDEE ×3、营养默认值 |
| 死代码 / 残留 | ✅ | 空目录、死配置、模板 schema、未用模块 |
| 依赖健康度 | ⚠️ | 无 package.json，依赖无法分析 |
| 日志与调试残留 | ✅ | 15 处 |
| 样式工程化 | ✅ | 566 处硬编码、54 变量零引用 |
| 构建与 CI | ❌ | 无任何自动化 |
| 权限合规（移动端） | ✅ | 申请过宽 |
| 文档一致性 | ✅ | 2 项与描述不符 |

---

*本报告基于静态分析生成。P0-1 的实际风险取决于云端 schema 的最终生效配置，建议登录 uniCloud 控制台核对一次后确认。*
