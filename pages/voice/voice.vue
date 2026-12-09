<template>
  <view class="page">
    <view class="hero">
      <view
        class="record-button"
        :class="{ recording: recording, disabled: recognizing || isSaving }"
        @tap="toggleRecord"
      >
        <view class="record-ring" v-if="recording"></view>
        <uni-icons type="mic" size="54" :color="recording ? '#e86a4d' : '#ffffff'"></uni-icons>
      </view>
      <text class="record-status">{{ statusText }}</text>
      <text class="record-time" v-if="recording">00:{{ formattedSeconds }}</text>
      <text class="record-limit">{{ recording ? '最长 15 秒' : '点击开始录音' }}</text>
    </view>

    <view class="state-card" v-if="recognizing">
      <view class="loading-dot"></view>
      <text>正在识别并解析食物...</text>
    </view>

    <view class="notice" v-if="notice && !recognizing">
      {{ notice }}
    </view>

    <view class="result-card" v-if="result">
      <view class="result-header">
        <view>
          <text class="result-title">识别结果</text>
          <text class="result-text">{{ result.text }}</text>
        </view>
        <text class="source-badge">{{ sourceLabel }}</text>
      </view>

      <view class="food-list">
        <view class="food-item" v-for="(item, index) in result.items" :key="item.name + index">
          <view class="food-info">
            <text class="food-name">{{ item.name }}</text>
            <text class="food-amount">{{ item.quantity }}{{ item.unit }}</text>
          </view>
          <view class="food-actions">
            <view class="step-button" @tap="changeItemQuantity(index, -1)">-</view>
            <text class="food-calorie">{{ item.calorie }} 千卡</text>
            <view class="step-button" @tap="changeItemQuantity(index, 1)">+</view>
            <view class="delete-button" @tap="removeItem(index)">
              <uni-icons type="trash" size="18" color="#999999"></uni-icons>
            </view>
          </view>
        </view>
      </view>

      <view class="total-row">
        <text class="total-label">预计总热量</text>
        <text class="total-value">{{ totalCalorie }} 千卡</text>
      </view>

      <view class="unmatched-row" v-if="result.unmatchedText">
        <text class="unmatched-label">未识别内容</text>
        <text class="unmatched-value">{{ result.unmatchedText }}</text>
      </view>

      <button class="save-button" :disabled="isSaving || !result.items.length" @tap="saveRecord">
        {{ isSaving ? '保存中...' : '保存到今日记录' }}
      </button>
      <button class="reset-button" @tap="resetPage">重新录音</button>
    </view>

    <view class="manual-card" v-if="showManualText && !result">
      <text class="manual-title">手动修正识别文本</text>
      <textarea
        class="manual-input"
        v-model="manualText"
        maxlength="200"
        placeholder="例如：我吃了两个鸡蛋和一碗米饭"
      ></textarea>
      <button class="parse-button" :disabled="recognizing" @tap="parseManualText">
        {{ recognizing ? '解析中...' : '重新解析' }}
      </button>
    </view>

    <view class="empty-card" v-if="!recording && !recognizing && !result && !showManualText">
      <text class="empty-title">暂无语音记录</text>
      <text class="empty-desc">等待录音结果</text>
    </view>
  </view>
</template>

<script>
import { MAX_VOICE_BASE64_LENGTH } from '../../common/constants';
import { addFoodRecord } from '../../common/records';
import { getUserId } from '../../common/storage';
import { getErrorMessage, showToast } from '../../common/utils';

