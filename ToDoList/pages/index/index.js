const dateUtil = require('../../utils/date');
const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'today', label: '今天' },
  { key: 'important', label: '重要' },
  { key: 'done', label: '已完成' }
];

function sortPending(a, b) {
  const aDate = a.date || '9999-12-31';
  const bDate = b.date || '9999-12-31';
  if (aDate !== bDate) return aDate < bDate ? -1 : 1;
  if (a.important !== b.important) return a.important ? -1 : 1;
  return b.createdAt - a.createdAt;
}

Page({
  data: {
    theme: 'light',
    loggedIn: false,
    greeting: '',
    dateText: '',
    filters: FILTERS,
    filter: 'all',
    progress: { done: 0, total: 0, percent: 0 },
    progressHint: '',
    pending: [],
    finished: [],
    isEmpty: false,
    emptyTitle: '',
    emptyText: '',
    swipeOpenId: null
  },

  onShow() {
    themeUtil.apply(this, true);
    const today = dateUtil.todayKey();
    const loggedIn = auth.isLoggedIn();
    const profile = loggedIn ? auth.getProfile() || {} : {};
    const nickname = profile.nickname && profile.nickname !== '待办用户'
      ? profile.nickname.slice(0, 8)
      : '';
    this.setData({
      loggedIn: loggedIn,
      greeting: dateUtil.greeting() + (nickname ? '，' + nickname : ''),
      dateText: dateUtil.displayKey(today) + ' ' + dateUtil.weekday(today)
    });

    if (!loggedIn) {
      // 退出登录后立即隐藏任务数据，不再展示用户待办
      this.setData({
        pending: [],
        finished: [],
        isEmpty: false,
        progress: { done: 0, total: 0, percent: 0 },
        progressHint: ''
      });
      return;
    }

    this.refresh();
  },

  refresh() {
    if (!this.data.loggedIn) return;

    const list = todoStore.load();
    const stats = todoStore.getStats(list);
    const today = dateUtil.todayKey();
    const filter = this.data.filter;
    const decorated = list.map(todoStore.decorate);

    let scoped = decorated;
    if (filter === 'today') {
      scoped = decorated.filter(function (item) { return item.date === today; });
    } else if (filter === 'important') {
      scoped = decorated.filter(function (item) { return item.important; });
    } else if (filter === 'done') {
      scoped = decorated.filter(function (item) { return item.done; });
    }

    const pending = scoped
      .filter(function (item) { return !item.done; })
      .sort(sortPending);
    const finished = scoped
      .filter(function (item) { return item.done; })
      .sort(function (a, b) { return (b.completedAt || 0) - (a.completedAt || 0); });

    let emptyTitle = '';
    let emptyText = '';
    if (!list.length) {
      emptyTitle = '从第一件小事开始';
      emptyText = '添加一个任务，把今天安排明白。';
    } else if (filter === 'today') {
      emptyTitle = '今天没有安排';
      emptyText = '给自己留一点空白，或者添加一个新任务。';
    } else if (filter === 'important') {
      emptyTitle = '还没有重要任务';
      emptyText = '在任务详情里点亮星标，重要的事会集中在这里。';
    } else if (filter === 'done') {
      emptyTitle = '还没有完成的任务';
      emptyText = '完成一项后，它会出现在这里。';
    } else {
      emptyTitle = '没有待办事项';
      emptyText = '所有任务都已完成，享受当下。';
    }

    let progressHint = '';
    if (!stats.todayTotal) {
      progressHint = '今天还没有安排任务';
    } else if (!stats.todayPending) {
      progressHint = '今天的任务已全部完成';
    } else {
      progressHint = '还剩 ' + stats.todayPending + ' 项待完成';
    }

    this.setData({
      progress: {
        done: stats.todayDone,
        total: stats.todayTotal,
        percent: stats.todayRate
      },
      progressHint: progressHint,
      pending: pending,
      finished: finished,
      isEmpty: !pending.length && !finished.length,
      emptyTitle: emptyTitle,
      emptyText: emptyText,
      swipeOpenId: null
    });
  },

  onFilter(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.filter) return;
    this.setData({ filter: key });
    this.refresh();
  },

  onToggleDone(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ swipeOpenId: null });
    const done = todoStore.toggleDone(id);
    if (done && wx.vibrateShort) {
      wx.vibrateShort({ type: 'light' });
    }
    this.refresh();
  },

  onToggleImportant(e) {
    this.setData({ swipeOpenId: null });
    todoStore.toggleImportant(e.currentTarget.dataset.id);
    this.refresh();
  },

  onTaskTouchStart(e) {
    const touch = e.touches && e.touches[0];
    if (!touch) return;
    const id = Number(e.currentTarget.dataset.id);

    // 开始操作另一行时，先收起已展开的删除按钮
    if (this.data.swipeOpenId !== null && this.data.swipeOpenId !== id) {
      this.setData({ swipeOpenId: null });
    }

    this._swipeStartX = touch.clientX;
    this._swipeStartY = touch.clientY;
    this._swipeId = id;
  },

  onTaskTouchEnd(e) {
    if (this._swipeStartX === undefined) return;

    const touch = e.changedTouches && e.changedTouches[0];
    const startX = this._swipeStartX;
    const startY = this._swipeStartY;
    const id = this._swipeId;
    this._swipeStartX = undefined;
    this._swipeStartY = undefined;
    this._swipeId = undefined;

    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    // 纵向滑动或位移过小，不触发
    if (Math.abs(dx) < 30 || Math.abs(dy) > Math.abs(dx)) return;

    this._swipeAt = Date.now();
    if (dx < 0) {
      this.setData({ swipeOpenId: id });
    } else {
      this.setData({ swipeOpenId: null });
    }
  },

  openTask(e) {
    const id = e.currentTarget.dataset.id;

    // 滑动后可能还会冒泡一个 tap，短时间内忽略
    if (this._swipeAt && Date.now() - this._swipeAt < 300) return;

    // 有展开的删除按钮时，第一次点击只负责收起
    if (this.data.swipeOpenId !== null) {
      this.setData({ swipeOpenId: null });
      return;
    }

    if (this._skipTapId === id) {
      this._skipTapId = null;
      return;
    }
    wx.navigateTo({
      url: '/pages/task-detail/task-detail?id=' + id
    });
  },

  deleteTask(e) {
    this.confirmTrashTask(Number(e.currentTarget.dataset.id));
  },

  // 删除：先确认，再移入「我的 → 回收站」
  confirmTrashTask(id) {
    this.setData({ swipeOpenId: null });
    wx.showModal({
      title: '删除任务',
      content: '删除后可在「我的 → 回收站」还原或彻底删除。',
      confirmText: '删除',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.moveToTrash(id);
        this.refresh();
        wx.showToast({ title: '已移入回收站', icon: 'none' });
      }
    });
  },

  onTaskLongPress(e) {
    const rawId = e.currentTarget.dataset.id;
    this._skipTapId = rawId;
    setTimeout(() => {
      this._skipTapId = null;
    }, 800);

    this.confirmTrashTask(Number(rawId));
  },

  goLogin() {
    auth.goLogin();
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  createTask() {
    if (!this.data.loggedIn) {
      auth.goLogin();
      return;
    }
    wx.navigateTo({
      url: '/pages/task-detail/task-detail'
    });
  }
});
