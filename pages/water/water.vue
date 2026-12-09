<template>
  <view class="page">
    <view class="hero">
      <text class="hero-title">今日饮水</text>
      <view class="water-total">
        <text class="water-value">{{ todayWater }}</text>
        <text class="water-unit">ml</text>
      </view>
      <view class="water-progress">
        <view class="water-progress-fill" :style="{ width: waterProgress + '%' }"></view>
      </view>
      <text class="water-goal">{{ waterGoalText }}</text>
    </view>

    <view class="quick-card">
      <view class="quick-title">快速记录</view>
      <view class="quick-grid">
        <view class="quick-item" v-for="amount in [200, 300, 500]" :key="amount" @tap="addWater(amount)">
          <text class="quick-amount">+{{ amount }}</text>
          <text class="quick-unit">ml</text>
        </view>
      </view>
      <view class="custom-row">
        <input class="custom-input" type="number" v-model="customAmount" placeholder="自定义饮水量" />
        <button class="custom-btn" :disabled="saving" @tap="addCustomWater">记录</button>
      </view>
    </view>

    <view class="history-card">
      <view class="history-header">
        <text class="history-title">今日记录</text>
        <text class="history-count">{{ waterRecords.length }} 次</text>
      </view>
      <view class="history-empty" v-if="!waterRecords.length">
        暂无饮水记录
      </view>
      <view class="history-list" v-else>
        <view class="history-item" v-for="record in waterRecords" :key="record._id || record.id">
          <view>
            <text class="history-amount">+{{ record.amount }}ml</text>
            <text class="history-time">{{ formatRecordTime(record.recordTime) }}</text>
          </view>
          <view class="delete-btn" @tap="deleteRecord(record)">
            <uni-icons type="trash" size="18" color="#999999"></uni-icons>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { addWaterRecord, loadTodayWater, removeWaterRecord } from '../../common/water-records';
import { formatDateTime, getErrorMessage, safeNumber, showToast } from '../../common/utils';

const DAILY_WATER_GOAL = 2000;

export default {
  data() {
    return {
      todayWater: 0,
      waterRecords: [],
      customAmount: '',
      saving: false,
      dailyGoal: DAILY_WATER_GOAL
    };
  },
  computed: {
    waterProgress() {
      return Math.min((this.todayWater / this.dailyGoal) * 100, 100);
    },
    waterGoalText() {
      return `目标 ${this.dailyGoal}ml`;
    }
  },
  onLoad() {
    this.loadRecords();
  },
  onShow() {
    this.loadRecords();
  },
  onPullDownRefresh() {
    this.loadRecords().finally(() => uni.stopPullDownRefresh());
  },
  methods: {
    async loadRecords() {
      const data = await loadTodayWater();
      this.todayWater = data.total;
      this.waterRecords = data.records;
    },
    async addWater(amount) {
      if (this.saving) return;
      this.saving = true;
      try {
        await addWaterRecord(amount);
        await this.loadRecords();
        showToast(`已记录 ${amount}ml`, 'success');
      } catch (err) {
        showToast(getErrorMessage(err, '记录失败，请重试'));
      } finally {
        this.saving = false;
      }
    },
    async addCustomWater() {
      const amount = safeNumber(this.customAmount);
      if (!amount || amount <= 0) {
        showToast('请输入有效饮水量');
        return;
      }
      this.customAmount = '';
      await this.addWater(amount);
    },
    async deleteRecord(record) {
      uni.showModal({
        title: '删除饮水记录',
        content: `确定删除 +${record.amount}ml 吗？`,
        success: async (res) => {
          if (!res.confirm) return;
          try {
            await removeWaterRecord(record);
            await this.loadRecords();
            showToast('已删除', 'success');
          } catch (err) {
            showToast(getErrorMessage(err, '删除失败，请重试'));
          }
        }
      });
    },
    formatRecordTime(value) {
      return formatDateTime(value);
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
  background: linear-gradient(135deg, #29b6f6 0%, #0288d1 100%);
  border-radius: 16rpx;
  padding: 42rpx 32rpx;
  color: #ffffff;
}

.hero-title {
  font-size: 28rpx;
  opacity: 0.9;
}

.water-total {
  margin-top: 16rpx;
  display: flex;
  align-items: baseline;
}

.water-value {
  font-size: 82rpx;
  font-weight: 800;
  line-height: 1;
}

.water-unit {
  margin-left: 12rpx;
  font-size: 30rpx;
}

.water-progress {
  height: 12rpx;
  margin-top: 30rpx;
  border-radius: 6rpx;
  background: rgba(255, 255, 255, 0.24);
  overflow: hidden;
}

.water-progress-fill {
  height: 100%;
  background: #ffffff;
  border-radius: 6rpx;
  transition: width 0.4s ease;
}

.water-goal {
  display: block;
  margin-top: 14rpx;
  font-size: 23rpx;
  opacity: 0.82;
}

.quick-card,
.history-card {
  margin-top: 24rpx;
  padding: 28rpx;
  background: #ffffff;
  border-radius: 16rpx;
}

.quick-title,
.history-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #333333;
}

.quick-grid {
  margin-top: 22rpx;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.quick-item {
  padding: 24rpx 8rpx;
  background: #eef8ff;
  border-radius: 12rpx;
  text-align: center;
}

.quick-amount {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: #0288d1;
}

.quick-unit {
  display: block;
  margin-top: 4rpx;
  font-size: 21rpx;
  color: #6a8da5;
}

.custom-row {
  margin-top: 22rpx;
  display: flex;
  gap: 14rpx;
}

.custom-input {
  flex: 1;
  padding: 20rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 28rpx;
}

.custom-btn {
  padding: 0 28rpx;
  background: #0288d1;
  color: #ffffff;
  border-radius: 12rpx;
  font-size: 27rpx;
}

.custom-btn[disabled] {
  opacity: 0.6;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.history-count {
  font-size: 23rpx;
  color: #999999;
}

.history-empty {
  margin-top: 26rpx;
  padding: 50rpx 0;
  text-align: center;
  color: #999999;
  font-size: 26rpx;
}

.history-list {
  margin-top: 16rpx;
}

.history-item {
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.history-item:last-child {
  border-bottom: none;
}

.history-amount {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #0288d1;
}

.history-time {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #999999;
}

.delete-btn {
  padding: 10rpx;
  opacity: 0.55;
}
</style>
