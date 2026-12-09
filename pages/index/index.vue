<template>
  <view class="container">
    <!-- 今日热量卡片 -->
    <view class="calorie-card">
      <text class="calorie-text">今日热量</text>
      <view class="calorie-num">
        <text>{{ todayCalorie }}</text>
        <text class="unit">/ {{ dailyGoal }} 千卡</text>
      </view>
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: progress + '%', background: progressColor }"></view>
      </view>
      <view class="progress-tip" :style="{ color: progress >= 100 ? '#FFE082' : '#fff' }">
        {{ progressTip }}
      </view>
      <view class="net-calorie" v-if="todayBurned > 0">
        运动消耗 {{ todayBurned }} 千卡，今日净摄入 {{ netCalorie }} 千卡
      </view>
    </view>

    <view class="week-stats">
      <view class="week-stat">
        <text class="week-value">{{ weekStats.totalCalorie }}</text>
        <text class="week-label">本周摄入</text>
      </view>
      <view class="week-stat">
        <text class="week-value">{{ weekStats.activeDays }}</text>
        <text class="week-label">记录天数</text>
      </view>
      <view class="week-stat">
        <text class="week-value">{{ weekStats.count }}</text>
        <text class="week-label">记录次数</text>
      </view>
    </view>

    <view
      class="plan-card"
      v-if="planSummary"
      :class="'plan-' + planSummary.goalType"
      @tap="openPlan"
    >
      <view class="plan-card-header">
        <text class="plan-card-title">{{ planSummary.label }}</text>
        <uni-icons type="right" size="18" color="#999999"></uni-icons>
      </view>
      <text class="plan-card-calorie">{{ planSummary.dailyCalories }} 千卡 / 日</text>
      <text class="plan-card-macros" v-if="planSummary.macros">
        蛋白 {{ planSummary.macros.proteinGrams }}g · 碳水 {{ planSummary.macros.carbsGrams }}g · 脂肪 {{ planSummary.macros.fatGrams }}g
      </text>
    </view>

    <view class="water-card">
      <view class="water-header">
        <view>
          <text class="water-title">今日饮水</text>
          <text class="water-total">{{ todayWater }} ml</text>
        </view>
        <view class="water-history" @tap="openWaterHistory">
          历史
          <uni-icons type="right" size="14" color="#0288D1"></uni-icons>
        </view>
      </view>
      <view class="water-actions">
        <view class="water-btn" v-for="amount in [200, 300, 500]" :key="amount" @tap="addWater(amount)">
          +{{ amount }}ml
        </view>
      </view>
    </view>

    <!-- 拍照识别按钮（用户点击触发） -->
    <button class="scan-btn" :class="{ disabled: isRecognizing }" :disabled="isRecognizing" @tap="chooseImage">
      <uni-icons type="camera" size="20" color="#fff"></uni-icons>
      {{ isRecognizing ? '识别中...' : '拍照识别食物热量' }}
    </button>

    <view class="action-row">
      <button class="kb-btn" @tap="openKnowledgeBase">
        <uni-icons type="list" size="20" color="#667eea"></uni-icons>
        知识库
      </button>
      <button class="kb-btn barcode" @tap="openBarcodeScan">
        <uni-icons type="scan" size="20" color="#4CAF50"></uni-icons>
        扫码记食
      </button>
      <button class="kb-btn voice" @tap="openVoiceRecord">
        <uni-icons type="mic" size="20" color="#FF7043"></uni-icons>
        语音记食
      </button>
    </view>

    <!-- 快捷记录 -->
    <view class="quick-card" v-if="quickFoods.length">
      <text class="record-title">快捷记录</text>
      <view class="quick-list">
        <view class="quick-item" v-for="(food, index) in quickFoods" :key="'quick-' + index" @tap="quickAdd(food)">
          <view class="quick-info">
            <text class="quick-name">{{ food.name }}</text>
            <text class="quick-cal">{{ food.calorie }} 千卡</text>
          </view>
          <uni-icons type="plusempty" size="18" color="#667eea"></uni-icons>
        </view>
      </view>
    </view>

    <!-- 最近记录 -->
    <view class="record-card">
      <text class="record-title">最近记录</text>
      <view class="record-empty" v-if="loading">正在加载记录...</view>
      <view class="record-empty" v-else-if="foodRecords.length === 0">
        暂无记录，点击上方按钮开始识别
      </view>
      <view class="record-list" v-else>
        <view class="record-group" v-for="(group, gi) in recordGroups" :key="'group-' + gi">
          <text class="record-group-label">{{ group.label }}</text>
          <view class="record-item" v-for="(item, index) in group.items" :key="item.id || item._id || index">
            <view class="record-info">
              <text class="record-name">{{ item.name }}</text>
              <text class="record-time">{{ formatTime(item.recognizeTime) }}</text>
            </view>
            <view class="record-actions">
              <text class="record-calorie">{{ item.calorie }} 千卡</text>
              <view class="edit-btn" @tap="openEditRecord(item)">
                <uni-icons type="compose" size="18" color="#999"></uni-icons>
              </view>
              <view class="delete-btn" @tap="deleteRecord(item, index)">
                <uni-icons type="trash" size="18" color="#999"></uni-icons>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 识别结果确认弹窗 -->
    <view class="modal-overlay" v-if="showConfirmModal" @tap="closeModal">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">确认识别结果</text>
          <view class="modal-close" @tap="closeModal">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">食物名称</text>
            <input class="form-input" v-model="confirmData.name" placeholder="请输入食物名称" />
          </view>
          <view class="form-item">
            <text class="form-label">热量（千卡）</text>
            <input class="form-input" type="number" v-model="confirmData.calorie" placeholder="请输入热量值" />
          </view>
          <view class="confidence-info" v-if="confirmData.confidence">
            识别置信度：{{ (confirmData.confidence * 100).toFixed(1) }}%
          </view>
        </view>
        <view class="modal-footer">
          <button class="modal-btn cancel" @tap="closeModal">取消</button>
          <button class="modal-btn confirm" @tap="confirmRecord">确认添加</button>
        </view>
      </view>
    </view>

    <!-- 编辑记录弹窗 -->
    <view class="modal-overlay" v-if="showEditModal" @tap="closeEditModal">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">编辑记录</text>
          <view class="modal-close" @tap="closeEditModal">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">食物名称</text>
            <input class="form-input" v-model="editData.name" placeholder="请输入食物名称" />
          </view>
          <view class="form-item">
            <text class="form-label">热量（千卡）</text>
            <input class="form-input" type="number" v-model="editData.calorie" placeholder="请输入热量值" />
          </view>
        </view>
        <view class="modal-footer">
          <button class="modal-btn cancel" @tap="closeEditModal">取消</button>
          <button class="modal-btn confirm" @tap="saveEditRecord">保存</button>
        </view>
      </view>
    </view>

    <!-- AI助手悬浮入口 -->
    <view class="ai-fab" @tap="openAiAssistant">
      <view class="ai-fab-glow"></view>
      <view class="ai-fab-ring"></view>
      <view class="ai-fab-ripple ripple-1"></view>
      <view class="ai-fab-ripple ripple-2"></view>
      <view class="ai-fab-inner">
        <view class="ai-icon-wrap">
          <view class="ai-icon-dot dot-1"></view>
          <view class="ai-icon-dot dot-2"></view>
          <view class="ai-icon-bar bar-1"></view>
          <view class="ai-icon-bar bar-2"></view>
        </view>
      </view>
      <view class="ai-fab-badge">AI</view>
    </view>
  </view>
