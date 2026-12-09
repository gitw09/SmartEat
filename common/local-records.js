import { STORAGE_KEYS } from './constants';
import { getJson, getUserId, setJson } from './storage';
import { buildRecord, startOfDayISO } from './utils';

export function getLocalFoodRecords() {
  return getJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, []);
}

export function addLocalFoodRecord(record) {
  const records = getLocalFoodRecords();
  // 兜底取当前设备用户：任何录入入口漏传 userId 也不会写成 'local'
  const userId = record.userId || getUserId();
  const next = [buildRecord({ ...record, userId }, userId), ...records];
  setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, next);
  return next[0];
}

export function removeLocalFoodRecord(id) {
  const records = getLocalFoodRecords().filter(item => item.id !== id && item._id !== id);
  setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, records);
  return records;
}

export function getTodayLocalRecords() {
  const start = startOfDayISO();
  return getLocalFoodRecords().filter(item => new Date(item.recognizeTime || item.createdAt) >= new Date(start));
}

export function getTodayLocalCalorie() {
  return getTodayLocalRecords().reduce((sum, item) => sum + (item.calorie || 0), 0);
}
