<template>
  <view class="page">
    <view class="hero">
      <view class="scanner-icon">
        <uni-icons type="scan" size="44" color="#ffffff"></uni-icons>
      </view>
      <text class="hero-title">条形码记录</text>
      <text class="hero-subtitle">{{ result || showManual ? '信息已就绪' : '等待扫描' }}</text>
      <button class="scan-button" :disabled="scanning || loading" @tap="startScan">
        <uni-icons type="scan" size="20" color="#ffffff"></uni-icons>
        {{ scanning ? '正在打开相机...' : '开始扫码' }}
      </button>
      <view class="current-code">
        <text class="code-label">当前条码</text>
        <text class="code-value">{{ barcode || '尚未扫码' }}</text>
      </view>
    </view>

    <view class="state-card loading" v-if="loading">
      <view class="loading-dot"></view>
      <text>正在查询食物信息...</text>
    </view>

    <view class="notice" v-if="notice && !loading">
      {{ notice }}
    </view>

    <view class="result-card" v-if="result">
      <view class="result-header">
        <view class="product-main">
          <text class="product-name">{{ result.name }}</text>
          <text class="product-brand" v-if="result.brand">{{ result.brand }}</text>
        </view>
        <view class="source-badge">{{ sourceLabel }}</view>
      </view>

      <view class="calorie-block">
        <view class="calorie-main">
          <text class="calorie-value">{{ result.caloriePer100g }}</text>
          <text class="calorie-unit">千卡 / 100g</text>
        </view>
        <image
          v-if="result.imageUrl"
          class="product-image"
          :src="result.imageUrl"
          mode="aspectFill"
        ></image>
      </view>

      <view class="nutrition-grid">
        <view class="nutrition-item">
          <text class="nutrition-value">{{ result.nutrition.protein }}g</text>
          <text class="nutrition-label">蛋白质</text>
        </view>
        <view class="nutrition-item">
          <text class="nutrition-value">{{ result.nutrition.fat }}g</text>
          <text class="nutrition-label">脂肪</text>
        </view>
        <view class="nutrition-item">
          <text class="nutrition-value">{{ result.nutrition.carbs }}g</text>
          <text class="nutrition-label">碳水</text>
        </view>
        <view class="nutrition-item">
          <text class="nutrition-value">{{ result.nutrition.fiber }}g</text>
          <text class="nutrition-label">膳食纤维</text>
        </view>
      </view>

      <view class="serving-row">
        <text class="serving-label">本次份量</text>
        <view class="stepper">
          <view class="step-button" @tap="changeServing(-50)">-</view>
          <view class="step-value">
            <text>{{ servingGrams }}</text>
            <text class="step-unit">克</text>
          </view>
          <view class="step-button" @tap="changeServing(50)">+</view>
        </view>
        <text class="serving-calorie">≈ {{ servingCalorie }} 千卡</text>
      </view>

      <view class="meta-row">
        <text class="meta-label">条形码</text>
        <text class="meta-value">{{ result.barcode }}</text>
      </view>
      <view class="meta-row" v-if="result.servingSize">
        <text class="meta-label">规格</text>
        <text class="meta-value">{{ result.servingSize }}</text>
      </view>

      <button class="save-button" :disabled="isSaving" @tap="saveRecord">
        {{ isSaving ? '保存中...' : '保存到今日记录' }}
      </button>
      <button class="rescan-button" @tap="resetPage">重新扫码</button>
    </view>

    <view class="manual-card" v-if="showManual">
      <view class="manual-header">
        <text class="manual-title">手动录入</text>
        <text class="manual-barcode">{{ manualForm.barcode }}</text>
      </view>

      <view class="form-item">
        <text class="form-label">食物名称</text>
        <input class="form-input" v-model="manualForm.name" placeholder="例如：全麦面包" />
      </view>
      <view class="form-item">
        <text class="form-label">品牌（可选）</text>
        <input class="form-input" v-model="manualForm.brand" placeholder="例如：XX 食品" />
      </view>
      <view class="form-grid">
        <view class="form-item">
          <text class="form-label">热量 / 100g</text>
          <input class="form-input" type="number" v-model="manualForm.caloriePer100g" placeholder="0" />
        </view>
        <view class="form-item">
          <text class="form-label">蛋白质 g</text>
          <input class="form-input" type="digit" v-model="manualForm.protein" placeholder="0" />
        </view>
        <view class="form-item">
          <text class="form-label">脂肪 g</text>
          <input class="form-input" type="digit" v-model="manualForm.fat" placeholder="0" />
        </view>
        <view class="form-item">
          <text class="form-label">碳水 g</text>
          <input class="form-input" type="digit" v-model="manualForm.carbs" placeholder="0" />
        </view>
      </view>

      <view class="serving-row">
        <text class="serving-label">本次份量</text>
        <view class="stepper">
          <view class="step-button" @tap="changeServing(-50)">-</view>
          <view class="step-value">
            <text>{{ servingGrams }}</text>
            <text class="step-unit">克</text>
          </view>
          <view class="step-button" @tap="changeServing(50)">+</view>
        </view>
        <text class="serving-calorie">≈ {{ manualServingCalorie }} 千卡</text>
      </view>

      <view class="switch-row">
        <view>
          <text class="switch-title">保存到食物知识库</text>
          <text class="switch-desc">下次扫到同一条码可直接使用</text>
        </view>
        <switch :checked="saveToKnowledge" color="#4CAF50" @change="onSaveToKnowledgeChange" />
      </view>

      <button class="save-button" :disabled="isSaving" @tap="saveRecord">
        {{ isSaving ? '保存中...' : '保存自定义食物' }}
      </button>
      <button class="rescan-button" @tap="resetPage">重新扫码</button>
    </view>

    <view class="empty-card" v-if="!loading && !result && !showManual">
      <text class="empty-title">暂无查询结果</text>
      <text class="empty-desc">等待扫描结果</text>
    </view>
  </view>
