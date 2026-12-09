// 把 uni-app 页面（template + style）静态渲染成可在浏览器查看的 HTML 预览
// 用法: node preview/build.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'preview');
const PAGES_DIR = path.join(OUT, 'pages');

/* ---------------- 模板解析 ---------------- */
function parseAttrs(raw) {
  const attrs = {};
  let i = 0;
  while (i < raw.length) {
    while (i < raw.length && /\s/.test(raw[i])) i++;
    if (i >= raw.length) break;
    let name = '';
    while (i < raw.length && !/[\s=]/.test(raw[i])) name += raw[i++];
    while (i < raw.length && /\s/.test(raw[i])) i++;
    if (raw[i] === '=') {
      i++;
      while (i < raw.length && /\s/.test(raw[i])) i++;
      const q = raw[i];
      if (q === '"' || q === "'") {
        i++;
        let val = '';
        while (i < raw.length && raw[i] !== q) val += raw[i++];
        i++;
        attrs[name] = val;
      }
    } else if (name) {
      attrs[name] = '';
    }
  }
  return attrs;
}

function parseTemplate(src) {
  const root = { children: [] };
  const stack = [root];
  let i = 0;
  while (i < src.length) {
    if (src[i] === '<') {
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i);
        i = end < 0 ? src.length : end + 3;
        continue;
      }
      let j = i + 1, q = null;
      while (j < src.length) {
        const c = src[j];
        if (q) { if (c === q) q = null; }
        else if (c === '"' || c === "'") q = c;
        else if (c === '>') break;
        j++;
      }
      const raw = src.slice(i + 1, j);
      i = j + 1;
      if (raw.startsWith('/')) { if (stack.length > 1) stack.pop(); continue; }
      const selfClose = raw.trimEnd().endsWith('/');
      const body = selfClose ? raw.trimEnd().slice(0, -1) : raw;
      const m = /^([a-zA-Z0-9-]+)([\s\S]*)$/.exec(body);
      if (!m) continue;
      const node = { tag: m[1], attrs: parseAttrs(m[2]), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClose) stack.push(node);
    } else {
      let j = src.indexOf('<', i);
      if (j < 0) j = src.length;
      const t = src.slice(i, j);
      if (t.trim()) stack[stack.length - 1].children.push({ text: t });
      i = j;
    }
  }
  return root.children;
}

/* ---------------- 表达式求值 ---------------- */
const fnCache = new Map();
function evaluate(expr, scope) {
  try {
    let fn = fnCache.get(expr);
    if (!fn) {
      fn = new Function('scope', `with(scope){ return (${expr}); }`);
      fnCache.set(expr, fn);
    }
    return fn(scope);
  } catch (e) {
    return undefined;
  }
}
function truthy(expr, scope) { return !!evaluate(expr, scope); }

function interp(text, scope) {
  return text.replace(/\{\{([\s\S]+?)\}\}/g, (_, expr) => {
    const v = evaluate(expr.trim(), scope);
    return v === undefined || v === null ? '' : String(v);
  });
}

/* ---------------- 图标 ---------------- */
const ICONS = {
  right: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  clear: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  plusempty: 'M12 5v14M5 12h14',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  camera: 'M3 7h3l2-3h8l2 3h3v13H3zM12 16a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  scan: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M3 12h18',
  mic: 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 5v6h-6',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2',
  timer: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4M9 3h6',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
  lightbulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3 11v2h6v-2a6 6 0 003-11z',
  target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z',
  'trending-up': 'M3 17l6-6 4 4 8-8M21 7v5h-5',
  person: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
  magic: 'M5 19l8-8M15 5l4 4M9 3l1 3M3 9l3 1M18 14l1 3',
  'paperplane-filled': 'M3 11l18-7-7 18-2-7-9-4z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  compose: 'M4 20h4l10-10-4-4L4 16v4zM14 6l4 4'
};

function iconSvg(attrs) {
  const type = attrs.type || 'right';
  const size = Number(attrs.size || 18);
  const color = attrs.color || '#333';
  const d = ICONS[type] || ICONS.right;
  return `<svg class="uni-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;flex:none"><path d="${d}"/></svg>`;
}

