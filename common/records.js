import { STORAGE_KEYS } from './constants';
import { getCache, getUserId, getUserProfile, getWeightPlan, setCache, setJson } from './storage';
import {
  addLocalFoodRecord,
  getLocalFoodRecords,
  getTodayLocalRecords,
  removeLocalFoodRecord
} from './local-records';
import { startOfDayISO } from './utils';

function mergeRecords(localList, cloudList) {
  const mergedMap = {};
  [...localList, ...(cloudList || [])].forEach(item => {
    const key = item.id || item._id;
    if (key && !mergedMap[key]) mergedMap[key] = item;
  });
  return Object.values(mergedMap).sort((a, b) =>
    new Date(b.recognizeTime || b.createdAt) - new Date(a.recognizeTime || a.createdAt)
  );
}

function markSynced(id, cloudId) {
  const records = getLocalFoodRecords().map(item => {
    if (item.id !== id) return item;
    return {
      ...item,
      synced: true,
      _id: cloudId || item._id,
      localOnly: false
    };
  });
  setCache('foodRecordsCache', records);
  setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, records);
}

export async function addFoodRecord(record) {
  const userId = getUserId();
  const localRecord = addLocalFoodRecord({
    ...record,
    userId,
    synced: false,
    localOnly: true
  });
  uni.$emit('local-records-updated');

  try {
    const db = uniCloud.database();
    const res = await db.collection('food_records').add({ ...localRecord, localOnly: false });
    const cloudId = res?.result?.id || res?.id;
    markSynced(localRecord.id, cloudId);
    return { ...localRecord, synced: true, _id: cloudId };
  } catch (err) {
    console.warn('云端同步失败，已保留本地记录：', err);
    return localRecord;
  }
}

export async function loadFoodRecords() {
  const localRecords = getTodayLocalRecords();
  const allLocal = getLocalFoodRecords();
  let merged = localRecords;
  try {
    const db = uniCloud.database();
    const res = await db.collection('food_records')
      .where({
        recognizeTime: db.command.gte(startOfDayISO()),
        userId: getUserId()
      })
      .orderBy('recognizeTime', 'desc')
      .get();
    merged = mergeRecords(localRecords, res.result.data);
    setCache('foodRecordsCache', merged);
    const todayIds = new Set(localRecords.map(item => item.id || item._id));
    const rest = allLocal.filter(item => !todayIds.has(item.id || item._id));
    setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, [...merged, ...rest]);
  } catch (err) {
    console.warn('云端记录加载失败，使用本地记录：', err);
    const cached = getCache('foodRecordsCache');
    if (cached) {
      merged = mergeRecords(localRecords, cached);
      const todayIds = new Set(localRecords.map(item => item.id || item._id));
      const rest = allLocal.filter(item => !todayIds.has(item.id || item._id));
      setJson(STORAGE_KEYS.LOCAL_FOOD_RECORDS, [...merged, ...rest]);
    }
  }
  return merged;
}

export async function removeFoodRecord(record) {
  removeLocalFoodRecord(record.id || record._id);
  try {
    if (record._id) {
      const db = uniCloud.database();
      await db.collection('food_records').where({ _id: record._id, userId: getUserId() }).remove();
    }
  } catch (err) {
    console.warn('云端删除失败，已从本地删除：', err);
  }
  uni.$emit('local-records-updated');
}

export function getRecentFoods(limit = 8) {
  const seen = {};
  const result = [];
  getLocalFoodRecords().forEach(item => {
    if (seen[item.name] || result.length >= limit) return;
    seen[item.name] = true;
    result.push({
      name: item.name,
      calorie: item.calorie || 0,
      lastTime: item.recognizeTime || item.createdAt
    });
  });
  return result;
}

export function getWeekFoodRecords() {
  const now = new Date();
  const day = now.getDay() || 7;
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1);
  return getLocalFoodRecords().filter(item =>
    new Date(item.recognizeTime || item.createdAt) >= weekStart
  );
}

export function getWeekStats() {
  const records = getWeekFoodRecords();
  const activeDays = new Set(records.map(item => {
    const date = new Date(item.recognizeTime || item.createdAt);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }));
  return {
    totalCalorie: records.reduce((sum, item) => sum + (item.calorie || 0), 0),
    activeDays: activeDays.size,
    count: records.length
  };
}

export function getExportData() {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    version: 2,
    profile: getUserProfile(),
    plan: getWeightPlan(),
    records: getLocalFoodRecords(),
    water: getCache(STORAGE_KEYS.WATER_CACHE) || [],
    exercise: getCache(STORAGE_KEYS.EXERCISE_CACHE) || []
  }, null, 2);
}
