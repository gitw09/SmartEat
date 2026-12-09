# 智食光 SmartEat

基于 uni-app + Vue 3 + uniCloud 的智能饮食记录与健康管理应用。

## 功能

- 拍照识别食物并记录热量
- 内置 7 大类、700 种本地食物知识库，支持搜索、分类和自定义食物
- 本地账号、数据导出与隐私政策
- 首页快捷记录与条形码扫码记食
- 条形码接入 Open Food Facts 查询商品营养信息，并支持手动兜底
- 语音记录食物，自动识别“两个鸡蛋和一碗米饭”等表达并计算热量
- 本周摄入概览
- 按身体数据生成个性化食谱方案
- 运动记录与今日热量消耗统计
- 减脂计划计算与保存
- 多目标训练计划：减脂、增肌、维持
- 饮水记录与运动 MET 消耗计算，形成摄入消耗闭环
- AI 营养师对话（规则匹配版，可替换为真实大模型接口）

## 项目结构

```text
SmartEat/
  pages/            页面
  common/           公共常量、工具与存储封装
  components/       可复用组件
  uniCloud-aliyun/  uniCloud 云函数与数据库
  static/           静态资源
```

## 运行

1. 使用 HBuilderX 打开 `SmartEat` 目录。
2. 在 HBuilderX 中关联并选择 uniCloud 阿里云服务空间。
3. 上传 `recognizeFood`、`barcodeQuery`、`voiceRecognize` 和 `generatePlan` 云函数。
4. 将 `uniCloud-aliyun/database/food_records.schema.json` 同步到云端数据库。
5. 同步 `water_records.schema.json` 和 `exercise_records.schema.json`。
6. 运行到浏览器、App 或小程序。

## 密钥配置

百度识别密钥不要提交到仓库。请将真实密钥配置到云函数的环境变量中，或在 uniCloud 中使用安全配置中心，参考 [.env.example](.env.example)。

## 条形码扫码

条形码页面使用 `uni.scanCode` 调起摄像头，并通过 `barcodeQuery` 云函数请求 Open Food Facts 免费开放数据库；Open Food Facts 无需 API Key。云函数内置了少量本地测试条码，可在无网络或查询不到时验证流程。

测试条码：

- `6901234567890`：智食光测试纯牛奶
- `3017620422003`：Nutella 测试商品

需要在 HBuilderX 中上传 `uniCloud-aliyun/cloudfunctions/barcodeQuery`，并把 `uniCloud-aliyun/database/food_records.schema.json` 同步到云端数据库。数据库 schema 中 `source` 字段用于标记记录来源，条码记录统一为 `barcode`。

## 语音记录

语音页面使用 `uni.getRecorderManager()` 录制 WAV 音频，并通过 `voiceRecognize` 云函数调用百度短语音识别标准版。云函数识别出文本后，会根据 `food-map.js` 中的食物映射表解析数量和单位，再保存到 `food_records`，`source` 统一为 `voice`。

需要在 `voiceRecognize` 云函数中配置 `BAIDU_API_KEY` 和 `BAIDU_SECRET_KEY` 环境变量。录音默认使用 16000 采样率、单声道、WAV 格式，最长 15 秒。

百度语音识别配置步骤：

1. 登录百度智能云控制台，完成实名认证。
2. 创建应用，选择“语音技术”并开通“短语音识别标准版”。
3. 在应用详情中获取 `API Key` 和 `Secret Key`。
4. 在 uniCloud 云函数 `voiceRecognize` 的环境变量中配置 `BAIDU_API_KEY` 和 `BAIDU_SECRET_KEY`。
5. 上传云函数后，使用“我吃了两个鸡蛋和一碗米饭”进行测试。

## 训练目标

“我的”页面支持 `cut`、`bulk`、`maintain` 三种目标，并保存到 `users.goalType`。计划页会调用 `generatePlan` 云函数计算 TDEE、每日热量和营养素分配，首页根据已保存计划展示不同颜色卡片。

## 饮水与运动消耗

首页可快速记录 `+200ml`、`+300ml`、`+500ml`，饮水历史保存在 `water_records` 集合。运动记录使用 MET 公式：

```text
消耗热量 = MET × 体重(kg) × 时长(小时)
```

运动记录写入 `exercise_records`，首页会读取今日运动消耗并从饮食摄入中扣除。

## 优化清单

当前迭代的 100 项优化进度见 [OPTIMIZATIONS.md](OPTIMIZATIONS.md)。
