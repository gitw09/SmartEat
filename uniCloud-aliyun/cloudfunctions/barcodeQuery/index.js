'use strict';

const OPEN_FOOD_FACTS_URL = 'https://world.openfoodfacts.org/api/v2/product';

// 本地测试数据，可在没有外网或 Open Food Facts 查询不到时使用。
const TEST_PRODUCTS = {
  '6901234567890': {
    name: '智食光测试纯牛奶',
    brand: 'SmartEat',
    caloriePer100g: 54,
    quantity: '250 ml',
    servingSize: '250 ml',
    nutrition: {
      protein: 3.1,
      fat: 3.4,
      carbs: 4.8,
      fiber: 0,
      sugar: 4.8,
      sodium: 60
    },
    imageUrl: '',
    source: 'local-test',
    sourceUrl: ''
  },
  '3017620422003': {
    name: 'Nutella 榛子可可酱',
    brand: 'Ferrero',
    caloriePer100g: 539,
    quantity: '400 g',
    servingSize: '15 g',
    nutrition: {
      protein: 6.3,
      fat: 30.9,
      carbs: 57.5,
      fiber: 3.4,
      sugar: 56.3,
      sodium: 42
    },
    imageUrl: '',
    source: 'local-test',
    sourceUrl: ''
  }
};

function firstNumber(...values) {
  for (let i = 0; i < values.length; i += 1) {
    const value = parseFloat(values[i]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}

function toNumber(value) {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number : 0;
}

function getEnergyKcal(nutriments) {
  const source = nutriments || {};
  const direct = firstNumber(
    source['energy-kcal_100g'],
    source['energy-kcal_serving']
  );
  if (direct > 0) return Math.round(direct);

  const kj = firstNumber(
    source['energy-kj_100g'],
    source['energy-kj_serving'],
    source['energy-kj'],
    source['energy_100g']
  );
  if (kj > 0) return Math.round(kj / 4.184);
  return 0;
}

function getText(value, fallback = '') {
  if (Array.isArray(value)) {
    return value.join('、').trim();
  }
  if (typeof value === 'string') return value.trim();
  return fallback;
}

function parseProduct(responseData, barcode) {
  const product = (responseData && responseData.product) || {};
  const nutriments = product.nutriments || {};
  const brand = getText(product.brands);
  const name = getText(product.product_name_zh)
    || getText(product.generic_name_zh)
    || getText(product.product_name)
    || getText(product.generic_name)
    || (brand ? `${brand} 商品` : `条码商品 ${barcode}`);
  const imageUrl = getText(product.image_front_url)
    || getText(product.image_url)
    || getText(product.image_front_small_url);

  return {
    barcode,
    name,
    brand,
    caloriePer100g: getEnergyKcal(nutriments),
    quantity: getText(product.quantity),
    servingSize: getText(product.serving_size),
    nutrition: {
      protein: firstNumber(
        nutriments.proteins_100g,
        nutriments.proteins_serving,
        nutriments.proteins
      ),
      fat: firstNumber(
        nutriments.fat_100g,
        nutriments.fat_serving,
        nutriments.fat
      ),
      carbs: firstNumber(
        nutriments.carbohydrates_100g,
        nutriments.carbohydrates_serving,
        nutriments.carbohydrates
      ),
      fiber: firstNumber(
        nutriments.fiber_100g,
        nutriments.fiber_serving,
        nutriments.fiber
      ),
      sugar: firstNumber(
        nutriments.sugars_100g,
        nutriments.sugars_serving,
        nutriments.sugars
      ),
      sodium: firstNumber(
        nutriments.sodium_100g,
        nutriments.sodium_serving,
        nutriments.sodium
      )
    },
    imageUrl,
    source: 'open-food-facts',
    sourceUrl: `https://world.openfoodfacts.org/product/${encodeURIComponent(barcode)}`
  };
}

function normalizeBarcode(value) {
  return String(value || '').trim();
}

function isValidBarcode(value) {
  return /^\d{6,14}$/.test(value);
}

function localResult(barcode) {
  const product = TEST_PRODUCTS[barcode];
  if (!product) return null;
  return {
    code: 0,
    msg: '本地测试数据查询成功',
    data: {
      barcode,
      ...product
    }
  };
}

exports.main = async (event) => {
  const barcode = normalizeBarcode(event && event.barcode);

  if (!barcode) {
    return {
      code: -1,
      msg: '缺少条形码',
      data: null
    };
  }

  if (!isValidBarcode(barcode)) {
    return {
      code: -1,
      msg: '条形码格式不正确，请输入 6-14 位数字',
      data: {
        barcode
      }
    };
  }

  try {
    const response = await uniCloud.httpclient.request(
      `${OPEN_FOOD_FACTS_URL}/${encodeURIComponent(barcode)}.json`,
      {
        method: 'GET',
        dataType: 'json',
        timeout: 8000
      }
    );

    const status = response.status || response.statusCode;
    const body = response.data || {};
    const hasProduct = body.status === 1
      && body.product
      && Object.keys(body.product).length > 0;

    if (status === 200 && hasProduct) {
      return {
        code: 0,
        msg: '查询成功',
        data: parseProduct(body, barcode)
      };
    }

    const fallback = localResult(barcode);
    if (fallback) return fallback;

    return {
      code: 1,
      msg: '该条码暂未收录',
      data: {
        barcode
      }
    };
  } catch (err) {
    console.error('barcodeQuery 请求失败：', err);
    const fallback = localResult(barcode);
    if (fallback) return fallback;

    return {
      code: -1,
      msg: '条形码查询服务异常：' + (err.message || '网络请求失败'),
      data: {
        barcode
      }
    };
  }
};
