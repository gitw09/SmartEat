import { STORAGE_KEYS } from './constants';
import { getCache, getUserId, setCache, setStorage } from './storage';
import { buildRecord, safeNumber, startOfDayISO } from './utils';

function sumWater(records) {
  return (records || []).reduce((sum, item) => sum + (item.amount || 0), 0);
}

export function getTodayWaterFromStorage() {
  return safeNumber(uni.getStorageSync(STORAGE_KEYS.TODAY_WATER), 0);
}

export async function addWaterRecord(amount) {
  const waterAmount = safeNumber(amount);
  if (waterAmount <= 0) {
    throw new Error('饮水量必须大于 0');
  }

  const userId = getUserId();
  const record = buildRecord({
    amount: Math.round(waterAmount),
    recordTime: new Date()
  }, userId);

  const db = uniCloud.database();
  const res = await db.collection('water_records').add(record);
  return {
    ...record,
    _id: res && res.id ? res.id : record.id
  };
}

export async function loadTodayWater() {
  try {
    const db = uniCloud.database();
    const res = await db.collection('water_records')
      .where({
        recordTime: db.command.gte(startOfDayISO()),
        userId: getUserId()
      })
      .orderBy('recordTime', 'desc')
      .get();
    const records = res.result.data || [];
    const total = sumWater(records);
    setStorage(STORAGE_KEYS.TODAY_WATER, total);
    setCache(STORAGE_KEYS.WATER_CACHE, records);
    return {
      records,
      total
    };
  } catch (err) {
    console.warn('饮水记录加载失败，使用缓存：', err);
    const cached = getCache(STORAGE_KEYS.WATER_CACHE) || [];
    const total = sumWater(cached);
    setStorage(STORAGE_KEYS.TODAY_WATER, total);
    return {
      records: cached,
      total
    };
  }
}

export async function removeWaterRecord(record) {
  if (!record || !record._id) return;
  const db = uniCloud.database();
  await db.collection('water_records')
    .where({ _id: record._id, userId: getUserId() })
    .remove();
  return loadTodayWater();
}
