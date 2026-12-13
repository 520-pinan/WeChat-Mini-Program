const dateUtil = require('../../utils/date');
const todoStore = require('../../utils/todos');
const themeUtil = require('../../utils/theme');
const auth = require('../../utils/auth');

function describeDate(key) {
  if (!key) return '未设置日期';
  return dateUtil.displayKey(key) + ' ' + dateUtil.weekday(key);
}

Page({
  data: {
    theme: 'light',
    id: null,
    title: '',
    note: '',
    date: '',
    dateLabel: '未设置日期',
    tag: 'work',
    important: false,
    tags: [],
    quickDates: [],
    today: dateUtil.todayKey()
  },

  onLoad(options) {
    options = options || {};

    // 退出登录后不允许继续编辑任务，直接引导到「我的」登录
    if (!auth.isLoggedIn()) {
      auth.goLogin();
      return;
    }

    const id = options.id ? Number(options.id) : null;
    const today = dateUtil.todayKey();
    const tags = todoStore.getTags();
    const quickDates = [
      { label: '今天', value: today },
      { label: '明天', value: dateUtil.addDays(today, 1) },
      { label: '下周一', value: dateUtil.nextWeekday(today, 1) }
    ];

    this.setData({ tags: tags, quickDates: quickDates, today: today });

    if (!id) {
      const preset = options.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date) ? options.date : today;
      wx.setNavigationBarTitle({ title: '新建任务' });
      this.setData({ date: preset, dateLabel: describeDate(preset) });
      return;
    }

    const task = todoStore.load().filter(function (item) {
      return item.id === id;
    })[0];

    if (!task) {
      wx.showToast({ title: '任务不存在', icon: 'none' });
      setTimeout(function () {
        wx.navigateBack();
      }, 600);
      return;
    }

    wx.setNavigationBarTitle({ title: '编辑任务' });
    this.setData({
      id: task.id,
      title: task.title,
      note: task.note,
      date: task.date,
      dateLabel: describeDate(task.date),
      tag: task.tag,
      important: task.important
    });
  },

  onShow() {
    themeUtil.apply(this, false);
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  onDateChange(e) {
    const value = e.detail.value;
    this.setData({ date: value, dateLabel: describeDate(value) });
  },

  setQuickDate(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ date: value, dateLabel: describeDate(value) });
  },

  clearDate() {
    this.setData({ date: '', dateLabel: '未设置日期' });
  },

  selectTag(e) {
    this.setData({ tag: e.currentTarget.dataset.key });
  },

  addTag() {
    wx.showModal({
      title: '新建标签',
      editable: true,
      placeholderText: '最多 8 个字',
      confirmText: '创建',
      success: (res) => {
        if (!res.confirm) return;
        const tag = todoStore.addCustomTag(res.content);
        if (!tag) {
          wx.showToast({ title: '请输入标签名称', icon: 'none' });
          return;
        }
        this.setData({
          tags: todoStore.getTags(),
          tag: tag.key
        });
        wx.showToast({
          title: tag.existing ? '已选择已有标签' : '标签已创建',
          icon: 'none'
        });
      }
    });
  },

  onImportantChange(e) {
    this.setData({ important: e.detail.value });
  },

  save() {
    const title = (this.data.title || '').trim();
    if (!title) {
      wx.showToast({ title: '请填写任务标题', icon: 'none' });
      return;
    }
    if (this._saving) return;
    this._saving = true;

    const payload = {
      title: title,
      note: (this.data.note || '').trim(),
      date: this.data.date,
      tag: this.data.tag,
      important: this.data.important
    };

    if (this.data.id) {
      todoStore.update(this.data.id, payload);
    } else {
      todoStore.add(payload);
    }

    wx.showToast({ title: '已保存', icon: 'success', duration: 800 });
    setTimeout(() => {
      this._saving = false;
      this.back();
    }, 400);
  },

  remove() {
    if (!this.data.id) return;
    wx.showModal({
      title: '删除任务',
      content: '删除后可在「我的 → 回收站」还原或彻底删除。',
      confirmText: '删除',
      confirmColor: '#EF4444',
      success: (res) => {
        if (!res.confirm) return;
        todoStore.moveToTrash(this.data.id);
        wx.showToast({ title: '已移入回收站', icon: 'none' });
        this.back();
      }
    });
  },

  back() {
    wx.navigateBack({
      fail: () => {
        wx.switchTab({ url: '/pages/index/index' });
      }
    });
  }
});
