# 公众号网页授权桥接服务

小程序本身无法自动获取真实微信头像昵称。此服务用**认证服务号网页授权**获取资料，再通过一次性 token 交给小程序，实现“点击授权后自动获取”，无需用户手动选头像/填昵称。

## 前置条件（缺一不可）

1. **认证服务号**（订阅号不支持 `snsapi_userinfo` 网页授权）。
2. 服务号已配置**网页授权域名**（公众号后台 → 设置与开发 → 公众号设置 → 功能设置 → 网页授权域名）。
3. 一个 **HTTPS 域名** 和 Node.js 18+ 服务器，用于部署本服务。
4. 小程序后台配置：
   - 开发管理 → 服务器域名 → **request 合法域名**：本服务域名；
   - 开发管理 → 服务器域名 → **业务域名**：本服务域名（`web-view` 需要）。
5. 小程序需具备 `web-view` 能力。**个人主体小程序通常无法配置业务域名/web-view**，这种情况下需要在 `config/oauth.js` 切回 `mode: 'profile'`，使用官方 `chooseAvatar` + `nickname` 填写能力。
6. 若要把公众号资料与小程序用户绑定，建议把公众号和小程序绑定到同一个**开放平台**账号，以获取 `unionid`；否则公众号 openid 与小程序 openid 不是同一个标识。

## 部署

```bash
cd server
npm install
cp .env.example .env
# 编辑 .env，填入服务号 AppID/AppSecret 和 https 地址
npm start
```

建议使用 pm2 / systemd 托管，并用 Nginx 配置 HTTPS 反向代理到 `127.0.0.1:3000`。

`.env` 示例：

```env
WX_OAUTH_APPID=wx1234567890abcdef
WX_OAUTH_SECRET=服务号AppSecret
BASE_URL=https://todo.example.com
PORT=3000
```

健康检查：`GET https://todo.example.com/health`。

## 小程序侧配置

编辑 [config/oauth.js](../config/oauth.js)：

```js
module.exports = {
  mode: 'oauth',
  apiBase: 'https://todo.example.com'
};
```

要求：

- 必须是 `https://`；
- 必须与小程序后台的 request 合法域名、业务域名一致；
- 不要带末尾 `/`。

配置后：
1. 「我的 → 微信授权登录」→ 勾选隐私协议；
2. 打开 `pages/oauth/oauth` 的 `web-view`；
3. 服务端 302 到微信 OAuth，用户点“允许”；
4. 服务端换取昵称/头像，生成一次性 token；
5. H5 页面通过 `wx.miniProgram.navigateTo` 回到 `pages/oauth-callback/oauth-callback`；
6. 小程序用 token 请求 `/api/profile`，保存资料并登录。

如果 `mode` 不是 `oauth`，或 `apiBase` 为空，小程序不会进入 OAuth 流程：默认 `profile` 模式使用微信官方头像昵称填写；`mode: 'oauth'` 但 `apiBase` 为空时只提示未配置，不会自动降级。

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查 |
| GET | `/oauth/start?state=` | 302 到微信网页授权 |
| GET | `/oauth/callback?code=&state=` | 微信回调，换取资料 |
| GET | `/oauth/done?token=` | H5 返回小程序页 |
| GET | `/api/profile?token=` | 一次性 token 换取资料 |

## 生产注意事项

- 示例把一次性 token 存在内存 `Map`，重启即失效；生产请使用 Redis/数据库，并设置 TTL。
- 校验 `state` 防 CSRF；示例已做 10 分钟过期。
- `token` 一次性使用，2 分钟过期。
- 不要把 `AppSecret` 写进小程序代码或提交到 Git。
- 服务端不持久化头像昵称；如需要保存，请更新隐私协议并告知用户。
- 用户拒绝授权时微信不会返回 code，小程序应保持未登录。
- 需在微信公众平台配置《用户隐私保护指引》，说明公众号网页授权收集头像昵称的用途。
