<script>
	import { STORAGE_KEYS } from './common/constants';

	export default {
		onLaunch: function() {
			this.checkPrivacyConsent();
			uni.getNetworkType({
				success: (res) => {
					if (res.networkType === 'none') {
						uni.showToast({ title: '当前网络不可用', icon: 'none' })
					}
				}
			})
			uni.onNetworkStatusChange((res) => {
				if (!res.isConnected) {
					uni.showToast({ title: '网络已断开', icon: 'none' })
				}
			})
		},
		methods: {
			// 首次启动的隐私告知（合规要求：使用前需用户明确同意）
			checkPrivacyConsent() {
				if (uni.getStorageSync(STORAGE_KEYS.PRIVACY_AGREED)) return;
				uni.showModal({
					title: '隐私说明',
					content: '智食光会把饮食、饮水、运动记录保存在本机；开启云同步时会保存到你自己的云空间。我们不会把这些数据用于其他用途。',
					confirmText: '同意并继续',
					cancelText: '查看政策',
					success: (res) => {
						if (res.confirm) {
							uni.setStorageSync(STORAGE_KEYS.PRIVACY_AGREED, Date.now());
						} else if (res.cancel) {
							uni.navigateTo({ url: '/pages/privacy/privacy' });
						}
					}
				});
			}
		},
		onError: function(err) {
			console.error('[SmartEat] 全局错误：', err)
		}
	}
</script>

<style>
	/* 液态玻璃背景：彩色光晕 + 浅底，玻璃卡片在其上产生模糊层次 */
	page {
		background-color: #eef1ff;
		background-image:
			radial-gradient(760rpx 680rpx at 6% -2%, rgba(124, 92, 255, 0.95), transparent 55%),
			radial-gradient(680rpx 620rpx at 100% 6%, rgba(34, 211, 238, 0.82), transparent 55%),
			radial-gradient(900rpx 780rpx at 50% 44%, rgba(167, 139, 250, 0.58), transparent 62%),
			radial-gradient(760rpx 700rpx at 96% 100%, rgba(244, 114, 182, 0.86), transparent 55%),
			radial-gradient(620rpx 580rpx at 0% 92%, rgba(96, 165, 250, 0.76), transparent 55%),
			linear-gradient(160deg, #eef0ff 0%, #f3e9ff 50%, #eef4ff 100%);
		background-attachment: fixed;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
		font-size: 28rpx;
		color: #333;
		line-height: 1.5;
	}

	/* 玻璃面板通用基类，页面内可直接复用 */
	.glass {
		background: linear-gradient(150deg, rgba(255, 255, 255, 0.80) 0%, rgba(255, 255, 255, 0.52) 100%);
		-webkit-backdrop-filter: blur(20rpx) saturate(170%);
		backdrop-filter: blur(20rpx) saturate(170%);
		border: 1rpx solid rgba(255, 255, 255, 0.85);
		box-shadow:
			0 12rpx 32rpx rgba(76, 66, 150, 0.14),
			inset 0 1rpx 0 rgba(255, 255, 255, 0.95);
	}

	view, text {
		box-sizing: border-box;
	}

	button {
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
		line-height: inherit;
	}

	button::after {
		display: none;
	}

	input {
		box-sizing: border-box;
	}

	.page-container {
		min-height: 100vh;
		background: #f5f7fa;
	}

	.fade-in {
		animation: fadeIn 0.3s ease;
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
			transform: translateY(20rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.slide-up {
		animation: slideUp 0.3s ease;
	}

	@keyframes slideUp {
		from {
			opacity: 0;
			transform: translateY(40rpx);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
