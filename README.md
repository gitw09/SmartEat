# 智食光 SmartEat

基于 **uni-app + Vue 3 + uniCloud** 的智能饮食记录与健康管理应用：拍照记录、700 条食物库、减脂计划、运动与饮水闭环。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Vue](https://img.shields.io/badge/Vue-3-42b883.svg)](https://vuejs.org)
[![uni-app](https://img.shields.io/badge/uni--app-Vue3-667eea.svg)](https://uniapp.dcloud.net.cn)

## 界面预览

> 预览为静态渲染（真实 template + 真实 CSS + 示例数据），不是真机截图。

![首页 / 食谱 / 运动](preview/screen-1.png)

![计划 / 我的 / AI 营养师](preview/screen-2.png)

## 功能

- **拍照识别**：拍照或选图，压缩后调用百度菜品识别，确认后记入热量
- **食物知识库**：内置 7 大类、700 条本地食物数据，支持搜索、分类、自定义食物
- **条形码记食**：接入 Open Food Facts，查询不到时支持手动录入兜底
- **语音记食**：语音转文字 + 数量单位解析（如「两个鸡蛋和一碗米饭」）
- **计划与目标**：减脂 / 增肌 / 维持三种目标，按 TDEE 生成每日热量与三大营养素
- **运动与饮水**：MET 公式计算消耗，饮水与运动记录形成「摄入 - 消耗」闭环
- **AI 营养师**：当前为规则匹配版本，可替换为真实大模型接口
- **记录可编辑**：名称、热量随时修改，支持删除
- **离线可用**：断网也能写入，联网后自动补传
- **数据管理**：本地账号、JSON 导出、清空本地、删除云端数据
- **隐私合规**：首次启动隐私告知、iOS 相机/相册/麦克风用途描述

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | uni-app（Vue 3，Options API） |
| 后端 | uniCloud 阿里云：客户端直连 + 4 个云函数 |
| 第三方 | 百度 AI（菜品识别 / 短语音识别）、Open Food Facts（免 Key） |
| 界面 | 液态玻璃（Liquid Glass）风格：玻璃面板 + 光晕背景 |

## 项目结构

```text
SmartEat/
├── pages/                    11 个页面
├── common/                   公共模块：storage / records / utils / constants ...
├── components/               可复用组件
├── uniCloud-aliyun/
│   ├── cloudfunctions/       recognizeFood / barcodeQuery / voiceRecognize / generatePlan
│   └── database/             5 个业务 schema
├── static/tabbar/            tabBar 图标
├── preview/                  界面静态预览（HTML + 截图）
├── tools/                    辅助脚本：图标生成、数据测试、密钥扫描
├── App.vue / main.js / pages.json / manifest.json
├── SCAN-REPORT.md            代码扫描报告
├── OPTIMIZATION-PLAN.md      优化方案与执行记录
└── OPTIMIZATIONS.md          100 项优化清单
```

## 快速开始

1. 用 **HBuilderX** 打开项目目录
2. 关联并选择 uniCloud 阿里云服务空间
3. 上传云函数：`recognizeFood`、`barcodeQuery`、`voiceRecognize`、`generatePlan`
4. 同步数据库 schema：`food_records`、`water_records`、`exercise_records`、`users`、`diet_plans`
5. 运行到浏览器、App 或小程序

### 密钥配置

不要把真实密钥提交到仓库。百度密钥通过云函数环境变量注入：

| 变量 | 用于 |
|---|---|
| `BAIDU_API_KEY` | `recognizeFood`、`voiceRecognize` |
| `BAIDU_SECRET_KEY` | `recognizeFood`、`voiceRecognize` |

参考 [.env.example](.env.example)，在 HBuilderX 的云函数「环境变量 / 安全配置中心」里配置。

## 开发与检查

```bash
# 数据与公式冒烟测试（13 项断言）
node tools/test-data.mjs

# 公开前的敏感信息扫描
node tools/check-secrets.mjs

# 重新生成界面预览（改动页面后可跑，输出 preview/）
node preview/build.mjs

# 重新生成 tabBar 图标（需 Pillow）
python tools/make-tabbar-icons.py
```

## 说明文档

- [SCAN-REPORT.md](SCAN-REPORT.md) — 全量代码扫描：问题分级、证据、影响
- [OPTIMIZATION-PLAN.md](OPTIMIZATION-PLAN.md) — 优化方案、执行记录与待办
- [OPTIMIZATIONS.md](OPTIMIZATIONS.md) — 100 项优化清单

## 已知限制

- 数据库当前依赖客户端生成的 `userId`，尚未接入 uni-id；上线前建议改为云函数代理或账号体系
- 食物库营养成分按分类估算，热量为实测值
- AI 营养师尚为规则匹配版
- 微信小程序需在 `manifest.json` 填入自己的 `mp-weixin.appid`

## 许可证

[MIT](LICENSE) © 2026 gitw09
