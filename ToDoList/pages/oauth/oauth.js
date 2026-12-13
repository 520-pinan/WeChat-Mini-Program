const oauth = require('../../utils/oauth');

Page({
  data: {
    authUrl: ''
  },

  onLoad() {
    if (!oauth.isConfigured()) {
      wx.showModal({
        title: '未配置公众号授权',
        content: '请先在 config/oauth.js 填写公众号网页授权后端地址，并完成服务端部署。',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
      return;
    }

    const consent = wx.getStorageSync('oauthConsent');
    if (!consent || Date.now() - consent > 10 * 60 * 1000) {
      wx.showModal({
        title: '请先同意隐私协议',
        content: '请回到「我的」重新发起微信授权登录。',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
      return;
    }

    const state = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    wx.setStorageSync('oauthState', state);
    this.setData({
      authUrl: oauth.buildAuthUrl(state)
    });
  },

  onWebError() {
    wx.showToast({ title: '授权页面加载失败', icon: 'none' });
  }
});
