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
      <view class="progress-tip" v-if="progress >= 100">🎉 已完成今日目标！</view>
    </view>

    <!-- 拍照识别按钮（用户点击触发） -->
    <button class="scan-btn" @tap="chooseImage">
      <uni-icons type="camera" size="20" color="#fff"></uni-icons>
      拍照识别食物热量
    </button>

    <!-- 最近记录 -->
    <view class="record-card">
      <text class="record-title">最近记录</text>
      <view class="record-empty" v-if="foodRecords.length === 0">
        暂无记录，点击上方按钮开始识别
      </view>
      <view class="record-list" v-else>
        <view class="record-item" v-for="(item, index) in foodRecords" :key="item._id || index">
          <view class="record-info">
            <text class="record-name">{{ item.name }}</text>
            <text class="record-time">{{ formatTime(item.recognizeTime) }}</text>
          </view>
          <view class="record-actions">
            <text class="record-calorie">{{ item.calorie }} 千卡</text>
            <view class="delete-btn" @tap="deleteRecord(item, index)">
              <uni-icons type="trash" size="18" color="#999"></uni-icons>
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
export default {
  data() {
    return {
      todayCalorie: 0,
      dailyGoal: 1800,
      foodRecords: [],
      showConfirmModal: false,
      confirmData: {
        name: '',
        calorie: 0,
        confidence: 0
      }
    };
  },
  computed: {
    progress() {
      return Math.min((this.todayCalorie / this.dailyGoal) * 100, 100);
    },
    progressColor() {
      if (this.progress < 60) return '#4CAF50';
      if (this.progress < 80) return '#FF9800';
      return '#F44336';
    }
  },
  onLoad() {
    this.loadTodayRecords();
  },
  methods: {
    async loadTodayRecords() {
      try {
        const db = uniCloud.database();
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
        
        const res = await db.collection('food_records')
          .where(`recognizeTime >= "${startOfDay}"`)
          .orderBy('recognizeTime', 'desc')
          .get();
        
        if (res.result.data) {
          this.foodRecords = res.result.data;
          this.todayCalorie = this.foodRecords.reduce((sum, item) => sum + (item.calorie || 0), 0);
        }
      } catch (err) {
        console.error('加载记录失败：', err);
      }
    },
    formatTime(dateStr) {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    },
    async chooseImage() {
      try {
        uni.showLoading({ title: "正在识别..." });

        const res = await uni.chooseImage({
          count: 1,
          sizeType: ["compressed"],
          sourceType: ["camera", "album"]
        });

        const imagePath = res.tempFilePaths[0];
        console.log('图片路径:', imagePath);
        
        // 将图片转为base64（跨端兼容）
        const base64 = await this.convertImageToBase64(imagePath);
        console.log('图片Base64长度:', base64?.length || 0);

        if (!base64) {
          uni.hideLoading();
          uni.showToast({ title: '图片处理失败', icon: 'none' });
          return;
        }

        const cloudRes = await uniCloud.callFunction({
          name: "recognizeFood",
          data: {
            imageBase64: base64
          }
        });

        uni.hideLoading();
        console.log('云函数返回:', JSON.stringify(cloudRes));

        if (cloudRes.result && cloudRes.result.code === 0) {
          const data = cloudRes.result.data;
          this.confirmData = {
            name: data.name || '',
            calorie: data.calorie || 0,
            confidence: parseFloat(data.confidence) || 0
          };
          this.showConfirmModal = true;
        } else {
          const errorMsg = cloudRes.result?.msg || '未知错误';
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
        
        // 网络错误或云函数未部署时的容错处理
        uni.showModal({
          title: '操作失败',
          content: '无法连接到识别服务，可能是云函数未部署或网络问题。\n\n是否手动输入食物信息？',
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
    openAiAssistant() {
      uni.navigateTo({ url: '/pages/ai-assistant/ai-assistant' });
    },
    closeModal() {
      this.showConfirmModal = false;
      this.confirmData = { name: '', calorie: 0, confidence: 0 };
    },
    async confirmRecord() {
      if (!this.confirmData.name || this.confirmData.name.trim() === '') {
        uni.showToast({ title: '请输入食物名称', icon: 'none' });
        return;
      }
      if (!this.confirmData.calorie || this.confirmData.calorie <= 0) {
        uni.showToast({ title: '请输入有效热量值', icon: 'none' });
        return;
      }

      const newRecord = {
        name: this.confirmData.name.trim(),
        calorie: parseInt(this.confirmData.calorie),
        confidence: this.confirmData.confidence,
        recognizeTime: new Date()
      };

      try {
        const db = uniCloud.database();
        await db.collection('food_records').add(newRecord);
        
        this.foodRecords.unshift(newRecord);
        this.todayCalorie += newRecord.calorie;
        this.closeModal();
        uni.showToast({ title: '添加成功！', icon: 'success' });
      } catch (err) {
        console.error('保存失败：', err);
        uni.showToast({ title: '保存失败', icon: 'none' });
      }
    },
    async deleteRecord(item, index) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除「${item.name}」吗？`,
        success: async (res) => {
          if (res.confirm && item._id) {
            try {
              const db = uniCloud.database();
              await db.collection('food_records').doc(item._id).remove();
              
              this.todayCalorie -= item.calorie || 0;
              this.foodRecords.splice(index, 1);
              uni.showToast({ title: '删除成功', icon: 'success' });
            } catch (err) {
              console.error('删除失败：', err);
              uni.showToast({ title: '删除失败', icon: 'none' });
            }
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
</style>