</template>

<script>
import { addFoodRecord } from '../../common/records';
import { findFoodByBarcode, getUserId, saveCustomFood } from '../../common/storage';
import { getErrorMessage, showToast, uid } from '../../common/utils';

const SOURCE_LABELS = {
  'open-food-facts': 'Open Food Facts',
  'local-test': '本地测试数据',
  'local-knowledge': '本地知识库'
};

function createManualForm() {
  return {
    name: '',
    brand: '',
    caloriePer100g: '',
    protein: '',
    fat: '',
    carbs: '',
    barcode: ''
  };
}

export default {
  data() {
    return {
      barcode: '',
      scanning: false,
      loading: false,
      isSaving: false,
      notice: '',
      result: null,
      showManual: false,
      servingGrams: 100,
      saveToKnowledge: true,
      manualForm: createManualForm()
    };
  },
  computed: {
    sourceLabel() {
      if (!this.result) return '';
      return SOURCE_LABELS[this.result.sourceDetail] || '条码查询';
    },
    servingCalorie() {
      if (!this.result) return 0;
      return this.calculateServingCalorie(this.result.caloriePer100g);
    },
    manualServingCalorie() {
      return this.calculateServingCalorie(this.manualForm.caloriePer100g);
    }
  },
  methods: {
    startScan() {
      if (this.scanning || this.loading) return;
      this.scanning = true;
      this.notice = '';

      new Promise((resolve, reject) => {
        uni.scanCode({
          scanType: ['barCode'],
          success: resolve,
          fail: reject
        });
      })
        .then((res) => {
          const code = String(res && res.result ? res.result : '').trim();
          if (!code) {
            showToast('未识别到条形码');
            return;
          }
          this.barcode = code;
          return this.queryBarcode(code);
        })
        .catch((err) => {
          const errMsg = String((err && err.errMsg) || '');
          if (errMsg.includes('cancel')) {
            showToast('已取消扫码');
            return;
          }
          uni.showModal({
            title: '扫码失败',
            content: getErrorMessage(err, '无法调用摄像头，请检查相机权限'),
            showCancel: false
          });
        })
        .finally(() => {
          this.scanning = false;
        });
    },
    async queryBarcode(code) {
      this.loading = true;
      this.result = null;
      this.showManual = false;

      try {
        const cloudRes = await uniCloud.callFunction({
          name: 'barcodeQuery',
          data: {
            barcode: code
          }
        });
        const payload = cloudRes.result || {};

        if (payload.code === 0 && payload.data) {
          this.applyResult(payload.data);
          return;
        }

        const localFood = findFoodByBarcode(code);
        if (localFood) {
          this.applyResult(this.toLocalResult(localFood, code));
          return;
        }

        if (payload.code === 1) {
          this.openManual(code, '该条码暂未收录，请手动填写食物信息');
          return;
        }

        this.openManual(code, getErrorMessage(payload, '条形码查询失败，请手动填写'));
      } catch (err) {
        console.error('barcodeQuery 调用失败：', err);
        const localFood = findFoodByBarcode(code);
        if (localFood) {
          this.applyResult(this.toLocalResult(localFood, code));
          return;
        }
        this.openManual(code, '暂时无法连接条码查询服务，请手动填写');
      } finally {
        this.loading = false;
      }
    },
    applyResult(data) {
      this.result = {
        barcode: data.barcode || this.barcode,
        name: data.name || '未命名商品',
        brand: data.brand || '',
        caloriePer100g: Math.round(Number(data.caloriePer100g) || 0),
        quantity: data.quantity || '',
        servingSize: data.servingSize || data.quantity || '',
        nutrition: this.normalizeNutrition(data.nutrition),
        imageUrl: data.imageUrl || '',
        sourceDetail: data.source || 'open-food-facts',
        sourceUrl: data.sourceUrl || ''
      };
      this.servingGrams = 100;
      this.showManual = false;
    },
    toLocalResult(food, barcode) {
      return {
        barcode,
        name: food.name,
        brand: '本地知识库',
        caloriePer100g: Number(food.calorie) || 0,
        servingSize: '100 g',
        nutrition: {
          protein: Number(food.protein) || 0,
          fat: Number(food.fat) || 0,
          carbs: Number(food.carbs) || 0,
          fiber: Number(food.fiber) || 0
        },
        imageUrl: '',
        source: 'local-knowledge',
        sourceUrl: ''
      };
    },
    normalizeNutrition(nutrition) {
      const source = nutrition || {};
      return {
        protein: Math.round((Number(source.protein) || 0) * 10) / 10,
        fat: Math.round((Number(source.fat) || 0) * 10) / 10,
        carbs: Math.round((Number(source.carbs) || 0) * 10) / 10,
        fiber: Math.round((Number(source.fiber) || 0) * 10) / 10,
        sugar: Math.round((Number(source.sugar) || 0) * 10) / 10,
        sodium: Math.round(Number(source.sodium) || 0)
      };
    },
    openManual(code, reason) {
      this.showManual = true;
      this.result = null;
      this.notice = reason;
      this.manualForm = createManualForm();
      this.manualForm.barcode = code || this.barcode;
      this.servingGrams = 100;
    },
    changeServing(step) {
      this.servingGrams = Math.min(Math.max(this.servingGrams + step, 10), 1000);
    },
    calculateServingCalorie(per100g) {
      const calorie = Number(per100g) || 0;
      return Math.round(calorie * this.servingGrams / 100);
    },
    onSaveToKnowledgeChange(event) {
      this.saveToKnowledge = event.detail.value;
    },
    async saveRecord() {
      if (this.isSaving) return;

      const isManual = this.showManual;
      const name = isManual
        ? (this.manualForm.name || '').trim()
        : (this.result && this.result.name || '').trim();
      const per100g = isManual
        ? Number(this.manualForm.caloriePer100g)
        : (this.result && this.result.caloriePer100g);
      const calorie = this.calculateServingCalorie(per100g);

      if (!name) {
        showToast('请输入食物名称');
        return;
      }
      if (!per100g || per100g <= 0) {
        showToast('请输入有效热量');
        return;
      }

      const nutrition = isManual
        ? this.normalizeNutrition({
            protein: this.manualForm.protein,
            fat: this.manualForm.fat,
            carbs: this.manualForm.carbs,
            fiber: 0,
            sugar: 0,
            sodium: 0
          })
        : this.result.nutrition;

      const barcode = (isManual ? this.manualForm.barcode : this.result.barcode) || this.barcode;
      const record = {
        name,
        calorie,
        caloriePer100g: Math.round(per100g),
        grams: this.servingGrams,
        barcode,
        source: 'barcode',
        sourceDetail: isManual ? 'manual' : this.result.sourceDetail,
        nutrition,
        servingSize: isManual ? `${this.servingGrams} g` : (this.result.servingSize || `${this.servingGrams} g`),
        imageUrl: isManual ? '' : this.result.imageUrl,
        sourceUrl: isManual ? '' : this.result.sourceUrl,
        recognizeTime: new Date(),
        userId: getUserId()
      };

      this.isSaving = true;
      try {
        if (isManual && this.saveToKnowledge) {
          saveCustomFood({
            id: uid('food'),
            name,
            aliases: [],
            barcode,
            category: 'other',
            calorie: Math.round(per100g),
            protein: nutrition.protein,
            fat: nutrition.fat,
            carbs: nutrition.carbs,
            fiber: nutrition.fiber
          });
        }

        await addFoodRecord(record);
        showToast('已添加到今日记录', 'success');
        this.resetPage();
      } catch (err) {
        showToast(getErrorMessage(err, '保存失败，请重试'));
      } finally {
        this.isSaving = false;
      }
    },
    resetPage() {
      this.barcode = '';
      this.result = null;
      this.showManual = false;
      this.notice = '';
      this.servingGrams = 100;
      this.saveToKnowledge = true;
      this.manualForm = createManualForm();
    }
  }
};
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 30rpx;
  padding-bottom: 80rpx;
  box-sizing: border-box;
}

