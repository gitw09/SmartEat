<template>
  <view class="container">
    <!-- 顶部助手信息 -->
    <view class="assistant-header">
      <view class="assistant-avatar">
        <view class="ai-icon-wrap icon-lg">
          <view class="ai-icon-dot dot-1"></view>
          <view class="ai-icon-dot dot-2"></view>
          <view class="ai-icon-bar bar-1"></view>
          <view class="ai-icon-bar bar-2"></view>
        </view>
        <view class="avatar-pulse"></view>
      </view>
      <view class="assistant-intro">
        <text class="intro-name">AI 营养师</text>
        <text class="intro-desc">您的私人饮食搭配助手</text>
      </view>
      <view class="header-stats" v-if="userProfile">
        <text class="stat-badge">BMI {{ userStats.bmi }}</text>
        <text class="stat-badge">{{ userStats.dailyTarget }}千卡/天</text>
      </view>
      <view class="reset-btn" @tap="resetChat">
        <uni-icons type="refresh" size="18" color="#fff"></uni-icons>
      </view>
    </view>

    <!-- 聊天消息区域 -->
    <scroll-view class="chat-area" scroll-y :scroll-top="scrollTop" :scroll-into-view="scrollToView">
      <view class="messages">
        <view class="profile-hint" v-if="!userProfile" @tap="goProfile">
          <uni-icons type="person" size="16" color="#667eea"></uni-icons>
          <text>完善身体数据，获取更精准的建议</text>
        </view>

        <!-- 欢迎消息 -->
        <view class="message ai-message">
          <view class="msg-avatar ai-avatar">
          <view class="ai-icon-wrap icon-sm">
            <view class="ai-icon-dot dot-1"></view>
            <view class="ai-icon-dot dot-2"></view>
            <view class="ai-icon-bar bar-1"></view>
            <view class="ai-icon-bar bar-2"></view>
          </view>
        </view>
          <view class="msg-bubble">
            <text class="ai-greeting">您好！我是您的AI营养师小智 🎯</text>
            <text class="ai-hint">我可以帮您：</text>
            <view class="capability-list">
              <text class="capability" @tap="quickAsk('生成一周减脂食谱方案')">📅 生成一周食谱方案</text>
              <text class="capability" @tap="quickAsk('推荐今日三餐搭配')">🍽️ 推荐今日三餐搭配</text>
              <text class="capability" @tap="quickAsk('分析一下我适合什么饮食方案')">📊 分析个人饮食方案</text>
              <text class="capability" @tap="quickAsk('推荐低卡高蛋白食物')">🥩 推荐减脂食材</text>
            </view>
          </view>
        </view>

        <!-- 对话消息列表 -->
        <view v-for="(msg, index) in messages" :key="index" :id="'msg-' + index">
          <view class="message user-message" v-if="msg.role === 'user'">
            <view class="msg-bubble user-bubble">
              <text>{{ msg.content }}</text>
              <text class="msg-time" v-if="msg.time">{{ msg.time }}</text>
            </view>
            <view class="msg-avatar user-avatar">👤</view>
          </view>

          <view class="message ai-message" v-else>
            <view class="msg-avatar ai-avatar">
          <view class="ai-icon-wrap icon-sm">
            <view class="ai-icon-dot dot-1"></view>
            <view class="ai-icon-dot dot-2"></view>
            <view class="ai-icon-bar bar-1"></view>
            <view class="ai-icon-bar bar-2"></view>
          </view>
        </view>
            <view class="msg-bubble ai-bubble">
              <text class="msg-time" v-if="msg.time">{{ msg.time }}</text>
              <!-- 文字回复 -->
              <text class="ai-text" v-if="msg.text">{{ msg.text }}</text>
              
              <!-- 方案卡片 -->
              <view class="plan-card" v-if="msg.planCard">
                <view class="plan-card-header">
                  <text class="plan-card-title">{{ msg.planCard.title }}</text>
                  <text class="plan-card-sub">{{ msg.planCard.subtitle }}</text>
                </view>
                
                <!-- 周计划 -->
                <view class="week-plan" v-if="msg.planCard.type === 'week'">
                  <view class="day-plan" v-for="(day, di) in msg.planCard.days" :key="di">
                    <text class="day-label">{{ day.label }}</text>
                    <view class="day-meals">
                      <view class="day-meal" v-for="(meal, mi) in day.meals" :key="mi">
                        <text class="meal-emoji">{{ meal.emoji }}</text>
                        <text class="meal-name">{{ meal.name }}</text>
                        <text class="meal-cal">{{ meal.calorie }}千卡</text>
                      </view>
                    </view>
                    <text class="day-total">小计 {{ day.totalCal }} 千卡</text>
                  </view>
                </view>

                <!-- 三餐方案 -->
                <view class="today-plan" v-if="msg.planCard.type === 'today'">
                  <view class="today-meal" v-for="(meal, mi) in msg.planCard.meals" :key="mi">
                    <text class="today-icon">{{ meal.emoji }}</text>
                    <view class="today-info">
                      <text class="today-label">{{ meal.label }}</text>
                      <text class="today-name">{{ meal.name }}</text>
                      <text class="today-desc">{{ meal.desc }}</text>
                    </view>
                    <text class="today-cal">🔥{{ meal.calorie }}千卡</text>
                  </view>
                  <text class="today-summary">总计：{{ msg.planCard.totalCal }} 千卡 | 蛋白质充足 | 膳食纤维丰富</text>
                </view>

                <!-- 食材推荐 -->
                <view class="food-recommend" v-if="msg.planCard.type === 'foods'">
                  <view class="food-category" v-for="(cat, ci) in msg.planCard.categories" :key="ci">
                    <text class="cat-title">{{ cat.name }}</text>
                    <view class="food-tags">
                      <text class="food-tag" v-for="(food, fi) in cat.items" :key="fi">{{ food }}</text>
                    </view>
                  </view>
                </view>

                <!-- 分析结果 -->
                <view class="analysis-card" v-if="msg.planCard.type === 'analysis'">
                  <view class="analysis-item" v-for="(item, ai) in msg.planCard.items" :key="ai">
                    <text class="analysis-label">{{ item.label }}</text>
                    <text class="analysis-value" :style="{ color: item.color || '#333' }">{{ item.value }}</text>
                  </view>
                </view>

                <view class="plan-actions" v-if="msg.planCard.actions">
                  <button class="plan-action-btn" v-for="(act, ai) in msg.planCard.actions" :key="ai" @tap="handleAction(act)">
                    {{ act.label }}
                  </button>
                </view>
              </view>
            </view>
          </view>

          <!-- 打字中... -->
          <view class="message ai-message" v-if="msg.typing">
            <view class="msg-avatar ai-avatar">
          <view class="ai-icon-wrap icon-sm">
            <view class="ai-icon-dot dot-1"></view>
            <view class="ai-icon-dot dot-2"></view>
            <view class="ai-icon-bar bar-1"></view>
            <view class="ai-icon-bar bar-2"></view>
          </view>
        </view>
            <view class="msg-bubble typing-bubble">
              <view class="typing-dots">
                <view class="dot"></view>
                <view class="dot"></view>
                <view class="dot"></view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部输入区 -->
    <view class="input-area">
      <view class="input-box">
        <input 
          class="chat-input" 
          v-model="inputText" 
          placeholder="描述您的需求..."
          confirm-type="send"
          @confirm="sendMessage"
        />
        <view class="send-btn" :class="{ disabled: isProcessing }" @tap="sendMessage" v-if="inputText.trim()">
          <uni-icons type="paperplane-filled" size="22" color="#667eea"></uni-icons>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { AI_RECIPES } from '../../common/constants';