/* ---------------- 渲染 ---------------- */
const TAG_MAP = {
  view: 'div', text: 'span', image: 'img', 'scroll-view': 'div', picker: 'div',
  switch: 'span', textarea: 'textarea', button: 'button', input: 'input', label: 'label'
};

function cssFromStyle(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => {
      const key = k.replace(/[A-Z]/g, (s) => '-' + s.toLowerCase());
      return `${key}:${v}`;
    }).join(';');
  }
  return String(value);
}

function renderNodes(nodes, scope) {
  let out = '';
  for (let k = 0; k < nodes.length; k++) {
    const n = nodes[k];
    if (n.text !== undefined) { out += interp(n.text, scope); continue; }
    if (n.attrs['v-if'] !== undefined) {
      const chain = [n];
      let m = k + 1;
      while (m < nodes.length && nodes[m].attrs &&
        (nodes[m].attrs['v-else-if'] !== undefined || nodes[m].attrs['v-else'] !== undefined)) {
        chain.push(nodes[m]); m++;
      }
      let chosen = null;
      for (const c of chain) {
        if (c.attrs['v-else'] !== undefined) { chosen = c; break; }
        const expr = c.attrs['v-if'] !== undefined ? c.attrs['v-if'] : c.attrs['v-else-if'];
        if (truthy(expr, scope)) { chosen = c; break; }
      }
      if (chosen) out += renderElement(chosen, scope);
      k = m - 1;
      continue;
    }
    if (n.attrs['v-else'] !== undefined || n.attrs['v-else-if'] !== undefined) continue;
    out += renderElement(n, scope);
  }
  return out;
}

function renderElement(node, scope) {
  const forExpr = node.attrs['v-for'];
  if (forExpr !== undefined) {
    const m = /^\s*\(?([\w$]+)\s*(?:,\s*([\w$]+)\s*)?\)?\s+in\s+([\s\S]+)$/.exec(forExpr);
    if (!m) return '';
    const alias = m[1];
    const indexAlias = m[2];
    const list = evaluate(m[3], scope);
    if (!Array.isArray(list)) return '';
    const clone = { ...node, attrs: { ...node.attrs } };
    delete clone.attrs['v-for'];
    return list.map((item, i) => {
      const s = Object.create(scope);
      s[alias] = item;
      if (indexAlias) s[indexAlias] = i;
      return renderElement(clone, s);
    }).join('');
  }

  const tag = node.tag;
  if (tag === 'uni-icons') return iconSvg(node.attrs);

  const htmlTag = TAG_MAP[tag] || 'div';
  let cls = node.attrs.class || '';
  if (node.attrs[':class'] !== undefined) {
    const v = evaluate(node.attrs[':class'], scope);
    if (typeof v === 'string') cls += ' ' + v;
    else if (v && typeof v === 'object') cls += ' ' + Object.keys(v).filter((k2) => v[k2]).join(' ');
  }

  let style = node.attrs.style || '';
  if (node.attrs[':style'] !== undefined) {
    const v = evaluate(node.attrs[':style'], scope);
    const css = cssFromStyle(v);
    if (css) style += (style && !style.endsWith(';') ? ';' : '') + css;
  }

  const extra = [];
  const PASS = ['placeholder', 'type', 'maxlength', 'rows', 'mode', 'disabled', 'src', 'alt', 'value'];
  for (const [k2, v2] of Object.entries(node.attrs)) {
    if (k2.startsWith('v-') || k2.startsWith('@') || k2.startsWith(':')) continue;
    if (['class', 'style', 'id'].includes(k2) || k2.startsWith('data-')) continue;
    if (PASS.includes(k2) && v2 !== '') extra.push(`${k2}="${v2}"`);
  }
  for (const [k2, v2] of Object.entries(node.attrs)) {
    if (k2.startsWith(':')) {
      const name = k2.slice(1);
      if (['class', 'style', 'key', 'disabled'].includes(name)) continue;
      const v = evaluate(v2, scope);
      if (v !== undefined && v !== null && v !== '' && typeof v !== 'object') extra.push(`${name}="${String(v)}"`);
    }
  }
  if (node.attrs[':disabled'] !== undefined && truthy(node.attrs[':disabled'], scope)) extra.push('disabled');
  if (node.attrs['v-model'] !== undefined) {
    const v = evaluate(node.attrs['v-model'], scope);
    if (v !== undefined && v !== null) extra.push(`value="${String(v)}"`);
  }

  const open = `<${htmlTag}${cls.trim() ? ` class="${cls.trim()}"` : ''}${style ? ` style="${style}"` : ''}${extra.length ? ' ' + extra.join(' ') : ''}>`;
  if (['input', 'img', 'br'].includes(htmlTag)) {
    const src = node.attrs.src || '';
    return htmlTag === 'img'
      ? `<img class="${cls.trim()}" style="${style}" src="${src || 'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22200%22%3E%3Crect width=%22300%22 height=%22200%22 fill=%22%23e8ecf5%22/%3E%3C/svg%3E'}">`
      : open;
  }
  return open + renderNodes(node.children || [], scope) + `</${htmlTag}>`;
}

