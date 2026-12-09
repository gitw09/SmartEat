<template>
  <view class="container">
    <view class="header">
      <text class="header-title">运动记录</text>
      <text class="header-subtitle">今日已消耗：{{ todayBurned }} 千卡</text>
    </view>

    <view class="week-stats" v-if="weekTotalCount > 0">
      <view class="week-stat-item">
        <text class="week-stat-value">{{ weekTotalCount }}</text>
        <text class="week-stat-label">本周次数</text>
      </view>
      <view class="week-stat-item">
        <text class="week-stat-value">{{ weekTotalCalorie }}</text>
        <text class="week-stat-label">本周消耗（千卡）</text>
      </view>
    </view>

    <view class="quick-actions">
      <view class="quick-item" v-for="(item, index) in quickExercises" :key="index" @tap="addQuickExercise(item)">
        <text class="quick-emoji">{{ item.emoji }}</text>
        <text class="quick-name">{{ item.name }}</text>
        <text class="quick-calorie">{{ exerciseMeta(item) }}</text>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <uni-icons type="list" size="24" color="#667eea"></uni-icons>
        <text>运动类型</text>
        <view class="custom-exercise-btn" @tap="showCustomModal = true">
          <uni-icons type="plusempty" size="16" color="#667eea"></uni-icons>
          自定义
        </view>
      </view>

      <view class="search-bar">
        <uni-icons type="search" size="18" color="#999"></uni-icons>
        <input class="search-input" v-model="searchKeyword" placeholder="搜索运动类型" confirm-type="search" />
      </view>

      <view class="exercise-empty" v-if="filteredExercises.length === 0">
        没有找到匹配的运动类型
      </view>

      <view class="exercise-list" v-else>
        <view 
          class="exercise-card" 
          v-for="(exercise, index) in filteredExercises"
          :key="index"
          @tap="selectExercise(exercise)"
        >
          <view class="exercise-icon">{{ exercise.emoji }}</view>
          <view class="exercise-info">
            <text class="exercise-name">{{ exercise.name }}</text>
            <text class="exercise-desc">{{ exercise.desc }}</text>
          </view>
          <text class="exercise-cal">{{ exerciseMeta(exercise) }}</text>
        </view>
      </view>
    </view>

    <view class="section" v-if="selectedExercise">
      <view class="section-title">
        <uni-icons type="timer" size="24" color="#667eea"></uni-icons>
        <text>运动时长</text>
      </view>
      
      <view class="duration-card">
        <view class="duration-display">
          <text class="duration-value">{{ duration }}</text>
          <text class="duration-unit">分钟</text>
        </view>
        <view class="duration-slider">
          <slider 
            :value="duration" 
            :min="5" 
            :max="120" 
            :step="5"
            activeColor="#667eea"
            backgroundColor="#e0e0e0"
            block-size="24"
            @change="onDurationChange"
          />
        </view>
        <view class="duration-options">
          <view 
            class="duration-option" 
            v-for="opt in [15, 30, 45, 60]" 
            :key="opt"
            :class="{ active: duration === opt }"
            @tap="duration = opt"
          >
            {{ opt }}分钟
          </view>
        </view>
      </view>
    </view>

    <view class="bottom-space">
      <button class="add-btn" v-if="selectedExercise" @tap="saveExercise">
        记录运动（消耗 {{ burnedCalorie }} 千卡）
      </button>
    </view>

    <view class="section" v-if="todayRecords.length > 0">
      <view class="section-title">
        <uni-icons type="clock" size="24" color="#667eea"></uni-icons>
        <text>今日运动记录</text>
      </view>
      
      <view class="record-list">
        <view class="record-item" v-for="(record, index) in todayRecords" :key="index">
          <view class="record-info">
            <text class="record-emoji">{{ record.emoji }}</text>
            <text class="record-name">{{ record.name }}</text>
            <text class="record-time">{{ record.duration }}分钟 · {{ formatRecordTime(record.recordTime) }}</text>
          </view>
          <view class="record-right">
            <text class="record-calorie">-{{ record.calorie }} 千卡</text>
            <view class="delete-btn" @tap="deleteRecord(record)">
              <uni-icons type="trash" size="16" color="#999"></uni-icons>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 自定义运动弹窗 -->
    <view class="modal-overlay" v-if="showCustomModal" @tap="showCustomModal = false">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">自定义运动</text>
          <view class="modal-close" @tap="showCustomModal = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">运动名称</text>
            <input class="form-input" v-model="customExercise.name" placeholder="例如：爬楼梯" />
          </view>
          <view class="form-item">
            <text class="form-label">MET 值</text>
            <input class="form-input" type="number" v-model="customExercise.met" placeholder="例如：6.0" />
          </view>
        </view>
        <button class="modal-btn primary" @tap="addCustomExercise">确认</button>
      </view>
    </view>
  </view>
