const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function pad(value) {
  return value < 10 ? '0' + value : '' + value;
}

function toKey(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function todayKey() {
  return toKey(new Date());
}

function parseKey(key) {
  if (!key || typeof key !== 'string') return null;
  const parts = key.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return isNaN(date.getTime()) ? null : date;
}

function addDays(key, days) {
  const date = parseKey(key) || new Date();
  date.setDate(date.getDate() + days);
  return toKey(date);
}

function diffDays(aKey, bKey) {
  const a = parseKey(aKey);
  const b = parseKey(bKey);
  if (!a || !b) return 0;
  return Math.round((a.getTime() - b.getTime()) / DAY_MS);
}

function weekday(key) {
  const date = parseKey(key);
  return date ? WEEKDAYS[date.getDay()] : '';
}

function displayKey(key) {
  const date = parseKey(key);
  if (!date) return '未设置日期';
  return (date.getMonth() + 1) + '月' + date.getDate() + '日';
}

function relativeLabel(key) {
  if (!key) return '无日期';
  const diff = diffDays(key, todayKey());
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  if (diff === -1) return '昨天';
  return displayKey(key);
}

function isPast(key) {
  return !!key && diffDays(key, todayKey()) < 0;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

function nextWeekday(key, target) {
  const date = parseKey(key) || new Date();
  const diff = (target - date.getDay() + 7) % 7 || 7;
  return addDays(key || toKey(date), diff);
}

function monthLabel(year, month) {
  return year + '年' + month + '月';
}

// 生成 6 行 × 7 列（42 格）的月历，以周日为一周起点
function buildMonth(year, month) {
  const first = new Date(year, month - 1, 1);
  const start = new Date(year, month - 1, 1 - first.getDay());
  const today = todayKey();
  const days = [];

  for (let i = 0; i < 42; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toKey(date);
    days.push({
      key: key,
      day: date.getDate(),
      inMonth: date.getMonth() === month - 1,
      isToday: key === today
    });
  }
  return days;
}

function lastNDays(n) {
  const result = [];
  const base = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const key = toKey(date);
    result.push({
      key: key,
      label: WEEKDAYS[date.getDay()],
      isToday: key === todayKey()
    });
  }
  return result;
}

module.exports = {
  toKey: toKey,
  todayKey: todayKey,
  parseKey: parseKey,
  addDays: addDays,
  diffDays: diffDays,
  weekday: weekday,
  displayKey: displayKey,
  relativeLabel: relativeLabel,
  isPast: isPast,
  greeting: greeting,
  nextWeekday: nextWeekday,
  monthLabel: monthLabel,
  buildMonth: buildMonth,
  lastNDays: lastNDays
};
