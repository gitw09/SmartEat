// 百度语音识别配置
// 请通过 uniCloud 云函数环境变量或安全配置中心注入真实密钥。
module.exports = {
  API_KEY: process.env.BAIDU_API_KEY || '',
  SECRET_KEY: process.env.BAIDU_SECRET_KEY || ''
};
