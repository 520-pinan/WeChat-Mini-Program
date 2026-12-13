const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');
const oauth = require('../../utils/oauth');

Page({
  data: {
    theme: 'light',
    themeModeLabel: '跟随系统',
    nickname: '未登录',
    initial: '未',
    avatarUrl: '',
    loggedIn: false,
    showAuthPrompt: false,
    authMode: 'profile',
    oauthConfigured: false,
    authHint: '',
    authButtonText: '下一步',
    authStep: 1,
    agreed: false,
    authAvatarUrl: '',
    authNickname: '',
    trashCount: 0,
    stats: {
      total: 0,
      done: 0,
      rate: 0
    }
  },

  onShow() {
    themeUtil.apply(this, true);

    const oauthMode = oauth.isOauthMode();
    const oauthConfigured = oauth.isConfigured();
    let authHint = '将使用微信官方头像昵称填写，需要你确认头像与昵称。';
    let authButtonText = '下一步';
    if (oauthMode) {
      authHint = oauthConfigured
        ? '一次授权，同时获取你的微信头像与昵称。'
        : '尚未配置公众号授权后端，无法完成微信授权。';
      authButtonText = '微信授权登录';
    }

    this.setData({
      authMode: oauthMode ? 'oauth' : 'profile',
      oauthConfigured: oauthConfigured,
      authHint: authHint,
      authButtonText: authButtonText
    });
    this.loadProfile();
    this.loadStats();

    // 从首页/日历/统计的“去登录”跳转过来时，自动打开授权弹窗
    if (auth.consumeLoginRequest() && !this.data.loggedIn) {
      this.authorizeWechat();
    }
  },

  loadProfile() {
    const loggedIn = auth.isLoggedIn();
    const profile = loggedIn ? auth.getProfile() || {} : null;
    const nickname = loggedIn ? profile.nickname || '微信用户' : '未登录';
    this.setData({
      loggedIn: loggedIn,
      nickname: nickname,
      initial: loggedIn ? nickname.slice(0, 1) : '未',
      avatarUrl: loggedIn ? profile.avatarUrl || '' : ''
    });
  },

  loadStats() {
    if (!auth.isLoggedIn()) {
      this.setData({
        trashCount: 0,
        stats: {
          total: 0,
          done: 0,
          rate: 0
        }
      });
      return;
    }

    const stats = todoStore.getStats();
    this.setData({
      trashCount: todoStore.getTrashCount(),
      stats: {
        total: stats.total,
        done: stats.done,
        rate: stats.rate
      }
    });
  },

  chooseTheme() {
    const labels = themeUtil.MODES.map(function (mode) { return mode.label; });
    wx.showActionSheet({
      itemList: labels,
      success: (res) => {
        const mode = themeUtil.MODES[res.tapIndex];
        if (!mode) return;
        themeUtil.setMode(mode.value);
        themeUtil.apply(this, true);
        this.setData({ themeModeLabel: mode.label });
      }
    });
  },

  goStatistics() {
    wx.switchTab({ url: '/pages/statistics/statistics' });
  },

  goTrash() {
    wx.navigateTo({ url: '/pages/trash/trash' });
  },

  authorizeWechat() {
    if (this.data.loggedIn) return;
    this.setData({
      showAuthPrompt: true,
      authStep: 1,
      agreed: false,
      authAvatarUrl: '',
      authNickname: ''
    });
  },

  closeAuthPrompt() {
    this.setData({ showAuthPrompt: false, authStep: 1 });
  },

  toggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  startAuth() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意隐私协议', icon: 'none' });
      return;
    }

    // 公众号网页授权模式：一次授权同时获取头像和昵称
    if (this.data.authMode === 'oauth') {
      if (!this.data.oauthConfigured) {
        wx.showModal({
          title: '未配置公众号授权',
          content: '请部署 server/ 并在 config/oauth.js 填写后端地址后重试。',
          showCancel: false
        });
        return;
      }
      wx.setStorageSync('oauthConsent', Date.now());
      this.setData({ showAuthPrompt: false });
      wx.navigateTo({ url: '/pages/oauth/oauth' });
      return;
    }

    // 官方头像昵称填写模式（需要用户选择/确认）
    this.setData({ authStep: 2 });
  },

  backAuthStep() {
    this.setData({ authStep: 1 });
  },

  onChooseAvatar(e) {
    const tempPath = e.detail && e.detail.avatarUrl;
    if (!tempPath) return;

    const fileSystem = wx.getFileSystemManager ? wx.getFileSystemManager() : null;
    if (!fileSystem || !fileSystem.saveFile) {
      this.setData({ authAvatarUrl: tempPath });
      return;
    }

    fileSystem.saveFile({
      tempFilePath: tempPath,
      success: (res) => {
        this.setData({ authAvatarUrl: res.savedFilePath });
      },
      fail: () => {
        this.setData({ authAvatarUrl: tempPath });
      }
    });
  },

  onAuthNicknameInput(e) {
    this.setData({ authNickname: e.detail.value });
  },

  confirmAuth() {
    const nickname = (this.data.authNickname || '').trim();
    if (!this.data.authAvatarUrl) {
      wx.showToast({ title: '请选择微信头像', icon: 'none' });
      return;
    }
    if (!nickname) {
      wx.showToast({ title: '请选择或填写微信昵称', icon: 'none' });
      return;
    }
    if (this._authing) return;
    this._authing = true;
    this.setData({ showAuthPrompt: false });

    this.loginWithWechat({
      nickname: nickname,
      avatarUrl: this.data.authAvatarUrl || '',
      authorized: true
    });
  },

  loginWithWechat(profile) {
    wx.showLoading({ title: '登录中...', mask: true });
    wx.login({
      success: (res) => {
        wx.setStorageSync('session', {
          code: res.code || '',
          createdAt: Date.now()
        });
        wx.setStorageSync('profile', profile);
        this._authing = false;
        wx.hideLoading();
        this.loadProfile();
        this.loadStats();
        wx.showToast({ title: '登录成功', icon: 'success', duration: 800 });
      },
      fail: () => {
        this._authing = false;
        wx.hideLoading();
        wx.showToast({ title: '微信登录失败，请重试', icon: 'none' });
      }
    });
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  noop() {},

  clearDone() {
    const done = this.data.stats.done;
    if (!done) {
      wx.showToast({ title: '暂无已完成任务', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '清除已完成',
      content: '将把 ' + done + ' 项已完成任务移入回收站，可在回收站还原或彻底删除。',
      confirmText: '移入回收站',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.clearDone();
        this.loadStats();
        wx.showToast({ title: '已移入回收站', icon: 'none' });
      }
    });
  },

  clearAll() {
    const customTags = wx.getStorageSync('customTags');
    const hasCustomTags = Array.isArray(customTags) && customTags.length > 0;
    if (!this.data.stats.total && !this.data.trashCount && !hasCustomTags) {
      wx.showToast({ title: '暂无数据', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '清空所有数据',
      content: '所有任务、回收站与自定义标签将被删除，且不可恢复。',
      confirmText: '清空',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.clearAll();
        this.loadStats();
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  about() {
    wx.showModal({
      title: '关于待办清单',
      content: '版本 1.0.0\n一个专注、克制的本地待办清单。\n数据仅保存在当前设备，不会上传。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '退出后仅解除本机登录状态，任务数据会保留。',
      confirmText: '退出',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;

        const profile = wx.getStorageSync('profile');
        if (profile && profile.avatarUrl && profile.avatarUrl.indexOf('http') !== 0) {
          // 兼容早期版本保存到用户目录的本地头像
          const fileSystem = wx.getFileSystemManager ? wx.getFileSystemManager() : null;
          if (fileSystem && fileSystem.unlink) {
            try {
              fileSystem.unlink({
                filePath: profile.avatarUrl,
                fail: function () {}
              });
            } catch (error) {
              // 头像文件可能已不存在，忽略即可
            }
          }
        }

        ['profile', 'session', 'isLoggedIn', 'userInfo'].forEach(function (key) {
          wx.removeStorageSync(key);
        });

        this.setData({ showAuthPrompt: false, agreed: false });
        this.loadProfile();
        this.loadStats();
        wx.showToast({ title: '已退出登录', icon: 'success' });
      }
    });
  }
});