import { getChatHistory, getUserId, getUserProfile, saveChatHistory } from '../../common/storage';
import { buildRecord, formatHM, randomItem, showToast } from '../../common/utils';

export default {
  data() {
    return {
      inputText: '',
      scrollTop: 0,
      scrollToView: '',
      userProfile: null,
      messages: [],
      isProcessing: false,
      // 食谱数据池
      allRecipes: AI_RECIPES,
    };
  },
  computed: {
    userStats() {
      if (!this.userProfile) return { bmi: '--', dailyTarget: '--' };
      const h = this.userProfile.height / 100;
      const bmi = (this.userProfile.weight / (h * h)).toFixed(1);
      let bmr;
      if (this.userProfile.gender === 'male') {
        bmr = (10 * this.userProfile.weight) + (6.25 * this.userProfile.height) - (5 * this.userProfile.age) + 5;
      } else {
        bmr = (10 * this.userProfile.weight) + (6.25 * this.userProfile.height) - (5 * this.userProfile.age) - 161;
      }
      let target = bmr * 1.375;
      if (this.userProfile.goal === 'mild') target -= 300;
      if (this.userProfile.goal === 'aggressive') target -= 500;
      return { bmi, dailyTarget: Math.round(Math.max(target, 1200)) };
    }
  },
  onLoad() {
    const saved = getUserProfile();
    if (saved.nickname || saved.height || saved.weight) {
      this.userProfile = saved;
    }
    this.messages = getChatHistory().filter(msg => !msg.typing);
  },
  methods: {
    quickAsk(question) {
      if (this.isProcessing) return;
      this.inputText = question;
      this.sendMessage();
    },

    async sendMessage() {
      const text = this.inputText.trim();
      if (!text || this.isProcessing) return;

      this.isProcessing = true;
      this.inputText = '';

      // 添加用户消息
      this.messages.push({ role: 'user', content: text, time: formatHM(new Date()) });
      this.saveMessages();

      // 添加打字中状态
      this.messages.push({ role: 'ai', typing: true });
      this.scrollToBottom();

      // 模拟AI思考延迟
      await this.delay(600 + Math.random() * 800);

      // 移除打字状态
      this.messages.pop();

      // 生成AI回复
      const response = this.generateResponse(text);
      response.time = formatHM(new Date());
      this.messages.push(response);
      this.saveMessages();
      
      this.scrollToBottom();
      this.isProcessing = false;
    },

    generateResponse(text) {
      const q = text.toLowerCase();

      if (!this.userProfile && (q.includes('分析') || q.includes('适合'))) {
        return {
          role: 'ai',
          text: '请先到“我的”页面填写性别、年龄、身高、体重，我才能给出更准确的分析。',
          time: formatHM(new Date())
        };
      }

      // 一周食谱方案
      if (q.includes('一周') || q.includes('周食谱') || q.includes('七天')) {
        return this.generateWeekPlan();
      }

      // 今日三餐搭配
      if (q.includes('今日') || q.includes('三餐') || q.includes('搭配') || q.includes('今天')) {
        return this.generateTodayPlan();
      }

      // 分析饮食方案
      if (q.includes('分析') || q.includes('适合') || q.includes('方案')) {
        return this.generateAnalysis();
      }

      // 食材推荐
      if (q.includes('食材') || q.includes('低卡') || q.includes('高蛋白') || q.includes('推荐')) {
        return this.generateFoodRecommend();
      }

      // 默认通用回复
      return this.generateGeneralReply(text);
    },

    generateWeekPlan() {
      const dailyTarget = this.userStats.dailyTarget || 1800;
      const targetPerMeal = {
        breakfast: Math.round(dailyTarget * 0.3),
        lunch: Math.round(dailyTarget * 0.4),
        dinner: Math.round(dailyTarget * 0.3)
      };

      const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
      const result = [];

      for (const day of days) {
        const breakfast = this.pickBestRecipe('breakfast', targetPerMeal.breakfast);
        const lunch = this.pickBestRecipe('lunch', targetPerMeal.lunch);
        const dinner = this.pickBestRecipe('dinner', targetPerMeal.dinner);
        const total = breakfast.calorie + lunch.calorie + dinner.calorie;
        result.push({
          label: day,
          meals: [
            { emoji: breakfast.emoji, name: breakfast.name, calorie: breakfast.calorie },
            { emoji: lunch.emoji, name: lunch.name, calorie: lunch.calorie },
            { emoji: dinner.emoji, name: dinner.name, calorie: dinner.calorie }
          ],
          totalCal: total
        });
      }

      return {
        role: 'ai',
        text: `根据您每日${dailyTarget}千卡的目标，我为您定制了一周食谱：`,
        planCard: {
          type: 'week',
          title: '一周减脂食谱方案',
          subtitle: `每日目标 ${dailyTarget} 千卡 | 三餐热量比 3:4:3`,
          days: result,
          actions: [
            { label: '📋 复制本周方案', action: 'copyPlan' },
            { label: '🔄 重新生成', action: 'regenerate' }
          ]
        }
      };
    },

    generateTodayPlan() {
      const dailyTarget = this.userStats.dailyTarget || 1800;
      const breakfast = this.pickBestRecipe('breakfast', Math.round(dailyTarget * 0.3));
      const lunch = this.pickBestRecipe('lunch', Math.round(dailyTarget * 0.4));
      const dinner = this.pickBestRecipe('dinner', Math.round(dailyTarget * 0.3));
      const total = breakfast.calorie + lunch.calorie + dinner.calorie;

      return {
        role: 'ai',
        text: '为您推荐今日三餐搭配：',
        planCard: {
          type: 'today',
          title: '今日营养搭配',
          subtitle: `总计 ${total} 千卡`,
          meals: [
            { 
              emoji: breakfast.emoji, label: '早餐 (30%)', name: breakfast.name,
              desc: '开启活力一天', calorie: breakfast.calorie 
            },
            { 
              emoji: lunch.emoji, label: '午餐 (40%)', name: lunch.name,
              desc: '营养均衡饱腹', calorie: lunch.calorie 
            },
            { 
              emoji: dinner.emoji, label: '晚餐 (30%)', name: dinner.name,
              desc: '清淡易消化', calorie: dinner.calorie 
            }
          ],
          totalCal: total,
          actions: [
            { label: '✅ 全部添加到记录', action: 'applyToday' },
            { label: '🔄 换一批', action: 'regenerate' }
          ]
        }
      };
    },

    generateAnalysis() {
      if (!this.userProfile) {
        return {
          role: 'ai',
          text: '请先在设置中填写您的身体数据（性别、年龄、身高、体重），我才能为您分析哦 😊',
          planCard: null
        };
      }

      const stats = this.userStats;
      const bmi = parseFloat(stats.bmi);
      let advice = '';
      let bmiLevel = '';
      let color = '#333';
      
      if (bmi < 18.5) {
        bmiLevel = '偏瘦';
        advice = '建议以增肌为主，每日热量摄入建议达到' + stats.dailyTarget + '千卡';
        color = '#FF9800';
      } else if (bmi < 24) {
        bmiLevel = '标准';
        advice = '身体状态良好，建议维持当前饮食结构并适量运动';
        color = '#4CAF50';
      } else if (bmi < 28) {
        bmiLevel = '偏胖';
        advice = '建议每日少摄入300-500千卡，增加有氧运动';
        color = '#FF9800';
      } else {
        bmiLevel = '肥胖';
        advice = '建议严格控卡，每日摄入不超过' + stats.dailyTarget + '千卡，每周至少运动3次';
        color = '#F44336';
      }

      return {
        role: 'ai',
        text: '根据您的身体数据分析如下：',
        planCard: {
          type: 'analysis',
          title: '个人饮食分析报告',
          subtitle: '',
          items: [
            { label: 'BMI指数', value: `${stats.bmi} (${bmiLevel})`, color },
            { label: '基础代谢', value: `${stats.dailyTarget} 千卡/天`, color: '#333' },
            { label: '建议热量摄入', value: `${stats.dailyTarget} 千卡/天`, color: '#4CAF50' },
            { label: '蛋白质建议', value: `${Math.round(this.userProfile.weight * 1.5)}g/天`, color: '#333' },
            { label: '碳水建议', value: `${Math.round(stats.dailyTarget * 0.5 / 4)}g/天`, color: '#333' },
            { label: '健康建议', value: advice, color }
          ],
          actions: [
            { label: '📅 生成专属方案', action: 'weekPlan' }
          ]
        }
      };
    },

    generateFoodRecommend() {
      return {
        role: 'ai',
        text: '以下是减脂期间推荐的高蛋白低脂食材：',
        planCard: {
          type: 'foods',
          title: '减脂食材推荐',
          subtitle: '高蛋白 + 低GI + 膳食纤维',
          categories: [
            { name: '🥩 蛋白质来源', items: ['鸡胸肉133千卡', '虾仁93千卡', '瘦牛肉125千卡', '鸡蛋144千卡', '嫩豆腐62千卡', '鱼肉90千卡'] },
            { name: '🥬 蔬菜类', items: ['西兰花34千卡', '菠菜20千卡', '生菜15千卡', '番茄19千卡', '黄瓜15千卡', '菌菇22千卡'] },
            { name: '🌾 主食类', items: ['燕麦367千卡', '糙米123千卡', '红薯99千卡', '玉米112千卡', '荞麦面132千卡', '全麦面包246千卡'] },
            { name: '🥑 优质脂肪', items: ['牛油果160千卡', '坚果607千卡', '橄榄油884千卡', '三文鱼139千卡'] }
          ]
        }
      };
    },

    generateGeneralReply(text) {
      const greetings = ['你好', 'hi', 'hello', '嗨'];
      if (greetings.some(g => text.toLowerCase().includes(g))) {
        return {
          role: 'ai',
          text: '您好！我是AI营养师小智 🎯\n试试问我这些问题：\n• 生成一周减脂食谱方案\n• 推荐今日三餐搭配\n• 分析一下我适合什么饮食方案\n• 推荐低卡高蛋白食物'
        };
      }

      return {
        role: 'ai',
        text: `收到您的问题了！我理解您想要「${text.substring(0, 20)}」\n\n建议试试以下操作：\n• 📅 生成一周食谱方案\n• 🍽️ 推荐今日三餐搭配\n• 📊 分析个人饮食方案\n• 🥩 推荐减脂食材`,
        planCard: {
          title: '快捷操作',
          subtitle: '',
          type: 'foods',
          actions: [
            { label: '📅 生成周计划', action: 'weekPlan' },
            { label: '🍽️ 今日搭配', action: 'todayPlan' }
          ]
        }
      };
    },

    pickBestRecipe(label, target) {
      const candidates = this.allRecipes.filter(r => r.label === label);
      const matches = candidates.filter(r => Math.abs(r.calorie - target) <= target * 0.15);
      const pool = matches.length ? matches : candidates;
      return randomItem(pool) || candidates[0];
    },

    handleAction(action) {
      switch (action.action) {
        case 'weekPlan':
          this.quickAsk('生成一周减脂食谱方案');
          break;
        case 'todayPlan':
          this.quickAsk('推荐今日三餐搭配');
          break;
        case 'regenerate':
          if (this.messages.length > 0) {
            const last = this.messages[this.messages.length - 1];
            if (last.planCard && last.planCard.type === 'week') {
              this.quickAsk('生成一周减脂食谱方案');
            } else {
              this.quickAsk('推荐今日三餐搭配');
            }
          }
          break;
        case 'applyToday':
          this.applyTodayToRecords();
          break;
        case 'copyPlan':
          uni.setClipboardData({
            data: '一周减脂方案已生成，请在APP内查看完整方案',
            success: () => uni.showToast({ title: '已复制', icon: 'success' })
          });
          break;
        default:
          this.quickAsk('推荐今日三餐搭配');
      }
    },

    async applyTodayToRecords() {
      const lastMsg = this.messages[this.messages.length - 1];
      if (!lastMsg.planCard || !lastMsg.planCard.meals) return;

      let count = 0;
      for (const meal of lastMsg.planCard.meals) {
        try {
          await uniCloud.database().collection('food_records').add(buildRecord({
            name: meal.name,
            calorie: meal.calorie,
            recognizeTime: new Date()
          }, getUserId()));
          count++;
        } catch (e) {
          console.error('添加失败:', e);
        }
      }
      uni.$emit('records-updated');
      showToast(`已添加${count}条记录`, 'success');
    },

    saveMessages() {
      saveChatHistory(this.messages);
    },

    resetChat() {
      this.messages = [];
      saveChatHistory([]);
      showToast('对话已重置');
    },

    goProfile() {
      uni.switchTab({ url: '/pages/user/user' });
    },

    scrollToBottom() {
      this.$nextTick(() => {
        const len = this.messages.length;
        this.scrollToView = 'msg-' + (len - 1);
        this.scrollTop = 99999;
      });
    },

    delay(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }
  }
};
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
}

