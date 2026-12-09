<template>
  <view class="container">
    <!-- 个性化设置提示 -->
    <view class="personalize-banner" v-if="!isPersonalized" @tap="openPersonalizeModal">
      <view class="banner-content">
        <uni-icons type="person" size="24" color="#667eea"></uni-icons>
        <view class="banner-text">
          <text class="banner-title">定制专属食谱</text>
          <text class="banner-desc">根据您的身体数据和个人口味推荐</text>
        </view>
      </view>
      <uni-icons type="right" size="16" color="#999"></uni-icons>
    </view>

    <!-- 用户信息卡片 -->
    <view class="user-info-card" v-if="isPersonalized">
      <view class="user-stats">
        <view class="stat-item">
          <text class="stat-value">{{ userStats.bmi }}</text>
          <text class="stat-label">BMI</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value">{{ userStats.dailyTarget }}</text>
          <text class="stat-label">每日目标</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-value">{{ mealBudget.breakfast }}+{{ mealBudget.lunch }}+{{ mealBudget.dinner }}</text>
          <text class="stat-label">三餐预算</text>
        </view>
      </view>
    </view>

    <!-- 日期和推荐方案 -->
    <view class="date-header">
      <text class="date-text">{{ todayDate }}</text>
      <view class="plan-toggle" @tap="generateDayPlan" v-if="!todayPlan.length">
        <uni-icons type="magic" size="18" color="#667eea"></uni-icons>
        <text>生成今日方案</text>
      </view>
    </view>

    <!-- 今日推荐方案 -->
    <view class="plan-section" v-if="todayPlan.length">
      <view class="plan-header">
        <text class="plan-title">今日食谱方案</text>
        <view class="plan-header-right">
          <text class="plan-total">共 {{ planTotalCalorie }} 千卡</text>
          <view class="plan-clear" @tap="clearTodayPlan">清除</view>
        </view>
      </view>
      <view class="plan-list">
        <view class="plan-item" v-for="(meal, idx) in todayPlan" :key="idx" @tap="showRecipeDetail(meal)">
          <text class="plan-emoji">{{ meal.emoji }}</text>
          <view class="plan-info">
            <text class="plan-meal-type">{{ mealLabel(meal.type) }}</text>
            <text class="plan-meal-name">{{ meal.name }}</text>
          </view>
          <text class="plan-meal-cal">🔥 {{ meal.calorie }}</text>
        </view>
      </view>
      <button class="apply-plan-btn" @tap="applyDayPlan">应用此方案</button>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-section" v-if="!todayPlan.length">
      <view class="search-bar">
        <uni-icons type="search" size="18" color="#999"></uni-icons>
        <input class="search-input" v-model="searchKeyword" placeholder="搜索食谱名称或描述" confirm-type="search" />
        <view class="search-clear" v-if="searchKeyword" @tap="searchKeyword = ''">
          <uni-icons type="clear" size="16" color="#999"></uni-icons>
        </view>
      </view>

      <view class="filter-bar">
        <view 
          class="filter-item" 
          :class="{ active: activeTab === 'breakfast' }"
          @tap="activeTab = 'breakfast'"
        >
          <text>早餐</text>
          <text class="filter-budget">{{ mealBudget.breakfast }}千卡</text>
        </view>
        <view 
          class="filter-item" 
          :class="{ active: activeTab === 'lunch' }"
          @tap="activeTab = 'lunch'"
        >
          <text>午餐</text>
          <text class="filter-budget">{{ mealBudget.lunch }}千卡</text>
        </view>
        <view 
          class="filter-item" 
          :class="{ active: activeTab === 'dinner' }"
          @tap="activeTab = 'dinner'"
        >
          <text>晚餐</text>
          <text class="filter-budget">{{ mealBudget.dinner }}千卡</text>
        </view>
      </view>

      <!-- 偏好筛选 -->
      <view class="preference-bar">
        <view 
          class="pref-tag" 
          :class="{ active: preferences.lowCarb }"
          @tap="togglePref('lowCarb')"
        >
          🥩 低糖
        </view>
        <view 
          class="pref-tag" 
          :class="{ active: preferences.highProtein }"
          @tap="togglePref('highProtein')"
        >
          💪 高蛋白
        </view>
        <view 
          class="pref-tag" 
          :class="{ active: preferences.quick }"
          @tap="togglePref('quick')"
        >
          ⚡ 快速
        </view>
        <view 
          class="pref-tag" 
          :class="{ active: preferences.vegetarian }"
          @tap="togglePref('vegetarian')"
        >
          🥬 素食
        </view>
        <view class="pref-tag reset" @tap="resetPreferences">
          <uni-icons type="refresh" size="14" color="#999"></uni-icons>
          重置
        </view>
      </view>
    </view>

    <!-- 推荐食谱列表 -->
    <view class="recipe-list" v-if="!todayPlan.length">
      <view class="recommend-header">
        <text class="recommend-title">为您推荐</text>
        <text class="recommend-hint">符合您 {{ activeTab }} {{ mealBudget[activeTab] }}千卡的需求</text>
        <view class="custom-recipe-btn" @tap="showCustomModal = true">
          <uni-icons type="plusempty" size="16" color="#667eea"></uni-icons>
          自定义
        </view>
      </view>
      
      <view class="recipe-empty" v-if="filteredAndSortedRecipes.length === 0">
        没有符合当前筛选条件的食谱，试试重置筛选
      </view>

      <template v-else>
        <view class="recipe-card"
          v-for="(recipe, index) in filteredAndSortedRecipes"
          :key="index"
          @tap="showRecipeDetail(recipe)"
        >
          <view class="recipe-image">
            <text class="recipe-emoji">{{ recipe.emoji }}</text>
            <view class="recipe-tags">
              <text class="tag" v-if="recipe.highProtein">💪</text>
              <text class="tag" v-if="recipe.quick">⚡</text>
              <text class="tag" v-if="recipe.vegetarian">🥬</text>
            </view>
          </view>
          <view class="recipe-info">
            <text class="recipe-name">{{ recipe.name }}</text>
            <text class="recipe-desc">{{ recipe.desc }}</text>
            <view class="recipe-meta">
              <text class="recipe-calorie" :class="{ 'match': isCalorieMatch(recipe.calorie) }">
                🔥 {{ recipe.calorie }} 千卡
              </text>
              <text class="recipe-time">⏱️ {{ recipe.time }}分钟</text>
            </view>
            <view class="match-indicator" v-if="isCalorieMatch(recipe.calorie)">
              <text>✨ 完美匹配</text>
            </view>
          </view>
          <view class="recipe-add" @tap.stop="addRecipe(recipe)">
            <uni-icons type="plus" size="20" color="#667eea"></uni-icons>
          </view>
        </view>
      </template>
    </view>

    <!-- 自定义食谱弹窗 -->
    <view class="modal-overlay" v-if="showCustomModal" @tap="showCustomModal = false">
      <view class="modal-content customize-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">自定义食谱</text>
          <view class="modal-close" @tap="showCustomModal = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">食谱名称</text>
            <input class="form-input" v-model="customRecipe.name" placeholder="例如：清炒时蔬" />
          </view>
          <view class="form-item">
            <text class="form-label">热量（千卡）</text>
            <input class="form-input" type="number" v-model="customRecipe.calorie" placeholder="请输入热量" />
          </view>
        </view>
        <button class="save-personalize-btn" @tap="addCustomRecipe">添加到今日记录</button>
      </view>
    </view>

    <!-- 个性化设置弹窗 -->
    <view class="modal-overlay" v-if="showPersonalizeModal" @tap="showPersonalizeModal = false">
      <view class="modal-content personalize-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">个性化设置</text>
          <view class="modal-close" @tap="showPersonalizeModal = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">性别</text>
            <view class="gender-options">
              <view 
                class="gender-option" 
                :class="{ active: userProfile.gender === 'male' }"
                @tap="userProfile.gender = 'male'"
              >
                男
              </view>
              <view 
                class="gender-option" 
                :class="{ active: userProfile.gender === 'female' }"
                @tap="userProfile.gender = 'female'"
              >
                女
              </view>
            </view>
          </view>
          
          <view class="form-item">
            <text class="form-label">年龄：{{ userProfile.age }}岁</text>
            <slider 
              :value="userProfile.age" 
              :min="10" 
              :max="80" 
              activeColor="#667eea"
              @change="(e) => userProfile.age = e.detail.value"
            />
          </view>
          
          <view class="form-item">
            <text class="form-label">身高：{{ userProfile.height }}cm</text>
            <slider 
              :value="userProfile.height" 
              :min="140" 
              :max="200" 
              activeColor="#667eea"
              @change="(e) => userProfile.height = e.detail.value"
            />
          </view>
          
          <view class="form-item">
            <text class="form-label">体重：{{ userProfile.weight }}kg</text>
            <slider 
              :value="userProfile.weight" 
              :min="30" 
              :max="150" 
              activeColor="#667eea"
              @change="(e) => userProfile.weight = e.detail.value"
            />
          </view>
          
          <view class="form-item">
            <text class="form-label">减脂目标</text>
            <view class="goal-options">
              <view 
                class="goal-option" 
                :class="{ active: userProfile.goal === 'maintain' }"
                @tap="userProfile.goal = 'maintain'"
              >
                维持
              </view>
              <view 
                class="goal-option" 
                :class="{ active: userProfile.goal === 'mild' }"
                @tap="userProfile.goal = 'mild'"
              >
                温和减脂
              </view>
              <view 
                class="goal-option" 
                :class="{ active: userProfile.goal === 'aggressive' }"
                @tap="userProfile.goal = 'aggressive'"
              >
                快速减脂
              </view>
            </view>
          </view>
          
          <view class="result-preview">
            <view class="result-item">
              <text class="result-label">您的BMI</text>
              <text class="result-value">{{ previewBMI }}</text>
            </view>
            <view class="result-item">
              <text class="result-label">每日推荐</text>
              <text class="result-value">{{ previewDailyTarget }}千卡</text>
            </view>
          </view>
        </view>
        
        <view class="modal-footer">
          <button class="modal-btn ghost" @tap="resetPersonalization">清空</button>
          <button class="save-personalize-btn" @tap="savePersonalization">保存设置</button>
        </view>
      </view>
    </view>

    <!-- 食谱详情弹窗 -->
    <view class="modal-overlay" v-if="showDetail" @tap="showDetail = false">
      <view class="modal-content" @tap.stop>
        <view class="detail-header">
          <text class="detail-emoji">{{ selectedRecipe?.emoji }}</text>
          <text class="detail-name">{{ selectedRecipe?.name }}</text>
        </view>
        <view class="detail-body">
          <view class="detail-info">
            <text class="info-item">🔥 {{ selectedRecipe?.calorie }} 千卡</text>
            <text class="info-item">⏱️ {{ selectedRecipe?.time }}分钟</text>
            <text class="info-item">🍽️ {{ selectedRecipe?.servings }}人份</text>
          </view>
          <view class="nutrition-info">
            <text class="nutrition-title">营养标签</text>
            <view class="nutrition-tags">
              <text class="nutr-tag" v-if="selectedRecipe?.highProtein">💪 高蛋白</text>
              <text class="nutr-tag" v-if="selectedRecipe?.lowCarb">🥩 低糖</text>
              <text class="nutr-tag" v-if="selectedRecipe?.lowFat">🥑 低脂</text>
              <text class="nutr-tag" v-if="selectedRecipe?.highFiber">🌾 高纤维</text>
            </view>
          </view>
          <view class="detail-section">
            <text class="section-title">食材</text>
            <view class="ingredients">
              <text v-for="(ing, idx) in selectedRecipe?.ingredients" :key="idx" class="ingredient-tag">{{ ing }}</text>
            </view>
          </view>
          <view class="detail-section">
            <text class="section-title">做法</text>
            <text class="cooking-steps">{{ selectedRecipe?.steps }}</text>
          </view>
        </view>
        <button class="detail-add-btn" @tap="addRecipe(selectedRecipe)">
          添加到今日记录
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import {
  getTodayPlan,
  saveTodayPlan,
  clearTodayPlan,
  getUserProfile,
  saveUserProfile,
  getUserId
} from '../../common/storage';
import {
  calcDailyCalorie,
  formatDateCN,
  getErrorMessage,
  showToast
} from '../../common/utils';

