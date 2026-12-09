// 全局常量，避免页面内魔法数字
export const STORAGE_KEYS = {
  USER_PROFILE: 'userProfile',
  DAILY_GOAL: 'dailyGoal',
  WEIGHT_PLAN: 'weightPlan',
  TODAY_PLAN: 'todayPlan',
  CHAT_HISTORY: 'chatHistory',
  USER_ID: 'userId',
  SESSION: 'session',
  PRIVACY_AGREED: 'privacyAgreed',
  TODAY_BURNED: 'todayBurned',
  TODAY_WATER: 'todayWater',
  FOOD_CACHE: 'foodRecordsCache',
  LOCAL_FOOD_RECORDS: 'localFoodRecords',
  CUSTOM_FOODS: 'customFoods',
  EXERCISE_CACHE: 'exerciseRecordsCache',
  WATER_CACHE: 'waterRecordsCache'
};

export const DEFAULT_DAILY_GOAL = 1800;
export const ACTIVITY_FACTOR = 1.375;
export const CALORIE_FLOOR = 1200;
export const MAX_IMAGE_BASE64_LENGTH = 2 * 1024 * 1024;
export const MAX_VOICE_BASE64_LENGTH = 4 * 1024 * 1024;
export const MAX_RECORD_LIMIT = 100;

export const MEAL_RATIOS = {
  breakfast: 0.3,
  lunch: 0.4,
  dinner: 0.3
};

export const MEAL_NAMES = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐'
};

export const DEFAULT_USER_PROFILE = {
  nickname: '',
  gender: '',
  age: '',
  height: '',
  weight: '',
  goalWeight: '',
  goal: '',
  goalType: 'maintain'
};

export const MET_TABLE = [
  { key: 'running', emoji: '🏃', name: '跑步', desc: '中等强度跑步', met: 9.8 },
  { key: 'fast_running', emoji: '🏃‍♀️', name: '快跑', desc: '高强度跑步', met: 11.5 },
  { key: 'swimming', emoji: '🏊', name: '游泳', desc: '自由泳或蛙泳', met: 8.0 },
  { key: 'cycling', emoji: '🚴', name: '骑行', desc: '中等强度骑行', met: 7.5 },
  { key: 'jump_rope', emoji: '🪢', name: '跳绳', desc: '中高强度跳绳', met: 11.0 },
  { key: 'strength', emoji: '🏋️', name: '力量训练', desc: '器械或自重训练', met: 6.0 },
  { key: 'basketball', emoji: '🏀', name: '篮球', desc: '对抗或投篮', met: 6.5 },
  { key: 'football', emoji: '⚽', name: '足球', desc: '训练或比赛', met: 7.0 },
  { key: 'badminton', emoji: '🏸', name: '羽毛球', desc: '中等强度', met: 5.5 },
  { key: 'dance', emoji: '💃', name: '跳舞', desc: '有氧舞蹈', met: 5.0 },
  { key: 'walking', emoji: '🚶', name: '快走', desc: '每小时约 5-6 公里', met: 4.3 },
  { key: 'yoga', emoji: '🧘', name: '瑜伽', desc: '舒缓拉伸训练', met: 3.0 }
];

export const EXERCISES = MET_TABLE;

export const QUICK_EXERCISES = [
  MET_TABLE.find((item) => item.key === 'running'),
  MET_TABLE.find((item) => item.key === 'cycling'),
  MET_TABLE.find((item) => item.key === 'swimming'),
  MET_TABLE.find((item) => item.key === 'strength')
].filter(Boolean);

export const AI_RECIPES = [
  { emoji: '🍳', name: '鸡蛋蔬菜卷', calorie: 280, label: 'breakfast' },
  { emoji: '🥣', name: '燕麦粥', calorie: 250, label: 'breakfast' },
  { emoji: '🥗', name: '鸡胸肉沙拉', calorie: 180, label: 'breakfast' },
  { emoji: '🍞', name: '全麦三明治', calorie: 320, label: 'breakfast' },
  { emoji: '🥚', name: '水煮蛋套餐', calorie: 200, label: 'breakfast' },
  { emoji: '🥞', name: '蛋白质煎饼', calorie: 350, label: 'breakfast' },
  { emoji: '🍳', name: '番茄炒蛋', calorie: 260, label: 'breakfast' },
  { emoji: '🍚', name: '杂粮饭套餐', calorie: 450, label: 'lunch' },
  { emoji: '🐟', name: '清蒸鱼套餐', calorie: 400, label: 'lunch' },
  { emoji: '🍜', name: '荞麦面', calorie: 420, label: 'lunch' },
  { emoji: '🥩', name: '牛肉蔬菜碗', calorie: 480, label: 'lunch' },
  { emoji: '🍲', name: '番茄牛腩面', calorie: 520, label: 'lunch' },
  { emoji: '🥦', name: '蔬菜豆腐煲', calorie: 280, label: 'dinner' },
  { emoji: '🍲', name: '冬瓜排骨汤', calorie: 320, label: 'dinner' },
  { emoji: '🥑', name: '牛油果虾仁沙拉', calorie: 300, label: 'dinner' },
  { emoji: '🌮', name: '蔬菜鸡肉卷', calorie: 350, label: 'dinner' },
  { emoji: '🥚', name: '蒸蛋羹', calorie: 220, label: 'dinner' },
  { emoji: '🍃', name: '蒜蓉西兰花', calorie: 180, label: 'dinner' },
  { emoji: '🍲', name: '紫菜蛋花汤', calorie: 90, label: 'dinner' },
  { emoji: '🍚', name: '糙米饭', calorie: 150, label: 'dinner' }
];
