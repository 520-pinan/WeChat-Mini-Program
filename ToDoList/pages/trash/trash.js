const dateUtil = require('../../utils/date');
const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');

Page({
  data: {
    theme: 'light',
    items: [],
    count: 0
  },

  onShow() {
    themeUtil.apply(this, false);

    if (!auth.isLoggedIn()) {
      auth.goLogin();
      return;
    }

    this.load();
  },

  load() {
    const items = todoStore.getTrash().map(function (item) {
      const decorated = todoStore.decorate(item);
      return Object.assign({}, decorated, {
        deletedLabel: '删除于 ' + dateUtil.displayKey(dateUtil.toKey(new Date(item.deletedAt)))
      });
    });

    this.setData({
      items: items,
      count: items.length
    });
  },

  restore(e) {
    const id = e.currentTarget.dataset.id;
    if (!todoStore.restore(id)) {
      wx.showToast({ title: '还原失败', icon: 'none' });
      return;
    }
    this.load();
    wx.showToast({ title: '已还原', icon: 'success' });
  },

  destroy(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '彻底删除',
      content: '删除后不可恢复，确定要彻底删除这个任务吗？',
      confirmText: '彻底删除',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.deleteForever(id);
        this.load();
        wx.showToast({ title: '已彻底删除', icon: 'none' });
      }
    });
  },

  clearAll() {
    if (!this.data.items.length) return;
    wx.showModal({
      title: '清空回收站',
      content: '回收站中的任务将被全部彻底删除，且不可恢复。',
      confirmText: '清空',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.clearTrash();
        this.load();
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  }
});
