'use strict';

const { FOOD_DB, STOP_WORDS } = require('food-map');
const baiduConfig = require('baidu-config');

const ASR_URL = 'https://vop.baidu.com/server_api';
const TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';
const MAX_AUDIO_BASE64_LENGTH = 4 * 1024 * 1024;
const DEFAULT_DEV_PID = 1537;

let tokenCache = {
  token: '',
  expireAt: 0
};

const QUANTITY_SOURCE = '([零一二两三四五六七八九十百千万半\\d]+(?:[.]\\d+)?)\\s*(千克|公斤|毫升|升|个|只|颗|粒|片|块|根|包|瓶|听|碗|盘|份|杯|克|斤|两|ml|l)';

function normalizeBaiduToken(data) {
  if (!data || !data.access_token) return '';
  return data.access_token;
}

async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expireAt) {
    return tokenCache.token;
  }

  if (!baiduConfig.API_KEY || !baiduConfig.SECRET_KEY) {
    return '';
  }

  const url = `${TOKEN_URL}?grant_type=client_credentials&client_id=${encodeURIComponent(baiduConfig.API_KEY)}&client_secret=${encodeURIComponent(baiduConfig.SECRET_KEY)}`;
  const response = await uniCloud.httpclient.request(url, {
    method: 'GET',
    dataType: 'json',
    timeout: 8000
  });
  const status = response.status || response.statusCode;
  const token = normalizeBaiduToken(response.data);

  if (status !== 200 || !token) {
    console.error('获取百度 access_token 失败：', response.data);
    return '';
  }

  const expiresIn = Number(response.data.expires_in) || 2592000;
  tokenCache = {
    token,
    expireAt: Date.now() + (expiresIn - 60) * 1000
  };
  return token;
}

function parseChineseNumber(rawValue) {
  const value = String(rawValue || '').trim();
  if (!value) return 0;
  if (/^\d+(?:[.]\d+)?$/.test(value)) return parseFloat(value);

  const digits = {
    '零': 0,
    '一': 1,
    '二': 2,
    '两': 2,
    '三': 3,
    '四': 4,
    '五': 5,
    '六': 6,
    '七': 7,
    '八': 8,
    '九': 9,
    '半': 0.5
  };

  if (value === '半') return 0.5;

  let total = 0;
  let section = 0;
  let number = 0;

  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (char === '十') {
      if (number === 0) number = 1;
      section += number * 10;
      number = 0;
    } else if (char === '百') {
      if (number === 0) number = 1;
      section += number * 100;
      number = 0;
    } else if (char === '千') {
      if (number === 0) number = 1;
      section += number * 1000;
      number = 0;
    } else if (char === '万') {
      section = (section + number) * 10000;
      total += section;
      section = 0;
      number = 0;
    } else {
      number = digits[char];
      if (number === undefined) return parseFloat(value) || 0;
    }
  }

  return total + section + number;
}

function normalizeUnit(rawUnit) {
  const unit = String(rawUnit || '').toLowerCase();
  if (unit === 'ml') return '毫升';
  if (unit === 'l') return '升';
  if (unit === 'kg') return '千克';
  return unit;
}

function getWeightFactor(unit) {
  const factors = {
    '克': 1,
    '千克': 1000,
    '公斤': 1000,
    '斤': 500,
    '两': 50
  };
  return factors[unit] || 0;
}

function getVolumeFactor(unit) {
  const factors = {
    '毫升': 1,
    '升': 1000
  };
  return factors[unit] || 0;
}

function getQuantityMatch(prefix) {
  const regex = new RegExp(QUANTITY_SOURCE, 'gi');
  let match;
  let last = null;
  while ((match = regex.exec(prefix)) !== null) {
    last = {
      quantityText: match[1],
      unit: normalizeUnit(match[2])
    };
  }
  return last;
}

