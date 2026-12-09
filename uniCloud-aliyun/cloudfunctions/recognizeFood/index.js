'use strict';

let tokenCache = {
  token: '',
  expireAt: 0
};

exports.main = async (event, context) => {
  const { imageBase64 } = event;

  // 1. 参数验证
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return {
      code: -1,
      msg: '请上传图片',
      data: null
    };
  }

  if (imageBase64.length > 2 * 1024 * 1024) {
    return {
      code: -1,
      msg: '图片过大，请压缩后重试',
      data: null
    };
  }

  // 兼容带 data URL 前缀的 base64
  const image = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

  // 2. 获取百度API配置
  const baiduConfig = require('baidu-config');
  const { API_KEY, SECRET_KEY } = baiduConfig;

  // 3. 检查配置是否有效
  if (!API_KEY || !SECRET_KEY) {
    return {
      code: -1,
      msg: '请先配置百度API密钥',
      data: null
    };
  }

  try {
    // 4. 获取access_token（带缓存，避免每次识别都换取）
    let accessToken = tokenCache.token;
    if (!accessToken || Date.now() >= tokenCache.expireAt) {
      const tokenUrl = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${API_KEY}&client_secret=${SECRET_KEY}`;

      const tokenResult = await uniCloud.httpclient.request(tokenUrl, {
        method: 'GET',
        dataType: 'json'
      });

      if (tokenResult.status !== 200 || !tokenResult.data.access_token) {
        console.error('获取token失败：', tokenResult.data);
        return {
          code: -1,
          msg: '获取API访问令牌失败，请检查API密钥是否正确',
          data: null
        };
      }

      const expiresIn = tokenResult.data.expires_in || 2592000;
      accessToken = tokenResult.data.access_token;
      tokenCache = {
        token: accessToken,
        expireAt: Date.now() + (expiresIn - 60) * 1000
      };
    }

    // 5. 调用百度菜品识别API
    const recognizeUrl = `https://aip.baidubce.com/rest/2.0/image-classify/v2/dish?access_token=${accessToken}`;

    const recognizeResult = await uniCloud.httpclient.request(recognizeUrl, {
      method: 'POST',
      data: {
        image,
        top_num: 5  // 返回前5个结果
      },
      contentType: 'application/x-www-form-urlencoded',
      dataType: 'json'
    });

    // 6. 处理识别结果
    if (recognizeResult.data.error_code) {
      return {
        code: -1,
        msg: `百度API错误：${recognizeResult.data.error_msg || '未知错误'}`,
        data: null
      };
    }

    if (recognizeResult.data.result && recognizeResult.data.result.length > 0) {
      const topDish = recognizeResult.data.result[0];

      // 获取热量数据（注意：百度返回的是calorie字段，单位是大卡/100克）
      let calorie = parseInt(topDish.calorie) || 0;

      // 如果百度没有返回热量数据，使用常见食物热量表
      if (!calorie || calorie <= 0) {
        calorie = getEstimatedCalorie(topDish.name);
      }

      const foodData = {
        name: topDish.name || '未知食物',
        calorie: calorie,
        confidence: parseFloat((topDish.probability || topDish.score || 0) * 100).toFixed(1),
        has_calorie_info: calorie > 0
      };

      return {
        code: 0,
        msg: '识别成功',
        data: foodData
      };
    } else {
      return {
        code: -1,
        msg: '未识别出菜品，请确保照片中包含食物并重新拍摄',
        data: null
      };
    }

  } catch (err) {
    console.error('云函数异常：', err);
    return {
      code: -1,
      msg: '识别服务异常：' + (err.message || '未知错误'),
      data: null
    };
  }
};

// 常见食物热量表（单位：大卡/100克）
function getEstimatedCalorie(foodName) {
  const calorieTable = {
    // 主食类
    '米饭': 116, '白米饭': 116, '粥': 46, '面条': 284, '馒头': 223,
    '包子': 227, '饺子': 242, '面包': 313, '蛋糕': 374, '饼干': 435,
    '披萨': 266, '汉堡': 295,

    // 肉类
    '猪肉': 143, '五花肉': 395, '排骨': 278, '牛排': 271, '牛肉': 125,
    '羊肉': 143, '鸡肉': 167, '鸡腿': 181, '鸡胸肉': 133, '鸭肉': 240,
    '鹅肉': 251, '火腿': 272, '香肠': 272,

    // 海鲜类
    '鱼': 90, '鲈鱼': 103, '鲤鱼': 90, '草鱼': 113, '鲳鱼': 103,
    '虾': 93, '龙虾': 90, '蟹': 97, '贝类': 77,
    '三文鱼': 139, '金枪鱼': 103, '鳕鱼': 82,

    // 蔬菜类
    '白菜': 17, '青菜': 14, '菠菜': 20, '油菜': 14, '芹菜': 14,
    '黄瓜': 15, '番茄': 19, '西红柿': 19, '土豆': 76, '红薯': 99,
    '玉米': 112, '南瓜': 26, '茄子': 21, '青椒': 22, '辣椒': 23,
    '蘑菇': 22, '木耳': 21, '香菇': 26,

    // 水果类
    '苹果': 52, '香蕉': 93, '橙子': 47, '葡萄': 67, '西瓜': 30,
    '草莓': 30, '桃子': 42, '梨': 46, '菠萝': 44, '芒果': 65,

    // 蛋奶类
    '鸡蛋': 144, '鸭蛋': 180, '牛奶': 54, '酸奶': 72, '奶酪': 328,
    '豆浆': 33,

    // 饮品类
    '可乐': 42, '奶茶': 68, '咖啡': 1, '茶': 0,
    '啤酒': 32, '白酒': 298, '红酒': 85
  };

  // 模糊匹配
  const name = foodName.toLowerCase();

  for (const [key, value] of Object.entries(calorieTable)) {
    if (name.includes(key) || key.includes(name)) {
      // 返回一个合理的份量热量（约200克）
      return Math.round(value * 2);
    }
  }

  // 默认返回中等热量值
  return 180;
}
