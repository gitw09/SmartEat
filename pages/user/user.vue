<template>
  <view class="container">
    <view class="card">
      <view class="avatar">👤</view>
      <input class="input" v-model="userInfo.nickname" placeholder="昵称" />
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
      <input class="input" v-model="userInfo.age" type="number" placeholder="年龄" />
      <input class="input" v-model="userInfo.height" type="number" placeholder="身高(cm)" />
      <input class="input" v-model="userInfo.weight" type="number" placeholder="体重(kg)" />
      <input class="input" v-model="userInfo.goalWeight" type="number" placeholder="目标体重(kg)" />
      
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
          <text class="stat-label">减脂每日目标</text>
          <text class="stat-value highlight">{{ fatLossCalorie }} 千卡</text>
          <text class="stat-desc">每周减1斤</text>
        </view>
      </view>
      
      <button class="save-btn" @click="saveUserInfo">保存</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      userInfo: {
        nickname: '',
        gender: '',
        age: '',
        height: '',
        weight: '',
        goalWeight: ''
      }
    };
  },
  computed: {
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
    fatLossCalorie() {
      // 每周减1斤脂肪需要每天少摄入385千卡
      return Math.max(this.dailyCalorie - 385, 1200);
    }
  },
  onLoad() {
    this.loadUserInfo();
  },
  methods: {
    loadUserInfo() {
      const db = uniCloud.database();
      db.collection('users').get()
        .then(res => {
          if (res.result.data && res.result.data.length > 0) {
            this.userInfo = res.result.data[0];
          }
        })
        .catch(err => {
          console.error('加载用户信息失败：', err);
          uni.showToast({ title: '加载失败', icon: 'none' });
        });
    },
    validateForm() {
      if (!this.userInfo.nickname || this.userInfo.nickname.trim() === '') {
        uni.showToast({ title: '请输入昵称', icon: 'none' });
        return false;
      }
      const height = parseFloat(this.userInfo.height);
      const weight = parseFloat(this.userInfo.weight);
      const goalWeight = parseFloat(this.userInfo.goalWeight);
      
      if (height && (height < 50 || height > 300)) {
        uni.showToast({ title: '身高请输入50-300cm', icon: 'none' });
        return false;
      }
      if (weight && (weight < 10 || weight > 500)) {
        uni.showToast({ title: '体重请输入10-500kg', icon: 'none' });
        return false;
      }
      if (goalWeight && (goalWeight < 10 || goalWeight > 500)) {
        uni.showToast({ title: '目标体重请输入10-500kg', icon: 'none' });
        return false;
      }
      return true;
    },
    saveUserInfo() {
      if (!this.validateForm()) return;
      
      const db = uniCloud.database();
      const collection = db.collection('users');
      const data = { ...this.userInfo };
      
      // 确保数值类型
      if (data.height) data.height = parseFloat(data.height);
      if (data.weight) data.weight = parseFloat(data.weight);
      if (data.goalWeight) data.goalWeight = parseFloat(data.goalWeight);
      
      const action = this.userInfo._id
        ? collection.doc(this.userInfo._id).update(data)
        : collection.add(data);
      
      action.then(() => {
          uni.showToast({ title: '保存成功' });
        })
        .catch(err => {
          console.error('保存失败：', err);
          uni.showToast({ title: '保存失败', icon: 'none' });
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
</style>