function calculateCalories(food, quantity, unit) {
  const weightFactor = getWeightFactor(unit);
  const volumeFactor = getVolumeFactor(unit);
  const safeQuantity = Number(quantity) || 0;

  if (weightFactor > 0) {
    const grams = safeQuantity * weightFactor;
    if (food.caloriesPer100g > 0) {
      return Math.round(food.caloriesPer100g * grams / 100);
    }
    if (food.weightPerUnit > 0) {
      return Math.round(food.caloriesPerUnit * grams / food.weightPerUnit);
    }
    return Math.round(food.caloriesPerUnit * safeQuantity);
  }

  if (volumeFactor > 0) {
    const milliliters = safeQuantity * volumeFactor;
    if (food.caloriesPer100g > 0) {
      return Math.round(food.caloriesPer100g * milliliters / 100);
    }
    return Math.round(food.caloriesPerUnit * safeQuantity);
  }

  if (food.caloriesPerUnit > 0) {
    return Math.round(food.caloriesPerUnit * safeQuantity);
  }

  if (food.caloriesPer100g > 0 && food.weightPerUnit > 0) {
    return Math.round(food.caloriesPer100g * food.weightPerUnit * safeQuantity / 100);
  }

  return 0;
}

function buildCandidates(text) {
  const candidates = [];
  FOOD_DB.forEach((food, foodIndex) => {
    const words = [food.name].concat(food.aliases || []);
    words.forEach((word) => {
      if (!word) return;
      let index = text.indexOf(word);
      while (index !== -1) {
        candidates.push({
          food,
          foodIndex,
          word,
          index,
          length: word.length
        });
        index = text.indexOf(word, index + word.length);
      }
    });
  });

  candidates.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return a.foodIndex - b.foodIndex;
  });

  return candidates;
}

function isOverlap(start, end, occupiedRanges) {
  return occupiedRanges.some((range) => start < range.end && end > range.start);
}

function parseFoodText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      items: [],
      totalCalorie: 0,
      matchedText: '',
      unmatchedText: ''
    };
  }

  const candidates = buildCandidates(text);
  const occupiedRanges = [];
  const items = [];

  candidates.forEach((candidate) => {
    const start = candidate.index;
    const end = candidate.index + candidate.length;
    if (isOverlap(start, end, occupiedRanges)) return;

    const prefix = text.slice(Math.max(0, start - 12), start);
    const quantityMatch = getQuantityMatch(prefix);
    const quantity = quantityMatch
      ? parseChineseNumber(quantityMatch.quantityText)
      : 1;
    const unit = quantityMatch ? quantityMatch.unit : candidate.food.defaultUnit;
    const calorie = calculateCalories(candidate.food, quantity, unit);

    items.push({
      name: candidate.food.name,
      matchedText: candidate.word,
      quantity: Number(quantity.toFixed(2)),
      unit,
      calorie
    });
    occupiedRanges.push({ start, end });
  });

  const totalCalorie = items.reduce((sum, item) => sum + item.calorie, 0);
  const unmatchedText = cleanUnmatchedText(text, occupiedRanges);

  return {
    items,
    totalCalorie,
    matchedText: text,
    unmatchedText
  };
}

function cleanUnmatchedText(text, occupiedRanges) {
  if (!occupiedRanges.length) {
    return text;
  }

  const chars = text.split('');
  occupiedRanges.forEach((range) => {
    for (let i = range.start; i < range.end; i += 1) {
      chars[i] = ' ';
    }
  });

  let cleaned = chars.join('');
  const quantityRegex = new RegExp(QUANTITY_SOURCE, 'gi');
  cleaned = cleaned.replace(quantityRegex, ' ');

  STOP_WORDS
    .slice()
    .sort((a, b) => b.length - a.length)
    .forEach((word) => {
      cleaned = cleaned.split(word).join(' ');
    });

  return cleaned.replace(/\s+/g, ' ').trim();
}