</template>

<script>
import { MAX_IMAGE_BASE64_LENGTH } from '../../common/constants';
import { getDailyGoal, getStorage, getUserId, getWeightPlan } from '../../common/storage';
import { buildRecord, formatHM, getErrorMessage, showToast } from '../../common/utils';
import { addFoodRecord, getRecentFoods, getWeekStats, loadFoodRecords, removeFoodRecord, updateFoodRecord } from '../../common/records';
import { addWaterRecord, loadTodayWater } from '../../common/water-records';
import { loadTodayExerciseRecords } from '../../common/exercise-records';

export default {
  data() {
    return {
      todayCalorie: 0,
      dailyGoal: getDailyGoal(),
      foodRecords: [],
      quickFoods: [],
      weekStats: {
        totalCalorie: 0,
        activeDays: 0,
        count: 0
      },
      planSummary: null,
      todayBurned: getStorage('todayBurned') || 0,
      todayWater: getStorage('todayWater') || 0,
      addingWater: false,
      loading: true,
      isRecognizing: false,
      isConfirming: false,
      showConfirmModal: false,
      showEditModal: false,
      editTarget: null,
      editData: { name: '', calorie: '' },
      confirmData: {
        name: '',
        calorie: 0,
        confidence: 0
      }
    };
  },
  computed: {
    progress() {
      return Math.min((this.netCalorie / this.dailyGoal) * 100, 100);
    },
    netCalorie() {
      return Math.max(this.todayCalorie - (this.todayBurned || 0), 0);
    },
    progressTip() {
      if (this.progress >= 100) return '🎉 已超额，注意控制摄入';
      if (this.progress >= 80) return '接近目标，注意控制摄入';
      if (this.progress >= 60) return '进度良好，继续保持';
      return '今日目标：' + this.dailyGoal + ' 千卡';
    },
    recordGroups() {
      const groups = {};
      this.foodRecords.forEach(item => {
        const hour = formatHM(item.recognizeTime).slice(0, 2) + '点';
        if (!groups[hour]) groups[hour] = [];
        groups[hour].push(item);
      });
      return Object.keys(groups).map(label => ({ label, items: groups[label] }));
    },
    progressColor() {
      if (this.progress < 60) return '#4CAF50';
      if (this.progress < 80) return '#FF9800';
      return '#F44336';
    }
  },
  onLoad() {
    this.refreshAll();
    uni.$on('local-records-updated', this.loadTodayRecords);
  },
  onShow() {
    this.todayBurned = getStorage('todayBurned') || 0;
    this.todayWater = getStorage('todayWater') || 0;
    this.refreshAll();
  },
  onPullDownRefresh() {
    this.refreshAll().finally(() => uni.stopPullDownRefresh());
  },
  onUnload() {
    uni.$off('local-records-updated', this.loadTodayRecords);
  },
  methods: {
    // 四个数据源并发拉取，避免串行等待
    refreshAll() {
      return Promise.all([
        this.loadTodayRecords(),
        this.loadPlanSummary(),
        this.loadWaterSummary(),
        this.loadExerciseSummary()
      ]);
    },
    async loadTodayRecords() {
      this.foodRecords = await loadFoodRecords();
      this.todayCalorie = this.foodRecords.reduce((sum, item) => sum + (item.calorie || 0), 0);
      this.quickFoods = getRecentFoods(6);
      this.weekStats = getWeekStats();
      this.loading = false;
    },
    async loadWaterSummary() {
      const data = await loadTodayWater();
      this.todayWater = data.total;
    },
    async loadExerciseSummary() {
      const data = await loadTodayExerciseRecords();
      this.todayBurned = data.total;
    },
    async addWater(amount) {
      if (this.addingWater) return;
      this.addingWater = true;
      try {
        await addWaterRecord(amount);
        await this.loadWaterSummary();
        showToast(`已记录 ${amount}ml`, 'success');
      } catch (err) {
        showToast(getErrorMessage(err, '饮水记录失败'));
      } finally {
        this.addingWater = false;
      }
    },
    openWaterHistory() {
      uni.navigateTo({ url: '/pages/water/water' });
    },
    formatTime(dateStr) {
      return formatHM(dateStr);
    },
    async chooseImage() {
      if (this.isRecognizing) return;
      this.isRecognizing = true;
      try {
        uni.showLoading({ title: "正在识别..." });

        const res = await uni.chooseImage({
          count: 1,
          sizeType: ["compressed"],
          sourceType: ["camera", "album"]
        });

        const imagePath = res.tempFilePaths[0];

        // 将图片转为base64（跨端兼容）
        const base64 = await this.prepareImageBase64(imagePath);

        if (!base64) {
          uni.hideLoading();
          uni.showToast({ title: '图片处理失败', icon: 'none' });
          return;
        }

        if (base64.length > MAX_IMAGE_BASE64_LENGTH) {
          uni.hideLoading();
          uni.showToast({ title: '图片过大，请重新选择', icon: 'none' });
          return;
        }

        const cloudRes = await uniCloud.callFunction({
          name: "recognizeFood",
          data: {
            imageBase64: base64
          }
        });

        uni.hideLoading();

        if (cloudRes.result && cloudRes.result.code === 0) {
          const data = cloudRes.result.data;
          this.confirmData = {
            name: data.name || '',
            calorie: data.calorie || 0,
            confidence: parseFloat(data.confidence) || 0
          };
          this.showConfirmModal = true;
        } else {
          const errorMsg = getErrorMessage(cloudRes.result, '未知错误');
          console.error('识别失败:', errorMsg);
          
          // 如果云函数调用失败，提供手动输入选项
          uni.showModal({
            title: '识别失败',
            content: errorMsg + '\n\n是否手动输入食物信息？',
            confirmText: '手动输入',
            cancelText: '取消',
            success: (modalRes) => {
              if (modalRes.confirm) {
                this.confirmData = { name: '', calorie: 0, confidence: 0 };
                this.showConfirmModal = true;
              }
            }
          });
        }
      } catch (err) {
        uni.hideLoading();
        console.error("错误详情：", err);
        const detail = getErrorMessage(err, '无法连接到识别服务');
        
        // 网络错误或云函数未部署时的容错处理
        uni.showModal({
          title: '操作失败',
          content: detail + '\n\n是否手动输入食物信息？',
          confirmText: '手动输入',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.confirmData = { name: '', calorie: 0, confidence: 0 };
              this.showConfirmModal = true;
            }
          }
        });
      } finally {
        this.isRecognizing = false;
      }
    },
    
    // 上传前先压缩：H5 走 canvas，App/小程序走 uni.compressImage
    async prepareImageBase64(imagePath) {
      if (typeof document !== 'undefined' && String(imagePath).startsWith('blob:')) {
        const compressed = await this.compressInBrowser(imagePath);
        if (compressed) return compressed;
      }
      try {
        if (typeof uni.compressImage === 'function') {
          const res = await new Promise((resolve, reject) => {
            uni.compressImage({ src: imagePath, quality: 70, success: resolve, fail: reject });
          });
          if (res && res.tempFilePath) {
            const next = await this.convertImageToBase64(res.tempFilePath);
            if (next) return next;
          }
        }
      } catch (e) {
        console.warn('图片压缩失败，回退原图：', e);
      }
      return this.convertImageToBase64(imagePath);
    },
    // 浏览器端压缩到长边 1000px、JPEG 质量 0.78
    compressInBrowser(url) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          try {
            const MAX = 1000;
            const scale = Math.min(1, MAX / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78).split(',')[1]);
          } catch (e) {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = url;
      });
    },
    // 跨端图片转base64
    convertImageToBase64(imagePath) {
      return new Promise((resolve) => {
        // H5端处理（blob URL）
        if (imagePath.startsWith('blob:')) {
          fetch(imagePath)
            .then(response => response.blob())
            .then(blob => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const result = reader.result;
                if (typeof result === 'string') {
                  const base64 = result.split(',')[1];
                  resolve(base64);
                } else {
                  resolve(null);
                }
              };
              reader.onerror = () => {
                resolve(null);
              };
              reader.readAsDataURL(blob);
            })
            .catch(() => {
              resolve(null);
            });
        } else {
          // 小程序/App端使用getFileSystemManager
          try {
            const fs = uni.getFileSystemManager?.();
            if (fs) {
              const base64 = fs.readFileSync(imagePath, 'base64');
              resolve(base64);
            } else {
              // 降级方案：尝试用其他方式
              resolve(null);
            }
          } catch (e) {
            console.error('文件读取失败:', e);
            resolve(null);
          }
        }
      });
    },
    loadPlanSummary() {
      const plan = getWeightPlan();
      if (!plan || (!plan.dailyCalories && !plan.bmr)) {
        this.planSummary = null;
        return;
      }
      const goalType = plan.goalType || 'maintain';
      const labels = {
        cut: '减脂计划',
        bulk: '增肌计划',
        maintain: '维持计划'
      };
      this.planSummary = {
        goalType,
        label: labels[goalType] || '训练计划',
        dailyCalories: plan.dailyCalories || plan.bmr,
        macros: plan.macros || null
      };
    },
    openPlan() {
      uni.switchTab({ url: '/pages/plan/plan' });
    },
    openAiAssistant() {
      uni.navigateTo({ url: '/pages/ai-assistant/ai-assistant' });
    },
    openKnowledgeBase() {
      uni.navigateTo({ url: '/pages/knowledge/knowledge' });
    },
    openBarcodeScan() {
      uni.navigateTo({ url: '/pages/barcode/barcode' });
    },
    openVoiceRecord() {
      uni.navigateTo({ url: '/pages/voice/voice' });
    },
    quickAdd(food) {
      addFoodRecord({
        name: food.name,
        calorie: food.calorie,
        recognizeTime: new Date(),
        userId: getUserId(),
        source: 'quick'
      }).then(() => this.loadTodayRecords());
    },
    closeModal() {
      this.showConfirmModal = false;
      this.confirmData = { name: '', calorie: 0, confidence: 0 };
    },
    async confirmRecord() {
      if (this.isConfirming) return;
      if (!this.confirmData.name || this.confirmData.name.trim() === '') {
        uni.showToast({ title: '请输入食物名称', icon: 'none' });
        return;
      }
      if (!this.confirmData.calorie || this.confirmData.calorie <= 0) {
        uni.showToast({ title: '请输入有效热量值', icon: 'none' });
        return;
      }

      const newRecord = buildRecord({
        name: this.confirmData.name.trim(),
        calorie: parseInt(this.confirmData.calorie, 10),
        confidence: this.confirmData.confidence,
        recognizeTime: new Date()
      }, getUserId());

      this.isConfirming = true;
      await addFoodRecord(newRecord);
      this.loadTodayRecords();
      this.closeModal();
      showToast('已添加', 'success');
      this.isConfirming = false;
    },
    async deleteRecord(item, index) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除「${item.name}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await removeFoodRecord(item);
            this.loadTodayRecords();
            showToast('删除成功', 'success');
          }
        }
      });
    },
    openEditRecord(item) {
      this.editTarget = item;
      this.editData = { name: item.name || '', calorie: item.calorie || '' };
      this.showEditModal = true;
    },
    closeEditModal() {
      this.showEditModal = false;
      this.editTarget = null;
      this.editData = { name: '', calorie: '' };
    },
    async saveEditRecord() {
      if (!this.editTarget) return;
      const name = (this.editData.name || '').trim();
      const calorie = parseInt(this.editData.calorie, 10);
      if (!name) {
        showToast('请输入食物名称');
        return;
      }
      if (!Number.isFinite(calorie) || calorie <= 0) {
        showToast('请输入有效热量');
        return;
      }
      await updateFoodRecord(this.editTarget, { name, calorie });
      this.closeEditModal();
      await this.loadTodayRecords();
      showToast('已保存', 'success');
    }
  }
};
</script>

