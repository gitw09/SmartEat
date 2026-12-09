<template>
  <view class="container">
    <view class="section">
      <view class="section-title">
        <uni-icons type="target" size="24" :color="goalMeta.color"></uni-icons>
        <text>我的训练目标</text>
      </view>

      <view class="goal-card">
        <view class="goal-item">
          <text class="goal-label">目标类型</text>
          <picker :range="goalTypeNames" :value="goalTypeIndex" @change="onGoalTypeChange">
            <view class="picker-value">
              <text>{{ goalTypeName }}</text>
              <uni-icons type="right" size="18" color="#999999"></uni-icons>
            </view>
          </picker>
        </view>

        <view class="goal-item">
          <text class="goal-label">当前体重</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.currentWeight" placeholder="请输入当前体重" />
            <text class="goal-unit">kg</text>
          </view>
        </view>

        <view class="goal-item">
          <text class="goal-label">{{ goalType === 'bulk' ? '目标增重体重' : '目标体重' }}</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.targetWeight" placeholder="请输入目标体重" />
            <text class="goal-unit">kg</text>
          </view>
        </view>

        <view class="goal-item">
          <text class="goal-label">计划周期</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.duration" placeholder="预计几周" />
            <text class="goal-unit">周</text>
          </view>
        </view>
      </view>
    </view>

    <view class="profile-warning" v-if="hasPlanInputs && !profileReady">
      <uni-icons type="info" size="18" color="#FF9800"></uni-icons>
      <text>请先在“我的”页面完善性别、年龄、身高和体重</text>
    </view>

    <view class="section" v-if="hasPlanInputs && profileReady">
      <view class="section-title">
        <uni-icons type="trending-up" size="24" :color="goalMeta.color"></uni-icons>
        <text>计划详情</text>
      </view>

      <view class="result-card" :class="'plan-' + goalType">
        <view class="result-item">
          <text class="result-label">{{ deltaLabel }}</text>
          <text class="result-value highlight">{{ Math.abs(weightDelta).toFixed(1) }} kg</text>
        </view>
        <view class="result-item">
          <text class="result-label">{{ weeklyChangeLabel }}</text>
          <text class="result-value">{{ weeklyChange }} kg</text>
        </view>
        <view class="result-item">
          <text class="result-label">{{ calorieAdjustmentLabel }}</text>
          <text class="result-value">{{ calorieAdjustmentText }} 千卡</text>
        </view>
        <view class="result-item">
          <text class="result-label">每日摄入目标</text>
          <text class="result-value highlight">{{ dailyTarget }} 千卡</text>
        </view>
        <view class="result-item">
          <text class="result-label">每日总消耗 TDEE</text>
          <text class="result-value">{{ tdee }} 千卡</text>
        </view>
        <view class="result-item">
          <text class="result-label">当前 BMI</text>
          <text class="result-value">{{ bmi || '--' }}</text>
        </view>
        <view class="result-item">
          <text class="result-label">计划开始</text>
          <text class="result-value">{{ startDate }}</text>
        </view>
        <view class="result-item">
          <text class="result-label">预计结束日期</text>
          <text class="result-value">{{ endDate }}</text>
        </view>
      </view>

      <view class="macro-card">
        <view class="macro-title">每日营养素分配</view>
        <view class="macro-grid">
          <view class="macro-item">
            <text class="macro-value">{{ macros.proteinGrams }}g</text>
            <text class="macro-label">蛋白质</text>
            <text class="macro-percent">{{ macros.ratios.protein }}%</text>
          </view>
          <view class="macro-item">
            <text class="macro-value">{{ macros.carbsGrams }}g</text>
            <text class="macro-label">碳水</text>
            <text class="macro-percent">{{ macros.ratios.carbs }}%</text>
          </view>
          <view class="macro-item">
            <text class="macro-value">{{ macros.fatGrams }}g</text>
            <text class="macro-label">脂肪</text>
            <text class="macro-percent">{{ macros.ratios.fat }}%</text>
          </view>
        </view>
      </view>

      <view class="plan-warning" v-if="goalType === 'cut' && weeklyChange > 1">
        <uni-icons type="info" size="18" color="#FF9800"></uni-icons>
        <text>每周减重超过 1kg 可能影响健康，建议放慢节奏</text>
      </view>

      <view class="plan-warning" v-if="goalType === 'bulk' && weeklyChange > 0.5">
        <uni-icons type="info" size="18" color="#FF9800"></uni-icons>
        <text>增肌期建议每周增重控制在 0.25-0.5kg</text>
      </view>

      <button class="copy-btn" @tap="copyPlan">复制计划结果</button>
    </view>

    <view class="section">
      <view class="section-title">
        <uni-icons type="lightbulb" size="24" color="#FF9800"></uni-icons>
        <text>{{ goalTypeName }}建议</text>
      </view>

      <view class="tips-card">
        <view class="tip-item" v-for="tip in goalTips" :key="tip.icon">
          <text class="tip-icon">{{ tip.icon }}</text>
          <text class="tip-text">{{ tip.text }}</text>
        </view>
      </view>
    </view>

    <view class="bottom-space">
      <button class="save-btn" :disabled="generating" @tap="savePlan">
        {{ generating ? '正在生成计划...' : '保存计划' }}
      </button>
    </view>
  </view>