function getAsrErrorMessage(errNo, fallback) {
  const messages = {
    3301: '音频质量过差，请靠近麦克风重新录制',
    3302: '百度语音鉴权失败，请检查 API Key 和 Secret Key',
    3303: '百度语音服务暂时不可用，请稍后重试',
    3305: '音频时长过长，请控制在 60 秒以内',
    3307: '百度语音服务后台错误，请稍后重试',
    3308: '音频太长，请重新录制',
    3309: '音频太短，请至少录制 1 秒',
    3310: '采样率不支持，请使用 16000',
    3311: '声道数不支持，请使用单声道',
    3312: '音频格式不支持，请使用 WAV 或 PCM'
  };
  return messages[errNo] || fallback;
}

async function recognizeAudio(audioBase64, format, rate, channel, cuid) {
  const token = await getAccessToken();
  if (!token) {
    return {
      code: -1,
      msg: '请先配置百度语音识别 API Key 和 Secret Key',
      data: null
    };
  }

  const speech = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
  const len = Buffer.from(speech, 'base64').length;
  const response = await uniCloud.httpclient.request(ASR_URL, {
    method: 'POST',
    contentType: 'application/json',
    dataType: 'json',
    data: {
      format,
      rate,
      channel,
      cuid,
      token,
      dev_pid: DEFAULT_DEV_PID,
      speech,
      len
    },
    timeout: 15000
  });

  const status = response.status || response.statusCode;
  const body = response.data || {};

  if (status !== 200 || body.err_no !== 0) {
    const errNo = body.err_no || status;
    return {
      code: -1,
      msg: getAsrErrorMessage(errNo, body.err_msg || '语音识别失败'),
      data: null
    };
  }

  const text = Array.isArray(body.result) ? body.result[0] : '';
  if (!text || !text.trim()) {
    return {
      code: -1,
      msg: '没有识别到有效语音内容，请重新录制',
      data: null
    };
  }

  return {
    code: 0,
    msg: '识别成功',
    data: {
      text: text.trim()
    }
  };
}

function responseWithParse(text, source) {
  const parsed = parseFoodText(text);
  if (!parsed.items.length) {
    return {
      code: 1,
      msg: '没有解析到可记录的食物，请换一种说法或手动输入',
      data: {
        text,
        source,
        ...parsed
      }
    };
  }

  return {
    code: 0,
    msg: '解析成功',
    data: {
      text,
      source,
      ...parsed
    }
  };
}

exports.main = async (event) => {
  const eventData = event || {};

  if (eventData.mode === 'text') {
    const text = String(eventData.text || '').trim();
    if (!text) {
      return {
        code: -1,
        msg: '请输入要解析的食物文本',
        data: null
      };
    }
    return responseWithParse(text, 'manual-text');
  }

  const audioBase64 = eventData.audioBase64;
  const format = String(eventData.format || 'wav').toLowerCase();
  const rate = Number(eventData.rate) || 16000;
  const channel = Number(eventData.channel) || 1;
  const cuid = String(eventData.cuid || 'smarteat-voice').slice(0, 60);

  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return {
      code: -1,
      msg: '缺少语音数据',
      data: null
    };
  }

  if (audioBase64.length > MAX_AUDIO_BASE64_LENGTH) {
    return {
      code: -1,
      msg: '录音文件过大，请缩短录制时间',
      data: null
    };
  }

  if (!['pcm', 'wav', 'amr', 'm4a'].includes(format)) {
    return {
      code: -1,
      msg: '当前录音格式不支持，请使用 WAV 或 PCM',
      data: null
    };
  }

  if (![8000, 16000].includes(rate)) {
    return {
      code: -1,
      msg: '采样率不支持，请使用 16000 或 8000',
      data: null
    };
  }

  if (channel !== 1) {
    return {
      code: -1,
      msg: '语音识别仅支持单声道录音',
      data: null
    };
  }

  try {
    const result = await recognizeAudio(audioBase64, format, rate, channel, cuid);
    if (result.code !== 0) return result;
    return responseWithParse(result.data.text, 'baidu-asr');
  } catch (err) {
    console.error('voiceRecognize 异常：', err);
    return {
      code: -1,
      msg: '语音识别服务异常：' + (err.message || '网络请求失败'),
      data: null
    };
  }
};
