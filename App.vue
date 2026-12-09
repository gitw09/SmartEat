<script>
	export default {
		onLaunch: function() {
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
		onError: function(err) {
			console.error('[SmartEat] 全局错误：', err)
		}
	}
</script>

<style>
	page {
		background-color: #f5f7fa;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
		font-size: 28rpx;
		color: #333;
		line-height: 1.5;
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