</template>

<script>
import { getUserId, getUserProfile, getWeightPlan, setWeightPlan } from '../../common/storage';
import { calcBMI, calcBMR, getErrorMessage, safeNumber, showToast } from '../../common/utils';

const GOAL_TYPES = [
  { value: 'cut', label: '减脂' },
  { value: 'bulk', label: '增肌' },
  { value: 'maintain', label: '维持' }
];

const GOAL_META = {
  cut: {
    color: '#4CAF50',
    title: '减脂计划',
    macros: { protein: 35, carbs: 35, fat: 30 },
    tips: [
      { icon: '🥗', text: '保持足量蛋白质，减少精制碳水和添加糖' },
      { icon: '💧', text: '每天喝足水，帮助控制食欲' },
      { icon: '🏃', text: '有氧训练结合力量训练，保留更多肌肉' },
      { icon: '😴', text: '保证 7-8 小时睡眠，降低皮质醇水平' }
    ]
  },
  bulk: {
    color: '#FF7043',
    title: '增肌计划',
    macros: { protein: 30, carbs: 45, fat: 25 },
    tips: [
      { icon: '🍗', text: '蛋白质优先，每公斤体重建议 1.6-2.2g' },
      { icon: '🏋️', text: '以渐进超负荷力量训练为主' },
      { icon: '🍚', text: '训练后及时补充碳水和蛋白质' },
      { icon: '😴', text: '肌肉在恢复期生长，保证充足睡眠' }
    ]
  },
  maintain: {
    color: '#667eea',
    title: '维持计划',
    macros: { protein: 25, carbs: 45, fat: 30 },
    tips: [
      { icon: '🥦', text: '保持食物多样，均衡摄入三大营养素' },
      { icon: '🚶', text: '每周保持 150 分钟以上中等强度活动' },
      { icon: '⚖️', text: '每周固定时间称重，及时调整摄入' },
      { icon: '😴', text: '规律作息有助于长期稳定体重' }
    ]
  }
};

