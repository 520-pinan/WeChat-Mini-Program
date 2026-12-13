const config = require('../config/oauth');

function normalizeBase() {
  return (config.apiBase || '').replace(/\/+$/, '');
}

function isOauthMode() {
  return config.mode === 'oauth';
}

function isConfigured() {
  return isOauthMode() && /^https:\/\//i.test(normalizeBase());
}

function buildAuthUrl(state) {
  return normalizeBase() + '/oauth/start?state=' + encodeURIComponent(state);
}

function request(path, data) {
  return new Promise(function (resolve, reject) {
    if (!isConfigured()) {
      reject(new Error('未配置公众号授权后端'));
      return;
    }
    wx.request({
      url: normalizeBase() + path,
      data: data,
      method: 'GET',
      timeout: 10000,
      success: function (res) {
        if (res.statusCode === 200 && res.data) {
          resolve(res.data);
          return;
        }
        reject(new Error('授权服务返回异常'));
      },
      fail: function () {
        reject(new Error('网络错误，请稍后重试'));
      }
    });
  });
}

function fetchProfile(token) {
  return request('/api/profile', { token: token });
}

module.exports = {
  isOauthMode: isOauthMode,
  isConfigured: isConfigured,
  buildAuthUrl: buildAuthUrl,
  fetchProfile: fetchProfile
};