/* ---------------- 页面配置（示例数据） ---------------- */
const fmt = (t) => (t ? new Date(t).toTimeString().slice(0, 5) : '');

const PAGES = {
  'pages/index/index': {
    title: '智食光',
    tab: true,
    scope: {
      formatTime: fmt,
      todayCalorie: 1260, dailyGoal: 1800, progress: 70, progressColor: '#4CAF50',
      progressTip: '今日还可摄入 540 千卡',
      todayBurned: 320, netCalorie: 940, todayWater: 1200,
      weekStats: { totalCalorie: 8420, activeDays: 5, count: 18 },
      planSummary: { label: '减脂计划', goalType: 'cut', dailyCalories: 1500, macros: { proteinGrams: 131, carbsGrams: 131, fatGrams: 50 } },
      quickFoods: [{ name: '燕麦粥', calorie: 250 }, { name: '鸡胸肉沙拉', calorie: 180 }],
      loading: false,
      foodRecords: [1, 2, 3],
      recordGroups: [
        { label: '下午', items: [{ name: '燕麦粥', calorie: 250, recognizeTime: '2026-12-09T05:20:00Z' }, { name: '苹果', calorie: 95, recognizeTime: '2026-12-09T04:05:00Z' }] },
        { label: '午餐', items: [{ name: '鸡胸肉沙拉', calorie: 180, recognizeTime: '2026-12-09T02:30:00Z' }, { name: '糙米饭', calorie: 150, recognizeTime: '2026-12-09T02:28:00Z' }] }
      ],
      showConfirmModal: false, isRecognizing: false, confirmData: { name: '', calorie: '', confidence: 0 }
    }
  },
  'pages/recipe/recipe': {
    title: '食谱推荐', tab: true,
    scope: {
      todayDate: '12月9日 周三', activeTab: 'breakfast', searchKeyword: '', isPersonalized: true,
      userStats: { bmi: 22.9, dailyTarget: 1500 },
      mealBudget: { breakfast: 450, lunch: 600, dinner: 450 },
      planTotalCalorie: 1500,
      preferences: { lowCarb: false, highProtein: true, quick: true, vegetarian: false },
      todayPlan: [
        { type: 'breakfast', name: '鸡蛋蔬菜卷', emoji: '🍳', calorie: 280 },
        { type: 'lunch', name: '鸡胸肉沙拉', emoji: '🥗', calorie: 420 },
        { type: 'dinner', name: '清蒸鱼套餐', emoji: '🐟', calorie: 400 }
      ],
      mealLabel: (t) => ({ breakfast: '早餐', lunch: '午餐', dinner: '晚餐' }[t] || t),
      filteredAndSortedRecipes: [
        { name: '鸡胸肉沙拉', emoji: '🥗', calorie: 180, time: '10分钟', desc: '高蛋白低脂，饱腹感强', highProtein: true, quick: true, vegetarian: false },
        { name: '清蒸鱼套餐', emoji: '🐟', calorie: 400, time: '25分钟', desc: '优质蛋白，做法清淡', highProtein: true, quick: false, vegetarian: false },
        { name: '牛油果虾仁沙拉', emoji: '🥑', calorie: 300, time: '15分钟', desc: '好脂肪与高蛋白的搭配', highProtein: true, quick: true, vegetarian: false }
      ],
      isCalorieMatch: (c) => c <= 450
    }
  },
  'pages/exercise/exercise': {
    title: '运动记录', tab: true,
    scope: {
      todayBurned: 420, weekTotalCalorie: 2180, weekTotalCount: 6, duration: 30, burnedCalorie: 343,
      exerciseMeta: (e) => `MET ${e && e.met ? e.met : 9.8} · 约 ${Math.round((e && e.met ? e.met : 9.8) * 68 * 0.5)} 千卡/时`,
      formatRecordTime: fmt,
      quickExercises: [
        { name: '跑步', emoji: '🏃', met: 9.8 }, { name: '骑行', emoji: '🚴', met: 7.5 },
        { name: '游泳', emoji: '🏊', met: 8.0 }, { name: '力量训练', emoji: '🏋️', met: 6.0 }
      ],
      filteredExercises: [
        { name: '跑步', emoji: '🏃', desc: '中等强度跑步', met: 9.8 },
        { name: '快跑', emoji: '🏃‍♀️', desc: '高强度跑步', met: 11.5 },
        { name: '游泳', emoji: '🏊', desc: '自由泳或蛙泳', met: 8.0 },
        { name: '骑行', emoji: '🚴', desc: '中等强度骑行', met: 7.5 },
        { name: '跳绳', emoji: '🪢', desc: '中高强度跳绳', met: 11.0 }
      ],
      selectedExercise: { name: '跑步', emoji: '🏃', met: 9.8 },
      todayRecords: [
        { name: '跑步', emoji: '🏃', duration: 30, calorie: 343, recordTime: '2026-12-09T07:20:00' },
        { name: '骑行', emoji: '🚴', duration: 45, calorie: 389, recordTime: '2026-12-09T06:10:00' }
      ],
      showCustomModal: false
    }
  },
  'pages/plan/plan': {
    title: '减脂计划', tab: true,
    scope: {
      goalType: 'cut', goalTypeName: '减脂', dailyTarget: 1500, tdee: 1900, bmi: 22.9,
      plan: { goalType: 'cut', currentWeight: 68, targetWeight: 64, duration: 6 },
      weightDelta: 4, weeklyChange: 0.5,
      calorieAdjustmentLabel: '每日热量缺口', calorieAdjustmentText: '少吃 + 多动 = 400',
      deltaLabel: '目标体重', weeklyChangeLabel: '每周变化',
      macros: { proteinGrams: 131, carbsGrams: 131, fatGrams: 50, ratios: { protein: 35, carbs: 35, fat: 30 } },
      startDate: '2026-12-09', endDate: '2027-01-20',
      hasPlanInputs: true, profileReady: true, generating: false,
      goalTips: [
        { icon: 'lightbulb', text: '蛋白质摄入建议 1.6g/kg 体重' },
        { icon: 'target', text: '每周称重一次，看趋势而非单日数字' },
        { icon: 'trending-up', text: '减脂速度控制在每周 0.5%–1% 体重' }
      ]
    }
  },
  'pages/user/user': {
    title: '我的', tab: true,
    scope: {
      currentUser: { nickname: '小食' }, bmi: 22.9, bmiDesc: '正常范围', bmiClass: 'good',
      dailyCalorie: 1500, goalCalorie: 1500, goalCalorieLabel: '每日热量目标', goalCalorieDesc: '减脂模式',
      goalTypeNames: ['减脂模式', '增肌模式', '维持模式'], goalTypeIndex: 0,
      userInfo: { nickname: '小食', age: 26, height: 172, weight: 68, goalWeight: 64, gender: 'male' },
      showLoginModal: false
    }
  },
  'pages/ai-assistant/ai-assistant': {
    title: 'AI营养师', tab: false,
    scope: {
      userProfile: { nickname: '小食' }, userStats: { bmi: 22.9, dailyTarget: 1500 },
      isProcessing: false, inputText: '',
      messages: [
        { role: 'ai', text: '你好，我是你的 AI 营养师。今天想让午餐控制在多少千卡以内？', time: '09:30' },
        { role: 'user', text: '480 千卡左右，要高蛋白。', time: '09:31' },
        {
          role: 'ai', text: '按你的目标（减脂 / 1500 千卡）搭配了一份午餐：', time: '09:31',
          planCard: {
            type: 'today', title: '今日午餐推荐', subtitle: '480 千卡 · 高蛋白 · 少油', totalCal: 480,
            meals: [
              { label: '主食', name: '糙米饭 100g', emoji: '🍚', calorie: 150, desc: '低 GI' },
              { label: '蛋白', name: '香煎鸡胸 120g', emoji: '🍗', calorie: 200, desc: '约 36g 蛋白质' },
              { label: '蔬菜', name: '西兰花 + 小番茄', emoji: '🥦', calorie: 90, desc: '补膳食纤维' }
            ],
            actions: [{ label: '换一份' }, { label: '记入今日' }]
          }
        }
      ]
    }
  }
};

