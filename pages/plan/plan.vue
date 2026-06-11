<template>
  <view class="container">
    <view class="section">
      <view class="section-title">
        <uni-icons type="target" size="24" color="#667eea"></uni-icons>
        <text>我的减脂目标</text>
      </view>
      
      <view class="goal-card">
        <view class="goal-item">
          <text class="goal-label">当前体重</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.currentWeight" placeholder="请输入当前体重" />
            <text class="goal-unit">kg</text>
          </view>
        </view>
        
        <view class="goal-item">
          <text class="goal-label">目标体重</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.targetWeight" placeholder="请输入目标体重" />
            <text class="goal-unit">kg</text>
          </view>
        </view>
        
        <view class="goal-item">
          <text class="goal-label">预期时间</text>
          <view class="goal-value-row">
            <input class="goal-input" type="number" v-model="plan.duration" placeholder="预计几周" />
            <text class="goal-unit">周</text>
          </view>
        </view>
      </view>
    </view>

    <view class="section" v-if="plan.currentWeight && plan.targetWeight && plan.duration">
      <view class="section-title">
        <uni-icons type="trending-down" size="24" color="#4CAF50"></uni-icons>
        <text>计划详情</text>
      </view>
      
      <view class="result-card">
        <view class="result-item">
          <text class="result-label">需要减重</text>
          <text class="result-value highlight">{{ weightLoss }} kg</text>
        </view>
        <view class="result-item">
          <text class="result-label">每周减重</text>
          <text class="result-value">{{ weeklyLoss }} kg</text>
        </view>
        <view class="result-item">
          <text class="result-label">每日热量缺口</text>
          <text class="result-value">{{ dailyDeficit }} 千卡</text>
        </view>
        <view class="result-item">
          <text class="result-label">每日摄入目标</text>
          <text class="result-value highlight">{{ dailyTarget }} 千卡</text>
        </view>
        <view class="result-item">
          <text class="result-label">预计结束日期</text>
          <text class="result-value">{{ endDate }}</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <uni-icons type="lightbulb" size="24" color="#FF9800"></uni-icons>
        <text>减脂小贴士</text>
      </view>
      
      <view class="tips-card">
        <view class="tip-item">
          <text class="tip-icon">🥗</text>
          <text class="tip-text">每天保证摄入足量蛋白质，帮助维持肌肉</text>
        </view>
        <view class="tip-item">
          <text class="tip-icon">💧</text>
          <text class="tip-text">每天喝8杯水，促进新陈代谢</text>
        </view>
        <view class="tip-item">
          <text class="tip-icon">🏃</text>
          <text class="tip-text">结合有氧运动和力量训练效果更佳</text>
        </view>
        <view class="tip-item">
          <text class="tip-icon">😴</text>
          <text class="tip-text">保证7-8小时睡眠，有利于脂肪燃烧</text>
        </view>
      </view>
    </view>

    <view class="bottom-space">
      <button class="save-btn" @tap="savePlan">保存计划</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      plan: {
        currentWeight: '',
        targetWeight: '',
        duration: '',
        bmr: 0
      }
    };
  },
  computed: {
    weightLoss() {
      const current = parseFloat(this.plan.currentWeight);
      const target = parseFloat(this.plan.targetWeight);
      return current && target ? Math.max(current - target, 0) : 0;
    },
    weeklyLoss() {
      return this.weightLoss && this.plan.duration 
        ? (this.weightLoss / parseInt(this.plan.duration)).toFixed(1) 
        : 0;
    },
    dailyDeficit() {
      const weekly = parseFloat(this.weeklyLoss);
      // 每公斤脂肪约等于7700千卡，每周减1kg需要每天550千卡缺口
      return weekly ? Math.round(weekly * 550) : 0;
    },
    dailyTarget() {
      // 使用用户设置的每日推荐热量，默认1800
      const maintenance = parseInt(uni.getStorageSync('dailyCalorie') || '1800');
      return Math.max(maintenance - this.dailyDeficit, 1200);
    },
    endDate() {
      if (!this.plan.duration) return '';
      const weeks = parseInt(this.plan.duration);
      const date = new Date();
      date.setDate(date.getDate() + weeks * 7);
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    }
  },
  onLoad() {
    this.loadPlan();
  },
  methods: {
    loadPlan() {
      const saved = uni.getStorageSync('weightPlan');
      if (saved) {
        this.plan = JSON.parse(saved);
      }
    },
    savePlan() {
      if (!this.plan.currentWeight || !this.plan.targetWeight || !this.plan.duration) {
        uni.showToast({ title: '请填写完整信息', icon: 'none' });
        return;
      }
      
      if (parseFloat(this.plan.currentWeight) <= parseFloat(this.plan.targetWeight)) {
        uni.showToast({ title: '目标体重应小于当前体重', icon: 'none' });
        return;
      }
      
      uni.setStorageSync('weightPlan', JSON.stringify(this.plan));
      uni.setStorageSync('dailyGoal', this.dailyTarget.toString());
      
      uni.showToast({ title: '计划保存成功', icon: 'success' });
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
  color: #333;
  margin-bottom: 20rpx;
}
.goal-card {
  background: #fff;
  border-radius: 20rpx;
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
  color: #666;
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
  color: #999;
}
.result-card {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-radius: 20rpx;
  padding: 30rpx;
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
  color: #666;
}
.result-value {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.result-value.highlight {
  color: #667eea;
  font-size: 36rpx;
}
.tips-card {
  background: #fff;
  border-radius: 20rpx;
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
  color: #666;
  line-height: 1.5;
}
.bottom-space {
  padding: 30rpx 0;
}
.save-btn {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: 600;
}
</style>