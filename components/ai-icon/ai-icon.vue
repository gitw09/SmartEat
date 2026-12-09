<template>
  <view class="ai-icon-wrap" :style="{ width: size + 'rpx', height: size + 'rpx' }">
    <view class="ai-icon-dot dot-1"></view>
    <view class="ai-icon-dot dot-2"></view>
    <view class="ai-icon-bar bar-1"></view>
    <view class="ai-icon-bar bar-2"></view>
  </view>
</template>

<script>
export default {
  name: 'AiIcon',
  props: {
    size: {
      type: Number,
      default: 32
    }
  }
};
</script>

<style scoped>
.ai-icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ai-icon-dot {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.5);
}
.ai-icon-dot {
  width: 38%;
  height: 38%;
}
.dot-1 {
  top: 0;
  left: 0;
}
.dot-2 {
  bottom: 0;
  right: 0;
}
.ai-icon-bar {
  position: absolute;
  background: #fff;
  border-radius: 2rpx;
}
.ai-icon-bar {
  width: 68%;
  height: 10%;
}
.bar-1 {
  top: 50%;
  left: 0;
  transform: translateY(-50%) rotate(-45deg);
}
.bar-2 {
  top: 50%;
  right: 0;
  transform: translateY(-50%) rotate(-45deg);
}
</style>
