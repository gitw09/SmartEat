<template>
  <view class="container">
    <view class="account-card">
      <view class="account-avatar">{{ currentUser ? currentUser.nickname.slice(0, 1) : '👤' }}</view>
      <view class="account-info">
        <text class="account-name">{{ currentUser ? currentUser.nickname : '未登录' }}</text>
        <text class="account-desc">{{ currentUser ? '本地账号 · 数据保存在本机' : '创建本地账号后管理个人数据' }}</text>
      </view>
      <button class="account-btn" v-if="!currentUser" @tap="showLoginModal = true">创建账号</button>
      <button class="account-btn logout" v-else @tap="logoutUser">退出</button>
    </view>

    <view class="data-actions">
      <view class="data-btn" @tap="exportData">导出数据</view>
      <view class="data-btn" @tap="clearLocalData">清空记录</view>
      <view class="data-btn" @tap="openPrivacy">隐私政策</view>
      <view class="data-btn danger" @tap="clearCloud">删除云端</view>
    </view>

    <view class="card">
      <view class="avatar">👤</view>
      <view class="field">
        <text class="field-label">昵称</text>
        <input class="field-input" v-model="userInfo.nickname" placeholder="请输入" />
        <text class="field-unit"></text>
      </view>
      <view class="gender-row">
        <text class="gender-label">性别</text>
        <view class="gender-options">
          <view 
            class="gender-option" 
            :class="{ active: userInfo.gender === 'male' }"
            @tap="userInfo.gender = 'male'"
          >
            男
          </view>
          <view 
            class="gender-option" 
            :class="{ active: userInfo.gender === 'female' }"
            @tap="userInfo.gender = 'female'"
          >
            女
          </view>
        </view>
      </view>
      <view class="field">
        <text class="field-label">年龄</text>
        <input class="field-input" v-model="userInfo.age" type="number" placeholder="请输入" />
        <text class="field-unit">岁</text>
      </view>
      <view class="field">
        <text class="field-label">身高</text>
        <input class="field-input" v-model="userInfo.height" type="number" placeholder="请输入" />
        <text class="field-unit">cm</text>
      </view>
      <view class="field">
        <text class="field-label">体重</text>
        <input class="field-input" v-model="userInfo.weight" type="number" placeholder="请输入" />
        <text class="field-unit">kg</text>
      </view>
      <view class="field">
        <text class="field-label">目标体重</text>
        <input class="field-input" v-model="userInfo.goalWeight" type="number" placeholder="请输入" />
        <text class="field-unit">kg</text>
      </view>

      <view class="goal-row">
        <text class="goal-label">训练目标</text>
        <picker :range="goalTypeNames" :value="goalTypeIndex" @change="onGoalTypeChange">
          <view class="picker-input">
            <text>{{ goalTypeNames[goalTypeIndex] }}</text>
            <uni-icons type="right" size="18" color="#999999"></uni-icons>
          </view>
        </picker>
      </view>
      
      <!-- BMI和推荐热量显示 -->
      <view class="stats-card" v-if="bmi">
        <view class="stat-item">
          <text class="stat-label">BMI指数</text>
          <text class="stat-value" :class="bmiClass">{{ bmi.toFixed(1) }}</text>
          <text class="stat-desc">{{ bmiDesc }}</text>
        </view>
        <view class="stat-item">
          <text class="stat-label">每日推荐热量</text>
          <text class="stat-value highlight">{{ dailyCalorie }} 千卡</text>
          <text class="stat-desc">维持当前体重所需</text>
        </view>
        <view class="stat-item">
          <text class="stat-label">{{ goalCalorieLabel }}</text>
          <text class="stat-value highlight">{{ goalCalorie }} 千卡</text>
          <text class="stat-desc">{{ goalCalorieDesc }}</text>
        </view>
      </view>
      
      <button class="save-btn" @click="saveUserInfo">保存</button>
    </view>

    <view class="modal-overlay" v-if="showLoginModal" @tap="showLoginModal = false">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">创建本地账号</text>
          <view class="modal-close" @tap="showLoginModal = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <input class="input" v-model="loginName" placeholder="请输入昵称" />
          <text class="login-tip">账号数据先保存在本机，后续接入云同步后可直接升级</text>
        </view>
        <button class="save-btn" @tap="createLocalAccount">创建</button>
      </view>
    </view>
  </view>
</template>

<script>
import { STORAGE_KEYS } from '../../common/constants';
import { clearCloudData, getExportData } from '../../common/records';
import { getCurrentUser, loginLocal, logout } from '../../common/session';
import { getUserId, getUserProfile, removeStorage, saveUserProfile } from '../../common/storage';
import { getErrorMessage, showToast } from '../../common/utils';