/* ---------------- 样式处理 ---------------- */
function convertCss(css) {
  return css
    .replace(/(\d*\.?\d+)rpx/g, (_, n) => `${Math.round(parseFloat(n) * 0.5 * 100) / 100}px`)
    .replace(/(^|[\s,}])page([\s,{])/g, '$1.page-root$2');
}

const BASE_CSS = `
*{box-sizing:border-box;-webkit-font-smoothing:antialiased}
html,body{margin:0;padding:0;background:#0e1220;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",Roboto,sans-serif}
.phone{width:375px;height:812px;border-radius:44px;overflow:hidden;position:relative;flex:none;
  background:
    radial-gradient(380px 340px at 4% -6%, rgba(124,92,255,.95), transparent 55%),
    radial-gradient(340px 310px at 104% 4%, rgba(34,211,238,.82), transparent 55%),
    radial-gradient(450px 390px at 50% 44%, rgba(167,139,250,.55), transparent 62%),
    radial-gradient(380px 350px at 98% 102%, rgba(244,114,182,.86), transparent 55%),
    radial-gradient(310px 290px at -4% 94%, rgba(96,165,250,.76), transparent 55%),
    linear-gradient(160deg,#eef0ff 0%,#f3e9ff 50%,#eef4ff 100%);
  box-shadow:0 24px 60px rgba(0,0,0,.45),0 0 0 10px #1c2130,0 0 0 11px #2a3145}
.screen{position:absolute;inset:0;display:flex;flex-direction:column;background:transparent}
.statusbar{height:44px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 26px 6px;
  font-size:13px;font-weight:600;color:#2a2a3d;background:transparent;flex:none}
.statusbar .dots{letter-spacing:2px;font-size:11px;color:#3a3a4d}
.navbar{height:44px;line-height:44px;text-align:center;font-size:17px;font-weight:600;color:#1f2437;
  background:rgba(255,255,255,.42);
  -webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);
  border-bottom:1px solid rgba(255,255,255,.60);flex:none}
.body{flex:1;overflow:hidden;position:relative}
.body>div{height:100%;overflow:hidden}
.tabbar{height:56px;display:flex;flex:none;
  background:rgba(255,255,255,.45);
  -webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%);
  border-top:1px solid rgba(255,255,255,.75)}
.tabbar div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  font-size:11px;color:#8a8fa6;gap:3px}
.tabbar .on{color:#6d5cff;font-weight:600}
.tabbar img{width:22px;height:22px;display:block}
.uni-icon{display:inline-block}
img{max-width:100%}
input,textarea{border:none;outline:none;background:transparent;font-family:inherit;font-size:inherit;color:inherit}
button{border:none;outline:none;font-family:inherit}
`;