export default {
  data() {
    return {
      recorder: null,
      isPageActive: true,
      recording: false,
      recognizing: false,
      isSaving: false,
      recordSeconds: 0,
      recordTimer: null,
      notice: '',
      result: null,
      showManualText: false,
      manualText: ''
    };
  },
  computed: {
    statusText() {
      if (this.recording) return '正在录音';
      if (this.recognizing) return '正在识别';
      if (this.result) return '识别完成';
      return '准备录音';
    },
    formattedSeconds() {
      return String(this.recordSeconds).padStart(2, '0');
    },
    sourceLabel() {
      if (!this.result) return '';
      return this.result.source === 'manual-text' ? '手动文本' : '百度语音';
    },
    totalCalorie() {
      if (!this.result) return 0;
      return this.result.items.reduce((sum, item) => sum + (item.calorie || 0), 0);
    }
  },
  onLoad() {
    this.isPageActive = true;
    this.recorder = uni.getRecorderManager();
    this.recorder.onStart(() => {
      this.recordSeconds = 0;
      this.recordTimer = setInterval(() => {
        this.recordSeconds += 1;
      }, 1000);
    });
    this.recorder.onStop((res) => {
      this.recording = false;
      this.clearRecordTimer();
      if (!this.isPageActive) return;
      this.processAudio(res);
    });
    this.recorder.onError((err) => {
      this.recording = false;
      this.clearRecordTimer();
      showToast(getErrorMessage(err, '录音失败，请检查麦克风权限'));
    });
  },
  onUnload() {
    this.isPageActive = false;
    this.clearRecordTimer();
    if (this.recording && this.recorder) {
      this.recorder.stop();
    }
  },
  methods: {
    toggleRecord() {
      if (this.recognizing || this.isSaving) return;
      if (this.recording) {
        this.recorder.stop();
        return;
      }
      this.startRecording();
    },
    startRecording() {
      this.resetResultOnly();
      this.recording = true;
      try {
        this.recorder.start({
          duration: 15000,
          sampleRate: 16000,
          numberOfChannels: 1,
          format: 'wav'
        });
      } catch (err) {
        this.recording = false;
        showToast(getErrorMessage(err, '无法启动录音，请检查麦克风权限'));
      }
    },
    clearRecordTimer() {
      if (this.recordTimer) {
        clearInterval(this.recordTimer);
        this.recordTimer = null;
      }
    },
    async processAudio(res) {
      const tempFilePath = res && res.tempFilePath;
      if (!tempFilePath) {
        showToast('没有获取到录音文件');
        return;
      }

      try {
        const base64 = await this.readAudioAsBase64(tempFilePath);
        if (!base64) {
          showToast('录音文件读取失败');
          return;
        }
        if (base64.length > MAX_VOICE_BASE64_LENGTH) {
          showToast('录音过长，请缩短后重试');
          return;
        }
        await this.recognizeVoice(base64, res.duration);
      } catch (err) {
        console.error('录音处理失败：', err);
        showToast(getErrorMessage(err, '录音处理失败'));
      }
    },
    readAudioAsBase64(filePath) {
      return new Promise((resolve) => {
        if (String(filePath).startsWith('blob:')) {
          fetch(filePath)
            .then((response) => response.blob())
            .then((blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const result = reader.result;
                resolve(typeof result === 'string' ? result.split(',')[1] : null);
              };
              reader.onerror = () => resolve(null);
              reader.readAsDataURL(blob);
            })
            .catch(() => resolve(null));
          return;
        }

        try {
          const fs = uni.getFileSystemManager && uni.getFileSystemManager();
          if (!fs) {
            resolve(null);
            return;
          }
          resolve(fs.readFileSync(filePath, 'base64'));
        } catch (err) {
          console.error('读取音频文件失败：', err);
          resolve(null);
        }
      });
    },
    async recognizeVoice(audioBase64) {
      this.recognizing = true;
      try {
        const cloudRes = await uniCloud.callFunction({
          name: 'voiceRecognize',
          data: {
            audioBase64,
            format: 'wav',
            rate: 16000,
            channel: 1,
            cuid: getUserId()
          }
        });
        this.handleCloudResult(cloudRes.result);
      } catch (err) {
        console.error('voiceRecognize 调用失败：', err);
        this.notice = '暂时无法连接语音识别服务，请手动输入识别文本';
        this.showManualText = true;
        this.manualText = '';
      } finally {
        this.recognizing = false;
      }
    },
    async parseManualText() {
      const text = (this.manualText || '').trim();
      if (!text) {
        showToast('请输入食物文本');
        return;
      }

      this.recognizing = true;
      try {
        const cloudRes = await uniCloud.callFunction({
          name: 'voiceRecognize',
          data: {
            mode: 'text',
            text
          }
        });
        this.handleCloudResult(cloudRes.result);
      } catch (err) {
        console.error('文本解析失败：', err);
        showToast(getErrorMessage(err, '文本解析失败，请重试'));
      } finally {
        this.recognizing = false;
      }
    },
    handleCloudResult(payload) {
      const data = payload && payload.data ? payload.data : null;
      if (!payload || payload.code !== 0 || !data || !data.items || !data.items.length) {
        this.notice = payload && payload.msg ? payload.msg : '没有解析到可记录的食物';
        this.showManualText = true;
        this.manualText = data && data.text ? data.text : this.manualText;
        return;
      }

      this.result = {
        text: data.text || '',
        source: data.source || 'baidu-asr',
        unmatchedText: data.unmatchedText || '',
        items: data.items.map((item) => ({
          name: item.name,
          matchedText: item.matchedText,
          quantity: Number(item.quantity) || 0,
          unit: item.unit,
          calorie: Number(item.calorie) || 0
        }))
      };
      this.notice = '';
      this.showManualText = false;
    },
    changeItemQuantity(index, direction) {
      const item = this.result.items[index];
      if (!item) return;

      const oldQuantity = Number(item.quantity) || 0;
      const step = this.getQuantityStep(item.unit);
      const nextQuantity = Math.max(this.roundQuantity(oldQuantity + direction * step), 0.1);
      const caloriePerUnit = oldQuantity > 0 ? item.calorie / oldQuantity : 0;

      item.quantity = nextQuantity;
      item.calorie = Math.max(Math.round(caloriePerUnit * nextQuantity), 0);
    },
    getQuantityStep(unit) {
      if (unit === '克' || unit === '毫升') return 10;
      if (unit === '千克' || unit === '升') return 1;
      return 0.5;
    },
    roundQuantity(value) {
      return Math.round(value * 10) / 10;
    },
    removeItem(index) {
      this.result.items.splice(index, 1);
    },
    async saveRecord() {
      if (this.isSaving || !this.result || !this.result.items.length) return;

      const name = this.result.items.map((item) => `${item.quantity}${item.unit}${item.name}`).join('、');
      const record = {
        name,
        calorie: this.totalCalorie,
        source: 'voice',
        sourceDetail: this.result.source,
        voiceText: this.result.text,
        items: this.result.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          calorie: item.calorie
        })),
        recognizeTime: new Date(),
        userId: getUserId()
      };

      this.isSaving = true;
      try {
        await addFoodRecord(record);
        showToast('已添加到今日记录', 'success');
        this.resetPage();
      } catch (err) {
        showToast(getErrorMessage(err, '保存失败，请重试'));
      } finally {
        this.isSaving = false;
      }
    },
    resetResultOnly() {
      this.result = null;
      this.notice = '';
      this.showManualText = false;
      this.manualText = '';
    },
    resetPage() {
      this.clearRecordTimer();
      this.recording = false;
      this.recognizing = false;
      this.isSaving = false;
      this.recordSeconds = 0;
      this.resetResultOnly();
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
  background: linear-gradient(135deg, #ff8f6b 0%, #e86a4d 100%);
  border-radius: 16rpx;
  padding: 48rpx 30rpx;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.record-button {
  position: relative;
  width: 180rpx;
  height: 180rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12rpx 30rpx rgba(0, 0, 0, 0.12);
}

.record-button.recording {
  background: #ffffff;
  color: #e86a4d;
}

.record-button.disabled {
  opacity: 0.6;
}

.record-ring {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  bottom: -8rpx;
  left: -8rpx;
  border: 3rpx solid rgba(255, 255, 255, 0.7);
  border-radius: 50%;
  animation: recordPulse 1.3s ease-out infinite;
}

@keyframes recordPulse {
  0% {
    transform: scale(1);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.45);
    opacity: 0;
  }
}

.record-status {
  margin-top: 24rpx;
  font-size: 36rpx;
  font-weight: 700;
}

.record-time {
  margin-top: 10rpx;
  font-size: 32rpx;
  font-weight: 600;
}

.record-limit {
  margin-top: 8rpx;
  font-size: 23rpx;
  opacity: 0.78;
}

.state-card,
.notice,
.result-card,
.manual-card,
.empty-card {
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
  background: #e86a4d;
  animation: loadingPulse 0.9s ease-in-out infinite;
}

@keyframes loadingPulse {
  0%, 100% {
    opacity: 0.35;
    transform: scale(0.85);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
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

.result-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20rpx;
}

.result-title {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: #333333;
}

.result-text {
  display: block;
  margin-top: 10rpx;
  font-size: 25rpx;
  color: #777777;
  line-height: 1.5;
}

.source-badge {
  flex-shrink: 0;
  padding: 8rpx 14rpx;
  border-radius: 12rpx;
  background: #fff0eb;
  color: #e86a4d;
  font-size: 21rpx;
}

.food-list {
  margin-top: 28rpx;
}

.food-item {
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.food-info {
  flex: 1;
  min-width: 0;
}

.food-name {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
}

.food-amount {
  display: block;
  margin-top: 6rpx;
  font-size: 23rpx;
  color: #999999;
}

.food-actions {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.step-button,
.delete-button {
  width: 50rpx;
  height: 50rpx;
  border-radius: 50%;
  background: #f5f7fa;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-button {
  color: #e86a4d;
  font-size: 32rpx;
}

.step-button:active,
.delete-button:active {
  opacity: 0.65;
}

.delete-button {
  color: #999999;
}

.food-calorie {
  min-width: 110rpx;
  text-align: center;
  font-size: 25rpx;
  color: #e86a4d;
  font-weight: 700;
}

.total-row {
  margin-top: 26rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.total-label {
  font-size: 27rpx;
  color: #666666;
}

.total-value {
  font-size: 40rpx;
  font-weight: 800;
  color: #e86a4d;
}

.unmatched-row {
  margin-top: 20rpx;
  padding: 18rpx 20rpx;
  background: #f5f7fa;
  border-radius: 12rpx;
}

.unmatched-label {
  display: block;
  font-size: 22rpx;
  color: #999999;
}

.unmatched-value {
  display: block;
  margin-top: 6rpx;
  font-size: 25rpx;
  color: #555555;
}

.save-button {
  width: 100%;
  margin-top: 28rpx;
  background: linear-gradient(135deg, #ff8f6b 0%, #e86a4d 100%);
  color: #ffffff;
  border-radius: 14rpx;
  padding: 25rpx;
  font-size: 30rpx;
  font-weight: 600;
}

.save-button[disabled] {
  opacity: 0.65;
}

.reset-button {
  width: 100%;
  margin-top: 16rpx;
  background: #f5f7fa;
  color: #666666;
  border-radius: 14rpx;
  padding: 22rpx;
  font-size: 27rpx;
}

.manual-title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #333333;
}

.manual-input {
  width: 100%;
  box-sizing: border-box;
  min-height: 180rpx;
  margin-top: 20rpx;
  padding: 20rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 27rpx;
  line-height: 1.5;
}

.parse-button {
  width: 100%;
  margin-top: 22rpx;
  background: #e86a4d;
  color: #ffffff;
  border-radius: 14rpx;
  padding: 24rpx;
  font-size: 29rpx;
  font-weight: 600;
}

.parse-button[disabled] {
  opacity: 0.65;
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