.hero {
  background: linear-gradient(135deg, #43a047 0%, #2e7d32 100%);
  border-radius: 16rpx;
  padding: 42rpx 32rpx;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.scanner-icon {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-title {
  margin-top: 22rpx;
  font-size: 40rpx;
  font-weight: 700;
}

.hero-subtitle {
  margin-top: 10rpx;
  font-size: 24rpx;
  opacity: 0.82;
}

.scan-button {
  width: 100%;
  margin-top: 32rpx;
  background: #ffffff;
  color: #2e7d32;
  border-radius: 14rpx;
  font-size: 30rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.scan-button[disabled] {
  opacity: 0.65;
}

.current-code {
  width: 100%;
  margin-top: 24rpx;
  padding-top: 22rpx;
  border-top: 1rpx solid rgba(255, 255, 255, 0.24);
  text-align: center;
}

.code-label {
  display: block;
  font-size: 22rpx;
  opacity: 0.72;
}

.code-value {
  display: block;
  margin-top: 6rpx;
  font-size: 28rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
}

.state-card,
.notice,
.empty-card,
.result-card,
.manual-card {
  background: #ffffff;
  border-radius: 16rpx;
  margin-top: 24rpx;
}

.state-card {
  padding: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  color: #666666;
  font-size: 27rpx;
}

.loading-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #4caf50;
  animation: pulse 0.9s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.35; transform: scale(0.85); }
  50% { opacity: 1; transform: scale(1); }
}

.notice {
  padding: 24rpx 28rpx;
  color: #8a6d3b;
  background: #fff8e1;
  font-size: 25rpx;
  line-height: 1.5;
}

.result-card,
.manual-card {
  padding: 30rpx;
}

.result-header,
.manual-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20rpx;
}

.product-main {
  flex: 1;
  min-width: 0;
}

.product-name {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: #333333;
}

.product-brand {
  display: block;
  margin-top: 8rpx;
  font-size: 25rpx;
  color: #888888;
}

.source-badge {
  flex-shrink: 0;
  padding: 8rpx 14rpx;
  border-radius: 12rpx;
  background: #eef7ee;
  color: #2e7d32;
  font-size: 21rpx;
}

.calorie-block {
  margin-top: 28rpx;
  min-height: 180rpx;
  padding: 28rpx;
  background: #f5f7fa;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.calorie-main {
  display: flex;
  flex-direction: column;
}

.calorie-value {
  font-size: 58rpx;
  font-weight: 800;
  color: #2e7d32;
  line-height: 1;
}

.calorie-unit {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #777777;
}

.product-image {
  width: 150rpx;
  height: 150rpx;
  border-radius: 14rpx;
  background: #eeeeee;
  flex-shrink: 0;
}

.nutrition-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12rpx;
  margin-top: 22rpx;
}