<style scoped>
.container {
  padding: 30rpx;
  padding-bottom: 120rpx;
}
.calorie-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 24rpx;
  padding: 50rpx;
  color: #fff;
  margin-bottom: 30rpx;
  box-shadow: 0 10rpx 40rpx rgba(102, 126, 234, 0.3);
}
.calorie-text {
  font-size: 28rpx;
  opacity: 0.9;
}
.calorie-num {
  font-size: 90rpx;
  font-weight: 700;
  margin: 25rpx 0;
  display: flex;
  align-items: baseline;
}
.unit {
  font-size: 32rpx;
  font-weight: normal;
  opacity: 0.8;
  margin-left: 10rpx;
}
.progress-bar {
  height: 12rpx;
  background: rgba(255,255,255,0.25);
  border-radius: 6rpx;
  overflow: hidden;
  margin-top: 20rpx;
}
.progress-fill {
  height: 100%;
  border-radius: 6rpx;
  transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}
.progress-tip {
  font-size: 26rpx;
  margin-top: 20rpx;
  text-align: center;
  animation: bounce 0.6s ease;
}
.net-calorie {
  margin-top: 16rpx;
  font-size: 24rpx;
  color: #fff;
  opacity: 0.9;
  text-align: center;
}
.week-stats {
  display: flex;
  background: #fff;
  border-radius: 16rpx;
  padding: 25rpx 10rpx;
  margin-bottom: 25rpx;
}
.week-stat {
  flex: 1;
  text-align: center;
}
.week-value {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #667eea;
}
.week-label {
  font-size: 22rpx;
  color: #999;
  margin-top: 6rpx;
}
.plan-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 25rpx;
  border-left: 8rpx solid #667eea;
}
.plan-card.plan-cut {
  border-left-color: #4caf50;
}
.plan-card.plan-bulk {
  border-left-color: #ff7043;
}
.plan-card.plan-maintain {
  border-left-color: #667eea;
}
.plan-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.plan-card-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.plan-card-calorie {
  display: block;
  margin-top: 14rpx;
  font-size: 40rpx;
  font-weight: 800;
  color: #667eea;
}
.plan-card-macros {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: #999999;
}
.water-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 25rpx;
  border-left: 8rpx solid #29b6f6;
}
.water-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.water-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.water-total {
  display: block;
  margin-top: 12rpx;
  font-size: 42rpx;
  font-weight: 800;
  color: #0288d1;
}
.water-history {
  display: flex;
  align-items: center;
  gap: 4rpx;
  padding: 10rpx 16rpx;
  background: #eef8ff;
  border-radius: 14rpx;
  color: #0288d1;
  font-size: 23rpx;
}
.water-actions {
  margin-top: 22rpx;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}
