import { MAX_RECORD_LIMIT, STORAGE_KEYS } from './constants';
import { getCache, getUserId, setCache, setStorage } from './storage';
import { buildRecord, safeNumber, startOfDayISO } from './utils';

function sumCalories(records) {
  return (records || []).reduce((sum, item) => sum + (item.calorie || 0), 0);
}

export function calculateExerciseCalorie(met, weightKg, durationMinutes) {
  const metValue = safeNumber(met);
  const weight = safeNumber(weightKg, 65);
  const duration = safeNumber(durationMinutes);
  if (metValue <= 0 || weight <= 0 || duration <= 0) return 0;
  return Math.round(metValue * weight * duration / 60);
}

export async function addExerciseRecord({
  name,
  emoji,
  met,
  duration,
  weight,
  recordTime = new Date()
}) {
  const weightKg = safeNumber(weight, 65);
  const calorie = calculateExerciseCalorie(met, weightKg, duration);
  const data = buildRecord({
    name,
    emoji,
    met: safeNumber(met),
    weight: weightKg,
    duration: safeNumber(duration),
    durationHours: safeNumber(duration) / 60,
    calorie,
    recordTime
  }, getUserId());

  const db = uniCloud.database();
  await db.collection('exercise_records').add(data);
  await loadTodayExerciseRecords();
  return {
    ...data,
    calorie
  };
}

export async function loadTodayExerciseRecords() {
  try {
    const db = uniCloud.database();
    const res = await db.collection('exercise_records')
      .where({
        recordTime: db.command.gte(startOfDayISO()),
        userId: getUserId()
      })
      .orderBy('recordTime', 'desc')
      .limit(MAX_RECORD_LIMIT)
      .get();
    const records = res.result.data || [];
    const total = sumCalories(records);
    setStorage(STORAGE_KEYS.TODAY_BURNED, total);
    setCache(STORAGE_KEYS.EXERCISE_CACHE, records);
    return {
      records,
      total
    };
  } catch (err) {
    console.warn('运动记录加载失败，使用缓存：', err);
    const cached = getCache(STORAGE_KEYS.EXERCISE_CACHE) || [];
    const total = sumCalories(cached);
    setStorage(STORAGE_KEYS.TODAY_BURNED, total);
    return {
      records: cached,
      total
    };
  }
}

export async function loadWeekExerciseStats() {
  const now = new Date();
  const day = now.getDay() || 7;
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1);

  try {
    const db = uniCloud.database();
    const res = await db.collection('exercise_records')
      .where({
        recordTime: db.command.gte(weekStart.toISOString()),
        userId: getUserId()
      })
      .limit(MAX_RECORD_LIMIT)
      .get();
    const records = res.result.data || [];
    return {
      count: records.length,
      totalCalorie: sumCalories(records)
    };
  } catch (err) {
    console.error('加载运动周统计失败：', err);
    return {
      count: 0,
      totalCalorie: 0
    };
  }
}

export async function removeExerciseRecord(record) {
  if (!record || !record._id) return;
  const db = uniCloud.database();
  await db.collection('exercise_records')
    .where({ _id: record._id, userId: getUserId() })
    .remove();
  await loadTodayExerciseRecords();
}