import { RECIPES } from '../../common/recipes';
import { MEAL_NAMES } from '../../common/constants';
import { addFoodRecord } from '../../common/records';

export default {
  data() {
    return {
      activeTab: 'breakfast',
      showDetail: false,
      showPersonalizeModal: false,
      showCustomModal: false,
      selectedRecipe: null,
      customRecipe: {
        name: '',
        calorie: ''
      },
      isPersonalized: false,
      userProfile: {
        gender: 'male',
        age: 25,
        height: 170,
        weight: 65,
        goal: 'mild'
      },
      preferences: {
        lowCarb: false,
        highProtein: false,
        quick: false,
        vegetarian: false
      },
      todayPlan: getTodayPlan(),
      searchKeyword: '',
      recipes: RECIPES,
    };
  },
  computed: {
    userStats() {
      const heightM = this.userProfile.height / 100;
      const bmi = (this.userProfile.weight / (heightM * heightM)).toFixed(1);
      const dailyTarget = this.calculateDailyTarget();
      return { bmi, dailyTarget };
    },
    previewBMI() {
      const heightM = this.userProfile.height / 100;
      return (this.userProfile.weight / (heightM * heightM)).toFixed(1);
    },
    previewDailyTarget() {
      return this.calculateDailyTarget();
    },
    mealBudget() {
      const daily = this.userStats.dailyTarget || 1800;
      return {
        breakfast: Math.round(daily * 0.3),
        lunch: Math.round(daily * 0.4),
        dinner: Math.round(daily * 0.3)
      };
    },
    planTotalCalorie() {
      return this.todayPlan.reduce((sum, meal) => sum + meal.calorie, 0);
    },
    todayDate() {
      return formatDateCN();
    },
    filteredAndSortedRecipes() {
      const budget = this.mealBudget[this.activeTab];
      const recipes = this.recipes[this.activeTab] || [];
      
      // 先过滤
      let filtered = recipes.filter(r => {
        // 口味偏好过滤
        if (this.preferences.vegetarian && !r.vegetarian) return false;
        if (this.preferences.lowCarb && !r.lowCarb) return false;
        if (this.preferences.highProtein && !r.highProtein) return false;
        if (this.preferences.quick && !r.quick) return false;
        return true;
      });

      const keyword = this.searchKeyword.trim().toLowerCase();
      if (keyword) {
        filtered = filtered.filter(r =>
          r.name.toLowerCase().includes(keyword) ||
          (r.desc || '').toLowerCase().includes(keyword)
        );
      }
      
      // 按与预算的匹配度排序
      filtered.sort((a, b) => {
        const diffA = Math.abs(a.calorie - budget);
        const diffB = Math.abs(b.calorie - budget);
        return diffA - diffB;
      });
      
      return filtered;
    }
  },
  onLoad() {
    this.loadUserProfile();
    this.todayPlan = getTodayPlan();
  },
  onShow() {
    this.todayPlan = getTodayPlan();
  },
  onPullDownRefresh() {
    this.loadUserProfile();
    this.todayPlan = getTodayPlan();
    uni.stopPullDownRefresh();
  },
  methods: {
    mealLabel(type) {
      return MEAL_NAMES[type] || type;
    },
    calculateDailyTarget() {
      return calcDailyCalorie(this.userProfile);
    },
    loadUserProfile() {
      const profile = getUserProfile();
      if (profile.height || profile.weight || profile.nickname) {
        this.userProfile = profile;
        this.isPersonalized = true;
      }
    },
    savePersonalization() {
      if (!this.userProfile.gender || !this.userProfile.age || !this.userProfile.height || !this.userProfile.weight) {
        showToast('请完整填写身体数据');
        return;
      }
      saveUserProfile({
        ...this.userProfile,
        age: Number(this.userProfile.age),
        height: Number(this.userProfile.height),
        weight: Number(this.userProfile.weight)
      });
      this.isPersonalized = true;
      this.showPersonalizeModal = false;
      showToast('个性化设置已保存', 'success');
    },
    resetPersonalization() {
      this.userProfile = { gender: 'male', age: 25, height: 170, weight: 65, goal: 'mild' };
      this.isPersonalized = false;
      saveUserProfile(this.userProfile);
      showToast('已清空个性化设置');
    },
    openPersonalizeModal() {
      this.showPersonalizeModal = true;
    },
    togglePref(key) {
      this.preferences[key] = !this.preferences[key];
    },
    resetPreferences() {
      this.preferences = { lowCarb: false, highProtein: false, quick: false, vegetarian: false };
      this.searchKeyword = '';
    },
    isCalorieMatch(calorie) {
      const budget = this.mealBudget[this.activeTab];
      return Math.abs(calorie - budget) <= budget * 0.15; // 15%误差内视为匹配
    },
    generateDayPlan() {
      const plan = [];
      const meals = ['breakfast', 'lunch', 'dinner'];
      const mealNames = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐' };
      
      for (const meal of meals) {
        const budget = this.mealBudget[meal];
        const recipes = this.recipes[meal];
        
        const matches = recipes.filter(r => Math.abs(r.calorie - budget) <= budget * 0.15);
        const best = matches.length
          ? matches[Math.floor(Math.random() * matches.length)]
          : recipes.reduce((closest, recipe) =>
              Math.abs(recipe.calorie - budget) < Math.abs(closest.calorie - budget) ? recipe : closest
            );
        
        plan.push({ ...best, type: mealNames[meal] });
      }
      
      this.todayPlan = plan;
      saveTodayPlan(plan);
    },
    applyDayPlan() {
      uni.showModal({
        title: '应用食谱方案',
        content: `确定要将今日食谱方案（共${this.planTotalCalorie}千卡）添加到饮食记录吗？重复的食谱会自动跳过。`,
        success: async (res) => {
          if (res.confirm) {
            for (const meal of this.todayPlan) {
              await this.addRecipe(meal, true);
            }
            clearTodayPlan();
            this.todayPlan = [];
            uni.showToast({ title: '已添加到记录', icon: 'success' });
          }
        }
      });
    },
    clearTodayPlan() {
      clearTodayPlan();
      this.todayPlan = [];
      showToast('已清除今日方案');
    },
    showRecipeDetail(recipe) {
      this.selectedRecipe = recipe;
      this.showDetail = true;
    },
    async addRecipe(recipe, silent = false) {
      if (!recipe) return false;

      const userId = getUserId();
      const db = uniCloud.database();
      try {
        const existing = await db.collection('food_records')
          .where({
            name: recipe.name,
            calorie: recipe.calorie,
            userId
          })
          .limit(1)
          .get();
        if (existing.result.data && existing.result.data.length) {
          if (!silent) showToast('该食谱已在记录中');
          return false;
        }
      } catch (e) {
        console.error('查重失败：', e);
      }

      try {
        // 统一走 addFoodRecord：同时写本地缓存，断网也不会丢
        await addFoodRecord({
          name: recipe.name,
          calorie: recipe.calorie,
          recognizeTime: new Date(),
          source: 'recipe',
          userId
        });
        showToast('添加成功', 'success');
        this.showDetail = false;
        return true;
      } catch (err) {
        console.error('添加失败：', err);
        showToast(getErrorMessage(err, '添加失败'));
        return false;
      }
    },
    async addCustomRecipe() {
      const name = (this.customRecipe.name || '').trim();
      const calorie = Number(this.customRecipe.calorie);
      if (!name) {
        showToast('请输入食谱名称');
        return;
      }
      if (!calorie || calorie <= 0) {
        showToast('请输入有效热量');
        return;
      }
      const ok = await this.addRecipe({ name, calorie });
      if (ok) {
        this.customRecipe = { name: '', calorie: '' };
        this.showCustomModal = false;
      }
    }
  }
};
</script>