.assistant-header {
  display: flex;
  align-items: center;
  gap: 15rpx;
  padding: 25rpx 30rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  flex-shrink: 0;
}
.assistant-avatar {
  width: 80rpx;
  height: 80rpx;
  background: rgba(255,255,255,0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
/* AI图标基础 */
.ai-icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}
.icon-lg { width: 42rpx; height: 42rpx; }
.icon-sm { width: 26rpx; height: 26rpx; }
.ai-icon-dot {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 8rpx rgba(255,255,255,0.5);
}
.icon-lg .ai-icon-dot { width: 16rpx; height: 16rpx; }
.icon-sm .ai-icon-dot { width: 10rpx; height: 10rpx; }
.dot-1 { top: 0; left: 0; }
.dot-2 { bottom: 0; right: 0; }
.ai-icon-bar {
  position: absolute;
  background: #fff;
  border-radius: 2rpx;
}
.icon-lg .ai-icon-bar { width: 22rpx; height: 4rpx; }
.icon-sm .ai-icon-bar { width: 14rpx; height: 3rpx; }
.bar-1 {
  top: 50%; left: 0;
  transform: translateY(-50%) rotate(-45deg);
}
.bar-2 {
  top: 50%; right: 0;
  transform: translateY(-50%) rotate(-45deg);
}
/* 消息头像中的AI图标 - 渐变紫背景 */
.ai-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.avatar-pulse {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 3rpx solid rgba(255,255,255,0.5);
  animation: pulse 2s infinite;
}
@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.15); opacity: 0.5; }
  100% { transform: scale(1); opacity: 1; }
}
.assistant-intro {
  flex: 1;
}
.intro-name {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
}
.intro-desc {
  font-size: 24rpx;
  color: rgba(255,255,255,0.8);
}
.header-stats {
  display: flex;
  gap: 10rpx;
}
.stat-badge {
  padding: 8rpx 16rpx;
  background: rgba(255,255,255,0.2);
  border-radius: 20rpx;
  font-size: 22rpx;
  color: #fff;
}

