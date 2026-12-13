const dateUtil = require('./date');

const STORAGE_KEY = 'todos';
const TRASH_KEY = 'trash';
const CUSTOM_TAGS_KEY = 'customTags';

const TAGS = {
  work: { name: '工作', color: '#3B82F6', soft: '#EFF6FF' },
  life: { name: '生活', color: '#10B981', soft: '#ECFDF5' },
  study: { name: '学习', color: '#8B5CF6', soft: '#F5F3FF' },
  other: { name: '其他', color: '#F59E0B', soft: '#FFFBEB' }
};

const TAG_KEYS = ['work', 'life', 'study', 'other'];
const CUSTOM_TAG_COLORS = ['#EF4444', '#F97316', '#14B8A6', '#6366F1', '#EC4899', '#0EA5E9', '#84CC16'];

function getCustomTags() {
  let raw = [];
  try {
    raw = wx.getStorageSync(CUSTOM_TAGS_KEY);
  } catch (error) {
    raw = [];
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter(function (tag) {
    return tag && tag.key && tag.name;
  });
}

function saveCustomTags(list) {
  wx.setStorageSync(CUSTOM_TAGS_KEY, list);
}

function getTagMap() {
  const map = {};
  TAG_KEYS.forEach(function (key) {
    map[key] = TAGS[key];
  });
  getCustomTags().forEach(function (tag) {
    map[tag.key] = {
      name: tag.name,
      color: tag.color,
      soft: tag.soft || '#F3F4F6'
    };
  });
  return map;
}

function getTags() {
  const map = getTagMap();
  return Object.keys(map).map(function (key) {
    return {
      key: key,
      name: map[key].name,
      color: map[key].color
    };
  });
}

function addCustomTag(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return null;

  const tagName = trimmed.slice(0, 8);
  const allTags = getTags();
  const existing = allTags.filter(function (tag) {
    return tag.name === tagName;
  })[0];
  if (existing) {
    return {
      key: existing.key,
      name: existing.name,
      color: existing.color,
      existing: true
    };
  }

  const custom = getCustomTags();
  const key = 'custom_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const tag = {
    key: key,
    name: tagName,
    color: CUSTOM_TAG_COLORS[custom.length % CUSTOM_TAG_COLORS.length]
  };
  custom.push(tag);
  saveCustomTags(custom);
  return Object.assign({ existing: false }, tag);
}

// 兼容旧版本：把 "3月17日" 迁移为 "2026-03-17"
function normalizeDate(value) {
  if (!value || typeof value !== 'string') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const matched = value.match(/^(\d{1,2})月(\d{1,2})日$/);
  if (!matched) return '';
  const year = new Date().getFullYear();
  const month = matched[1].length < 2 ? '0' + matched[1] : matched[1];
  const day = matched[2].length < 2 ? '0' + matched[2] : matched[2];
  return year + '-' + month + '-' + day;
}

// 兼容旧版本：status/statusText 三态模型改为 done 布尔模型
function normalize(raw, index, tagMap) {
  const item = raw || {};
  const tags = tagMap || getTagMap();
  const done = typeof item.done === 'boolean' ? item.done : item.status === 'completed';
  const createdAt = item.createdAt || Date.now() + index;
  const completedAt = done ? item.completedAt || null : null;
  const id = Number(item.id);

  return {
    id: id || createdAt,
    title: (item.title || '').trim(),
    note: item.note || item.description || '',
    date: normalizeDate(item.date),
    tag: tags[item.tag] ? item.tag : 'other',
    important: !!item.important,
    done: done,
    createdAt: createdAt,
    completedAt: completedAt
  };
}

function load() {
  let raw = [];
  try {
    raw = wx.getStorageSync(STORAGE_KEY);
  } catch (error) {
    raw = [];
  }
  if (!Array.isArray(raw)) return [];
  const tagMap = getTagMap();
  return raw.map(function (item, index) {
    return normalize(item, index, tagMap);
  }).filter(function (item) {
    return !!item.title;
  });
}

function save(list) {
  wx.setStorageSync(STORAGE_KEY, list);
}

