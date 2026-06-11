'use strict';
exports.main = async (event, context) => {
    console.log('云函数被调用了，参数：', event);
    return {
        code: 0,
        message: '测试成功',
        data: { name: '测试菜品', calorie: 100 }
    };
};