<style scoped>
.container {
  padding: 30rpx;
  padding-bottom: 150rpx;
  background: #f5f7fa;
  min-height: 100vh;
}

.personalize-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
  border-radius: 16rpx;
  padding: 25rpx;
  margin-bottom: 25rpx;
  border: 1rpx solid #667eea30;
}
.banner-content {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.banner-text {
  display: flex;
  flex-direction: column;
}
.banner-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
}
.banner-desc {
  font-size: 22rpx;
  color: #666;
}

.user-info-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16rpx;
  padding: 25rpx;
  margin-bottom: 25rpx;
}
.user-stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
}
.stat-item {
  text-align: center;
}
.stat-value {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #fff;
}
.stat-label {
  font-size: 22rpx;
  color: rgba(255,255,255,0.8);
}
.stat-divider {
  width: 1rpx;
  height: 40rpx;
  background: rgba(255,255,255,0.3);
}

.date-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}
.date-text {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}
.plan-toggle {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 26rpx;
  color: #667eea;
  padding: 10rpx 20rpx;
  background: #667eea15;
  border-radius: 20rpx;
}

.plan-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 25rpx;
  margin-bottom: 25rpx;
}
.plan-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}
.plan-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}
.plan-total {
  font-size: 26rpx;
  color: #667eea;
}
.plan-list {
  margin-bottom: 20rpx;
}
.plan-item {
  display: flex;
  align-items: center;
  gap: 15rpx;
  padding: 15rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.plan-item:last-child {
  border-bottom: none;
}
.plan-emoji {
  font-size: 36rpx;
}
.plan-info {
  flex: 1;
}
.plan-meal-type {
  display: block;
  font-size: 22rpx;
  color: #999;
}
.plan-meal-name {
  display: block;
  font-size: 28rpx;
  color: #333;
}
.plan-meal-cal {
  font-size: 26rpx;
  color: #4CAF50;
}
.apply-plan-btn {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 10rpx;
  padding: 20rpx;
  font-size: 28rpx;
}

.filter-section {
  margin-bottom: 25rpx;
}
.filter-bar {
  display: flex;
  gap: 15rpx;
  margin-bottom: 15rpx;
}
.filter-item {
  flex: 1;
  padding: 20rpx;
  background: #fff;
  border-radius: 12rpx;
  text-align: center;
  font-size: 28rpx;
  color: #666;
  transition: all 0.2s;
}
.filter-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}
.filter-budget {
  display: block;
  font-size: 22rpx;
  margin-top: 5rpx;
  opacity: 0.8;
}

