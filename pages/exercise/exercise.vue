<template>
  <view class="container">
    <view class="header">
      <text class="header-title">运动记录</text>
      <text class="header-subtitle">今日已消耗：{{ todayBurned }} 千卡</text>
    </view>

    <view class="quick-actions">
      <view class="quick-item" v-for="(item, index) in quickExercises" :key="index" @tap="addQuickExercise(item)">
        <text class="quick-emoji">{{ item.emoji }}</text>
        <text class="quick-name">{{ item.name }}</text>
        <text class="quick-calorie">{{ item.calorie }}千卡/30分钟</text>
      </view>
    </view>

    <view class="section">
      <view class="section-title">
        <uni-icons type="list" size="24" color="#667eea"></uni-icons>
        <text>运动类型</text>
      </view>
      
      <view class="exercise-list">
        <view 
          class="exercise-card" 
          v-for="(exercise, index) in exercises" 
          :key="index"
          @tap="selectExercise(exercise)"
        >
          <view class="exercise-icon">{{ exercise.emoji }}</view>
          <view class="exercise-info">
            <text class="exercise-name">{{ exercise.name }}</text>
            <text class="exercise-desc">{{ exercise.desc }}</text>
          </view>
          <text class="exercise-cal">{{ exercise.calorie }}千卡/小时</text>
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
            <text class="record-time">{{ record.duration }}分钟</text>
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
  </view>
</template>

<script>
export default {
  data() {
    return {
      selectedExercise: null,
      duration: 30,
      todayRecords: [],
      todayBurned: 0,
      quickExercises: [
        { emoji: '🏃', name: '慢跑', calorie: 250 },
        { emoji: '🚴', name: '骑行', calorie: 300 },
        { emoji: '🏊', name: '游泳', calorie: 350 },
        { emoji: '💪', name: '力量训练', calorie: 200 }
      ],
      exercises: [
        { emoji: '🏃', name: '慢跑', desc: '轻松燃脂有氧运动', calorie: 500 },
        { emoji: '🏃‍♀️', name: '快跑', desc: '高强度间歇训练', calorie: 700 },
        { emoji: '🚴', name: '骑行', desc: '低碳环保运动', calorie: 600 },
        { emoji: '🏊', name: '游泳', desc: '全身塑形运动', calorie: 700 },
        { emoji: '🏋️', name: '力量训练', desc: '增肌塑形', calorie: 400 },
        { emoji: '🧘', name: '瑜伽', desc: '身心放松', calorie: 200 },
        { emoji: '💃', name: '跳舞', desc: '欢乐燃脂', calorie: 450 },
        { emoji: '🏀', name: '篮球', desc: '团队协作运动', calorie: 650 },
        { emoji: '⚽', name: '足球', desc: '耐力训练', calorie: 600 },
        { emoji: '🚶', name: '快走', desc: '轻松健身', calorie: 250 }
      ]
    };
  },
  computed: {
    burnedCalorie() {
      if (!this.selectedExercise) return 0;
      return Math.round((this.selectedExercise.calorie / 60) * this.duration);
    }
  },
  onLoad() {
    this.loadTodayRecords();
  },
  methods: {
    loadTodayRecords() {
      const db = uniCloud.database();
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      
      db.collection('exercise_records')
        .where(`recordTime >= "${startOfDay}"`)
        .orderBy('recordTime', 'desc')
        .get()
        .then(res => {
          this.todayRecords = res.result.data || [];
          this.todayBurned = this.todayRecords.reduce((sum, item) => sum + (item.calorie || 0), 0);
        })
        .catch(err => {
          console.error('加载记录失败：', err);
        });
    },
    selectExercise(exercise) {
      this.selectedExercise = exercise;
    },
    onDurationChange(e) {
      this.duration = e.detail.value;
    },
    addQuickExercise(item) {
      const calorie = Math.round((item.calorie / 30) * 30);
      this.saveExerciseRecord({
        emoji: item.emoji,
        name: item.name,
        duration: 30,
        calorie: calorie
      });
    },
    saveExercise() {
      if (!this.selectedExercise) {
        uni.showToast({ title: '请选择运动类型', icon: 'none' });
        return;
      }
      
      this.saveExerciseRecord({
        emoji: this.selectedExercise.emoji,
        name: this.selectedExercise.name,
        duration: this.duration,
        calorie: this.burnedCalorie
      });
    },
    saveExerciseRecord(record) {
      const data = {
        ...record,
        recordTime: new Date()
      };
      
      uniCloud.database().collection('exercise_records').add(data)
        .then(() => {
          uni.showToast({ title: '记录成功', icon: 'success' });
          this.selectedExercise = null;
          this.duration = 30;
          this.loadTodayRecords();
        })
        .catch(() => {
          uni.showToast({ title: '记录失败', icon: 'none' });
        });
    },
    deleteRecord(record) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除「${record.name}」吗？`,
        success: (res) => {
          if (res.confirm && record._id) {
            uniCloud.database().collection('exercise_records').doc(record._id).remove()
              .then(() => {
                this.loadTodayRecords();
                uni.showToast({ title: '删除成功', icon: 'success' });
              })
              .catch(() => {
                uni.showToast({ title: '删除失败', icon: 'none' });
              });
          }
        }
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
</style>