function getTrash() {
  let raw = [];
  try {
    raw = wx.getStorageSync(TRASH_KEY);
  } catch (error) {
    raw = [];
  }
  if (!Array.isArray(raw)) return [];

  const tagMap = getTagMap();
  return raw.map(function (item, index) {
    const task = normalize(item, index, tagMap);
    return Object.assign({}, task, {
      deletedAt: Number(item.deletedAt) || Date.now()
    });
  }).filter(function (item) {
    return !!item.title;
  }).sort(function (a, b) {
    return b.deletedAt - a.deletedAt;
  });
}

function saveTrash(list) {
  wx.setStorageSync(TRASH_KEY, list);
}

function moveToTrash(id) {
  const targetId = Number(id);
  const list = load();
  const task = list.filter(function (item) {
    return item.id === targetId;
  })[0];
  if (!task) return false;

  save(list.filter(function (item) {
    return item.id !== targetId;
  }));

  const trash = getTrash();
  trash.unshift(Object.assign({}, task, {
    deletedAt: Date.now()
  }));
  saveTrash(trash);
  return true;
}

function restore(id) {
  const targetId = Number(id);
  const trash = getTrash();
  const task = trash.filter(function (item) {
    return item.id === targetId;
  })[0];
  if (!task) return false;

  saveTrash(trash.filter(function (item) {
    return item.id !== targetId;
  }));

  const list = load();
  if (!list.some(function (item) { return item.id === targetId; })) {
    const restored = Object.assign({}, task);
    delete restored.deletedAt;
    list.unshift(restored);
    save(list);
  }
  return true;
}

function deleteForever(id) {
  const targetId = Number(id);
  saveTrash(getTrash().filter(function (item) {
    return item.id !== targetId;
  }));
}

function clearTrash() {
  wx.removeStorageSync(TRASH_KEY);
}

function getTrashCount() {
  return getTrash().length;
}

function add(fields) {
  const list = load();
  const created = Date.now();
  const task = normalize({
    id: created,
    title: fields.title,
    note: fields.note,
    date: fields.date,
    tag: fields.tag,
    important: fields.important,
    done: false,
    createdAt: created
  }, 0);
  list.unshift(task);
  save(list);
  return task;
}

function update(id, fields) {
  const targetId = Number(id);
  const list = load().map(function (item) {
    if (item.id !== targetId) return item;
    return normalize({
      id: item.id,
      title: fields.title,
      note: fields.note,
      date: fields.date,
      tag: fields.tag,
      important: fields.important,
      done: item.done,
      createdAt: item.createdAt,
      completedAt: item.completedAt
    }, 0);
  });
  save(list);
  return list;
}

function remove(id) {
  const targetId = Number(id);
  save(load().filter(function (item) {
    return item.id !== targetId;
  }));
}

function toggleDone(id) {
  const targetId = Number(id);
  let done = false;
  const list = load().map(function (item) {
    if (item.id !== targetId) return item;
    done = !item.done;
    item.done = done;
    item.completedAt = done ? Date.now() : null;
    return item;
  });
  save(list);
  return done;
}

function toggleImportant(id) {
  const targetId = Number(id);
  const list = load().map(function (item) {
    if (item.id !== targetId) return item;
    item.important = !item.important;
    return item;
  });
  save(list);
}

function clearDone() {
  const list = load();
  const doneList = list.filter(function (item) {
    return item.done;
  });
  if (!doneList.length) return 0;

  const trash = getTrash();
  doneList.forEach(function (task) {
    trash.unshift(Object.assign({}, task, {
      deletedAt: Date.now()
    }));
  });
  saveTrash(trash);
  save(list.filter(function (item) {
    return !item.done;
  }));
  return doneList.length;
}

function clearAll() {
  wx.removeStorageSync(STORAGE_KEY);
  wx.removeStorageSync(TRASH_KEY);
  wx.removeStorageSync(CUSTOM_TAGS_KEY);
}

