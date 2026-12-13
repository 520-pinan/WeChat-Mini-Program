# 待办清单 · 微信小程序

一个专注、克制的本地待办清单小程序。支持任务、日期、标签、星标、日历、统计、回收站与微信授权登录；**未登录时所有任务数据隐藏，登录后才加载本机数据**。

- 当前版本：`v1.0.0`
- AppID：`替换为自己的AppID`
- 基础库：`3.15.0`
- 页面数量：10 个（4 个 tabBar 页 + 6 个功能/流程页）
- 数据存储：微信小程序本地 Storage
- 云端同步：暂未接入

## 效果展示

### 启动与未登录

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/splash.png" width="220" alt="启动页效果" /><br /><sub>启动页：绿色渐变与 Logo</sub></td>
    <td align="center"><img src="docs/screenshots/home-logged-out.png" width="220" alt="未登录首页效果" /><br /><sub>未登录首页：登录引导</sub></td>
    <td align="center"><img src="docs/screenshots/mine-logged-out.png" width="220" alt="未登录我的页面效果" /><br /><sub>未登录我的：仅保留登录与基础设置</sub></td>
  </tr>
</table>

### 登录后

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" width="240" alt="首页效果" /><br /><sub>首页：今日进度与任务列表</sub></td>
    <td align="center"><img src="docs/screenshots/calendar.png" width="240" alt="日历效果" /><br /><sub>日历：月历与当日任务</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/statistics.png" width="240" alt="统计效果" /><br /><sub>统计：完成率、趋势与标签分布</sub></td>
    <td align="center"><img src="docs/screenshots/mine.png" width="240" alt="我的页面效果" /><br /><sub>我的：资料、回收站与数据管理</sub></td>
  </tr>
</table>

## 目录