const TABS = [
  ['首页', 'pages/index/index', 'home'], ['食谱', 'pages/recipe/recipe', 'recipe'],
  ['运动', 'pages/exercise/exercise', 'exercise'], ['计划', 'pages/plan/plan', 'plan'],
  ['我的', 'pages/user/user', 'user']
];

/* ---------------- 构建 ---------------- */
function readPage(key) {
  const file = path.join(ROOT, key + '.vue');
  const raw = fs.readFileSync(file, 'utf8');
  const tpl = /<template>([\s\S]*)<\/template>/.exec(raw)[1];
  const styleMatch = /<style[^>]*>([\s\S]*?)<\/style>/.exec(raw);
  const appVue = fs.readFileSync(path.join(ROOT, 'App.vue'), 'utf8');
  const appStyle = /<style>([\s\S]*?)<\/style>/.exec(appVue)[1];
  return { tpl, css: convertCss((styleMatch ? styleMatch[1] : '') + '\n' + convertCss(appStyle)) };
}

function buildPage(key) {
  const conf = PAGES[key];
  const { tpl, css } = readPage(key);
  const nodes = parseTemplate(tpl);
  const body = renderNodes(nodes, Object.assign(Object.create(null), conf.scope));

  const tabbar = conf.tab
    ? `<div class="tabbar">${TABS.map(([label, k, icon]) =>
        `<div class="${k === key ? 'on' : ''}">
           <img src="../../static/tabbar/${icon}${k === key ? '_active' : ''}.png" alt="">
           <span>${label}</span>
         </div>`).join('')}</div>`
    : '';

  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<title>${conf.title}</title><style>${BASE_CSS}\n${css}</style></head>
<body><div class="phone"><div class="screen">
<div class="statusbar"><span>9:41</span><span class="dots">▮▮▮ ⌁</span></div>
<div class="navbar">${conf.title}</div>
<div class="body">${body}</div>
${tabbar}
</div></div></body></html>`;
}

function buildGallery(items, file) {
  const phones = items.map((k) => `
  <figure>
    <div class="frame"><iframe src="pages/${k.replace(/\//g, '_')}.html" width="375" height="812" frameborder="0" scrolling="no"></iframe></div>
    <figcaption>${PAGES[k].title}<span>${k}</span></figcaption>
  </figure>`).join('\n');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>SmartEat 界面预览</title>
<style>
body{margin:0;background:#0e1220;font-family:-apple-system,"Microsoft YaHei",sans-serif;
  display:flex;align-items:center;justify-content:center;min-height:100vh}
.row{display:flex;gap:34px;padding:34px 38px}
figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:12px}
.frame{width:375px;height:812px;border-radius:44px;overflow:hidden;background:transparent;
  box-shadow:0 24px 60px rgba(0,0,0,.5),0 0 0 10px #1c2130,0 0 0 11px #2a3145}
figcaption{color:#e6e9f5;font-size:14px;font-weight:600;letter-spacing:.5px;text-align:center}
figcaption span{display:block;margin-top:3px;color:#6b7494;font-size:11px;font-weight:400}
</style></head><body><div class="row">${phones}</div></body></html>`;
}

fs.mkdirSync(PAGES_DIR, { recursive: true });
const keys = Object.keys(PAGES);
for (const k of keys) {
  fs.writeFileSync(path.join(PAGES_DIR, k.replace(/\//g, '_') + '.html'), buildPage(k), 'utf8');
}
fs.writeFileSync(path.join(OUT, 'screen-1.html'), buildGallery(keys.slice(0, 3), 'screen-1'), 'utf8');
fs.writeFileSync(path.join(OUT, 'screen-2.html'), buildGallery(keys.slice(3), 'screen-2'), 'utf8');
fs.writeFileSync(path.join(OUT, 'index.html'), buildGallery(keys, 'index'), 'utf8');
console.log('generated:', keys.length, 'pages');
