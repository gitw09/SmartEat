'use strict';

const GOAL_CONFIG = {
  cut: {
    label: '减脂计划',
    color: '#4CAF50',
    macros: {
      protein: 35,
      carbs: 35,
      fat: 30
    }
  },
  bulk: {
    label: '增肌计划',
    color: '#FF7043',
    macros: {
      protein: 30,
      carbs: 45,
      fat: 25
    }
  },
  maintain: {
    label: '维持计划',
    color: '#667eea',
    macros: {
      protein: 25,
      carbs: 45,
      fat: 30
    }
  }
};

function toNumber(value, fallback = 0) {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number : fallback;
}

function calcBmr(profile) {
  const weight = toNumber(profile.weight);
  const height = toNumber(profile.height);
  const age = toNumber(profile.age);
  const gender = profile.gender;

  if (!weight || !height || !age || !gender) return 0;

  if (gender === 'male') {
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  }

  return (10 * weight) + (6.25 * height) - (5 * age) - 161;
}

function calcTdee(profile, activityFactor) {
  const bmr = calcBmr(profile);
  if (!bmr) return 0;
  return Math.round(bmr * activityFactor);
}

function calculateCalorieTarget(goalType, tdee) {
  if (goalType === 'cut') {
    const min = Math.max(tdee - 500, 1200);
    const max = Math.max(tdee - 300, 1200);
    return {
      dailyCalories: Math.max(tdee - 400, 1200),
      calorieRange: { min, max }
    };
  }

  if (goalType === 'bulk') {
    return {
      dailyCalories: Math.round(tdee * 1.125),
      calorieRange: {
        min: Math.round(tdee * 1.1),
        max: Math.round(tdee * 1.15)
      }
    };
  }

  return {
    dailyCalories: tdee,
    calorieRange: {
      min: tdee,
      max: tdee
    }
  };
}

function calculateMacros(dailyCalories, goalType) {
  const config = GOAL_CONFIG[goalType] || GOAL_CONFIG.maintain;
  const ratio = config.macros;

  return {
    proteinGrams: Math.round(dailyCalories * ratio.protein / 100 / 4),
    carbsGrams: Math.round(dailyCalories * ratio.carbs / 100 / 4),
    fatGrams: Math.round(dailyCalories * ratio.fat / 100 / 9),
    ratios: {
      protein: ratio.protein,
      carbs: ratio.carbs,
      fat: ratio.fat
    }
  };
}

async function resolveProfile(event) {
  const profile = event.profile || {};
  const requiredFields = ['gender', 'age', 'height', 'weight'];
  const hasCompleteProfile = requiredFields.every((field) => {
    return toNumber(profile[field]) > 0 || profile[field];
  });

  if (hasCompleteProfile) return profile;

  const userId = event.userId || profile.userId;
  if (!userId) return null;

  try {
    const db = uniCloud.database();
    const res = await db.collection('users')
      .where({ userId })
      .limit(1)
      .get();
    const list = (res && res.result && res.result.data) || [];
    return list.length ? list[0] : null;
  } catch (err) {
    console.error('查询用户资料失败：', err);
    return null;
  }
}

exports.main = async (event) => {
  const eventData = event || {};
  const goalType = ['cut', 'bulk', 'maintain'].includes(eventData.goalType)
    ? eventData.goalType
    : 'maintain';
  const activityFactor = toNumber(eventData.activityFactor, 1.375) || 1.375;
  const profile = await resolveProfile(eventData);

  if (!profile) {
    return {
      code: -1,
      msg: '缺少用户身体数据，请先完善性别、年龄、身高和体重',
      data: null
    };
  }

  const tdee = calcTdee(profile, activityFactor);
  if (!tdee) {
    return {
      code: -1,
      msg: '无法计算 TDEE，请检查用户身体数据',
      data: null
    };
  }

  const calorieTarget = calculateCalorieTarget(goalType, tdee);
  const config = GOAL_CONFIG[goalType];

  return {
    code: 0,
    msg: '计划生成成功',
    data: {
      goalType,
      label: config.label,
      color: config.color,
      tdee,
      dailyCalories: calorieTarget.dailyCalories,
      calorieRange: calorieTarget.calorieRange,
      macros: calculateMacros(calorieTarget.dailyCalories, goalType)
    }
  };
};