</template>

<script>
import { EXERCISES, QUICK_EXERCISES } from '../../common/constants';
import { getUserProfile } from '../../common/storage';
import {
  addExerciseRecord,
  calculateExerciseCalorie,
  loadTodayExerciseRecords,
  loadWeekExerciseStats,
  removeExerciseRecord
} from '../../common/exercise-records';
import {
  formatDateTime,
  getErrorMessage,
  safeNumber,
  showToast
} from '../../common/utils';

export default {
  data() {
    return {
      selectedExercise: null,
      duration: 30,
      todayRecords: [],
      todayBurned: 0,
      quickExercises: QUICK_EXERCISES,
      exercises: EXERCISES,
      searchKeyword: '',
      showCustomModal: false,
      customExercise: {
        name: '',
        met: ''
      },
      loading: true,
      weekTotalCount: 0,
      weekTotalCalorie: 0
    };
  },
  computed: {
    filteredExercises() {
      const keyword = this.searchKeyword.trim().toLowerCase();
      if (!keyword) return this.exercises;
      return this.exercises.filter(item =>
        item.name.toLowerCase().includes(keyword) ||
        (item.desc || '').toLowerCase().includes(keyword)
      );
    },
    weightKg() {
      const weight = safeNumber(getUserProfile().weight);
      return weight || 65;
    },
    burnedCalorie() {
      if (!this.selectedExercise) return 0;
      return calculateExerciseCalorie(
        this.selectedExercise.met,
        this.weightKg,
        this.duration
      );
    }
  },
  onLoad() {
    this.loadTodayRecords();
    this.loadWeekStats();
  },
  onShow() {
    this.loadTodayRecords();
    this.loadWeekStats();
  },
  onPullDownRefresh() {
    Promise.all([this.loadTodayRecords(), this.loadWeekStats()]).finally(() => uni.stopPullDownRefresh());
  },
  methods: {
    async loadTodayRecords() {
      const data = await loadTodayExerciseRecords();
      this.todayRecords = data.records;
      this.todayBurned = data.total;
      this.loading = false;
      return data;
    },
    async loadWeekStats() {
      const data = await loadWeekExerciseStats();
      this.weekTotalCount = data.count;
      this.weekTotalCalorie = data.totalCalorie;
      return data;
    },
    selectExercise(exercise) {
      this.selectedExercise = exercise;
    },
    onDurationChange(e) {
      this.duration = e.detail.value;
    },
    addQuickExercise(item) {
      if (this.todayRecords.some(r => r.name === item.name && r.duration === 30)) {
        showToast('该快捷运动今天已记录');
        return;
      }
      this.saveExerciseRecord({
        emoji: item.emoji,
        name: item.name,
        duration: 30,
        met: item.met,
        weight: this.weightKg
      });
    },
    saveExercise() {
      if (!this.selectedExercise) {
        showToast('请选择运动类型');
        return;
      }
      if (!this.duration || this.duration < 5 || this.duration > 120) {
        showToast('运动时长需在5-120分钟之间');
        return;
      }
      
      this.saveExerciseRecord({
        emoji: this.selectedExercise.emoji,
        name: this.selectedExercise.name,
        duration: this.duration,
        met: this.selectedExercise.met,
        weight: this.weightKg
      });
    },
    async saveExerciseRecord(record) {
      try {
        await addExerciseRecord({
          ...record,
          recordTime: new Date()
        });
        showToast('记录成功', 'success');
        this.selectedExercise = null;
        this.duration = 30;
        this.loadTodayRecords();
        this.loadWeekStats();
      } catch (err) {
        console.error('记录失败：', err);
        showToast(getErrorMessage(err, '记录失败'));
      }
    },
    addCustomExercise() {
      const name = (this.customExercise.name || '').trim();
      const met = Number(this.customExercise.met);
      if (!name) {
        showToast('请输入运动名称');
        return;
      }
      if (!met || met <= 0) {
        showToast('请输入有效 MET 值');
        return;
      }
      this.selectedExercise = {
        emoji: '🏅',
        name,
        desc: '自定义运动',
        met
      };
      this.showCustomModal = false;
      this.customExercise = { name: '', met: '' };
    },
    async deleteRecord(record) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除「${record.name}」吗？`,
        success: async (res) => {
          if (!res.confirm || !record._id) return;
          try {
            await removeExerciseRecord(record);
            this.loadTodayRecords();
            this.loadWeekStats();
            showToast('删除成功', 'success');
          } catch (err) {
            console.error('删除失败：', err);
            showToast(getErrorMessage(err, '删除失败'));
          }
        }
      });
    },
    exerciseMeta(item) {
      if (!item || !item.met) return '';
      const calorie30 = calculateExerciseCalorie(item.met, this.weightKg, 30);
      return `MET ${item.met} · ${calorie30}千卡/30分钟`;
    },
    formatRecordTime(dateStr) {
      return formatDateTime(dateStr);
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
.header {
  text-align: center;
  margin-bottom: 30rpx;
}
.header-title {
  display: block;
  font-size: 36rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 10rpx;
}
.header-subtitle {
  font-size: 26rpx;
  color: #4CAF50;
}
.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 15rpx;
  margin-bottom: 30rpx;
}
.quick-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx;
  text-align: center;
}
.quick-emoji {
  display: block;
  font-size: 40rpx;
  margin-bottom: 10rpx;
}
.quick-name {
  display: block;
  font-size: 24rpx;
  color: #333;
  margin-bottom: 5rpx;
}
.quick-calorie {
  font-size: 20rpx;
  color: #999;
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
.exercise-list {
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.exercise-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 12rpx;
  padding: 20rpx;
  gap: 15rpx;
}
.exercise-icon {
  font-size: 40rpx;
}
.exercise-info {
  flex: 1;
}
.exercise-name {
  display: block;
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
  margin-bottom: 3rpx;
}
.exercise-desc {
  font-size: 22rpx;
  color: #999;
}
.exercise-cal {
  font-size: 24rpx;
  color: #4CAF50;
}
.duration-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
}
.duration-display {
  text-align: center;
  margin-bottom: 30rpx;
}
.duration-value {
  font-size: 72rpx;
  font-weight: 700;
  color: #667eea;
}
.duration-unit {
  font-size: 28rpx;
  color: #999;
  margin-left: 10rpx;
}
.duration-slider {
  margin-bottom: 25rpx;
}
.duration-options {
  display: flex;
  justify-content: center;
  gap: 20rpx;
}
.duration-option {
  padding: 12rpx 25rpx;
  background: #f5f7fa;
  border-radius: 20rpx;
  font-size: 26rpx;
  color: #666;
}
.duration-option.active {
  background: #667eea;
  color: #fff;
}
.bottom-space {
  padding: 30rpx 0;
}
.add-btn {
  width: 100%;
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: 600;
}
.record-list {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
}
.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.record-item:last-child {
  border-bottom: none;
}
.record-info {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.record-emoji {
  font-size: 36rpx;
}
.record-name {
  font-size: 28rpx;
  color: #333;
  margin-right: 10rpx;
}
.record-time {
  font-size: 24rpx;
  color: #999;
}
.record-right {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.record-calorie {
  font-size: 28rpx;
  color: #4CAF50;
  font-weight: 600;
}
.delete-btn {
  padding: 10rpx;
  opacity: 0.5;
}

.week-stats {
  display: flex;
  background: #fff;
  border-radius: 16rpx;
  padding: 25rpx;
  margin-bottom: 25rpx;
}
.week-stat-item {
  flex: 1;
  text-align: center;
}
.week-stat-value {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: #667eea;
}
.week-stat-label {
  font-size: 22rpx;
  color: #999;
  margin-top: 6rpx;
}
.custom-exercise-btn {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 16rpx;
  background: #667eea15;
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #667eea;
}
.search-bar {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 18rpx 22rpx;
  margin-bottom: 15rpx;
}
.search-input {
  flex: 1;
  font-size: 26rpx;
  color: #333;
}
.exercise-empty {
  background: #fff;
  border-radius: 16rpx;
  padding: 50rpx 20rpx;
  text-align: center;
  color: #999;
  font-size: 26rpx;
}
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal-content {
  width: 85%;
  max-width: 620rpx;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.modal-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.modal-close {
  padding: 10rpx;
}
.modal-body {
  padding: 30rpx;
}
.form-item {
  margin-bottom: 25rpx;
}
.form-label {
  display: block;
  font-size: 26rpx;
  color: #666;
  margin-bottom: 12rpx;
}
.form-input {
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  padding: 20rpx;
  font-size: 28rpx;
}
.modal-btn.primary {
  width: calc(100% - 60rpx);
  margin: 0 30rpx 30rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 24rpx;
  font-size: 30rpx;
}
/* ===== 视觉升级 v2：卡片体系参考 Vant / Konsta UI ===== */
.container { padding-bottom: 48rpx; }

.week-stats, .exercise-card, .duration-card, .section {
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.quick-item {
  border-radius: 20rpx;
  background: #f8f9fd;
}
.search-bar {
  border-radius: 999rpx;
  background: #eef1f8;
}
.add-btn { border-radius: 999rpx; box-shadow: 0 12rpx 26rpx rgba(102, 126, 234, .26); }
.record-item { border-bottom: 1rpx solid #f1f3f8; }
.record-item:last-child { border-bottom: none; }
.section-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
/* ===== 液态玻璃 v3：参考 liquid-glass-react / glisse ===== */
.container { background: transparent; }
.week-stats, .exercise-card, .duration-card, .section {
  background: linear-gradient(150deg, rgba(255, 255, 255, .52) 0%, rgba(226, 219, 255, .34) 58%, rgba(196, 181, 253, .42) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  backdrop-filter: blur(26px) saturate(185%);
  border: 1rpx solid rgba(255, 255, 255, .72);
  box-shadow:
    0 14rpx 34rpx rgba(76, 66, 150, .18),
    inset 0 1rpx 0 rgba(255, 255, 255, .92);
}

.quick-item {
  background: linear-gradient(150deg, rgba(255, 255, 255, .78), rgba(255, 255, 255, .5));
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  backdrop-filter: blur(14px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .85);
  box-shadow: 0 8rpx 20rpx rgba(76, 66, 150, .10);
}

.search-bar {
  background: rgba(255, 255, 255, .62);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
  border: 1rpx solid rgba(255, 255, 255, .8);
}

.add-btn {
  background: linear-gradient(135deg, #7c5cff 0%, #6366f1 52%, #a855f7 100%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 14rpx 30rpx rgba(99, 102, 241, .35),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}
</style>