.water-btn {
  padding: 20rpx 8rpx;
  background: #eef8ff;
  border-radius: 12rpx;
  text-align: center;
  color: #0288d1;
  font-size: 26rpx;
  font-weight: 600;
}
@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.scan-btn {
  background: linear-gradient(90deg, #ff7eb3 0%, #ff758c 100%);
  color: #fff;
  border: none;
  border-radius: 50rpx;
  padding: 30rpx 50rpx;
  font-size: 32rpx;
  margin: 30rpx 0;
  box-shadow: 0 8rpx 30rpx rgba(255, 126, 139, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15rpx;
}
.scan-btn:active {
  transform: scale(0.98);
}
.scan-btn.disabled {
  opacity: 0.7;
  pointer-events: none;
}
.kb-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  flex: 1;
  padding: 24rpx;
  background: #fff;
  border: 1rpx solid #667eea30;
  border-radius: 16rpx;
  color: #667eea;
  font-size: 28rpx;
}
.kb-btn.barcode {
  border-color: #4CAF5030;
  color: #4CAF50;
}
.kb-btn.voice {
  border-color: #FF704330;
  color: #FF7043;
}
.action-row {
  display: flex;
  gap: 15rpx;
  margin-bottom: 30rpx;
}
.quick-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}
.quick-list {
  display: flex;
  flex-wrap: wrap;
  gap: 15rpx;
}
.quick-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 20rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
}
.quick-info {
  display: flex;
  flex-direction: column;
}
.quick-name {
  font-size: 26rpx;
  color: #333;
}
.quick-cal {
  font-size: 22rpx;
  color: #999;
  margin-top: 4rpx;
}

