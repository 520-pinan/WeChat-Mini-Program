Page({
  onLoad() {
    // 开屏动画结束后直接进入首页，登录/授权只在「我的」中按需发起
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/index/index',
        fail: () => {
          wx.reLaunch({ url: '/pages/index/index' });
        }
      });
    }, 900);
  }
});
