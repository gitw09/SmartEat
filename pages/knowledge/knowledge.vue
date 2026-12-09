<template>
  <view class="container">
    <view class="toolbar">
      <view class="search-bar">
        <uni-icons type="search" size="18" color="#999"></uni-icons>
        <input class="search-input" v-model="keyword" placeholder="搜索食物名称或别名" confirm-type="search" @input="loadFoods" />
        <view class="search-clear" v-if="keyword" @tap="clearSearch">
          <uni-icons type="clear" size="16" color="#999"></uni-icons>
        </view>
      </view>
      <view class="add-food-btn" @tap="openAdd">
        <uni-icons type="plusempty" size="16" color="#667eea"></uni-icons>
        新增
      </view>
    </view>

    <scroll-view class="category-scroll" scroll-x>
      <view class="category-row">
        <view
          class="category-chip"
          :class="{ active: activeCategory === 'all' }"
          @tap="changeCategory('all')"
        >
          全部
        </view>
        <view
          class="category-chip"
          v-for="category in FOOD_CATEGORIES"
          :key="category.key"
          :class="{ active: activeCategory === category.key }"
          @tap="changeCategory(category.key)"
        >
          {{ category.name }}
        </view>
      </view>
    </scroll-view>

    <view class="summary-line">
      <text>共 {{ filteredFoods.length }} 种食物</text>
      <text class="source-tip">数据保存在本地，不依赖云端</text>
    </view>

    <view class="food-empty" v-if="filteredFoods.length === 0">
      没有找到相关食物，可以点击“新增”加入自己的知识库
    </view>

    <view class="food-list">
      <view class="food-card" v-for="food in filteredFoods" :key="food.id" @tap="openDetail(food)">
        <view class="food-avatar">{{ food.emoji || '🍽️' }}</view>
        <view class="food-info">
          <view class="food-name-row">
            <text class="food-name">{{ food.name }}</text>
            <text class="food-source" v-if="food.isCustom">自定义</text>
          </view>
          <text class="food-aliases">{{ food.aliases ? food.aliases.join('、') : getCategoryName(food.category) }}</text>
        </view>
        <view class="food-calorie">
          <text class="food-cal-value">{{ food.calorie }}</text>
          <text class="food-cal-unit">千卡/100g</text>
        </view>
      </view>
    </view>

    <!-- 食物详情 -->
    <view class="modal-overlay" v-if="showDetail" @tap="showDetail = false">
      <view class="modal-content" @tap.stop>
        <view class="detail-header">
          <view class="detail-title">
            <text class="detail-emoji">{{ selectedFood.emoji || '🍽️' }}</text>
            <view>
              <text class="detail-name">{{ selectedFood.name }}</text>
              <text class="detail-category">{{ getCategoryName(selectedFood.category) }} · {{ selectedFood.calorie }}千卡/100g</text>
            </view>
          </view>
          <view class="modal-close" @tap="showDetail = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>

        <view class="detail-body">
          <view class="nutrient-grid">
            <view class="nutrient-item">
              <text class="nutrient-value">{{ selectedFood.protein || 0 }}g</text>
              <text class="nutrient-label">蛋白质</text>
            </view>
            <view class="nutrient-item">
              <text class="nutrient-value">{{ selectedFood.fat || 0 }}g</text>
              <text class="nutrient-label">脂肪</text>
            </view>
            <view class="nutrient-item">
              <text class="nutrient-value">{{ selectedFood.carbs || 0 }}g</text>
              <text class="nutrient-label">碳水</text>
            </view>
            <view class="nutrient-item">
              <text class="nutrient-value">{{ selectedFood.fiber || 0 }}g</text>
              <text class="nutrient-label">膳食纤维</text>
            </view>
          </view>
          <view class="nutrient-tip">营养成分按食物分类估算，热量为实测值</view>

          <view class="serving-row">
            <text class="serving-label">份量</text>
            <view class="serving-control">
              <view class="serving-step" @tap="changeGrams(-50)">-</view>
              <view class="serving-value">
                <text>{{ servingGrams }}</text>
                <text class="serving-unit">克</text>
              </view>
              <view class="serving-step" @tap="changeGrams(50)">+</view>
            </view>
            <text class="serving-calorie">≈ {{ servingCalorie }} 千卡</text>
          </view>

          <view class="aliases-box" v-if="selectedFood.aliases && selectedFood.aliases.length">
            <text class="aliases-label">别名</text>
            <view class="alias-tags">
              <text class="alias-tag" v-for="alias in selectedFood.aliases" :key="alias">{{ alias }}</text>
            </view>
          </view>
        </view>

        <view class="detail-actions">
          <button class="action-btn primary" @tap="addRecordFromFood">记一笔</button>
          <button class="action-btn ghost" v-if="selectedFood.isCustom" @tap="openEdit(selectedFood)">编辑</button>
          <button class="action-btn danger" v-if="selectedFood.isCustom" @tap="deleteFood">删除</button>
        </view>
      </view>
    </view>

    <!-- 新增/编辑食物 -->
    <view class="modal-overlay" v-if="showForm" @tap="showForm = false">
      <view class="modal-content form-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">{{ form.id ? '编辑食物' : '新增食物' }}</text>
          <view class="modal-close" @tap="showForm = false">
            <uni-icons type="close" size="20" color="#999"></uni-icons>
          </view>
        </view>
        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">名称</text>
            <input class="form-input" v-model="form.name" placeholder="例如：鸡胸肉" />
          </view>
          <view class="form-item">
            <text class="form-label">别名（用逗号分隔）</text>
            <input class="form-input" v-model="form.aliases" placeholder="例如：鸡大胸" />
          </view>
          <view class="form-item">
            <text class="form-label">商品条码（可选，用于扫码识别）</text>
            <input class="form-input" v-model="form.barcode" placeholder="例如：6901234567890" />
          </view>
          <view class="form-item">
            <text class="form-label">分类</text>
            <picker :range="categoryNames" :value="categoryIndex" @change="onCategoryChange">
              <view class="form-input picker-value">{{ categoryNames[categoryIndex] }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">热量（千卡/100g）</text>
            <input class="form-input" type="number" v-model="form.calorie" placeholder="例如：133" />
          </view>
          <view class="form-grid">
            <view class="form-item">
              <text class="form-label">蛋白质 g</text>
              <input class="form-input" type="digit" v-model="form.protein" placeholder="0" />
            </view>
            <view class="form-item">
              <text class="form-label">脂肪 g</text>
              <input class="form-input" type="digit" v-model="form.fat" placeholder="0" />
            </view>
            <view class="form-item">
              <text class="form-label">碳水 g</text>
              <input class="form-input" type="digit" v-model="form.carbs" placeholder="0" />
            </view>
          </view>
        </view>
        <button class="save-btn" @tap="saveFood">保存</button>
      </view>
    </view>
  </view>
</template>

<script>
import { FOOD_CATEGORIES } from '../../common/food-db';
import { getCategoryName as getFoodCategoryName, getUserId, removeCustomFood, saveCustomFood, searchFoods } from '../../common/storage';
import { addFoodRecord } from '../../common/records';
import { showToast, uid } from '../../common/utils';

export default {
  data() {
    return {
      FOOD_CATEGORIES,
      activeCategory: 'all',
      keyword: '',
      foods: [],
      selectedFood: null,
      showDetail: false,
      showForm: false,
      servingGrams: 100,
      form: {
        id: '',
        name: '',
        aliases: '',
        barcode: '',
        category: 'staple',
        calorie: '',
        protein: '',
        fat: '',
        carbs: ''
      }
    };
  },
  computed: {
    filteredFoods() {
      let list = searchFoods(this.keyword);
      if (this.activeCategory !== 'all') {
        list = list.filter(item => item.category === this.activeCategory);
      }
      return list.map(item => ({ ...item, isCustom: !!item.isCustom }));
    },
    categoryNames() {
      return FOOD_CATEGORIES.map(item => item.name);
    },
    categoryIndex() {
      const index = FOOD_CATEGORIES.findIndex(item => item.key === this.form.category);
      return Math.max(index, 0);
    },
    servingCalorie() {
      if (!this.selectedFood) return 0;
      return Math.round((this.selectedFood.calorie || 0) * this.servingGrams / 100);
    }
  },
  onLoad() {
    this.loadFoods();
  },
  methods: {
    loadFoods() {
      this.foods = this.filteredFoods;
    },
    changeCategory(key) {
      this.activeCategory = key;
      this.loadFoods();
    },
    clearSearch() {
      this.keyword = '';
      this.loadFoods();
    },
    openDetail(food) {
      this.selectedFood = food;
      this.servingGrams = 100;
      this.showDetail = true;
    },
    openAdd() {
      this.form = {
        id: '',
        name: '',
        aliases: '',
        barcode: '',
        category: 'staple',
        calorie: '',
        protein: '',
        fat: '',
        carbs: ''
      };
      this.showForm = true;
    },
    openEdit(food) {
      this.form = {
        id: food.id,
        name: food.name,
        aliases: (food.aliases || []).join('，'),
        barcode: food.barcode || '',
        category: food.category,
        calorie: String(food.calorie || ''),
        protein: String(food.protein || ''),
        fat: String(food.fat || ''),
        carbs: String(food.carbs || '')
      };
      this.showDetail = false;
      this.showForm = true;
    },
    onCategoryChange(e) {
      const index = Number(e.detail.value);
      this.form.category = FOOD_CATEGORIES[index].key;
    },
    saveFood() {
      const name = (this.form.name || '').trim();
      const calorie = Number(this.form.calorie);
      if (!name) {
        showToast('请输入食物名称');
        return;
      }
      if (!calorie || calorie <= 0) {
        showToast('请输入有效热量');
        return;
      }
      const aliases = (this.form.aliases || '')
        .split(/[,，、]/)
        .map(item => item.trim())
        .filter(Boolean);
      saveCustomFood({
        id: this.form.id || uid('food'),
        name,
        aliases,
        barcode: (this.form.barcode || '').trim(),
        category: this.form.category,
        calorie: Math.round(calorie),
        protein: Number(this.form.protein) || 0,
        fat: Number(this.form.fat) || 0,
        carbs: Number(this.form.carbs) || 0,
        fiber: 0
      });
      this.showForm = false;
      this.loadFoods();
      showToast('已保存到知识库', 'success');
    },
    deleteFood() {
      uni.showModal({
        title: '删除食物',
        content: `确定要从知识库删除「${this.selectedFood.name}」吗？`,
        success: (res) => {
          if (res.confirm) {
            removeCustomFood(this.selectedFood.id);
            this.showDetail = false;
            this.loadFoods();
            showToast('已删除');
          }
        }
      });
    },
    changeGrams(step) {
      this.servingGrams = Math.min(Math.max(this.servingGrams + step, 10), 1000);
    },
    addRecordFromFood() {
      if (!this.selectedFood) return;
      const name = this.selectedFood.name;
      const calorie = this.servingCalorie;
      addFoodRecord({
        name,
        calorie,
        grams: this.servingGrams,
        recognizeTime: new Date(),
        userId: getUserId(),
        source: 'knowledge-base'
      }).then(() => {
        showToast(`已记录 ${name} ${calorie}千卡`, 'success');
        this.showDetail = false;
      });
    },
    getCategoryName(key) {
      return getFoodCategoryName(key);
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
.toolbar {
  display: flex;
  gap: 15rpx;
  align-items: center;
  margin-bottom: 20rpx;
}
.search-bar {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 18rpx 22rpx;
}
.search-input {
  flex: 1;
  font-size: 26rpx;
}
.search-clear {
  padding: 8rpx;
}
.add-food-btn {
  display: flex;
  align-items: center;
  gap: 6rpx;
  padding: 18rpx 20rpx;
  background: #667eea;
  color: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
}
.category-scroll {
  white-space: nowrap;
  margin-bottom: 20rpx;
}
.category-row {
  display: inline-flex;
  gap: 12rpx;
  padding-bottom: 8rpx;
}
.category-chip {
  padding: 12rpx 24rpx;
  background: #fff;
  border-radius: 24rpx;
  font-size: 24rpx;
  color: #666;
}
.category-chip.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}
.summary-line {
  display: flex;
  justify-content: space-between;
  font-size: 22rpx;
  color: #999;
  margin-bottom: 20rpx;
}
.source-tip {
  color: #4CAF50;
}
.food-empty {
  background: #fff;
  border-radius: 16rpx;
  padding: 60rpx 30rpx;
  text-align: center;
  color: #999;
  font-size: 26rpx;
}
.food-list {
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.food-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 25rpx;
}
.food-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 14rpx;
  background: #f0f1ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 38rpx;
}
.food-info {
  flex: 1;
  min-width: 0;
}
.food-name-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.food-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}
.food-source {
  font-size: 20rpx;
  color: #667eea;
  background: #667eea15;
  border-radius: 12rpx;
  padding: 4rpx 10rpx;
}
.food-aliases {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.food-calorie {
  text-align: right;
}
.food-cal-value {
  display: block;
  font-size: 34rpx;
  font-weight: 700;
  color: #667eea;
}
.food-cal-unit {
  font-size: 20rpx;
  color: #999;
}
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
}
.modal-content {
  width: 90%;
  max-width: 640rpx;
  background: #fff;
  border-radius: 24rpx;
  overflow: hidden;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.detail-title {
  display: flex;
  align-items: center;
  gap: 18rpx;
}
.detail-emoji {
  font-size: 52rpx;
}
.detail-name {
  display: block;
  font-size: 34rpx;
  font-weight: 600;
  color: #333;
}
.detail-category {
  font-size: 22rpx;
  color: #999;
  margin-top: 6rpx;
}
.modal-close {
  padding: 10rpx;
}
.detail-body {
  padding: 30rpx;
}
.nutrient-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12rpx;
  margin-bottom: 30rpx;
}
.nutrient-item {
  background: #f5f7fa;
  border-radius: 12rpx;
  padding: 20rpx 10rpx;
  text-align: center;
}
.nutrient-value {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}
.nutrient-label {
  font-size: 20rpx;
  color: #999;
  margin-top: 6rpx;
}
.serving-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 25rpx;
}
.serving-label {
  font-size: 26rpx;
  color: #666;
}
.serving-control {
  display: flex;
  align-items: center;
  gap: 15rpx;
}
.serving-step {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #f0f1ff;
  color: #667eea;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.serving-value {
  min-width: 100rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 600;
}
.serving-unit {
  font-size: 22rpx;
  color: #999;
  margin-left: 4rpx;
}
.serving-calorie {
  font-size: 26rpx;
  color: #4CAF50;
  font-weight: 600;
}
.aliases-box {
  margin-bottom: 10rpx;
}
.aliases-label {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-bottom: 12rpx;
}
.alias-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}
.alias-tag {
  padding: 8rpx 16rpx;
  background: #f5f7fa;
  border-radius: 16rpx;
  font-size: 22rpx;
  color: #666;
}
.detail-actions {
  display: flex;
  gap: 15rpx;
  padding: 0 30rpx 30rpx;
}
.action-btn {
  flex: 1;
  border-radius: 12rpx;
  padding: 22rpx;
  font-size: 28rpx;
  text-align: center;
}
.action-btn.primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}
.action-btn.ghost {
  background: #f5f7fa;
  color: #666;
}
.action-btn.danger {
  background: #FFF0F0;
  color: #F44336;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}
.modal-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}
.modal-body {
  padding: 30rpx;
}
.form-item {
  margin-bottom: 22rpx;
}
.form-label {
  display: block;
  font-size: 24rpx;
  color: #666;
  margin-bottom: 10rpx;
}
.form-input {
  border: 1rpx solid #e0e0e0;
  border-radius: 10rpx;
  padding: 20rpx;
  font-size: 28rpx;
}
.picker-value {
  display: flex;
  align-items: center;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15rpx;
}
.save-btn {
  width: calc(100% - 60rpx);
  margin: 0 30rpx 30rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border-radius: 12rpx;
  padding: 24rpx;
  font-size: 30rpx;
}
.nutrient-tip {
  font-size: 20rpx;
  color: #9aa1b1;
  text-align: center;
  margin: -6rpx 0 18rpx;
}
</style>