.preference-bar {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}
.pref-tag {
  padding: 12rpx 20rpx;
  background: #fff;
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #666;
  border: 1rpx solid #e0e0e0;
}
.pref-tag.active {
  background: #667eea15;
  border-color: #667eea;
  color: #667eea;
}

.recommend-header {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 20rpx;
}
.recommend-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 5rpx;
}
.recommend-hint {
  font-size: 24rpx;
  color: #999;
}

.recipe-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.recipe-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 25rpx;
  gap: 20rpx;
}
.recipe-image {
  width: 100rpx;
  height: 100rpx;
  background: linear-gradient(135deg, #f0f0f0 0%, #e0e0e0 100%);
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.recipe-emoji {
  font-size: 48rpx;
}
.recipe-tags {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  display: flex;
}
.tag {
  font-size: 18rpx;
  background: #fff;
  border-radius: 50%;
  width: 28rpx;
  height: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.1);
}
.recipe-info {
  flex: 1;
}
.recipe-name {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 5rpx;
}
.recipe-desc {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 10rpx;
}
.recipe-meta {
  display: flex;
  gap: 20rpx;
}
.recipe-calorie, .recipe-time {
  font-size: 22rpx;
  color: #666;
}
.recipe-calorie.match {
  color: #4CAF50;
  font-weight: 600;
}
.match-indicator {
  margin-top: 8rpx;
}
.match-indicator text {
  font-size: 22rpx;
  color: #4CAF50;
}
.recipe-add {
  width: 60rpx;
  height: 60rpx;
  background: #f5f7fa;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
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
  padding: 30rpx;
}
.modal-content {
  width: 100%;
  max-height: 85vh;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
  overflow-y: auto;
}
.personalize-modal .modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.modal-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #333;
}
.modal-close {
  padding: 10rpx;
}
.modal-body {
  padding: 30rpx;
}
.form-item {
  margin-bottom: 30rpx;
}
.form-label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 15rpx;
}
.gender-options, .goal-options {
  display: flex;
  gap: 15rpx;
}
.gender-option, .goal-option {
  flex: 1;
  padding: 20rpx;
  text-align: center;
  background: #f5f7fa;
  border-radius: 10rpx;
  font-size: 28rpx;
  color: #666;
}
.gender-option.active, .goal-option.active {
  background: #667eea;
  color: #fff;
}
.result-preview {
  display: flex;
  gap: 20rpx;
  margin-top: 30rpx;
  padding: 25rpx;
  background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%);
  border-radius: 12rpx;
}
.result-item {
  flex: 1;
  text-align: center;
}
.result-label {
  display: block;
  font-size: 24rpx;
  color: #666;
  margin-bottom: 8rpx;
}
.result-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #667eea;
}
.save-personalize-btn {
  margin: 0 30rpx 30rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 25rpx;
  font-size: 30rpx;
}

