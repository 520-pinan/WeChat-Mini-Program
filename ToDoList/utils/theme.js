const STORAGE_KEY = 'themeMode';

const MODES = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' }
];

function getMode() {
  const saved = wx.getStorageSync(STORAGE_KEY);
  const matched = MODES.filter(function (mode) { return mode.value === saved; });
  return matched.length ? matched[0].value : 'system';
}

function setMode(mode) {
  wx.setStorageSync(STORAGE_KEY, mode);
}

function modeLabel(mode) {
  const matched = MODES.filter(function (item) { return item.value === mode; });
  return matched.length ? matched[0].label : '跟随系统';
}

function systemTheme() {
  try {
    if (wx.getAppBaseInfo) {
      const base = wx.getAppBaseInfo();
      if (base && base.theme) return base.theme === 'dark' ? 'dark' : 'light';
    }
    const info = wx.getSystemInfoSync();
    return info.theme === 'dark' ? 'dark' : 'light';
  } catch (error) {
    return 'light';
  }
}

function resolve(mode) {
  return mode === 'system' ? systemTheme() : mode;
}

// 统一在页面 onShow 调用：同步 data 中的 theme，并刷新导航栏 / 底部 tabBar 配色
function apply(page, isTabPage) {
  const mode = getMode();
  const theme = resolve(mode);
  const dark = theme === 'dark';

  page.setData({
    theme: theme,
    themeMode: mode,
    themeModeLabel: modeLabel(mode)
  });

  try {
    wx.setNavigationBarColor({
      frontColor: dark ? '#ffffff' : '#000000',
      backgroundColor: dark ? '#171A21' : '#FFFFFF'
    });
    wx.setBackgroundColor({
      backgroundColor: dark ? '#0F1115' : '#F5F6F8',
      backgroundColorTop: dark ? '#171A21' : '#F5F6F8',
      backgroundColorBottom: dark ? '#0F1115' : '#F5F6F8'
    });
    if (isTabPage) {
      wx.setTabBarStyle({
        color: dark ? '#8B93A1' : '#9CA3AF',
        selectedColor: dark ? '#22C55E' : '#16A34A',
        backgroundColor: dark ? '#171A21' : '#FFFFFF',
        borderStyle: dark ? 'black' : 'white'
      });
    }
  } catch (error) {
    // 低版本基础库不支持部分样式接口时忽略，不影响页面渲染
  }

  return theme;
}

module.exports = {
  MODES: MODES,
  getMode: getMode,
  setMode: setMode,
  modeLabel: modeLabel,
  apply: apply
};