.nutrition-item {
  padding: 20rpx 8rpx;
  background: #fafafa;
  border-radius: 12rpx;
  text-align: center;
}

.nutrition-value {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #333333;
}

.nutrition-label {
  display: block;
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #999999;
}

.serving-row {
  margin-top: 28rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.serving-label {
  font-size: 25rpx;
  color: #666666;
}

.stepper {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.step-button {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #edf3ed;
  color: #2e7d32;
  font-size: 34rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-button:active {
  opacity: 0.65;
}

.step-value {
  min-width: 92rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 700;
  color: #333333;
}

.step-unit {
  margin-left: 4rpx;
  font-size: 20rpx;
  color: #999999;
  font-weight: normal;
}

.serving-calorie {
  font-size: 26rpx;
  color: #2e7d32;
  font-weight: 700;
}

.meta-row {
  margin-top: 22rpx;
  padding-top: 22rpx;
  border-top: 1rpx solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  gap: 20rpx;
}

.meta-label {
  font-size: 24rpx;
  color: #999999;
}

.meta-value {
  flex: 1;
  text-align: right;
  font-size: 25rpx;
  color: #555555;
  word-break: break-all;
}

.manual-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #333333;
}

.manual-barcode {
  font-size: 22rpx;
  color: #888888;
}

.form-item {
  margin-top: 24rpx;
}

.form-label {
  display: block;
  margin-bottom: 12rpx;
  font-size: 24rpx;
  color: #666666;
}

.form-input {
  width: 100%;
  box-sizing: border-box;
  padding: 20rpx 22rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333333;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0 16rpx;
}

.switch-row {
  margin-top: 28rpx;
  padding: 22rpx;
  background: #f5f7fa;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.switch-title {
  display: block;
  font-size: 27rpx;
  color: #333333;
}

.switch-desc {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #999999;
}

.save-button {
  width: 100%;
  margin-top: 28rpx;
  background: linear-gradient(135deg, #43a047 0%, #2e7d32 100%);
  color: #ffffff;
  border-radius: 14rpx;
  padding: 25rpx;
  font-size: 30rpx;
  font-weight: 600;
}

.save-button[disabled] {
  opacity: 0.65;
}

.rescan-button {
  width: 100%;
  margin-top: 16rpx;
  background: #f5f7fa;
  color: #666666;
  border-radius: 14rpx;
  padding: 22rpx;
  font-size: 27rpx;
}

.empty-card {
  padding: 70rpx 30rpx;
  text-align: center;
}

.empty-title {
  display: block;
  font-size: 30rpx;
  color: #666666;
}

.empty-desc {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #999999;
}
</style>