.record-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.05);
}
.record-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 30rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.record-empty {
  color: #999;
  text-align: center;
  padding: 60rpx 0;
  font-size: 28rpx;
}
.record-list {
  max-height: 450rpx;
  overflow-y: auto;
}
.record-group {
  margin-bottom: 20rpx;
}
.record-group-label {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 10rpx;
}
.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 25rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
  animation: slideUp 0.3s ease backwards;
}
.record-item:nth-child(1) { animation-delay: 0s; }
.record-item:nth-child(2) { animation-delay: 0.05s; }
.record-item:nth-child(3) { animation-delay: 0.1s; }
.record-item:nth-child(4) { animation-delay: 0.15s; }
.record-item:nth-child(5) { animation-delay: 0.2s; }
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.record-item:last-child {
  border-bottom: none;
}
.record-info {
  display: flex;
  flex-direction: column;
}
.record-name {
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
}
.record-time {
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
}
.record-actions {
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.record-calorie {
  font-size: 30rpx;
  color: #667eea;
  font-weight: 600;
}
.delete-btn {
  padding: 12rpx;
  opacity: 0.5;
  transition: all 0.2s;
}
.delete-btn:active {
  opacity: 1;
  transform: scale(1.1);
}

/* 弹窗样式 */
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
  animation: fadeIn 0.2s ease;
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.modal-content {
  width: 90%;
  max-width: 620rpx;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
  animation: slideUp 0.3s ease;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 35rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.modal-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #333;
}
.modal-close {
  padding: 10rpx;
  opacity: 0.6;
}
.modal-close:active {
  opacity: 1;
}
.modal-body {
  padding: 40rpx 35rpx;
}
.form-item {
  margin-bottom: 30rpx;
}
.form-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 15rpx;
  display: block;
}
.form-input {
  width: 100%;
  padding: 25rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 30rpx;
  box-sizing: border-box;
  transition: border-color 0.2s;
}
.form-input:focus {
  border-color: #667eea;
}
.confidence-info {
  font-size: 26rpx;
  color: #999;
  text-align: center;
  margin-top: 20rpx;
  padding: 15rpx;
  background: #f8f9fa;
  border-radius: 10rpx;
}
.modal-footer {
  display: flex;
  border-top: 1rpx solid #f0f0f0;
}
.modal-btn {
  flex: 1;
  padding: 30rpx;
  font-size: 32rpx;
  border: none;
  background: transparent;
}
.modal-btn.cancel {
  color: #999;
  border-right: 1rpx solid #f0f0f0;
}
.modal-btn.confirm {
  color: #667eea;
  font-weight: 600;
}
.modal-btn:active {
  background: #f5f5f5;
}

