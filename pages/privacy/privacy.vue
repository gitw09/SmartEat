<template>
  <view class="container">
    <view class="section">
      <text class="section-title">隐私政策</text>
      <text class="paragraph">智食光重视你的健康数据与个人隐私。当前版本的饮食记录、自定义食物和知识库数据默认保存在你的设备本地，不经过第三方服务器。</text>
    </view>
    <view class="section">
      <text class="section-title">数据使用</text>
      <text class="paragraph">健康数据仅用于热量计算、营养分析和饮食建议。我们不会出售你的数据，也不会用于与产品功能无关的广告定向。</text>
    </view>
    <view class="section">
      <text class="section-title">云同步</text>
      <text class="paragraph">如果后续你开启云同步，饮食记录会加密传输到你的账号空间，用于多设备同步和备份。你可以随时在“我的-数据管理”中导出或清空本地数据。</text>
    </view>
    <view class="section">
      <text class="section-title">账号注销与数据删除</text>
      <text class="paragraph">你可以随时清空本机记录；未来接入完整账号体系后，可在设置中申请注销账号并删除云端数据。</text>
    </view>
    <view class="section">
      <text class="section-title">联系方式</text>
      <text class="paragraph">如有隐私相关问题，可通过应用内反馈渠道联系开发者。</text>
    </view>
  </view>
</template>

<script>
export default {};
</script>

<style scoped>
.container {
  padding: 40rpx 30rpx;
  background: #f5f7fa;
  min-height: 100vh;
}
.section {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 25rpx;
}
.section-title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 16rpx;
}
.paragraph {
  font-size: 26rpx;
  color: #666;
  line-height: 1.8;
}
</style>