export default {
  data() {
    return {
      goalTypeOptions: GOAL_TYPES,
      plan: {
        goalType: 'cut',
        currentWeight: '',
        targetWeight: '',
        duration: ''
      },
      planResult: null,
      generating: false
    };
  },
  computed: {
    goalType() {
      return this.plan.goalType || 'cut';
    },
    goalTypeNames() {
      return GOAL_TYPES.map((item) => item.label);
    },
    goalTypeIndex() {
      const index = GOAL_TYPES.findIndex((item) => item.value === this.goalType);
      return Math.max(index, 0);
    },
    goalTypeLabel() {
      return GOAL_META[this.goalType] ? GOAL_META[this.goalType].title : '训练计划';
    },
    goalTypeName() {
      return GOAL_TYPES[this.goalTypeIndex].label;
    },
    goalMeta() {
      return GOAL_META[this.goalType] || GOAL_META.maintain;
    },
    goalTips() {
      return this.goalMeta.tips;
    },
    hasPlanInputs() {
      return safeNumber(this.plan.currentWeight) > 0
        && safeNumber(this.plan.targetWeight) > 0
        && safeNumber(this.plan.duration) > 0;
    },
    weightDelta() {
      return safeNumber(this.plan.targetWeight) - safeNumber(this.plan.currentWeight);
    },
    weeklyChange() {
      const duration = safeNumber(this.plan.duration);
      return duration > 0 ? Number((Math.abs(this.weightDelta) / duration).toFixed(1)) : 0;
    },
    deltaLabel() {
      if (this.goalType === 'cut') return '预计减重';
      if (this.goalType === 'bulk') return '预计增重';
      return '体重变化';
    },
    weeklyChangeLabel() {
      if (this.goalType === 'cut') return '每周减重';
      if (this.goalType === 'bulk') return '每周增重';
      return '每周变化';
    },
    calorieAdjustmentLabel() {
      if (this.goalType === 'cut') return '每日热量缺口';
      if (this.goalType === 'bulk') return '每日热量盈余';
      return '每日热量调整';
    },
    calorieAdjustmentText() {
      const value = this.calorieAdjustment;
      if (this.goalType === 'cut') return `-${Math.abs(value)}`;
      if (this.goalType === 'bulk') return `+${Math.abs(value)}`;
      return '0';
    },
    profile() {
      return getUserProfile();
    },
    profileReady() {
      const profile = this.profile;
      return !!profile.gender
        && safeNumber(profile.age) > 0
        && safeNumber(profile.height) > 0
        && safeNumber(profile.weight) > 0;
    },
    tdee() {
      return this.calculateTdee(this.profile);
    },
    dailyTarget() {
      if (this.planResult && this.planResult.dailyCalories) return this.planResult.dailyCalories;
      return this.localPlanResult().dailyCalories;
    },
    calorieAdjustment() {
      return this.dailyTarget - this.tdee;
    },
    macros() {
      if (this.planResult && this.planResult.macros) return this.planResult.macros;
      return this.localPlanResult().macros;
    },
    bmi() {
      const value = calcBMI(this.profile.height, this.profile.weight);
      return value ? value.toFixed(1) : '';
    },
    startDate() {
      const date = new Date();
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    },
    endDate() {
      if (!this.plan.duration) return '';
      const weeks = parseInt(this.plan.duration, 10);
      const date = new Date();
      date.setDate(date.getDate() + weeks * 7);
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    }
  },
  onLoad() {
    this.loadPlan();
    this.loadPlanFromCloud();
  },
  onShow() {
    this.loadPlan();
  },
  methods: {
    loadPlan() {
      const saved = getWeightPlan();
      if (!saved) return;
      this.plan = {
        ...this.plan,
        ...saved
      };
      this.planResult = saved.dailyCalories ? this.toResultView(saved) : null;
    },
    loadPlanFromCloud() {
      const db = uniCloud.database();
      db.collection('diet_plans')
        .where({ userId: getUserId() })
        .limit(1)
        .get()
        .then((res) => {
          const list = res.result.data || [];
          if (!list.length) return;
          this.plan = {
            ...this.plan,
            ...list[0]
          };
          this.planResult = list[0].dailyCalories ? this.toResultView(list[0]) : null;
          setWeightPlan(list[0]);
        })
        .catch((err) => {
          console.error('加载云端计划失败：', err);
        });
    },
    toResultView(plan) {
      return {
        goalType: plan.goalType || 'maintain',
        tdee: safeNumber(plan.tdee, this.calculateTdee(this.profile)),
        dailyCalories: safeNumber(plan.dailyCalories, plan.bmr),
        calorieRange: plan.calorieRange || {},
        macros: plan.macros || this.calculateMacros(plan.dailyCalories || plan.bmr, plan.goalType || 'maintain')
      };
    },
    onGoalTypeChange(event) {
      const index = Number(event.detail.value);
      const goalType = GOAL_TYPES[index].value;
      this.plan.goalType = goalType;
      this.planResult = null;
      this.refreshPlan();
    },
    calculateTdee(profile) {
      // BMR 公式统一走 common/utils.js，避免与云函数、其他页面出现第二套实现
      const bmr = calcBMR(profile);
      return bmr ? Math.round(bmr * 1.375) : 0;
    },
    calculateMacros(dailyCalories, goalType) {
      const ratio = GOAL_META[goalType] ? GOAL_META[goalType].macros : GOAL_META.maintain.macros;
      const protein = ratio.protein;
      const carbs = ratio.carbs;
      const fat = ratio.fat;
      return {
        proteinGrams: Math.round(dailyCalories * protein / 100 / 4),
        carbsGrams: Math.round(dailyCalories * carbs / 100 / 4),
        fatGrams: Math.round(dailyCalories * fat / 100 / 9),
        ratios: {
          protein,
          carbs,
          fat
        }
      };
    },
    localPlanResult() {
      const tdee = this.calculateTdee(this.profile);
      let dailyCalories = tdee;
      let calorieRange = {};

      if (this.goalType === 'cut') {
        dailyCalories = Math.max(tdee - 400, 1200);
        calorieRange = {
          min: Math.max(tdee - 500, 1200),
          max: Math.max(tdee - 300, 1200)
        };
      } else if (this.goalType === 'bulk') {
        dailyCalories = Math.round(tdee * 1.125);
        calorieRange = {
          min: Math.round(tdee * 1.1),
          max: Math.round(tdee * 1.15)
        };
      }

      return {
        goalType: this.goalType,
        tdee,
        dailyCalories,
        calorieRange,
        macros: this.calculateMacros(dailyCalories, this.goalType)
      };
    },
    async refreshPlan(showError = false) {
      if (this.generating) return this.localPlanResult();
      this.generating = true;

      try {
        const cloudRes = await uniCloud.callFunction({
          name: 'generatePlan',
          data: {
            goalType: this.goalType,
            profile: this.profile,
            activityFactor: 1.375
          }
        });
        const payload = cloudRes.result || {};
        if (payload.code === 0 && payload.data) {
          this.planResult = payload.data;
          return payload.data;
        }
        if (showError) {
          showToast(getErrorMessage(payload, '云端计划生成失败，已使用本地计算'));
        }
      } catch (err) {
        console.error('generatePlan 调用失败：', err);
        if (showError) {
          showToast('云端计划生成失败，已使用本地计算');
        }
      } finally {
        this.generating = false;
      }

      const local = this.localPlanResult();
      this.planResult = local;
      return local;
    },
    validatePlan() {
      if (!this.profileReady) {
        showToast('请先在“我的”页面完善身体数据');
        return false;
      }
      if (!this.hasPlanInputs) {
        showToast('请填写完整信息');
        return false;
      }
      const current = safeNumber(this.plan.currentWeight);
      const target = safeNumber(this.plan.targetWeight);
      const duration = safeNumber(this.plan.duration);

      if (duration <= 0) {
        showToast('计划周期需大于 0 周');
        return false;
      }
      if (this.goalType === 'cut' && target >= current) {
        showToast('减脂目标体重应小于当前体重');
        return false;
      }
      if (this.goalType === 'bulk' && target <= current) {
        showToast('增肌目标体重应大于当前体重');
        return false;
      }
      if (this.goalType === 'maintain' && target !== current) {
        showToast('维持期目标体重建议与当前体重一致');
        return false;
      }
      return true;
    },
    async savePlan() {
      if (!this.validatePlan()) return;

      const result = await this.refreshPlan(true);
      const planData = {
        currentWeight: safeNumber(this.plan.currentWeight),
        targetWeight: safeNumber(this.plan.targetWeight),
        duration: parseInt(this.plan.duration, 10),
        goalType: this.goalType,
        tdee: result.tdee,
        dailyCalories: result.dailyCalories,
        calorieRange: result.calorieRange || {},
        macros: result.macros,
        bmr: result.dailyCalories,
        startDate: new Date().toISOString(),
        userId: getUserId()
      };

      setWeightPlan(planData);
      uni.setStorageSync('dailyGoal', String(result.dailyCalories));
      this.savePlanToCloud(planData);
      showToast('计划保存成功', 'success');
    },
    savePlanToCloud(planData) {
      const db = uniCloud.database();
      db.collection('diet_plans')
        .where({ userId: planData.userId })
        .limit(1)
        .get()
        .then((res) => {
          const list = res.result.data || [];
          if (list.length) {
            return db.collection('diet_plans').doc(list[0]._id).update(planData);
          }
          return db.collection('diet_plans').add(planData);
        })
        .catch((err) => {
          console.error('云端保存失败：', err);
          showToast(getErrorMessage(err, '云端保存失败，已保存到本地'));
        });
    },
    copyPlan() {
      const text = [
        `${this.goalTypeLabel}`,
        `当前体重：${this.plan.currentWeight}kg`,
        `目标体重：${this.plan.targetWeight}kg`,
        `周期：${this.plan.duration}周`,
        `TDEE：${this.tdee}千卡`,
        `每日摄入目标：${this.dailyTarget}千卡`,
        `蛋白质：${this.macros.proteinGrams}g`,
        `碳水：${this.macros.carbsGrams}g`,
        `脂肪：${this.macros.fatGrams}g`,
        `预计结束：${this.endDate}`
      ].join('\n');
      uni.setClipboardData({
        data: text,
        success: () => showToast('已复制', 'success')
      });
    }
  }
};
</script>