// 把展示需要的字段一次性算好，页面里不再重复拼装
function decorate(task) {
  const tagMap = getTagMap();
  const tag = tagMap[task.tag] || TAGS.other;
  const diff = task.date ? dateUtil.diffDays(task.date, dateUtil.todayKey()) : 0;
  const overdue = !task.done && !!task.date && diff < 0;
  let dateLabel = '无日期';

  if (task.date) {
    dateLabel = overdue ? '逾期 ' + Math.abs(diff) + ' 天' : dateUtil.relativeLabel(task.date);
  }

  return Object.assign({}, task, {
    tagName: tag.name,
    tagColor: tag.color,
    tagSoft: tag.soft,
    dateLabel: dateLabel,
    overdue: overdue
  });
}

function getStats(list) {
  list = list || load();
  const today = dateUtil.todayKey();
  const total = list.length;
  const doneList = list.filter(function (item) { return item.done; });
  const done = doneList.length;
  const todayTasks = list.filter(function (item) { return item.date === today; });
  const todayDone = todayTasks.filter(function (item) { return item.done; }).length;
  const completedToday = doneList.filter(function (item) {
    return item.completedAt && dateUtil.toKey(new Date(item.completedAt)) === today;
  }).length;

  const completedDays = {};
  doneList.forEach(function (item) {
    if (item.completedAt) {
      completedDays[dateUtil.toKey(new Date(item.completedAt))] = true;
    }
  });

  let streak = 0;
  let cursor = today;
  if (!completedDays[cursor]) cursor = dateUtil.addDays(cursor, -1);
  while (completedDays[cursor]) {
    streak += 1;
    cursor = dateUtil.addDays(cursor, -1);
  }

  const last7 = dateUtil.lastNDays(7).map(function (day) {
    const count = doneList.filter(function (item) {
      return item.completedAt &&
        dateUtil.toKey(new Date(item.completedAt)) === day.key;
    }).length;
    return Object.assign({}, day, { count: count });
  });
  const maxCount = Math.max.apply(null, last7.map(function (day) { return day.count; }).concat([1]));
  last7.forEach(function (day) {
    day.bar = day.count === 0 ? 0 : Math.max(16, Math.round((day.count / maxCount) * 120));
  });

  const tagCounts = {};
  list.forEach(function (item) {
    tagCounts[item.tag] = (tagCounts[item.tag] || 0) + 1;
  });
  const tags = getTags().map(function (tag) {
    const count = tagCounts[tag.key] || 0;
    return {
      key: tag.key,
      name: tag.name,
      color: tag.color,
      count: count,
      percent: total ? Math.round((count / total) * 100) : 0
    };
  }).filter(function (tag) {
    return tag.count > 0;
  });

  return {
    total: total,
    done: done,
    pending: total - done,
    todayTotal: todayTasks.length,
    todayDone: todayDone,
    todayPending: todayTasks.length - todayDone,
    completedToday: completedToday,
    todayRate: todayTasks.length ? Math.round((todayDone / todayTasks.length) * 100) : 0,
    rate: total ? Math.round((done / total) * 100) : 0,
    streak: streak,
    weekDone: last7.reduce(function (sum, day) { return sum + day.count; }, 0),
    last7: last7,
    tags: tags
  };
}

// 启动时把旧数据一次性迁移到新模型
function migrate() {
  let raw = [];
  try {
    raw = wx.getStorageSync(STORAGE_KEY);
  } catch (error) {
    raw = [];
  }
  if (Array.isArray(raw) && raw.length) {
    save(load());
  }
}

module.exports = {
  TAGS: TAGS,
  TAG_KEYS: TAG_KEYS,
  getTags: getTags,
  addCustomTag: addCustomTag,
  load: load,
  save: save,
  add: add,
  update: update,
  remove: remove,
  toggleDone: toggleDone,
  toggleImportant: toggleImportant,
  clearDone: clearDone,
  clearAll: clearAll,
  getTrash: getTrash,
  moveToTrash: moveToTrash,
  restore: restore,
  deleteForever: deleteForever,
  clearTrash: clearTrash,
  getTrashCount: getTrashCount,
  decorate: decorate,
  getStats: getStats,
  migrate: migrate
};
