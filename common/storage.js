import { DEFAULT_DAILY_GOAL, DEFAULT_USER_PROFILE, STORAGE_KEYS } from './constants';
import { normalizeProfile, safeNumber } from './utils';
import { BUILTIN_FOODS, FOOD_CATEGORIES } from './food-db';

export function getJson(key, fallback = null) {
  const value = uni.getStorageSync(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (e) {
    return value;
  }
}

export function setJson(key, value) {
  uni.setStorageSync(key, JSON.stringify(value));
}

export function removeStorage(key) {
  uni.removeStorageSync(key);
}

export function getStorage(key, fallback = '') {
  const value = uni.getStorageSync(key);
  if (value === '' || value === undefined || value === null) return fallback;
  return value;
}

export function setStorage(key, value) {
  uni.setStorageSync(key, value);
}

export function getUserId() {
  let userId = uni.getStorageSync(STORAGE_KEYS.USER_ID);
  if (!userId) {
    userId = `smarteat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    uni.setStorageSync(STORAGE_KEYS.USER_ID, userId);
  }
  return userId;
}

export function getUserProfile() {
  return normalizeProfile(getJson(STORAGE_KEYS.USER_PROFILE, DEFAULT_USER_PROFILE));
}

export function saveUserProfile(profile) {
  setJson(STORAGE_KEYS.USER_PROFILE, normalizeProfile(profile));
}

export function getDailyGoal() {
  return safeNumber(uni.getStorageSync(STORAGE_KEYS.DAILY_GOAL), DEFAULT_DAILY_GOAL);
}

export function setDailyGoal(value) {
  uni.setStorageSync(STORAGE_KEYS.DAILY_GOAL, safeNumber(value, DEFAULT_DAILY_GOAL));
}

export function getWeightPlan() {
  return getJson(STORAGE_KEYS.WEIGHT_PLAN, null);
}

export function setWeightPlan(plan) {
  setJson(STORAGE_KEYS.WEIGHT_PLAN, plan || {});
}

export function getTodayPlan() {
  return getJson(STORAGE_KEYS.TODAY_PLAN, []);
}

export function saveTodayPlan(plan) {
  setJson(STORAGE_KEYS.TODAY_PLAN, plan || []);
}

export function clearTodayPlan() {
  removeStorage(STORAGE_KEYS.TODAY_PLAN);
}

export function getChatHistory() {
  return getJson(STORAGE_KEYS.CHAT_HISTORY, []);
}

export function saveChatHistory(messages) {
  setJson(STORAGE_KEYS.CHAT_HISTORY, messages || []);
}

export function getCache(key) {
  const cache = getJson(key, null);
  if (!cache) return null;
  if (cache.expireAt && Date.now() > cache.expireAt) {
    removeStorage(key);
    return null;
  }
  return cache.data;
}

export function setCache(key, data, ttlMs = 5 * 60 * 1000) {
  setJson(key, {
    data,
    expireAt: Date.now() + ttlMs
  });
}

export function getCustomFoods() {
  return getJson(STORAGE_KEYS.CUSTOM_FOODS, []);
}

export function saveCustomFood(food) {
  const foods = getCustomFoods();
  const index = foods.findIndex(item => item.id === food.id);
  const next = index >= 0
    ? foods.map((item, i) => i === index ? { ...item, ...food } : item)
    : [{ ...food, isCustom: true }, ...foods];
  setJson(STORAGE_KEYS.CUSTOM_FOODS, next);
  invalidateFoodIndex();
  return next;
}

export function removeCustomFood(id) {
  const next = getCustomFoods().filter(item => item.id !== id);
  setJson(STORAGE_KEYS.CUSTOM_FOODS, next);
  invalidateFoodIndex();
  return next;
}

export function getAllFoods() {
  return [...BUILTIN_FOODS, ...getCustomFoods()];
}

// 700+ 条食物每次搜索都做 toLowerCase 开销不小，这里预建小写索引并做失效重算
let searchIndexCache = null;

function invalidateFoodIndex() {
  searchIndexCache = null;
}

function getSearchIndex() {
  if (!searchIndexCache) {
    searchIndexCache = getAllFoods().map(item => ({
      item,
      name: String(item.name || '').toLowerCase(),
      aliases: (item.aliases || []).map(alias => String(alias).toLowerCase())
    }));
  }
  return searchIndexCache;
}

export function searchFoods(keyword) {
  const key = (keyword || '').trim().toLowerCase();
  if (!key) return getAllFoods();
  return getSearchIndex()
    .filter(entry => entry.name.includes(key) || entry.aliases.some(alias => alias.includes(key)))
    .map(entry => entry.item);
}

export function findFoodByBarcode(code) {
  const key = String(code || '').trim();
  if (!key) return null;
  return getAllFoods().find(item => String(item.barcode || '').trim() === key) || null;
}

export function getCategoryName(key) {
  const category = FOOD_CATEGORIES.find(item => item.key === key);
  return category ? category.name : '自定义';
}