/* AI助手悬浮按钮 */
.ai-fab {
  position: fixed;
  right: 40rpx;
  bottom: 140rpx;
  width: 110rpx;
  height: 110rpx;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ai-fab:active {
  transform: scale(0.9);
}
/* 核心圆 */
.ai-fab-inner {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, #4f5bd5 0%, #667eea 30%, #7c4dff 60%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 6rpx 24rpx rgba(102, 126, 234, 0.5),
    0 0 0 8rpx rgba(102, 126, 234, 0.15),
    inset 0 -3rpx 6rpx rgba(0,0,0,0.1),
    inset 0 3rpx 6rpx rgba(255,255,255,0.2);
  position: relative;
  z-index: 3;
  transition: box-shadow 0.3s;
}
.ai-fab:active .ai-fab-inner {
  box-shadow:
    0 3rpx 12rpx rgba(102, 126, 234, 0.4),
    0 0 0 6rpx rgba(102, 126, 234, 0.1);
}
/* 图标 */
.ai-icon-wrap {
  width: 38rpx;
  height: 38rpx;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ai-icon-dot {
  position: absolute;
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 10rpx rgba(255,255,255,0.6);
}
.dot-1 {
  top: 0;
  left: 0;
  animation: dotFloat1 2.5s ease-in-out infinite;
}
.dot-2 {
  bottom: 0;
  right: 0;
  animation: dotFloat2 2.5s ease-in-out infinite;
}
.ai-icon-bar {
  position: absolute;
  background: #fff;
  border-radius: 3rpx;
  box-shadow: 0 0 8rpx rgba(255,255,255,0.4);
}
.bar-1 {
  width: 20rpx;
  height: 5rpx;
  top: 50%;
  left: 0;
  transform: translateY(-50%) rotate(-45deg);
  animation: barPulse 2s ease-in-out infinite;
}
.bar-2 {
  width: 20rpx;
  height: 5rpx;
  top: 50%;
  right: 0;
  transform: translateY(-50%) rotate(-45deg);
  animation: barPulse 2s ease-in-out 1s infinite;
}
@keyframes dotFloat1 {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(3rpx, -3rpx); }
}
@keyframes dotFloat2 {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(-3rpx, 3rpx); }
}
@keyframes barPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 光晕 */
.ai-fab-glow {
  position: absolute;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(102,126,234,0.4) 0%, transparent 70%);
  z-index: 1;
  animation: glowPulse 2.5s ease-in-out infinite;
}
@keyframes glowPulse {
  0%, 100% { transform: scale(1); opacity: 0.5; }
  50% { transform: scale(1.8); opacity: 0.15; }
}