.chat-area {
  flex: 1;
  padding: 20rpx;
  overflow-y: auto;
}
.messages {
  display: flex;
  flex-direction: column;
  gap: 25rpx;
  padding-bottom: 20rpx;
}

.message {
  display: flex;
  gap: 12rpx;
  animation: fadeIn 0.3s ease;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10rpx); }
  to { opacity: 1; transform: translateY(0); }
}
.user-message {
  justify-content: flex-end;
}
.msg-avatar {
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  flex-shrink: 0;
}
.user-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.msg-bubble {
  max-width: 80%;
  padding: 20rpx 25rpx;
  border-radius: 20rpx;
  line-height: 1.6;
}
.ai-bubble {
  background: #fff;
  border-radius: 6rpx 20rpx 20rpx 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}
.user-bubble {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 20rpx 6rpx 20rpx 20rpx;
}
.user-bubble text {
  color: #fff;
}

.ai-greeting {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 12rpx;
}
.ai-hint {
  display: block;
  font-size: 26rpx;
  color: #999;
  margin-bottom: 10rpx;
}
.ai-text {
  font-size: 28rpx;
  color: #333;
  line-height: 1.7;
  white-space: pre-wrap;
}
.capability-list {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.capability {
  font-size: 26rpx;
  color: #667eea;
  padding: 12rpx 15rpx;
  background: #667eea10;
  border-radius: 10rpx;
}

/* 方案卡片 */
.plan-card {
  margin-top: 15rpx;
  background: #f8f9ff;
  border-radius: 16rpx;
  padding: 20rpx;
  border: 1rpx solid #e8e8ff;
}
.plan-card-header {
  margin-bottom: 15rpx;
}
.plan-card-title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
}
.plan-card-sub {
  font-size: 22rpx;
  color: #999;
}

