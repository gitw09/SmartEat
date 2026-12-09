'use strict';

const FOOD_DB = [
  {
    name: '鸡蛋',
    aliases: ['水煮蛋', '煮鸡蛋', '荷包蛋', '煎蛋', '鸡子'],
    caloriesPerUnit: 70,
    defaultUnit: '个',
    caloriesPer100g: 144,
    weightPerUnit: 50
  },
  {
    name: '米饭',
    aliases: ['白米饭', '大米饭', '饭'],
    caloriesPerUnit: 200,
    defaultUnit: '碗',
    caloriesPer100g: 116,
    weightPerUnit: 150
  },
  {
    name: '馒头',
    aliases: ['白馒头'],
    caloriesPerUnit: 223,
    defaultUnit: '个',
    caloriesPer100g: 223,
    weightPerUnit: 100
  },
  {
    name: '包子',
    aliases: ['肉包', '菜包'],
    caloriesPerUnit: 227,
    defaultUnit: '个',
    caloriesPer100g: 227,
    weightPerUnit: 100
  },
  {
    name: '面条',
    aliases: ['白面条', '面'],
    caloriesPerUnit: 280,
    defaultUnit: '碗',
    caloriesPer100g: 284,
    weightPerUnit: 100
  },
  {
    name: '粥',
    aliases: ['白粥', '米粥', '稀饭'],
    caloriesPerUnit: 150,
    defaultUnit: '碗',
    caloriesPer100g: 46,
    weightPerUnit: 300
  },
  {
    name: '面包',
    aliases: ['吐司', '全麦面包', '白面包'],
    caloriesPerUnit: 80,
    defaultUnit: '片',
    caloriesPer100g: 280,
    weightPerUnit: 30
  },
  {
    name: '苹果',
    aliases: [],
    caloriesPerUnit: 80,
    defaultUnit: '个',
    caloriesPer100g: 52,
    weightPerUnit: 150
  },
  {
    name: '香蕉',
    aliases: [],
    caloriesPerUnit: 105,
    defaultUnit: '根',
    caloriesPer100g: 93,
    weightPerUnit: 120
  },
  {
    name: '牛奶',
    aliases: ['纯牛奶'],
    caloriesPerUnit: 130,
    defaultUnit: '杯',
    caloriesPer100g: 54,
    weightPerUnit: 250
  },
  {
    name: '酸奶',
    aliases: [],
    caloriesPerUnit: 120,
    defaultUnit: '杯',
    caloriesPer100g: 72,
    weightPerUnit: 150
  },
  {
    name: '豆浆',
    aliases: [],
    caloriesPerUnit: 150,
    defaultUnit: '杯',
    caloriesPer100g: 33,
    weightPerUnit: 300
  },
  {
    name: '鸡胸肉',
    aliases: ['鸡胸'],
    caloriesPerUnit: 200,
    defaultUnit: '份',
    caloriesPer100g: 133,
    weightPerUnit: 150
  },
  {
    name: '牛肉',
    aliases: [],
    caloriesPerUnit: 250,
    defaultUnit: '份',
    caloriesPer100g: 125,
    weightPerUnit: 200
  },
  {
    name: '猪肉',
    aliases: [],
    caloriesPerUnit: 300,
    defaultUnit: '份',
    caloriesPer100g: 143,
    weightPerUnit: 200
  },
  {
    name: '鱼',
    aliases: ['鱼肉'],
    caloriesPerUnit: 200,
    defaultUnit: '份',
    caloriesPer100g: 110,
    weightPerUnit: 180
  },
  {
    name: '虾',
    aliases: ['虾仁'],
    caloriesPerUnit: 100,
    defaultUnit: '份',
    caloriesPer100g: 93,
    weightPerUnit: 100
  },
  {
    name: '豆腐',
    aliases: [],
    caloriesPerUnit: 100,
    defaultUnit: '份',
    caloriesPer100g: 76,
    weightPerUnit: 150
  },
  {
    name: '西兰花',
    aliases: ['西蓝花'],
    caloriesPerUnit: 50,
    defaultUnit: '份',
    caloriesPer100g: 34,
    weightPerUnit: 150
  },
  {
    name: '白菜',
    aliases: ['大白菜'],
    caloriesPerUnit: 30,
    defaultUnit: '份',
    caloriesPer100g: 17,
    weightPerUnit: 200
  },
  {
    name: '番茄',
    aliases: ['西红柿'],
    caloriesPerUnit: 20,
    defaultUnit: '个',
    caloriesPer100g: 19,
    weightPerUnit: 100
  },
  {
    name: '土豆',
    aliases: ['马铃薯'],
    caloriesPerUnit: 100,
    defaultUnit: '个',
    caloriesPer100g: 76,
    weightPerUnit: 130
  },
  {
    name: '红薯',
    aliases: ['地瓜'],
    caloriesPerUnit: 130,
    defaultUnit: '个',
    caloriesPer100g: 99,
    weightPerUnit: 130
  },
  {
    name: '玉米',
    aliases: ['甜玉米'],
    caloriesPerUnit: 140,
    defaultUnit: '根',
    caloriesPer100g: 112,
    weightPerUnit: 150
  },
  {
    name: '可乐',
    aliases: [],
    caloriesPerUnit: 150,
    defaultUnit: '瓶',
    caloriesPer100g: 42,
    weightPerUnit: 330
  },
  {
    name: '奶茶',
    aliases: [],
    caloriesPerUnit: 300,
    defaultUnit: '杯',
    caloriesPer100g: 68,
    weightPerUnit: 450
  },
  {
    name: '咖啡',
    aliases: ['黑咖啡'],
    caloriesPerUnit: 5,
    defaultUnit: '杯',
    caloriesPer100g: 1,
    weightPerUnit: 250
  },
  {
    name: '橙子',
    aliases: [],
    caloriesPerUnit: 60,
    defaultUnit: '个',
    caloriesPer100g: 47,
    weightPerUnit: 130
  },
  {
    name: '葡萄',
    aliases: [],
    caloriesPerUnit: 100,
    defaultUnit: '份',
    caloriesPer100g: 67,
    weightPerUnit: 150
  }
];

const STOP_WORDS = [
  '刚刚',
  '刚才',
  '今天',
  '早上',
  '中午',
  '晚上',
  '早餐',
  '午餐',
  '晚餐',
  '我',
  '吃了',
  '吃',
  '和',
  '还有',
  '以及',
  '跟',
  '与',
  '再',
  '加',
  '的',
  '了',
  '一点',
  '一些',
  '一个',
  '个',
  '只',
  '碗',
  '杯',
  '份',
  '盘'
];

module.exports = {
  FOOD_DB,
  STOP_WORDS
};