/* 旋转光环 */
.ai-fab-ring {
  position: absolute;
  width: 116rpx;
  height: 116rpx;
  border-radius: 50%;
  border: 4rpx dashed rgba(102, 126, 234, 0.35);
  z-index: 2;
  animation: ringRotate 8s linear infinite;
}
@keyframes ringRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 双层波纹 */
.ai-fab-ripple {
  position: absolute;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  border: 3rpx solid rgba(102, 126, 234, 0.5);
  z-index: 1;
  animation: fabRipple 2.5s ease-out infinite;
}
.ripple-2 {
  animation-delay: 1.25s;
}
@keyframes fabRipple {
  0% { transform: scale(1); opacity: 0.7; border-width: 3rpx; }
  100% { transform: scale(2); opacity: 0; border-width: 1rpx; }
}

/* AI角标 */
.ai-fab-badge {
  position: absolute;
  top: -6rpx;
  right: -10rpx;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
  color: #fff;
  font-size: 18rpx;
  font-weight: 700;
  padding: 4rpx 10rpx;
  border-radius: 14rpx;
  z-index: 5;
  box-shadow: 0 3rpx 10rpx rgba(238, 90, 36, 0.4);
  letter-spacing: 1rpx;
}
/* ===== 视觉升级 v2：卡片体系参考 Vant / Konsta UI ===== */
.container { padding-bottom: 48rpx; }

