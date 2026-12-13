/**
 * 公众号网页授权桥接服务
 *
 * 流程：
 * 1. 小程序 web-view 打开 /oauth/start
 * 2. 服务端 302 到微信 OAuth（snsapi_userinfo）
 * 3. 微信回调 /oauth/callback?code&state
 * 4. 服务端用 code 换 access_token，再拉取昵称/头像，生成一次性 token
 * 5. 返回一个 H5 页面，通过 wx.miniProgram.navigateTo 跳回
 *    /pages/oauth-callback/oauth-callback?token=...
 * 6. 小程序用 token 请求 /api/profile 获取资料并完成登录
 *
 * 注意：这是开发用示例，生产环境请把一次性 token 放到 Redis/数据库，
 * 并增加日志脱敏、限流、HTTPS、错误告警等。
 */

const express = require('express');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const APPID = process.env.WX_OAUTH_APPID || '';
const SECRET = process.env.WX_OAUTH_SECRET || '';
const BASE_URL = (process.env.BASE_URL || '').replace(/\/+$/, '');

const STATE_TTL = 10 * 60 * 1000;
const TOKEN_TTL = 2 * 60 * 1000;
const states = new Map();
const profiles = new Map();

const configured = !!(APPID && SECRET && /^https:\/\//i.test(BASE_URL));
if (!configured) {
  console.warn('[oauth] 未完整配置 WX_OAUTH_APPID / WX_OAUTH_SECRET / BASE_URL(https)');
}

function cleanExpired() {
  const now = Date.now();
  states.forEach(function (expireAt, key) {
    if (expireAt < now) states.delete(key);
  });
  profiles.forEach(function (entry, key) {
    if (entry.expireAt < now) profiles.delete(key);
  });
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('微信接口 HTTP ' + response.status);
  }
  return response.json();
}

app.get('/health', function (req, res) {
  res.json({ ok: true, configured: configured });
});

app.get('/oauth/start', function (req, res) {
  if (!configured) {
    res.status(500).send('OAuth 服务未配置');
    return;
  }

  cleanExpired();
  const state = String(req.query.state || crypto.randomBytes(8).toString('hex')).slice(0, 64);
  states.set(state, Date.now() + STATE_TTL);

  const redirectUri = encodeURIComponent(BASE_URL + '/oauth/callback');
  const url = 'https://open.weixin.qq.com/connect/oauth2/authorize' +
    '?appid=' + encodeURIComponent(APPID) +
    '&redirect_uri=' + redirectUri +
    '&response_type=code' +
    '&scope=snsapi_userinfo' +
    '&state=' + encodeURIComponent(state) +
    '#wechat_redirect';

  res.redirect(url);
});

app.get('/oauth/callback', async function (req, res) {
  const code = String(req.query.code || '');
  const state = String(req.query.state || '');
  const expireAt = states.get(state);

  if (!code || !expireAt || expireAt < Date.now()) {
    res.status(400).send('授权已失效，请返回小程序重试');
    return;
  }
  states.delete(state);

  try {
    const tokenData = await fetchJson(
      'https://api.weixin.qq.com/sns/oauth2/access_token' +
      '?appid=' + encodeURIComponent(APPID) +
      '&secret=' + encodeURIComponent(SECRET) +
      '&code=' + encodeURIComponent(code) +
      '&grant_type=authorization_code'
    );

    if (tokenData.errcode) {
      throw new Error('换取 access_token 失败：' + tokenData.errmsg);
    }

    const userData = await fetchJson(
      'https://api.weixin.qq.com/sns/userinfo' +
      '?access_token=' + encodeURIComponent(tokenData.access_token) +
      '&openid=' + encodeURIComponent(tokenData.openid) +
      '&lang=zh_CN'
    );

    if (userData.errcode) {
      throw new Error('获取用户资料失败：' + userData.errmsg);
    }

    const oneTimeToken = crypto.randomBytes(16).toString('hex');
    profiles.set(oneTimeToken, {
      expireAt: Date.now() + TOKEN_TTL,
      profile: {
        nickname: userData.nickname || '',
        avatarUrl: (userData.headimgurl || '').replace(/^http:/i, 'https:'),
        unionid: userData.unionid || ''
      }
    });

    res.redirect(BASE_URL + '/oauth/done?token=' + oneTimeToken);
  } catch (error) {
    console.error('[oauth] callback error:', error.message);
    res.status(502).send('微信授权失败，请返回小程序重试');
  }
});

app.get('/oauth/done', function (req, res) {
  const token = String(req.query.token || '');
  const safeToken = JSON.stringify(token);
  res.type('html').send(`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>授权成功</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; background: #f5f6f8; color: #111827; text-align: center; padding: 80px 24px; }
    p { font-size: 16px; line-height: 1.7; color: #4b5563; }
  </style>
</head>
<body>
  <p id="tip">授权成功，正在返回小程序...</p>
  <script src="https://res.wx.qq.com/open/js/jweixin-1.6.0.js"></script>
  <script>
    var token = ${safeToken};
    if (window.wx && window.wx.miniProgram) {
      window.wx.miniProgram.navigateTo({
        url: '/pages/oauth-callback/oauth-callback?token=' + encodeURIComponent(token)
      });
    } else {
      document.getElementById('tip').innerText = '请返回小程序完成登录';
    }
  </script>
</body>
</html>`);
});

app.get('/api/profile', function (req, res) {
  const token = String(req.query.token || '');
  const entry = profiles.get(token);

  if (!entry || entry.expireAt < Date.now()) {
    if (entry) profiles.delete(token);
    res.status(404).json({ error: '授权已失效，请重新登录' });
    return;
  }

  profiles.delete(token);
  res.json(entry.profile);
});

app.listen(PORT, function () {
  console.log('[oauth] listening on port ' + PORT);
  if (configured) {
    console.log('[oauth] callback url: ' + BASE_URL + '/oauth/callback');
  }
});
