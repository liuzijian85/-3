# 《真人格斗》云端版部署说明

部署完之后：你和朋友打开同一个网址，房主点「创建房间」拿 6 位房间码，
朋友输码加入，服务器转发对局。**不用长码、不用中继、不用直连打洞。**
全程免费（Cloudflare 免费版）。

包里有什么：

- `public/index.html` —— 游戏本体（约 12.9MiB，图片语音全内嵌，已改成房间码联机）
- `worker.js` —— 服务器：发游戏页面 + WebSocket 房间转发
- `wrangler.toml` —— Cloudflare 配置（不用改）

## 第一步：把包传到 GitHub

1. 打开 github.com，登录，右上角 `+` → `New repository`
2. 仓库名随便填，比如 `zhenren-fighter`，选 `Private`（私有）或 Public 都行，点 `Create repository`
3. 进仓库，点 `uploading an existing file`（或 `Add file` → `Upload files`）
4. 把这三个东西拖进去：`worker.js`、`wrangler.toml`、`public` 文件夹（整个文件夹拖）
5. 点 `Commit changes`

注意：`public/index.html` 约 12.9MiB，GitHub 网页上传单文件上限 25MB，没问题。

## 第二步：注册 Cloudflare 并连接仓库

1. 打开 dash.cloudflare.com，点 `Sign up`，选 **Continue with GitHub** 用 GitHub 账号注册/登录
2. 左边菜单 `Workers & Pages` → `Create` → 选 **Import a repository**（导入仓库）
3. 授权 Cloudflare 访问你的 GitHub，选中刚才的 `zhenren-fighter` 仓库
4. 部署设置：
   - Build command（构建命令）：**留空**
   - Deploy command（部署命令）：`npx wrangler deploy`
   - Root directory（根目录）：`/`（默认）
5. 点 `Deploy`，等一两分钟

## 第三步：拿到网址，开打

部署成功后会给你一个网址，类似：

```
https://zhenren-fighter.你的子域名.workers.dev
```

- 你打开网址 → 联机模式 → 创建房间 → 把 6 位房间码发朋友
- 朋友打开**同一个网址** → 联机模式 → 输房间码 → 加入房间
- 自动连上选人开打。先胜 2 局，可再来一局/换角色。

## 重要提醒（国内网络）

`workers.dev` 域名在国内有时慢、甚至打不开。如果你们打不开网址，
不是游戏的问题，是域名被拦。解决办法：绑一个自己的域名（几十块一年），
在 Cloudflare 里给这个 Worker 加 Custom Domain，国内访问就稳了。
先按上面部署试试，能打开就不用花钱。

## 免费额度够不够

- 游戏页面：静态资源请求免费不限量，单文件上限 25MiB（游戏约 12.9MiB，够）
- 房间转发：Durable Objects 免费版每天 10 万次请求，你俩打一天也用不完
- 不绑卡也能用免费版

## 以后更新游戏（已有仓库 liuzijian85/-3 就按这个）

只更新一个文件：进 GitHub 仓库 `liuzijian85/-3` → 打开 `public` 文件夹 →
`Add file` → `Upload files` → 把新版 `index.html` 拖进去覆盖 → `Commit changes`。
`worker.js` 和 `wrangler.toml` 不用动。Cloudflare 会自动重新部署，
等一两分钟，网址不变，朋友刷新就是新版。

## 常见问题

- **加入时提示房间不存在**：房主还没创建，或房间码输错（注意 0/O、1/I 已避开）
- **提示房间已满**：已有客人进了，让房主重新创建房间
- **网址打不开**：见上面「国内网络」一节，绑自定义域名
- **本地文件打开联机报错**：正常，本地文件没有服务器，必须用部署的网址