<style scoped>
.container {
  padding: 30rpx;
  padding-bottom: 150rpx;
  background: #f5f7fa;
  min-height: 100vh;
}
.section {
  margin-bottom: 30rpx;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: #333333;
  margin-bottom: 20rpx;
}
.goal-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 30rpx;
}
.goal-item {
  margin-bottom: 25rpx;
}
.goal-item:last-child {
  margin-bottom: 0;
}
.goal-label {
  font-size: 28rpx;
  color: #666666;
  margin-bottom: 10rpx;
  display: block;
}
.goal-value-row {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.goal-input {
  flex: 1;
  padding: 20rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  font-size: 32rpx;
}
.goal-unit {
  font-size: 28rpx;
  color: #999999;
}
.picker-value {
  min-height: 76rpx;
  padding: 20rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 30rpx;
  color: #333333;
}
.result-card {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-radius: 16rpx;
  padding: 30rpx;
  border-left: 8rpx solid #667eea;
}
.result-card.plan-cut {
  border-left-color: #4caf50;
}
.result-card.plan-bulk {
  border-left-color: #ff7043;
}
.result-card.plan-maintain {
  border-left-color: #667eea;
}
.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15rpx 0;
  border-bottom: 1rpx solid #dee2e6;
}
.result-item:last-child {
  border-bottom: none;
}
.result-label {
  font-size: 28rpx;
  color: #666666;
}
.result-value {
  font-size: 32rpx;
  font-weight: 600;
  color: #333333;
}
.result-value.highlight {
  color: #667eea;
  font-size: 36rpx;
}
.macro-card {
  margin-top: 24rpx;
  padding: 28rpx;
  background: #ffffff;
  border-radius: 16rpx;
}
.macro-title {
  font-size: 29rpx;
  font-weight: 600;
  color: #333333;
  margin-bottom: 20rpx;
}
.macro-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12rpx;
}
.macro-item {
  padding: 20rpx 8rpx;
  background: #f5f7fa;
  border-radius: 12rpx;
  text-align: center;
}
.macro-value {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #333333;
}
.macro-label {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #888888;
}
.macro-percent {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #999999;
}
.tips-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 20rpx;
}
.tip-item {
  display: flex;
  align-items: flex-start;
  gap: 15rpx;
  padding: 15rpx 0;
}
.tip-icon {
  font-size: 36rpx;
}
.tip-text {
  font-size: 26rpx;
  color: #666666;
  line-height: 1.5;
}
.bottom-space {
  padding: 30rpx 0;
}
.save-btn {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  border-radius: 14rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: 600;
}
.save-btn[disabled] {
  opacity: 0.65;
}
.plan-warning {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 20rpx;
  padding: 20rpx;
  background: #fff8e1;
  border-radius: 12rpx;
  color: #b26a00;
  font-size: 24rpx;
}
.profile-warning {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 20rpx;
  background: #fff8e1;
  border-radius: 12rpx;
  color: #b26a00;
  font-size: 24rpx;
  margin-bottom: 24rpx;
}
.copy-btn {
  width: 100%;
  margin-top: 20rpx;
  background: #f5f7fa;
  color: #667eea;
  border-radius: 12rpx;
  padding: 22rpx;
  font-size: 28rpx;
}
/* ===== 视觉升级 v2：卡片体系参考 Vant / Konsta UI ===== */
.container { padding-bottom: 48rpx; }

.goal-card, .result-card, .macro-card, .tips-card {
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.goal-input { border-radius: 16rpx; border-color: #eceef4; }
.save-btn { border-radius: 999rpx; box-shadow: 0 12rpx 26rpx rgba(102, 126, 234, .28); }
.section-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
/* ===== 液态玻璃 v3：参考 liquid-glass-react / glisse ===== */
.container { background: transparent; }
.goal-card, .result-card, .macro-card, .tips-card {
  background: linear-gradient(150deg, rgba(255, 255, 255, .52) 0%, rgba(226, 219, 255, .34) 58%, rgba(196, 181, 253, .42) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  backdrop-filter: blur(26px) saturate(185%);
  border: 1rpx solid rgba(255, 255, 255, .72);
  box-shadow:
    0 14rpx 34rpx rgba(76, 66, 150, .18),
    inset 0 1rpx 0 rgba(255, 255, 255, .92);
}

.goal-input {
  background: rgba(255, 255, 255, .40);
  border: 1rpx solid rgba(255, 255, 255, .72);
}

.save-btn {
  background: linear-gradient(135deg, #7c5cff 0%, #6366f1 52%, #a855f7 100%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 14rpx 30rpx rgba(99, 102, 241, .35),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}
</style>