.detail-header {
  text-align: center;
  padding: 50rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.detail-emoji {
  display: block;
  font-size: 80rpx;
  margin-bottom: 15rpx;
}
.detail-name {
  font-size: 36rpx;
  font-weight: 600;
  color: #fff;
}
.detail-body {
  padding: 30rpx;
}
.detail-info {
  display: flex;
  justify-content: center;
  gap: 30rpx;
  margin-bottom: 25rpx;
}
.info-item {
  font-size: 26rpx;
  color: #666;
}
.nutrition-info {
  margin-bottom: 25rpx;
}
.nutrition-title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 12rpx;
}
.nutrition-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.nutr-tag {
  padding: 8rpx 16rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
  font-size: 24rpx;
  color: #666;
}
.detail-section {
  margin-bottom: 25rpx;
}
.section-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 15rpx;
}
.ingredients {
  display: flex;
  flex-wrap: wrap;
  gap: 15rpx;
}
.ingredient-tag {
  padding: 10rpx 20rpx;
  background: #f5f7fa;
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #666;
}
.cooking-steps {
  font-size: 26rpx;
  color: #666;
  line-height: 1.8;
}
.detail-add-btn {
  width: 100%;
  margin: 0 30rpx 30rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 25rpx;
  font-size: 30rpx;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 18rpx 22rpx;
  margin-bottom: 15rpx;
}
.search-input {
  flex: 1;
  font-size: 26rpx;
  color: #333;
}
.search-clear {
  padding: 8rpx;
}
.pref-tag.reset {
  color: #999;
  background: #f5f7fa;
  display: flex;
  align-items: center;
  gap: 6rpx;
}
.recipe-empty {
  background: #fff;
  border-radius: 16rpx;
  padding: 60rpx 30rpx;
  text-align: center;
  color: #999;
  font-size: 26rpx;
}
.custom-recipe-btn {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 16rpx;
  background: #667eea15;
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #667eea;
}
.plan-header-right {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.plan-clear {
  font-size: 24rpx;
  color: #999;
  padding: 6rpx 12rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
}
.modal-footer {
  display: flex;
  gap: 15rpx;
  padding: 0 30rpx 30rpx;
}
.modal-btn.ghost {
  flex: 1;
  padding: 22rpx;
  border-radius: 12rpx;
  background: #f5f7fa;
  color: #666;
  font-size: 28rpx;
}
.modal-footer .save-personalize-btn {
  flex: 1;
  margin: 0;
}
/* ===== 视觉升级 v2：卡片体系参考 Vant / Konsta UI ===== */
.container { padding-bottom: 48rpx; }

.plan-section,
.filter-section,
.recipe-card {
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, .06);
}
/* 紫色渐变卡片只统一圆角与投影，不动底色 */
.user-info-card {
  border-radius: 24rpx;
  box-shadow: 0 14rpx 32rpx rgba(102, 126, 234, .28);
}
.user-stats { border-radius: 24rpx; }
.personalize-banner { border-radius: 24rpx; }
.recipe-card { overflow: hidden; margin-bottom: 20rpx; }
.recipe-image { border-radius: 20rpx; }
.search-bar {
  border-radius: 999rpx;
  background: #eef1f8;
}
.pref-tag, .tag, .ingredient-tag, .nutr-tag { border-radius: 999rpx; }
.apply-plan-btn,
.save-personalize-btn,
.detail-add-btn,
.custom-recipe-btn {
  border-radius: 999rpx;
  box-shadow: 0 12rpx 26rpx rgba(102, 126, 234, .26);
}
.section-title, .recommend-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
/* ===== 液态玻璃 v3：参考 liquid-glass-react / glisse ===== */
.container { background: transparent; }
.plan-section, .filter-section, .recipe-card {
  background: linear-gradient(150deg, rgba(255, 255, 255, .52) 0%, rgba(226, 219, 255, .34) 58%, rgba(196, 181, 253, .42) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  backdrop-filter: blur(26px) saturate(185%);
  border: 1rpx solid rgba(255, 255, 255, .72);
  box-shadow:
    0 14rpx 34rpx rgba(76, 66, 150, .18),
    inset 0 1rpx 0 rgba(255, 255, 255, .92);
}

.user-info-card {
  background: linear-gradient(150deg, rgba(124, 92, 255, .94), rgba(99, 102, 241, .88));
  -webkit-backdrop-filter: blur(12px) saturate(160%);
  backdrop-filter: blur(12px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 18rpx 40rpx rgba(99, 102, 241, .34),
    inset 0 1rpx 0 rgba(255, 255, 255, .4);
}

.personalize-banner {
  background: linear-gradient(150deg, rgba(255, 255, 255, .78), rgba(255, 255, 255, .45));
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  backdrop-filter: blur(16px) saturate(160%);
  border: 1rpx solid rgba(255, 255, 255, .85);
}

.search-bar {
  background: rgba(255, 255, 255, .62);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
  border: 1rpx solid rgba(255, 255, 255, .8);
}

.apply-plan-btn, .save-personalize-btn, .detail-add-btn, .custom-recipe-btn {
  background: linear-gradient(135deg, #7c5cff 0%, #6366f1 52%, #a855f7 100%);
  border: 1rpx solid rgba(255, 255, 255, .35);
  box-shadow:
    0 14rpx 30rpx rgba(99, 102, 241, .35),
    inset 0 1rpx 0 rgba(255, 255, 255, .45);
}
</style>