const GOAL_TYPES = [
  { value: 'cut', label: '减脂' },
  { value: 'bulk', label: '增肌' },
  { value: 'maintain', label: '维持' }
];

export default {
  data() {
    return {
      currentUser: null,
      showLoginModal: false,
      loginName: '',
      userInfo: {
        nickname: '',
        gender: '',
        age: '',
        height: '',
        weight: '',
        goalWeight: '',
        goal: 'mild',
        goalType: 'maintain'
      }
    };
  },
  computed: {
    goalTypeNames() {
      return GOAL_TYPES.map((item) => item.label);
    },
    goalTypeIndex() {
      const index = GOAL_TYPES.findIndex((item) => item.value === this.userInfo.goalType);
      return Math.max(index, 0);
    },
    bmi() {
      const height = parseFloat(this.userInfo.height);
      const weight = parseFloat(this.userInfo.weight);
      if (height && weight) {
        const heightInMeters = height / 100;
        return weight / (heightInMeters * heightInMeters);
      }
      return null;
    },
    bmiClass() {
      if (!this.bmi) return '';
      if (this.bmi < 18.5) return 'underweight';
      if (this.bmi < 24) return 'normal';
      if (this.bmi < 28) return 'overweight';
      return 'obese';
    },
    bmiDesc() {
      if (!this.bmi) return '';
      if (this.bmi < 18.5) return '偏瘦';
      if (this.bmi < 24) return '正常';
      if (this.bmi < 28) return '偏胖';
      return '肥胖';
    },
    dailyCalorie() {
      const weight = parseFloat(this.userInfo.weight);
      const height = parseFloat(this.userInfo.height);
      const age = parseFloat(this.userInfo.age);
      const gender = this.userInfo.gender;
      
      if (!weight || !height || !age || !gender) return 0;
      
      // Mifflin-St Jeor 公式
      let bmr;
      if (gender === 'male') {
        bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
      } else {
        bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
      }
      
      // 假设轻度活动水平（活动系数1.375）
      return Math.round(bmr * 1.375);
    },
    goalCalorie() {
      const tdee = this.dailyCalorie;
      if (!tdee) return 0;
      if (this.userInfo.goalType === 'cut') return Math.max(tdee - 400, 1200);
      if (this.userInfo.goalType === 'bulk') return Math.round(tdee * 1.125);
      return tdee;
    },
    goalCalorieLabel() {
      if (this.userInfo.goalType === 'cut') return '减脂每日目标';
      if (this.userInfo.goalType === 'bulk') return '增肌每日目标';
      return '维持每日目标';
    },
    goalCalorieDesc() {
      if (this.userInfo.goalType === 'cut') return 'TDEE - 300~500 千卡';
      if (this.userInfo.goalType === 'bulk') return 'TDEE + 10%~15%';
      return '等于每日总消耗 TDEE';
    }
  },
  onLoad() {
    this.currentUser = getCurrentUser();
    this.loadUserInfo();
  },
  onShow() {
    this.currentUser = getCurrentUser();
    this.loadUserInfo();
  },
  methods: {
    onGoalTypeChange(event) {
      const index = Number(event.detail.value);
      this.userInfo.goalType = GOAL_TYPES[index].value;
      if (this.userInfo.goalType === 'cut') {
        this.userInfo.goal = 'mild';
      } else {
        this.userInfo.goal = 'maintain';
      }
    },
    createLocalAccount() {
      const name = (this.loginName || '').trim();
      if (!name) {
        showToast('请输入昵称');
        return;
      }
      this.currentUser = loginLocal(name);
      this.showLoginModal = false;
      this.loginName = '';
      showToast('本地账号已创建', 'success');
    },
    logoutUser() {
      uni.showModal({
        title: '退出账号',
        content: '退出后本机饮食记录仍会保留，确定退出吗？',
        success: (res) => {
          if (res.confirm) {
            logout();
            this.currentUser = null;
            showToast('已退出');
          }
        }
      });
    },
    exportData() {
      const data = getExportData();
      uni.setClipboardData({
        data,
        success: () => showToast('数据已复制到剪贴板', 'success')
      });
    },
    clearCloud() {
      uni.showModal({
        title: '删除云端数据',
        content: '将删除该账号在云端的全部饮食、饮水、运动与计划数据，删除后无法恢复。本机记录不受影响。',
        confirmColor: '#F44336',
        success: async (res) => {
          if (!res.confirm) return;
          uni.showLoading({ title: '正在删除...' });
          try {
            const result = await clearCloudData();
            uni.hideLoading();
            const total = Object.values(result)
              .filter((n) => typeof n === 'number' && n > 0)
              .reduce((sum, n) => sum + n, 0);
            showToast(total > 0 ? `已删除 ${total} 条云端记录` : '云端暂无可删除数据', 'success');
          } catch (err) {
            uni.hideLoading();
            showToast(getErrorMessage(err, '删除失败，请稍后重试'));
          }
        }
      });
    },
    clearLocalData() {
      uni.showModal({
        title: '清空本地记录',
        content: '将删除本机所有饮食记录和自定义食物，云端数据不受影响。',
        confirmColor: '#F44336',
        success: (res) => {
          if (res.confirm) {
            removeStorage(STORAGE_KEYS.LOCAL_FOOD_RECORDS);
            removeStorage(STORAGE_KEYS.CUSTOM_FOODS);
            removeStorage(STORAGE_KEYS.WATER_CACHE);
            removeStorage(STORAGE_KEYS.EXERCISE_CACHE);
            removeStorage(STORAGE_KEYS.TODAY_WATER);
            removeStorage(STORAGE_KEYS.TODAY_BURNED);
            showToast('已清空本地数据');
          }
        }
      });
    },
    openPrivacy() {
      uni.navigateTo({ url: '/pages/privacy/privacy' });
    },
    loadUserInfo() {
      const local = getUserProfile();
      this.userInfo = { ...this.userInfo, ...local };
      const db = uniCloud.database();
      db.collection('users').get()
        .then(res => {
          if (res.result.data && res.result.data.length > 0) {
            this.userInfo = { ...this.userInfo, ...res.result.data[0] };
          }
        })
        .catch(err => {
          console.error('加载用户信息失败：', err);
          if (!this.userInfo.nickname) {
            showToast(getErrorMessage(err, '加载失败'));
          }
        });
    },
    validateForm() {
      if (!this.userInfo.nickname || this.userInfo.nickname.trim() === '') {
        showToast('请输入昵称');
        return false;
      }
      const height = parseFloat(this.userInfo.height);
      const weight = parseFloat(this.userInfo.weight);
      const goalWeight = parseFloat(this.userInfo.goalWeight);
      const age = parseFloat(this.userInfo.age);
      
      if (age && (age < 10 || age > 100)) {
        showToast('年龄请输入10-100岁');
        return false;
      }
      if (height && (height < 50 || height > 300)) {
        showToast('身高请输入50-300cm');
        return false;
      }
      if (weight && (weight < 10 || weight > 500)) {
        showToast('体重请输入10-500kg');
        return false;
      }
      if (goalWeight && (goalWeight < 10 || goalWeight > 500)) {
        showToast('目标体重请输入10-500kg');
        return false;
      }
      return true;
    },
    saveUserInfo() {
      if (!this.validateForm()) return;
      
      const db = uniCloud.database();
      const collection = db.collection('users');
      const { _id, ...data } = this.userInfo;
      
      // 确保数值类型
      if (data.age) data.age = parseInt(data.age, 10);
      if (data.height) data.height = parseFloat(data.height);
      if (data.weight) data.weight = parseFloat(data.weight);
      if (data.goalWeight) data.goalWeight = parseFloat(data.goalWeight);
      data.userId = getUserId();

      saveUserProfile(data);
      uni.setStorageSync('dailyGoal', String(this.goalCalorie || this.dailyCalorie));
      
      const action = _id
        ? collection.doc(_id).update(data)
        : collection.add(data);
      
      action.then(() => {
          showToast('保存成功', 'success');
        })
        .catch(err => {
          console.error('保存失败：', err);
          showToast('云端不可用，已保存到本地');
        });
    }
  }
};
</script>