.calorie-card {
  border-radius: 28rpx;
  margin: 24rpx 24rpx 28rpx;
  padding: 36rpx 32rpx;
  box-shadow: 0 18rpx 40rpx rgba(102, 126, 234, .28);
}
.calorie-text { font-size: 26rpx; opacity: .85; letter-spacing: 1rpx; }
.calorie-num { font-size: 76rpx; font-weight: 700; line-height: 1.12; margin-top: 10rpx; }
.calorie-num .unit { font-size: 26rpx; font-weight: 400; opacity: .85; }
.progress-bar {
  height: 14rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, .25);
  overflow: hidden;
  margin: 26rpx 0 16rpx;
}
.progress-fill { border-radius: 999rpx; transition: width .4s ease; }
.progress-tip { font-size: 24rpx; }
.net-calorie { margin-top: 14rpx; font-size: 22rpx; opacity: .82; }

.week-stats {
  display: flex;
  background: #fff;
  border-radius: 24rpx;
  margin: 0 24rpx 24rpx;
  padding: 30rpx 0;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.week-stat { flex: 1; text-align: center; position: relative; }
.week-stat + .week-stat::before {
  content: '';
  position: absolute;
  left: 0; top: 14rpx; bottom: 14rpx;
  width: 1rpx;
  background: #eef0f6;
}
.week-value { font-size: 40rpx; font-weight: 700; color: #1f2937; }
.week-label { display: block; margin-top: 6rpx; font-size: 22rpx; color: #9aa1b1; }

.plan-card, .water-card, .quick-card, .record-card {
  background: #fff;
  border-radius: 24rpx;
  margin: 0 24rpx 24rpx;
  padding: 32rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
.plan-card { padding: 28rpx 32rpx; border-left: 6rpx solid #667eea; }

.scan-btn {
  margin: 0 24rpx 20rpx;
  height: 96rpx;
  line-height: 96rpx;
  border-radius: 999rpx;
  font-size: 30rpx;
  font-weight: 600;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 14rpx 30rpx rgba(102, 126, 234, .32);
}

.action-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin: 0 24rpx 24rpx;
}
.kb-btn {
  height: auto;
  line-height: 1.4;
  padding: 24rpx 0;
  border-radius: 20rpx;
  background: #fff;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  font-size: 24rpx;
  color: #4b5563;
}

.quick-item, .record-item { border-bottom: 1rpx solid #f1f3f8; }
.quick-item:last-child, .record-item:last-child { border-bottom: none; }
.record-item { padding: 22rpx 0; }
.record-group-label { font-size: 22rpx; color: #9aa1b1; letter-spacing: 1rpx; }
/* ===== 液态玻璃 v3：参考 liquid-glass-react / glisse ===== */
.calorie-card {
  background: linear-gradient(150deg, rgba(124, 92, 255, .94) 0%, rgba(139, 92, 246, .78) 46%, rgba(99, 102, 241, .90) 100%);
  -webkit-backdrop-filter: blur(12px) saturate(160%);
  backdrop-filter: blur(12px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .38);
  box-shadow:
    0 22rpx 46rpx rgba(99, 102, 241, .38),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}

.week-stats, .plan-card, .water-card, .quick-card, .record-card {
  background: linear-gradient(150deg, rgba(255, 255, 255, .52) 0%, rgba(226, 219, 255, .34) 58%, rgba(196, 181, 253, .42) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  backdrop-filter: blur(26px) saturate(185%);
  border: 1rpx solid rgba(255, 255, 255, .72);
  box-shadow:
    0 14rpx 34rpx rgba(76, 66, 150, .18),
    inset 0 1rpx 0 rgba(255, 255, 255, .92);
}

.scan-btn {
  background: linear-gradient(135deg, #7c5cff 0%, #6366f1 52%, #a855f7 100%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 16rpx 34rpx rgba(99, 102, 241, .38),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}

.kb-btn {
  background: linear-gradient(150deg, rgba(255, 255, 255, .82), rgba(255, 255, 255, .55));
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  backdrop-filter: blur(16px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .9);
  box-shadow:
    0 10rpx 24rpx rgba(76, 66, 150, .12),
    inset 0 1rpx 0 rgba(255, 255, 255, .95);
}
.edit-btn {
  padding: 8rpx;
  margin-right: 6rpx;
}
</style>