- [效果展示](#效果展示)
- [1. 功能特性](#1-功能特性)
- [2. 技术栈与环境](#2-技术栈与环境)
- [3. 快速开始](#3-快速开始)
- [4. 目录结构](#4-目录结构)
- [5. 页面与路由](#5-页面与路由)
- [6. 核心机制](#6-核心机制)
- [7. 数据模型](#7-数据模型)
- [8. 微信授权](#8-微信授权)
- [9. OAuth 服务端（可选）](#9-oauth-服务端可选)
- [10. 隐私与合规](#10-隐私与合规)
- [11. 已知限制](#11-已知限制)
- [12. 常见问题](#12-常见问题)
- [13. 开发约定](#13-开发约定)
- [14. 手动验收清单](#14-手动验收清单)

## 1. 功能特性

| 模块 | 能力 |
| --- | --- |
| 首页 | 问候语、日期、今日进度、筛选（全部/今天/重要/已完成）、待办与已完成分组、勾选完成、星标、左滑删除、长按删除、新建任务 |
| 任务编辑 | 标题、备注、日期（今天/明天/下周一/自定义/不设日期）、内置标签、自定义标签、标记重要、保存、删除 |
| 回收站 | 删除任务先二次确认，再移入回收站；支持还原、彻底删除、清空回收站；「清除已完成」也会移入回收站 |
| 日历 | 6×7 月历、上/下月、回到今天、任务圆点、点选日期查看任务、按日期新建 |
| 统计 | 总完成率、今日完成、连续完成天数、近 7 天完成柱状图、标签分布（含自定义标签） |
| 我的 | 登录/未登录状态、微信授权登录弹窗、只读头像昵称、任务统计入口、回收站入口、外观切换、清除已完成、清空所有数据、关于、隐私协议、退出登录 |
| 主题 | 跟随系统 / 浅色 / 深色，导航栏与 tabBar 同步切换 |
| 隐私 | 站内隐私协议、授权前勾选、退出登录清除本机资料、OAuth 服务端不持久化资料 |

### 删除与回收站

- 首页任务行左滑超过约 30px，露出垃圾桶图标；
- 点击图标弹出二次确认；
- 确认后从首页移除，写入 `trash`，可在「我的 → 回收站」还原或彻底删除；
- 长按任务行、任务详情页删除、批量「清除已完成」走同一套回收站逻辑；
- 彻底删除、清空回收站都会再次确认；
- 回收站仅登录后可见。

### 自定义标签

- 内置 4 个标签：工作、生活、学习、其他；
- 任务编辑页点「＋ 自定义」，输入最多 8 个字即可创建并立即选中；
- 同名标签自动复用，不会重复创建；
- 自定义标签保存在 `customTags`，颜色自动分配；
- 首页、日历、统计标签分布都会显示自定义标签。

## 2. 技术栈与环境

- 原生微信小程序：WXML / WXSS / JavaScript
- 无第三方 UI 框架、无小程序端 npm 依赖
- 本地 Storage 持久化
- 可选后端：Node.js 18+、Express 4、dotenv
- 开发工具：微信开发者工具
- 基础库要求：`3.15.0` 及以上（`web-view`、`wx.login`、`wx.setTabBarStyle` 等）

## 3. 快速开始

1. 用微信开发者工具导入项目根目录。
2. AppID 替换为自己的小程序 AppID 后再编译。
3. 基础库选择 `3.15.0` 或更高版本。
4. 直接编译：启动页展示 900ms 后进入首页；未登录时首页、日历、统计只显示登录引导。
5. 默认授权方式为**微信官方头像昵称填写**，无需后端即可登录并保存任务。
6. 如需“一次授权自动获取真实头像昵称”，再按 [8. 微信授权](#8-微信授权) 与 [9. OAuth 服务端（可选）](#9-oauth-服务端可选) 部署公众号 OAuth 服务。

> 小程序端没有构建步骤；`server/` 是独立的可选 Node 服务，不参与小程序代码包。

## 4. 目录结构

```text
ToDoList/
├─ app.js                         # 启动：任务数据归一化、旧 userInfo → profile
├─ app.json                       # 10 个页面、window、4 个 tabBar
├─ app.wxss                       # 设计变量（浅/深色）、卡片、按钮、空状态、通用行
├─ project.config.json            # AppID、基础库、编译选项、packOptions
├─ project.private.config.json    # 开发者工具本地配置（已 gitignore）
├─ sitemap.json
├─ README.md
├─ PRIVACY.md                     # 隐私协议草稿与公众平台配置清单
├─ config/
│  └─ oauth.js                    # 授权模式 mode、公众号后端 apiBase
├─ docs/
│  └─ screenshots/                # README 效果展示图
├─ images/                        # 8 张 81×81 tabBar 图标
├─ pages/
│  ├─ splash/                     # 开屏
│  ├─ privacy/                    # 站内隐私协议
│  ├─ oauth/                      # web-view 公众号授权
│  ├─ oauth-callback/             # 授权回调，换取资料并登录
│  ├─ trash/                      # 回收站
│  ├─ index/                      # 首页
│  ├─ task-detail/                # 新建/编辑任务
│  ├─ calendar/                   # 日历
│  ├─ statistics/                 # 统计
│  └─ mine/                       # 我的
├─ server/                        # 可选：公众号授权桥接服务
│  ├─ index.js
│  ├─ package.json
│  ├─ .env.example
│  └─ README.md
└─ utils/
   ├─ date.js                     # 日期、月历、相对日期、近 N 天
   ├─ todos.js                    # 任务、标签、回收站、统计
   ├─ theme.js                    # 主题解析与导航栏/tabBar 应用
   ├─ auth.js                     # 登录状态、去登录
   └─ oauth.js                    # OAuth 地址与资料请求
```

`docs/`、`README.md`、`PRIVACY.md`、`server/` 已在 `project.config.json` 的 `packOptions.ignore` 中排除，不会进入小程序代码包。

## 5. 页面与路由

| 路由 | 页面 | 导航栏标题 | 入口 | 说明 |
| --- | --- | --- | --- | --- |
| `pages/splash/splash` | 开屏 | 自定义 | 启动 | 绿色渐变 + Logo，900ms 后 `switchTab` 首页 |
| `pages/privacy/privacy` | 隐私协议 | 用户隐私保护协议 | 我的、登录弹窗 | 站内协议全文 |
| `pages/oauth/oauth` | 公众号授权 | 微信授权 | 我的（`mode: oauth`） | `web-view` 打开后端 OAuth |
| `pages/oauth-callback/oauth-callback` | 授权回调 | 微信登录 | OAuth 完成后 | 一次性 token 换资料并登录 |
| `pages/trash/trash` | 回收站 | 回收站 | 我的 | 还原/彻底删除/清空 |
| `pages/index/index` | 首页 | 待办清单 | tabBar | 进度、筛选、任务列表 |
| `pages/task-detail/task-detail` | 新建/编辑任务 | 新建任务/编辑任务 | 首页、日历 | 可带 `id` 或 `date` |
| `pages/calendar/calendar` | 日历 | 日历 | tabBar | 月历与当日任务 |
| `pages/statistics/statistics` | 统计 | 统计 | tabBar | 完成率、趋势、标签分布 |
| `pages/mine/mine` | 我的 | 我的 | tabBar | 登录、统计、外观、回收站、数据管理 |

tabBar 仅 4 项：首页、日历、统计、我的。其余页面通过 `navigateTo` 进入。

## 6. 核心机制

### 6.1 启动与登录门禁

1. `app.js` 启动时调用 `todoStore.migrate()`，把旧任务字段归一化；若存在旧版 `userInfo` 且没有 `profile`，迁移为 `{ nickname, avatarUrl, authorized: true }`。
2. 首页、日历、统计、我的、回收站、任务编辑都会检查 `auth.isLoggedIn()`；判断依据是 `profile.authorized === true`。
3. 未登录时：
   - 首页、日历、统计只显示登录引导，不读取/展示任务；
   - 我的隐藏任务统计、回收站和数据管理，只保留登录入口、外观、关于、隐私；
   - 任务编辑页直接引导去「我的」登录。
4. 数据页的「去登录」调用 `auth.goLogin()`：写入一次性 `requestAuth`，`switchTab` 到我的；我的 `onShow` 消费该标记并自动打开登录弹窗。
5. 退出登录：清除 `profile`、`session` 及旧字段，停留在「我的」并显示未登录；任务、回收站、自定义标签仍保存在本机，但立即从所有页面隐藏。

### 6.2 授权方式

授权方式由 [config/oauth.js](config/oauth.js) 的 `mode` 决定：

```js
module.exports = {
  mode: 'profile', // 'profile' | 'oauth'
  apiBase: ''      // 仅 oauth 模式使用，必须是 HTTPS
};
```

| 模式 | 行为 | 是否需要后端 | 用户操作 |
| --- | --- | --- | --- |
| `profile`（默认） | 微信官方头像昵称填写：`chooseAvatar` + `type="nickname"` | 否 | 选头像、确认昵称 |
| `oauth` | 公众号网页授权，`web-view` → 服务端 → 回调 | 是 | 微信授权页点一次“允许” |

`profile` 模式流程：

1. 我的 → 微信授权登录 → 勾选隐私协议；
2. 进入“确认微信资料”；
3. 选择微信头像、确认昵称；
4. `wx.login` 获取 code，保存 `profile` 与 `session`；
5. 登录完成，返回「我的」。

`oauth` 模式流程：

1. 我的 → 微信授权登录 → 勾选隐私协议；
2. 校验 `apiBase` 为 HTTPS，否则弹窗提示未配置，不降级；
3. 写入 10 分钟有效的 `oauthConsent`，进入 `pages/oauth/oauth`；
4. `web-view` 打开后端 `/oauth/start`，302 到微信 `snsapi_userinfo`；
5. 用户点“允许”，后端换取昵称/头像，生成一次性 token；
6. H5 通过 `wx.miniProgram.navigateTo` 回到 `pages/oauth-callback/oauth-callback`；
7. 回调页用 token 请求 `/api/profile`，保存 `profile` 并完成登录。

> 微信自 2022 年起不再允许小程序 API 直接返回真实头像昵称。`profile` 模式必须由用户选择/确认；只有公众号网页授权可以一次授权自动获取，但需要认证服务号、HTTPS 后端和 `web-view` 业务域名。

### 6.3 任务与删除

- 任务字段、标签、统计都在 [utils/todos.js](utils/todos.js) 中集中处理。
- 首页筛选：全部 / 今天 / 重要 / 已完成；待办按日期、星标、创建时间排序。
- 今日进度：`todayDone / todayTotal`；没有今日任务时提示“今天还没有安排任务”。
- 左滑删除：`touchstart` 记录起点，`touchend` 判断横向位移 > 30px 且横向大于纵向；同一时间只展开一行；右滑或点击收起。
- 删除确认后调用 `todoStore.moveToTrash(id)`，不再直接 `remove`。
- 长按、任务详情删除、批量清除已完成均进入回收站。
- 回收站数据独立存放在 `trash`，带 `deletedAt`；还原时写回 `todos`，彻底删除只删除 `trash` 中的记录。

### 6.4 自定义标签

- 内置标签定义在 `utils/todos.js` 的 `TAGS`；
- 自定义标签存于 `customTags`，key 为 `custom_<时间戳><随机串>`；
- `addCustomTag(name)` 会 trim、截断到 8 个字、同名复用；
- 颜色从调色板循环分配；
- `getTags()` 返回内置 + 自定义标签；
- `getStats()` 的标签分布按实际任务标签聚合，因此自定义标签也会出现在统计页。

### 6.5 主题

- `themeMode` 支持 `system` / `light` / `dark`；
- 每个页面 `onShow` 调用 `themeUtil.apply(page, isTabPage)`；
- 同时更新页面 `theme`、导航栏颜色、背景色；tab 页额外更新 tabBar；
- 根节点使用 `theme-{{theme}}`，配合 `app.wxss` 中的 CSS 变量。

### 6.6 日历与统计

- 日历生成 42 格（6×7），以周日为一周起点；
- 切换月份时：本月含今天则选今天，否则选 1 号；
- 任务圆点：有未完成任务为绿色，全部完成为灰色；
- 统计口径：
  - 完成率 = 已完成 / 总数；
  - 今日完成 = `completedAt` 落在今天的任务数；
  - 连续天数 = 从今天（或昨天）向前连续有完成记录的天数；
  - 近 7 天 = 按 `completedAt` 统计每天完成数。

## 7. 数据模型

### 7.1 任务

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `number` | `Date.now()`，创建后不变 |
| `title` | `string` | 必填，最多 60 字 |
| `note` | `string` | 备注，最多 300 字 |
| `date` | `string` | `YYYY-MM-DD`，空字符串表示无日期 |
| `tag` | `string` | 内置 key 或 `custom_*` |
| `important` | `boolean` | 是否星标 |
| `done` | `boolean` | 是否完成 |
| `createdAt` | `number` | 创建时间戳 |
| `completedAt` | `number \| null` | 完成时间戳 |

回收站中的任务在任务字段基础上增加 `deletedAt`。

### 7.2 标签

| key | 名称 | 颜色 |
| --- | --- | --- |
| `work` | 工作 | `#3B82F6` |
| `life` | 生活 | `#10B981` |
| `study` | 学习 | `#8B5CF6` |
| `other` | 其他 | `#F59E0B` |

自定义标签：`{ key, name, color }`，保存在 `customTags`。

### 7.3 本地存储

| 键 | 类型 | 说明 |
| --- | --- | --- |
| `todos` | `Array` | 任务列表 |
| `trash` | `Array` | 回收站，任务快照 + `deletedAt` |
| `customTags` | `Array` | 自定义标签 |
| `profile` | `{ nickname, avatarUrl, authorized }` | 登录资料；`authorized` 决定是否登录 |
| `session` | `{ code, createdAt }` | `wx.login` 返回的 code，仅本机保存，未换取 openid |
| `themeMode` | `string` | `system` / `light` / `dark` |
| `requestAuth` | `boolean` | 去登录的一次性标记 |
| `oauthConsent` | `number` | OAuth 授权前勾选协议的时间戳，10 分钟有效 |
| `oauthState` | `string` | OAuth state，回调完成后清除 |

旧版本兼容：`userInfo`、`isLoggedIn`、任务 `status` / `description`、`3月17日` 日期格式会在启动或读取时迁移/归一化。

> 当前没有云开发环境，以上数据全部保存在当前设备；卸载小程序、清除缓存会丢失。

## 8. 微信授权

### 8.1 两种模式对比

| 项目 | `profile` | `oauth` |
| --- | --- | --- |
| 默认 | 是 | 否 |
| 真实资料 | 用户确认后真实 | 微信返回真实 |
| 一次授权 | 否，头像/昵称分别操作 | 是 |
| 后端 | 不需要 | 需要 |
| 适用 | 个人主体、无后端 | 认证服务号、可配置业务域名 |

### 8.2 启用公众号 OAuth

1. 准备认证服务号、HTTPS 域名、Node.js 18+ 服务器；
2. 按 [server/README.md](server/README.md) 部署 `server/`；
3. 配置服务号网页授权域名；
4. 小程序后台配置 request 合法域名与业务域名（`web-view` 必需）；
5. 修改 `config/oauth.js`：

```js
module.exports = {
  mode: 'oauth',
  apiBase: 'https://你的后端域名'
};
```

6. 重新编译。

若 `mode: 'oauth'` 但 `apiBase` 为空，登录会提示未配置，不会自动降级到官方填写；需要切回 `profile`。

### 8.3 限制

- 个人主体小程序通常无法配置业务域名，也就无法使用 `web-view` 这条自动授权链路；
- 公众号 openid 与小程序 openid 不同；绑定同一用户需要开放平台 `unionid`，当前未实现账号绑定；
- 服务端示例用内存保存一次性 token，重启即失效；生产环境应使用 Redis/数据库。

## 9. OAuth 服务端（可选）

目录：`server/`，不会打包进小程序。

### 9.1 启动

```bash
cd server
npm install
cp .env.example .env
# 编辑 .env
npm start
```

### 9.2 环境变量

```env
WX_OAUTH_APPID=服务号AppID
WX_OAUTH_SECRET=服务号AppSecret
BASE_URL=https://你的后端域名
PORT=3000
```

### 9.3 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查 |
| GET | `/oauth/start?state=` | 302 到微信网页授权 |
| GET | `/oauth/callback?code=&state=` | 微信回调，换取资料 |
| GET | `/oauth/done?token=` | H5 返回小程序 |
| GET | `/api/profile?token=` | 一次性 token 换取资料 |

### 9.4 安全

- `AppSecret` 只放在服务端 `.env`，不要写进小程序代码或提交到 Git；
- state 10 分钟过期，token 2 分钟且一次性；
- 生产环境增加 HTTPS、限流、日志脱敏、Redis/数据库存储；
- 用户拒绝授权时保持未登录。

详细部署、域名与公众号配置见 [server/README.md](server/README.md)。

## 10. 隐私与合规

- 站内协议：[pages/privacy/privacy.wxml](pages/privacy/privacy.wxml)；
- 仓库协议草稿：[PRIVACY.md](PRIVACY.md)；
- 数据默认仅保存在本机；OAuth 模式下头像昵称会经过自建后端一次性转发，服务端不持久化；
- 退出登录会清除本机 `profile`、`session` 和旧头像文件；
- “清空所有数据”会删除任务、回收站、自定义标签，不会自动退出登录；
- 正式发布前需要在微信公众平台配置《用户隐私保护指引》，并与实际收集行为保持一致；
- 协议与配置清单是开发草稿，正式上线前需按实际主体、联系方式和法务要求审核。

## 11. 已知限制

1. **未接入云数据库**：没有云开发环境 ID，任务、回收站、自定义标签只在本机，无法多设备同步。
2. **未建立真实账号体系**：`wx.login` 的 code 只保存，没有 `code2Session`、openid 或服务端会话。
3. **退出登录不删除数据**：任务仍在本机，退出后隐藏；同一设备重新登录仍会看到同一份数据，尚未按用户隔离。
4. **OAuth 需要基础设施**：认证服务号、HTTPS 后端、网页授权域名、request/业务域名缺一不可；个人主体通常无法使用。
5. **官方填写需要两次操作**：选择头像、确认昵称由微信平台限制，无法合并为一次授权。
6. **未绑定 unionid**：公众号资料与小程序用户没有做账号关联。
7. **功能范围**：没有提醒、重复任务、附件、全文搜索。
8. **自定义标签管理有限**：可以创建和复用，但暂不支持重命名/删除单个标签。
9. **回收站不自动清理**：需要手动彻底删除或清空。
10. **主题切换在页面 `onShow` 时生效**：应用运行中切换系统主题，需要重新进入页面。
11. **无自动化测试**：当前以手动验收为主。
12. **旧数据迁移有限**：旧任务的完成时间无法还原，可能不计入连续天数。

## 12. 常见问题

### 12.1 删除 `pages/login` 后仍报 `ENOENT .../pages/login/login.wxss`

这是微信开发者工具的增量编译缓存或自定义编译条件仍指向旧页面，不是仓库里还有引用。处理：

1. 关闭模拟器；
2. 工具 → 清缓存 → 全部清除；
3. 重新打开项目；
4. 检查编译模式是否为「普通编译」，删除指向 `pages/login/login` 的自定义条件；
5. 仍不行时删除本地 `project.private.config.json` 让工具重新生成。

当前 `app.json` 只注册 10 个页面，不含 `pages/login`。

### 12.2 为什么头像/昵称要选两次？

当前默认是 `profile` 模式，微信官方要求用户自己选择头像、确认昵称。若想一次授权同时获取，需要切换到 `oauth` 模式并部署公众号后端。

### 12.3 OAuth 登录提示未配置

检查：

- `config/oauth.js` 的 `mode` 是否为 `'oauth'`；
- `apiBase` 是否为 HTTPS 地址；
- `server/` 是否已部署、`/health` 是否正常；
- 小程序 request 合法域名、业务域名是否配置；
- 公众号网页授权域名是否配置。

### 12.4 退出登录后任务还在吗？

在。退出只清除登录状态与微信资料，任务、回收站、自定义标签仍保存在本机但立即隐藏。需要删除请使用「清空所有数据」；需要保留但换人使用，目前没有按用户隔离。

### 12.5 数据能同步到云端吗？

暂不能。代码中未接入 `wx.cloud` 或云数据库；需要先创建云开发环境并实现 `users` / `todos` 集合同步。

### 12.6 tabBar 图标不显示

- 确认 `images/` 下 8 张 PNG 存在（81×81）；
- 清除开发者工具缓存并重新编译；
- 检查 `app.json` 的 `iconPath` / `selectedIconPath` 路径大小写。

## 13. 开发约定

- 任务读写统一走 [utils/todos.js](utils/todos.js)，不要在页面里直接操作 Storage；
- 数据页在读取任务前必须检查 `auth.isLoggedIn()`；
- 页面 `onShow` 调用 `themeUtil.apply(this, isTabPage)`，tab 页传 `true`；
- 删除任务统一使用 `moveToTrash`；只有回收站的「彻底删除」使用 `deleteForever`；
- 自定义标签统一通过 `addCustomTag` / `getTags`，不要直接改 `customTags`；
- 新增页面时同时补齐 `.js` / `.wxml` / `.wxss` / `.json`，并注册到 `app.json`；
- 小程序端不引入第三方 UI 库；样式使用 `rpx` 与 `app.wxss` 中的 CSS 变量；
- `README.md`、`PRIVACY.md`、`server/`、`docs/` 继续保持在 `packOptions.ignore` 中；
- 不要把 `server/.env`、`project.private.config.json` 提交到仓库。

## 14. 手动验收清单

- [ ] 启动进入开屏，900ms 后到首页；
- [ ] 未登录时首页/日历/统计只显示登录引导，不出现任务；
- [ ] `profile` 模式可完成头像、昵称、登录；
- [ ] 退出登录停留「我的」，数据隐藏，重新登录恢复；
- [ ] 新建/编辑/勾选/星标/筛选任务正常；
- [ ] 左滑出现垃圾桶图标，点击二次确认后进入回收站；
- [ ] 长按、任务详情删除、清除已完成均进入回收站；
- [ ] 回收站可还原、彻底删除、清空；
- [ ] 自定义标签可创建、选中、在首页/统计显示；
- [ ] 日历切换月份、选日期、任务圆点正常；
- [ ] 统计完成率、近 7 天、标签分布正常；
- [ ] 浅色/深色/跟随系统切换正常；
- [ ] 如有 OAuth：`mode: oauth` + HTTPS 后端可一次授权获取资料。