<style scoped>
.container { 
  padding: 30rpx; 
  background: #f5f7fa; 
  min-height: 100vh; 
}
.card { 
  background: white; 
  border-radius: 20rpx; 
  padding: 40rpx; 
}
.avatar { 
  font-size: 120rpx; 
  text-align: center; 
  margin-bottom: 30rpx; 
}
.input { 
  border: 1rpx solid #ddd; 
  border-radius: 10rpx; 
  padding: 25rpx; 
  margin-bottom: 20rpx; 
  font-size: 28rpx; 
}
.save-btn { 
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
  color: white; 
  border-radius: 10rpx; 
  padding: 25rpx; 
  font-size: 30rpx; 
  margin-top: 20rpx;
}

/* 性别选择 */
.gender-row {
  margin-bottom: 20rpx;
}
.gender-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 15rpx;
  display: block;
}
.gender-options {
  display: flex;
  gap: 20rpx;
}
.gender-option {
  flex: 1;
  padding: 20rpx;
  border: 1rpx solid #ddd;
  border-radius: 10rpx;
  text-align: center;
  font-size: 28rpx;
  color: #666;
  transition: all 0.2s;
}
.gender-option.active {
  border-color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.goal-row {
  margin-bottom: 20rpx;
}
.goal-label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 12rpx;
}
.picker-input {
  min-height: 76rpx;
  padding: 20rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 28rpx;
  color: #333;
}
.goal-options {
  display: flex;
  gap: 12rpx;
}
.goal-option {
  flex: 1;
  padding: 18rpx;
  text-align: center;
  background: #f5f7fa;
  border-radius: 10rpx;
  font-size: 26rpx;
  color: #666;
}
.goal-option.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.account-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}
.account-avatar {
  width: 90rpx;
  height: 90rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.account-info {
  flex: 1;
  min-width: 0;
}
.account-name {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.account-desc {
  font-size: 22rpx;
  color: #999;
  margin-top: 6rpx;
}
.account-btn {
  padding: 14rpx 24rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 24rpx;
  font-size: 24rpx;
}
.account-btn.logout {
  background: #f5f7fa;
  color: #666;
}
.data-actions {
  display: flex;
  gap: 12rpx;
  margin-bottom: 25rpx;
}
.data-btn {
  flex: 1;
  padding: 18rpx 10rpx;
  background: #fff;
  border-radius: 14rpx;
  text-align: center;
  font-size: 24rpx;
  color: #667eea;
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
  max-width: 600rpx;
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
.login-tip {
  display: block;
  font-size: 24rpx;
  color: #999;
  line-height: 1.7;
}

/* 统计卡片 */
.stats-card {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-radius: 15rpx;
  padding: 30rpx;
  margin: 30rpx 0;
}
.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #dee2e6;
}
.stat-item:last-child {
  border-bottom: none;
}
.stat-label {
  font-size: 24rpx;
  color: #666;
  margin-bottom: 10rpx;
}
.stat-value {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}
.stat-value.highlight {
  color: #667eea;
}
.stat-value.underweight {
  color: #17a2b8;
}
.stat-value.normal {
  color: #28a745;
}
.stat-value.overweight {
  color: #ffc107;
}
.stat-value.obese {
  color: #dc3545;
}
.stat-desc {
  font-size: 22rpx;
  color: #999;
  margin-top: 5rpx;
}
/* 个人信息表单：带标签与单位，避免填完后看不出单位 */
.field {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx 25rpx;
  border: 1rpx solid #ddd;
  border-radius: 10rpx;
  margin-bottom: 20rpx;
  font-size: 28rpx;
}
.field-label {
  width: 150rpx;
  flex: none;
  color: #666;
}
.field-input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #333;
}
.field-unit {
  width: 62rpx;
  flex: none;
  text-align: right;
  color: #999;
  font-size: 26rpx;
}
/* ===== 视觉升级 v2：卡片体系参考 Vant / Konsta UI ===== */
.container { padding-bottom: 48rpx; }

.account-card, .card, .stats-card {
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.account-card { margin: 24rpx; }
.data-actions { gap: 16rpx; margin: 0 24rpx 24rpx; }
.data-btn {
  border-radius: 20rpx;
  background: #fff;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.field { border-radius: 16rpx; border-color: #eceef4; }
.save-btn { border-radius: 999rpx; box-shadow: 0 12rpx 26rpx rgba(102, 126, 234, .28); }
/* ===== 液态玻璃 v3：参考 liquid-glass-react / glisse ===== */
.container { background: transparent; }
.account-card, .card, .stats-card {
  background: linear-gradient(150deg, rgba(255, 255, 255, .52) 0%, rgba(226, 219, 255, .34) 58%, rgba(196, 181, 253, .42) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  backdrop-filter: blur(26px) saturate(185%);
  border: 1rpx solid rgba(255, 255, 255, .72);
  box-shadow:
    0 14rpx 34rpx rgba(76, 66, 150, .18),
    inset 0 1rpx 0 rgba(255, 255, 255, .92);
}

.data-btn {
  background: linear-gradient(150deg, rgba(255, 255, 255, .8), rgba(255, 255, 255, .52));
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  backdrop-filter: blur(16px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .9);
  box-shadow: 0 10rpx 24rpx rgba(76, 66, 150, .12);
}

.field {
  background: rgba(255, 255, 255, .36);
  border: 1rpx solid rgba(255, 255, 255, .72);
}

.save-btn {
  background: linear-gradient(135deg, #7c5cff 0%, #6366f1 52%, #a855f7 100%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 14rpx 30rpx rgba(99, 102, 241, .35),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}
.data-btn.danger {
  color: #e5484d;
  font-weight: 600;
}
/* 四个操作按钮改成 2×2，避免一行挤四个 */
.data-actions { flex-wrap: wrap; }
.data-btn { flex: 1 1 calc(50% - 8rpx); }
</style>
