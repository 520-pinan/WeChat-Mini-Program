const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');

Page({
  data: {
    theme: 'light',
    loggedIn: false,
    stats: {
      total: 0,
      done: 0,
      pending: 0,
      todayDone: 0,
      weekDone: 0,
      streak: 0,
      rate: 0
    },
    last7: [],
    tags: [],
    empty: true
  },

  onShow() {
    themeUtil.apply(this, true);
    const loggedIn = auth.isLoggedIn();
    this.setData({ loggedIn: loggedIn });

    if (!loggedIn) {
      this.setData({
        stats: {
          total: 0,
          done: 0,
          pending: 0,
          todayDone: 0,
          weekDone: 0,
          streak: 0,
          rate: 0
        },
        last7: [],
        tags: [],
        empty: true
      });
      return;
    }

    const list = todoStore.load();
    const stats = todoStore.getStats(list);
    this.setData({
      stats: {
        total: stats.total,
        done: stats.done,
        pending: stats.pending,
        todayDone: stats.completedToday,
        weekDone: stats.weekDone,
        streak: stats.streak,
        rate: stats.rate
      },
      last7: stats.last7,
      tags: stats.tags,
      empty: stats.total === 0
    });
  },

  goLogin() {
    auth.goLogin();
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
