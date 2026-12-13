const PROFILE_KEY = 'profile';
const LOGIN_REQUEST_KEY = 'requestAuth';

function getProfile() {
  return wx.getStorageSync(PROFILE_KEY) || null;
}

function isLoggedIn() {
  const profile = getProfile();
  return !!(profile && profile.authorized);
}

// 数据页的“去登录”：切到「我的」并自动弹出登录弹窗
function goLogin() {
  wx.setStorageSync(LOGIN_REQUEST_KEY, true);
  wx.switchTab({ url: '/pages/mine/mine' });
}

function consumeLoginRequest() {
  const requested = wx.getStorageSync(LOGIN_REQUEST_KEY) === true;
  if (requested) {
    wx.removeStorageSync(LOGIN_REQUEST_KEY);
  }
  return requested;
}

module.exports = {
  getProfile: getProfile,
  isLoggedIn: isLoggedIn,
  goLogin: goLogin,
  consumeLoginRequest: consumeLoginRequest
};
