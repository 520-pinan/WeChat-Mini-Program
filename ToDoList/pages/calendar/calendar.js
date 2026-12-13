const dateUtil = require('../../utils/date');
const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');

Page({
  data: {
    theme: 'light',
    loggedIn: false,
    today: '',
    year: 0,
    month: 0,
    monthLabel: '',
    days: [],
    selected: '',
    selectedLabel: '',
    tasks: []
  },

  onLoad() {
    const today = dateUtil.todayKey();
    const date = dateUtil.parseKey(today);
    this.setData({
      today: today,
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      selected: today
    });
  },

  onShow() {
    themeUtil.apply(this, true);
    const loggedIn = auth.isLoggedIn();
    this.setData({ loggedIn: loggedIn });

    if (!loggedIn) {
      this.setData({
        days: [],
        tasks: [],
        selectedLabel: ''
      });
      return;
    }

    this.build();
  },

  build() {
    if (!this.data.loggedIn) return;

    const list = todoStore.load();
    const selected = this.data.selected;
    const year = this.data.year;
    const month = this.data.month;
    const byDate = {};

    list.forEach(function (item) {
      if (!item.date) return;
      if (!byDate[item.date]) byDate[item.date] = [];
      byDate[item.date].push(item);
    });

    const days = dateUtil.buildMonth(year, month).map(function (day) {
      const items = byDate[day.key] || [];
      return Object.assign({}, day, {
        selected: day.key === selected,
        count: items.length,
        hasOpen: items.some(function (item) { return !item.done; })
      });
    });

    const selectedTasks = (byDate[selected] || []).map(todoStore.decorate);

    this.setData({
      monthLabel: dateUtil.monthLabel(year, month),
      selectedLabel: dateUtil.displayKey(selected) + ' ' + dateUtil.weekday(selected),
      days: days,
      tasks: selectedTasks
    });
  },

  prevMonth() {
    let year = this.data.year;
    let month = this.data.month - 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    this.setData({ year: year, month: month, selected: this.defaultSelected(year, month) });
    this.build();
  },

  nextMonth() {
    let year = this.data.year;
    let month = this.data.month + 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    this.setData({ year: year, month: month, selected: this.defaultSelected(year, month) });
    this.build();
  },

  // 切月后让下方任务列表跟随：本月含今天则选今天，否则选 1 号
  defaultSelected(year, month) {
    const today = this.data.today || dateUtil.todayKey();
    const date = dateUtil.parseKey(today);
    if (date.getFullYear() === year && date.getMonth() + 1 === month) {
      return today;
    }
    return dateUtil.toKey(new Date(year, month - 1, 1));
  },

  goToday() {
    const today = dateUtil.todayKey();
    const date = dateUtil.parseKey(today);
    this.setData({
      today: today,
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      selected: today
    });
    this.build();
  },

  selectDay(e) {
    const key = e.currentTarget.dataset.key;
    const date = dateUtil.parseKey(key);
    if (!date) return;
    this.setData({
      selected: key,
      year: date.getFullYear(),
      month: date.getMonth() + 1
    });
    this.build();
  },

  toggleDone(e) {
    todoStore.toggleDone(e.currentTarget.dataset.id);
    this.build();
  },

  openTask(e) {
    wx.navigateTo({
      url: '/pages/task-detail/task-detail?id=' + e.currentTarget.dataset.id
    });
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
      url: '/pages/task-detail/task-detail?date=' + this.data.selected
    });
  }
});
