const oauth = require('../../utils/oauth');
const themeUtil = require('../../utils/theme');

Page({
  data: {
    theme: 'light',
    status: 'loading',
    message: '正在获取微信资料...'
  },

  onLoad(options) {
    const token = options && options.token ? String(options.token) : '';
    if (!token) {
      this.fail('缺少授权凭证，请返回重试');
      return;
    }

    oauth.fetchProfile(token)
      .then((profile) => {
        if (!profile || !profile.nickname) {
          throw new Error('微信返回的资料为空');
        }

        wx.setStorageSync('profile', {
          nickname: profile.nickname,
          avatarUrl: profile.avatarUrl || '',
          authorized: true
        });

        wx.login({
          success: (res) => {
            wx.setStorageSync('session', {
              code: res.code || '',
              createdAt: Date.now()
            });
          }
        });

        wx.removeStorageSync('oauthConsent');
        wx.removeStorageSync('oauthState');
        wx.showToast({ title: '登录成功', icon: 'success', duration: 800 });

        setTimeout(() => {
          wx.switchTab({ url: '/pages/mine/mine' });
        }, 700);
      })
      .catch((error) => {
        this.fail(error.message || '授权失败，请重试');
      });
  },

  onShow() {
    themeUtil.apply(this, false);
  },

  fail(message) {
    this.setData({
      status: 'error',
      message: message || '授权失败，请重试'
    });
  },

  backToMine() {
    wx.switchTab({ url: '/pages/mine/mine' });
  }
});
