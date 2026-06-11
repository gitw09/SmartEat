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
        <text class="plan-total">共 {{ planTotalCalorie }} 千卡</text>
      </view>
      <view class="plan-list">
        <view class="plan-item" v-for="(meal, idx) in todayPlan" :key="idx" @tap="showRecipeDetail(meal)">
          <text class="plan-emoji">{{ meal.emoji }}</text>
          <view class="plan-info">
            <text class="plan-meal-type">{{ meal.type }}</text>
            <text class="plan-meal-name">{{ meal.name }}</text>
          </view>
          <text class="plan-meal-cal">🔥 {{ meal.calorie }}</text>
        </view>
      </view>
      <button class="apply-plan-btn" @tap="applyDayPlan">应用此方案</button>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-section" v-if="!todayPlan.length">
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
      </view>
    </view>

    <!-- 推荐食谱列表 -->
    <view class="recipe-list" v-if="!todayPlan.length">
      <view class="recommend-header">
        <text class="recommend-title">为您推荐</text>
        <text class="recommend-hint">符合您 {{ activeTab }} {{ mealBudget[activeTab] }}千卡的需求</text>
      </view>
      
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
        
        <button class="save-personalize-btn" @tap="savePersonalization">保存设置</button>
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
export default {
  data() {
    return {
      activeTab: 'breakfast',
      showDetail: false,
      showPersonalizeModal: false,
      selectedRecipe: null,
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
      todayPlan: [],
      recipes: {
        breakfast: [
          {
            emoji: '🍳', name: '鸡蛋蔬菜卷', desc: '高蛋白营养均衡', calorie: 280, time: 10,
            highProtein: true, lowCarb: true, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['鸡蛋2个', '菠菜1把', '胡萝卜1根', '全麦卷饼1张'],
            steps: '1. 鸡蛋打散煎成蛋皮；2. 菠菜焯水切段；3. 胡萝卜切丝炒熟；4. 将食材卷入饼中即可。'
          },
          {
            emoji: '🥣', name: '燕麦粥', desc: '膳食纤维丰富', calorie: 250, time: 15,
            highProtein: false, lowCarb: false, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['燕麦50g', '牛奶200ml', '香蕉1根', '坚果少许'],
            steps: '1. 燕麦与牛奶混合；2. 小火煮5分钟至浓稠；3. 加入香蕉片和坚果。'
          },
          {
            emoji: '🥗', name: '蔬菜沙拉', desc: '清爽低卡轻盈', calorie: 180, time: 8,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['生菜', '番茄', '黄瓜', '鸡胸肉50g', '橄榄油少许'],
            steps: '1. 蔬菜洗净切块；2. 鸡胸肉煮熟撕成丝；3. 加入橄榄油和沙拉酱拌匀。'
          },
          {
            emoji: '🍞', name: '全麦三明治', desc: '便捷营养早餐', calorie: 320, time: 12,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['全麦面包2片', '鸡蛋1个', '生菜', '番茄', '低脂奶酪'],
            steps: '1. 鸡蛋煎熟；2. 面包依次铺上生菜、番茄、鸡蛋、奶酪；3. 对角切开即可。'
          },
          {
            emoji: '🥚', name: '水煮蛋套餐', desc: '极简高蛋白', calorie: 200, time: 5,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: true, vegetarian: true,
            ingredients: ['鸡蛋2个', '圣女果5个', '黄瓜半根'],
            steps: '1. 鸡蛋水煮10分钟；2. 蔬菜洗净切块；3. 摆盘即可。'
          },
          {
            emoji: '🥞', name: '蛋白质煎饼', desc: '健身者最爱', calorie: 350, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: false, vegetarian: true,
            ingredients: ['燕麦30g', '鸡蛋2个', '香蕉1根', '牛奶50ml'],
            steps: '1. 燕麦加水泡软；2. 加入鸡蛋和牛奶搅拌；3. 平底锅煎至两面金黄。'
          },
          {
            emoji: '🍳', name: '番茄炒蛋', desc: '经典家常菜', calorie: 260, time: 10,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: false, quick: true, vegetarian: true,
            ingredients: ['鸡蛋2个', '番茄2个', '葱花少许'],
            steps: '1. 鸡蛋打散炒熟盛出；2. 番茄切块炒出汁；3. 加入鸡蛋翻炒均匀。'
          }
        ],
        lunch: [
          {
            emoji: '🍚', name: '杂粮饭套餐', desc: '均衡营养午餐', calorie: 450, time: 30,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['杂粮饭100g', '鸡胸肉100g', '西兰花', '胡萝卜'],
            steps: '1. 杂粮饭煮熟；2. 鸡胸肉切片煎熟；3. 蔬菜焯水；4. 搭配低脂沙拉酱。'
          },
          {
            emoji: '🥗', name: '鸡胸肉沙拉', desc: '高蛋白低卡午餐', calorie: 380, time: 20,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['鸡胸肉150g', '混合生菜', '牛油果1/4个', '樱桃番茄'],
            steps: '1. 鸡胸肉水煮切块；2. 蔬菜洗净；3. 加入橄榄油和柠檬汁拌匀。'
          },
          {
            emoji: '🍜', name: '荞麦面', desc: '低GI主食', calorie: 420, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['荞麦面100g', '鸡胸肉80g', '青菜', '菌菇'],
            steps: '1. 荞麦面煮熟过凉水；2. 鸡胸肉切片炒熟；3. 加入蔬菜和低盐汤料。'
          },
          {
            emoji: '🥘', name: '清蒸鱼套餐', desc: '低脂高蛋白', calorie: 400, time: 25,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['鲈鱼1条', '姜丝', '葱', '杂粮饭100g', '清炒时蔬'],
            steps: '1. 鲈鱼处理干净，铺姜丝葱丝；2. 蒸10分钟；3. 淋上蒸鱼豉油。'
          },
          {
            emoji: '🥩', name: '牛肉蔬菜碗', desc: '补铁高蛋白', calorie: 480, time: 25,
            highProtein: true, lowCarb: true, lowFat: false, highFiber: true, quick: false, vegetarian: false,
            ingredients: ['瘦牛肉100g', '糙米饭80g', '西兰花', '胡萝卜', '紫甘蓝'],
            steps: '1. 牛肉切片煎熟；2. 糙米煮熟；3. 蔬菜焯水；4. 放入碗中拌匀。'
          },
          {
            emoji: '🍲', name: '番茄牛腩面', desc: '浓郁可口', calorie: 520, time: 35,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['牛肉100g', '番茄2个', '面条100g', '洋葱', '胡萝卜'],
            steps: '1. 牛肉切块焯水；2. 番茄切块炒出汁；3. 加入牛肉炖煮30分钟；4. 另煮面条组合。'
          }
        ],
        dinner: [
          {
            emoji: '🥦', name: '蔬菜豆腐煲', desc: '清淡低脂晚餐', calorie: 280, time: 20,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: false, vegetarian: true,
            ingredients: ['嫩豆腐200g', '西兰花', '香菇', '胡萝卜'],
            steps: '1. 豆腐切块；2. 蔬菜洗净切块；3. 一起放入锅中，加少量水和盐煮熟。'
          },
          {
            emoji: '🍲', name: '冬瓜排骨汤', desc: '清淡营养汤品', calorie: 320, time: 40,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: false,
            ingredients: ['排骨100g', '冬瓜200g', '姜片'],
            steps: '1. 排骨焯水去血沫；2. 加入姜片和水慢炖30分钟；3. 加入冬瓜再煮10分钟。'
          },
          {
            emoji: '🥚', name: '蒸蛋羹', desc: '易消化高蛋白', calorie: 220, time: 15,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: false, quick: false, vegetarian: true,
            ingredients: ['鸡蛋2个', '温水150ml', '虾仁50g'],
            steps: '1. 鸡蛋打散，加入温水和盐；2. 过筛后蒸10分钟；3. 放上虾仁再蒸2分钟。'
          },
          {
            emoji: '🌮', name: '蔬菜鸡肉卷', desc: '便捷美味', calorie: 350, time: 15,
            highProtein: true, lowCarb: false, lowFat: false, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['全麦卷饼1张', '鸡胸肉80g', '生菜', '黄瓜', '酸奶酱'],
            steps: '1. 鸡胸肉炒熟切丝；2. 卷饼依次铺上食材；3. 卷起即可。'
          },
          {
            emoji: '🥑', name: '牛油果虾仁沙拉', desc: '健康轻食', calorie: 300, time: 12,
            highProtein: true, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: false,
            ingredients: ['虾仁100g', '牛油果1个', '混合生菜', '柠檬汁', '橄榄油'],
            steps: '1. 虾仁焯熟；2. 牛油果切片；3. 混合生菜铺底，摆上虾仁和牛油果；4. 淋上柠檬汁和橄榄油。'
          },
          {
            emoji: '🍃', name: '蒜蓉西兰花', desc: '简单快手菜', calorie: 180, time: 10,
            highProtein: false, lowCarb: true, lowFat: true, highFiber: true, quick: true, vegetarian: true,
            ingredients: ['西兰花1颗', '蒜末', '盐', '橄榄油'],
            steps: '1. 西兰花切小朵焯水；2. 锅中放油炒香蒜末；3. 加入西兰花翻炒均匀。'
          }
        ]
      }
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
      const now = new Date();
      const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      return `${now.getMonth() + 1}月${now.getDate()}日 ${weekDays[now.getDay()]}`;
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
  },
  methods: {
    calculateDailyTarget() {
      // Mifflin-St Jeor 公式
      let bmr;
      if (this.userProfile.gender === 'male') {
        bmr = (10 * this.userProfile.weight) + (6.25 * this.userProfile.height) - (5 * this.userProfile.age) + 5;
      } else {
        bmr = (10 * this.userProfile.weight) + (6.25 * this.userProfile.height) - (5 * this.userProfile.age) - 161;
      }
      
      // 根据目标调整
      let target;
      switch (this.userProfile.goal) {
        case 'mild':
          target = bmr * 1.375 - 300; // 温和减脂
          break;
        case 'aggressive':
          target = bmr * 1.375 - 500; // 快速减脂
          break;
        default:
          target = bmr * 1.375; // 维持
      }
      
      return Math.max(Math.round(target), 1200);
    },
    loadUserProfile() {
      const saved = uni.getStorageSync('userProfile');
      if (saved) {
        this.userProfile = JSON.parse(saved);
        this.isPersonalized = true;
      }
    },
    savePersonalization() {
      uni.setStorageSync('userProfile', JSON.stringify(this.userProfile));
      this.isPersonalized = true;
      this.showPersonalizeModal = false;
      uni.showToast({ title: '个性化设置已保存', icon: 'success' });
    },
    openPersonalizeModal() {
      this.showPersonalizeModal = true;
    },
    togglePref(key) {
      this.preferences[key] = !this.preferences[key];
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
        
        // 找最接近预算的食谱
        let best = recipes[0];
        let minDiff = Math.abs(recipes[0].calorie - budget);
        
        for (const recipe of recipes) {
          const diff = Math.abs(recipe.calorie - budget);
          if (diff < minDiff) {
            minDiff = diff;
            best = recipe;
          }
        }
        
        plan.push({ ...best, type: mealNames[meal] });
      }
      
      this.todayPlan = plan;
    },
    applyDayPlan() {
      uni.showModal({
        title: '应用食谱方案',
        content: `确定要将今日食谱方案（共${this.planTotalCalorie}千卡）添加到饮食记录吗？`,
        success: (res) => {
          if (res.confirm) {
            for (const meal of this.todayPlan) {
              this.addRecipe(meal);
            }
            this.todayPlan = [];
            uni.showToast({ title: '已添加到记录', icon: 'success' });
          }
        }
      });
    },
    showRecipeDetail(recipe) {
      this.selectedRecipe = recipe;
      this.showDetail = true;
    },
    addRecipe(recipe) {
      if (!recipe) return;
      
      const newRecord = {
        name: recipe.name,
        calorie: recipe.calorie,
        recognizeTime: new Date()
      };
      
      uniCloud.database().collection('food_records').add(newRecord)
        .then(() => {
          uni.showToast({ title: '添加成功', icon: 'success' });
          this.showDetail = false;
        })
        .catch(() => {
          uni.showToast({ title: '添加失败', icon: 'none' });
        });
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
</style>