/* 周计划 */
.week-plan {
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.day-plan {
  background: #fff;
  border-radius: 12rpx;
  padding: 15rpx;
}
.day-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #667eea;
  margin-bottom: 10rpx;
  display: block;
}
.day-meals {
  display: flex;
  gap: 10rpx;
  flex-wrap: wrap;
}
.day-meal {
  display: flex;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 12rpx;
  background: #f5f7fa;
  border-radius: 8rpx;
}
.meal-emoji {
  font-size: 22rpx;
}
.meal-name {
  font-size: 22rpx;
  color: #333;
}
.meal-cal {
  font-size: 20rpx;
  color: #999;
}
.day-total {
  font-size: 22rpx;
  color: #4CAF50;
  margin-top: 10rpx;
  display: block;
}

/* 今日三餐 */
.today-plan {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.today-meal {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 15rpx;
}
.today-icon {
  font-size: 36rpx;
}
.today-info {
  flex: 1;
}
.today-label {
  display: block;
  font-size: 22rpx;
  color: #999;
}
.today-name {
  display: block;
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
}
.today-desc {
  font-size: 22rpx;
  color: #999;
}
.today-cal {
  font-size: 26rpx;
  color: #4CAF50;
  font-weight: 600;
}
.today-summary {
  font-size: 24rpx;
  color: #667eea;
  text-align: center;
  margin-top: 10rpx;
}

/* 食材推荐 */
.food-recommend {
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.food-category {
  background: #fff;
  border-radius: 12rpx;
  padding: 15rpx;
}
.cat-title {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 10rpx;
}
.food-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}
.food-tag {
  padding: 8rpx 15rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
  font-size: 22rpx;
  color: #666;
}

/* 分析卡片 */
.analysis-card {
  background: #fff;
  border-radius: 12rpx;
  padding: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}
.analysis-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 14rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.analysis-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.analysis-label {
  font-size: 26rpx;
  color: #666;
}
.analysis-value {
  font-size: 26rpx;
  font-weight: 500;
}

.plan-actions {
  display: flex;
  gap: 10rpx;
  margin-top: 15rpx;
}
.plan-action-btn {
  flex: 1;
  padding: 16rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 10rpx;
  font-size: 24rpx;
  text-align: center;
}

/* 打字动画 */
.typing-bubble {
  padding: 25rpx 30rpx;
}
.typing-dots {
  display: flex;
  gap: 8rpx;
}
.dot {
  width: 12rpx;
  height: 12rpx;
  background: #999;
  border-radius: 50%;
  animation: bounce 1.4s infinite;
}
.dot:nth-child(2) { animation-delay: 0.2s; }
.dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-10rpx); }
}

/* 输入区 */
.input-area {
  padding: 15rpx 25rpx 25rpx;
  background: #fff;
  border-top: 1rpx solid #f0f0f0;
  flex-shrink: 0;
}
.input-box {
  display: flex;
  align-items: center;
  background: #f5f7fa;
  border-radius: 40rpx;
  padding: 8rpx 20rpx;
}
.chat-input {
  flex: 1;
  height: 70rpx;
  font-size: 28rpx;
  color: #333;
}
.send-btn {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.send-btn.disabled {
  opacity: 0.4;
  pointer-events: none;
}
.reset-btn {
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.profile-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  padding: 18rpx;
  background: #667eea12;
  border-radius: 12rpx;
  color: #667eea;
  font-size: 24rpx;
  margin-bottom: 20rpx;
}
.msg-time {
  display: block;
  font-size: 20rpx;
  color: #bbb;
  margin-top: 8rpx;
}
.user-bubble .msg-time {
  color: rgba(255, 255, 255, 0.75);
}
</style>
