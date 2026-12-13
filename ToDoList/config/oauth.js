// 登录/授权方式：
// 'profile' —— 微信官方头像昵称填写（用户选择头像、确认昵称；无需后端）
// 'oauth'   —— 公众号网页授权（点一次“允许”后自动获取；需要 server/ 与域名配置）
module.exports = {
  mode: 'profile',

  // 仅 mode 为 'oauth' 时使用：公众号网页授权后端地址（必须 HTTPS）
  // 例如：'https://todo.example.com'
  apiBase: ''
};
