import { ACTIVITY_FACTOR, CALORIE_FLOOR, DEFAULT_DAILY_GOAL, MEAL_RATIOS } from './constants';

export function safeNumber(value, fallback = 0) {
  const num = parseFloat(value);
  return Number.isFinite(num) ? num : fallback;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatHM(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getMonth() + 1}月${date.getDate()}日 ${formatHM(date)}`;
}

export function formatDateCN(date = new Date()) {
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekDays[date.getDay()]}`;
}

export function startOfDayISO(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
}

export function calcBMI(heightCm, weightKg) {
  const height = safeNumber(heightCm);
  const weight = safeNumber(weightKg);
  if (!height || !weight) return null;
  const heightM = height / 100;
  return weight / (heightM * heightM);
}

export function calcBMR(profile) {
  const weight = safeNumber(profile.weight);
  const height = safeNumber(profile.height);
  const age = safeNumber(profile.age);
  if (!weight || !height || !age || !profile.gender) return 0;
  if (profile.gender === 'male') {
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  }
  return (10 * weight) + (6.25 * height) - (5 * age) - 161;
}

export function calcDailyCalorie(profile, activityFactor = ACTIVITY_FACTOR) {
  const bmr = calcBMR(profile);
  if (!bmr) return DEFAULT_DAILY_GOAL;
  let target = bmr * activityFactor;
  if (profile.goalType === 'cut') {
    target -= 400;
  } else if (profile.goalType === 'bulk') {
    target *= 1.125;
  } else if (!profile.goalType) {
    if (profile.goal === 'mild') target -= 300;
    if (profile.goal === 'aggressive') target -= 500;
  }
  return Math.max(Math.round(target), CALORIE_FLOOR);
}

export function calcMealBudget(dailyTarget) {
  return {
    breakfast: Math.round(dailyTarget * MEAL_RATIOS.breakfast),
    lunch: Math.round(dailyTarget * MEAL_RATIOS.lunch),
    dinner: Math.round(dailyTarget * MEAL_RATIOS.dinner)
  };
}

export function buildRecord(record, userId) {
  return {
    id: uid('record'),
    userId: userId || '',
    createdAt: new Date(),
    ...record
  };
}

export function normalizeProfile(profile) {
  const source = profile || {};
  return {
    nickname: source.nickname || '',
    gender: source.gender || '',
    age: source.age || '',
    height: source.height || '',
    weight: source.weight || '',
    goalWeight: source.goalWeight || '',
    goal: source.goal || '',
    goalType: source.goalType || (source.goal === 'mild' || source.goal === 'aggressive' ? 'cut' : 'maintain')
  };
}

export function randomItem(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export function showToast(title, icon = 'none') {
  if (!title) return;
  uni.showToast({ title, icon });
}

export function getErrorMessage(err, fallback = '操作失败，请稍后重试') {
  return err?.message || err?.msg || err?.errMsg || fallback;
}

export function groupByKey(list, key) {
  return (list || []).reduce((result, item) => {
    const value = item[key] || '其他';
    if (!result[value]) result[value] = [];
    result[value].push(item);
    return result;
  }, {});
}
