const todoStore = require('./utils/todos');

App({
  onLaunch() {
    todoStore.migrate();
    this.migrateProfile();
  },

  // 旧版本把昵称头像存在 userInfo 中，这里平滑迁移到新的 profile
  migrateProfile() {
    if (wx.getStorageSync('profile')) return;
    const legacy = wx.getStorageSync('userInfo');
    if (legacy && legacy.name) {
      wx.setStorageSync('profile', {
        nickname: legacy.name,
        avatarUrl: legacy.avatarUrl || '',
        authorized: true
      });
    }
  },

  globalData: {
    version: '1.0.0'
  }
});
