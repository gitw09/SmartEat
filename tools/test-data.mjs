// 数据与公式的冒烟测试（无需依赖，直接 node tools/test-data.mjs 运行）
// 用法: node tools/test-data.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let passed = 0;
const failures = [];

function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failures.push(`${name}: ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// 把 ESM 源文件转成可在当前进程内执行的普通脚本
function loadModule(relPath, stubs = '') {
  const file = path.join(ROOT, relPath);
  const src = fs.readFileSync(file, 'utf8')
    .replace(/^import[\s\S]*?;\s*$/gm, '')
    .replace(/export\s+function/g, 'function')
    .replace(/export\s+const/g, 'const')
    .replace(/export\s+default/g, '');
  const body = `${stubs}\n${src}\n
    const out = {};
    if (typeof BUILTIN_FOODS !== 'undefined') out.BUILDIN = BUILTIN_FOODS;
    if (typeof FOOD_CATEGORIES !== 'undefined') out.CATS = FOOD_CATEGORIES;
    ['calcBMR','calcDailyCalorie','calcBMI','calcMealBudget','normalizeProfile','safeNumber','clamp']
      .forEach((name) => {
        try { out[name] = eval(name); } catch (e) { /* 该模块没有这个函数 */ }
      });
    return out;`;
  return new Function(body)();
}

/* ---------- 1. 食物库完整性 ---------- */
const food = loadModule('common/food-db-full.js');

check('食物库共 700 条', () => {
  assert(food.BUILDIN.length === 700, `实际 ${food.BUILDIN.length} 条`);
});

check('食物分类为 7 类', () => {
  assert(food.CATS.length === 7, `实际 ${food.CATS.length} 类`);
});

check('每条食物字段完整', () => {
  const bad = food.BUILDIN.filter(f =>
    !f.name || !Number.isFinite(f.calorie) || f.calorie < 0 || !f.category || !f.id
  );
  assert(bad.length === 0, `${bad.length} 条字段异常，例如 ${JSON.stringify(bad[0])}`);
});

check('零热量条目只应出现在饮品分类', () => {
  const zeros = food.BUILDIN.filter(f => f.calorie === 0);
  const bad = zeros.filter(f => f.category !== 'drink');
  assert(bad.length === 0, `${bad.length} 条非饮品零热量：${bad.map(f => f.name).join('、')}`);
});

check('食物 id 唯一', () => {
  const ids = new Set(food.BUILDIN.map(f => f.id));
  assert(ids.size === food.BUILDIN.length, `重复 ${food.BUILDIN.length - ids.size} 个`);
});

check('热量处于合理区间', () => {
  const bad = food.BUILDIN.filter(f => f.calorie > 900);
  assert(bad.length === 0, `${bad.length} 条热量异常，例如 ${bad[0] && bad[0].name} ${bad[0] && bad[0].calorie}`);
});

/* ---------- 2. 计算公式 ---------- */
const stubs = `
const ACTIVITY_FACTOR = 1.375;
const CALORIE_FLOOR = 1200;
const DEFAULT_DAILY_GOAL = 1800;
const MEAL_RATIOS = { breakfast: 0.3, lunch: 0.4, dinner: 0.3 };
`;
const util = loadModule('common/utils.js', stubs);

check('男性 BMR（70kg/175cm/25岁）', () => {
  const bmr = util.calcBMR({ gender: 'male', weight: 70, height: 175, age: 25 });
  assert(Math.round(bmr) === 1674, `实际 ${Math.round(bmr)}`);
});

check('女性 BMR（55kg/160cm/30岁）', () => {
  const bmr = util.calcBMR({ gender: 'female', weight: 55, height: 160, age: 30 });
  assert(Math.round(bmr) === 1239, `实际 ${Math.round(bmr)}`);
});

check('信息不全时 BMR 返回 0', () => {
  assert(util.calcBMR({ gender: '', weight: 0, height: 0, age: 0 }) === 0, '应为 0');
});

check('减脂目标不低于热量下限', () => {
  const target = util.calcDailyCalorie({ gender: 'female', weight: 45, height: 155, age: 60, goalType: 'cut' });
  assert(target >= 1200, `实际 ${target}`);
});

check('BMI 计算', () => {
  const bmi = util.calcBMI(175, 70);
  assert(Math.abs(bmi - 22.857) < 0.01, `实际 ${bmi.toFixed(3)}`);
});

check('三餐热量分配合计等于总量', () => {
  const budget = util.calcMealBudget(1800);
  const sum = budget.breakfast + budget.lunch + budget.dinner;
  assert(Math.abs(sum - 1800) <= 2, `实际 ${sum}`);
});

check('normalizeProfile 兜底 goalType', () => {
  const p = util.normalizeProfile({ goal: 'mild' });
  assert(p && typeof p === 'object', '应返回对象');
});

/* ---------- 3. 结果 ---------- */
console.log(`\n通过 ${passed} 项，失败 ${failures.length} 项`);
if (failures.length) {
  failures.forEach(f => console.error('  ✗ ' + f));
  process.exit(1);
}
console.log('全部通过 ✓');
