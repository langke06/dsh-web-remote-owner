# dsh-web-remote-owner

自部署型远程访问插件：用自己的服务器，把桌面版 DSH 开到公网，也支持同一 WiFi 下直连。

## 版本要求（先看这个）

| 你的 DSH | 能否用本插件 | 建议 |
|---|---|---|
| 桌面版 / CLI **≥ 0.2.3-alpha.2** | ✅ 可以 | 装插件 |
| CLI **0.2.2-rc.5**（当前 npm `latest`） | ❌ 装不上 | **不需要装**，用下面的原生方式 |

装 0.2.2-rc.5 时会报：

```
dsh-web-remote-owner@x 与 DSH 0.2.2-rc.5 不兼容（要求 engines.dsh ^0.2.3-alpha.2）
```

**这不是误报，也不是配置问题。** 0.2.2-rc.5 里的 `connection.admit()` 硬编码只认自带的 browserAuth——**没有 Provider 注册表**，`connection.authentication` 是 0.2.3 才引入的。插件无法在那个版本注入自己的凭据校验器，所以根本跑不起来。`engines.dsh` 触发拦截，是在保护你。

升级到 alpha 通道即可：

```bash
npm i -g @deepseek-ai/dsh@alpha    # 0.2.3-alpha.3
```

### 桌面版用户：切到 Nightly 通道就能装

**桌面版本身可以做到和作者一样的效果**（装在桌面版里、把桌面版开到公网）。前提是桌面版内核 ≥ 0.2.3-alpha.2。

判断方法：看安装目录里 `resources/app.asar` 内 `package.json` 的 `version`，或桌面版「关于」。

官网下载的安装包默认是 **stable 通道**（内核 0.2.2-rc.5，装不了）。切到 **Nightly（开发版）** 即可拿到 0.2.3-alpha.x：

1. 桌面版「设置 → 关于 / 更新」，把更新通道改为 **开发版 / Nightly**；
2. 检查更新 → 重启升级到 0.2.3-alpha.x；
3. 再安装本插件。

找不到入口时，直接改设置文件再检查更新：

```jsonc
// %APPDATA%\@deepseek-ai\dsh-desktop\desktop\settings.json
{ "updates": { "allowTestAuthPopupWindow": false }, "channel": "nightly" }
```

内置的通道优先级是「用户设置 > 安装包自带」（`packagedChannel` 是 `app.asar` 里 `dshDesktopUpdateChannel` 的值，官方 stable 包为 `stable`）。

> Nightly 是开发通道，官方明确会有破坏性变更。升上去之后版本号会继续往前走，属于正常现象。

### 0.2.2-rc.5 的 `dsh web`：原生就能对外访问（已实测）

**`dsh web`（服务端形态）本来就有外部访问能力，不需要本插件。** 桌面版才需要，因为 Electron 只认自己的私有凭据。

```bash
dsh web --no-open --port 3080 \
  --trusted-host 106.14.142.79:8129 \
  --public-url http://106.14.142.79:8129/
```

- frpc 的 `remote_port 8129` → 本地 `3080`
- 启动会打印 `http://…/?token=xxxx`，**用它访问一次**
- 之后直接用干净地址 `http://106.14.142.79:8129/` 即可

实测链路（0.2.2-rc.5）：

```
无 Cookie          401  dsh web authentication required…
带 ?token=         303  Set-Cookie: dsh-auth-…  Max-Age=2592000（30 天，签名密钥存在 credentials 里）
带 Cookie          200  41448 字节（完整首页）
重启后（launch token 已变）+ 旧 Cookie   200   ← 关键
```

也就是说：**访问一次 token 链接后，干净地址在 Cookie 有效期内（默认 30 天）一直可用，重启 DSH 也不受影响**。这比"固定 token"更适合做 APK / 书签——URL 里根本没有凭据。

想延长有效期，在 web profile 的 patch 里调大 `connection` 的 `cookieMaxAgeDays`：

```yaml
- id: connection
  config:
    cookieMaxAgeDays: 3650
```

两个注意点：

- Cookie **绑定 authority**：`--trusted-host` 必须与外部访问的 `host:port` 完全一致（`106.14.142.79:8129`），否则校验不过。
- Cookie 失效后（30 天到期、清了 App 数据、换了 authority）会回到 401，重新打开一次新的 token 链接即可。

## 给别人用的正确形态

这不是「托管服务」，也不是「分享一个链接」。它是一套**让每个人在自己的机器 + 自己的服务器上跑起来**的工具：

```
他装插件 → 面板里填自己的 SSH → 一键部署自己的 frps → 自动生成他自己的 token → 他自己扫码
```

出厂配置全部为空，装上后不会连到别人的服务器。

> ⚠️ **安全边界**：插件的认证 Provider 授予的是 **owner 身份**，拿到链接的人对本机有完全控制权（能跑工具、改配置、读文件、操作会话）。所以：
> - 链接只发给你自己，不要分享、不要贴到群里；
> - 怀疑泄露时点「换链接」，旧链接与旧 Cookie 立刻失效；
> - 别人要用，请他部署**自己的**服务器，而不是把你机器上的链接给他。

## 三步上手

面板顶部有一个**传输方式**下拉，决定走哪条路：

| 传输方式 | 需要什么 | 地址 | 适合谁 |
|---|---|---|---|
| **自建服务器（frp）** | 一台公网 Linux | 固定 | 有服务器，要稳定和速度 |
| **Cloudflare 隧道** | 什么都不需要 | Quick 每次变 / Named 固定 | 没有服务器，想几步就能用上 |

### 路线 A：自建服务器（frp，默认）

1. **点面板右上角「部署服务器」**——在一个弹窗里填公网 Linux 的 IP / SSH 端口 / 用户 / root 密码，先点「测试连接」确认。
2. 同一个弹窗里点「开始部署」。插件会：装 frps → 写 `/etc/frp/frps.toml` → 建 `frps.service`（开机自启）→ 配 nginx 单端口复用（`ssl_preread`，安全组只需放行一个端口）。**安装日志在弹窗里逐步滚出来**。改写前都先备份，遇到已有 nginx 配置监听同端口会**跳过写入**而不是覆盖。
3. 部署成功后自动回填隧道参数并连上。面板出现带 token 的公网链接，点「显示二维码」用手机扫。

### 路线 B：Cloudflare 隧道（无需服务器）

1. 顶部下拉切到 **Cloudflare 隧道**，点旁边的「隧道设置」。
2. 什么都不填直接保存 = **Quick Tunnel**：插件自动下载 `cloudflared`（约 55MB，镜像加速），几秒后拿到 `https://xxx.trycloudflare.com`。
3. 想固定域名就选 **Named Tunnel**，填 Cloudflare Zero Trust 里创建隧道时给的 token 和你的域名。

#### Quick Tunnel 的真实限制（Cloudflare 官方口径）

| 项目 | 情况 |
|---|---|
| 费用 / 账号 | 免费、**无需账号** |
| 域名 | 随机 `*.trycloudflare.com`，**每次重启都变**（token 也变，需重新扫码） |
| 稳定性 | 官方定位「测试用途，无 SLA」 |
| 并发 | 约 **200 个在途请求**上限，超了 429 |
| **SSE** | ❌ **不支持**（边缘会缓冲 `text/event-stream`） |
| **WebSocket** | ✅ **支持**（本项目实测 `/api/remote.mux` 返回 `101`） |
| 隐私 | 流量经过 Cloudflare（TLS 在边缘终止），CF 可看到内容并记录源 IP |

> 我们能安全用 Quick Tunnel，是因为 DSH 的实时通道走 WebSocket 而不是 SSE —— 这个限制恰好打不到我们。但如果你后续给 DSH 接了什么依赖 SSE 的插件，Cloudflare 模式会受影响。

同一 WiFi 想直连，打开「局域网直连」；面板只列地址，点某个地址的「二维码」在弹窗里扫码，不占版面。

## 地址变化推送

链接一变就把新地址推到手机，不用回电脑看。两种变化都会触发：

| 变化 | 什么时候发生 | 推送标题 |
|---|---|---|
| **地址变了** | Cloudflare Quick 每次重启换域名 | 【DSH】远程访问地址已更新 |
| **只是 token 换了** | frp 模式每次重启插件（地址固定不变）也会轮换 token | 【DSH】访问令牌已更新 |

两种都会让**旧链接失效**，所以都值得推。面板顶部「推送通知」里勾选渠道、填好凭据即可，支持五个：

| 渠道 | 需要什么 | 说明 |
|---|---|---|
| **飞书** | 群机器人 webhook | 群设置 → 群机器人 → 添加自定义机器人 |
| **企业微信** | 群机器人 webhook | 群 → 群机器人 → 添加 |
| **钉钉** | 群机器人 webhook | 智能群助手 → 添加自定义机器人 |
| **PushPlus** | token | pushplus.plus 微信扫码登录后取「一对一推送」的 token |
| **WxPusher** | `SPT_…` 或 `AT_…` | **推荐 SPT**：下载 WxPusher App 扫码即得，个人自推、无需注册与 UID；也可用 `AT_` 应用 token + UID |

> WxPusher 有两套机制：`SPT_` 走「极简推送」（`simple-push` 接口，自带收件人），`AT_` 走标准推送（应用 token + UID/主题）。插件按前缀自动选择。

- 可同时勾选多个渠道，任一成功即算成功
- 「发送测试」用当前表单内容直接发，**不需要先保存**（保存会重启插件）
- 推送内容包含：新链接、接入方式、时间、以及局域网链接
- 同一条链接只推一次；已通知状态存在 `~/.dsh/tools/push-last.json`，**插件重启后不会重复推送**

> 推送凭据保存在插件配置里（`cordis.patch.yml` 的 config 段），与 `frpsToken` 同等对待，不会上传到任何地方。

## 面板与弹窗

面板本身保持精简，只有三块内容：状态、公网链接、局域网地址列表（外加访问记录与 frpc 日志）。有两类操作走弹窗：

| 弹窗 | 入口 | 内容 |
|---|---|---|
| **部署 frps 服务端** | 右上角「部署服务器」 | SSH 表单 → 测试连接 → 开始部署 → **安装日志逐步显示**（每完成一步追加一行） |
| **扫码打开** | 公网「显示二维码」/ 局域网每个地址的「二维码」 | 大图二维码 + 可复制链接 |

弹窗支持 `Esc` 关闭、点遮罩关闭，并锁定背景滚动。二维码**默认不在面板里显示**。

## 固定访问地址（做 APK / 书签）

默认每次重启都会换令牌，链接随之变化——把链接打包成 APK 或存成书签，重启后就失效了。

面板底部「固定访问地址」开启后，令牌会保存到 `~/.dsh/tools/remote-owner-token.json`，**重启 DSH 地址也不再变化**。

| | rotate（默认） | fixed |
|---|---|---|
| 重启后地址 | 变 | **不变** |
| 适合 | 临时用、安全性优先 | APK、PWA、书签、固定入口 |
| 风险 | — | 长期有效凭据，泄露即长期暴露 |

「换链接」在 fixed 模式下同样有效：会生成**新的固定令牌**并落盘，旧地址立即失效——怀疑泄露时用它。

### ⚠️ 打包 APK 时必须注意

frp 模式是 `http://`，而 **Android 9+ 的 WebView 默认禁止明文 HTTP**，直接打包会白屏。二选一：

- APK 里声明 `android:usesCleartextTraffic="true"`（简单，但明文传输）
- 或者改用 **Cloudflare Named Tunnel**：`https://你的域名`，固定主机名 + 自带证书，打包 APK 不需要任何特殊配置

从"能不能当成 App 用"的角度，Named Tunnel 更省心（需要一个托管在 Cloudflare 的域名）；`fixed` 令牌只解决"地址不变"，不解决"明文"。

## 局域网地址怎么选

一台机器往往有多块网卡（WLAN、有线、VMware、VirtualBox、Windows 移动热点……），地址猜错手机就打不开。所以面板按**可达性**排序：

| 排序依据 | 处理 |
|---|---|
| 真实私网段 `192.168/10/172.16-31` | 优先 |
| VMware / VirtualBox / Hyper-V / WSL / Docker 等虚拟网卡 | 降权 |
| `192.168.137.x`（Windows 移动热点默认段）、`10.222.x` 点对点地址 | 降权 |
| **你当前正在访问面板的那个地址** | 自动提到最前并标注「当前入口」 |

每个地址都能单独点「二维码」出码，扫不开就换一个。二维码随 token 缓存，点「换链接」后旧码立即失效。关掉「局域网也要求令牌」会出**红色警示**：同网段任何人都能打开，仅限可信网络。


## 它解决了什么问题

桌面版 DSH 的 Web 端口只认 Electron 自己的私有 Cookie，Host 白名单只放行本机；外部客户端一律 `401`/`403`，且桌面版没有 `dsh web --trusted-host` 这种开关。所以单纯转发端口必然失败。

本插件**让外部请求合法地以 owner 身份进入**：

| 环节 | 做法 |
|---|---|
| 认证（解 401） | 在 `connection.authentication` 注册自己的 Provider，凭 `dsh_remote_owner` Cookie 返回 owner Peer |
| 信任围栏（解 403） | 门禁代理改写 Host 为回环、剥掉 `Origin` / `Sec-Fetch-*` |
| 令牌替换 | 代理把 `?token=` 换成 HttpOnly Cookie 并 302 去掉 token（绝不把 `?token=` 转给 DSH，那会被官方 token Provider 截获） |
| 流通道 | `/api/remote.mux` WebSocket 原样转发（工作区、会话、实时输出都走它） |

## 配置项（`cordis.patch.yml` 的 config 段；面板保存的值优先级更高）

### 传输方式
| 参数 | 默认 | 说明 |
|---|---|---|
| `tunnelMode` | `frp` | `frp`（自建服务器）或 `cloudflare`（Cloudflare Tunnel） |
| `cloudflareToken` | `''` | Named Tunnel 的 token；**留空 = Quick Tunnel** |
| `cloudflareHostname` | `''` | Named Tunnel 的对外域名，如 `dsh.example.com` |
| `cloudflaredPath` | `''` | 留空自动探测 PATH / `~/.dsh/tools/cloudflared`，找不到就下载 |
| `cloudflaredDownloadUrl` | `''` | 自定义 cloudflared 下载地址（内网/自建镜像） |

### 地址变化推送
| 参数 | 默认 | 说明 |
|---|---|---|
| `pushEnabled` | `false` | 地址变化时是否推送 |
| `pushChannels` | `''` | 逗号分隔：`feishu,wecom,dingtalk,pushplus,wxpusher` |
| `pushFeishuWebhook` / `pushWecomWebhook` / `pushDingtalkWebhook` | `''` | 各群机器人 webhook |
| `pushPlusToken` | `''` | PushPlus token |
| `wxpusherAppToken` / `wxpusherUid` | `''` | WxPusher 应用 token 与接收者 UID（逗号分隔） |

### 隧道（frp）
| 参数 | 默认 | 说明 |
|---|---|---|
| `serverAddr` | `''` | frps 地址，**留空 = 未配置** |
| `serverPort` | `8129` | frpc 连接端口（单端口复用时 = 公网端口） |
| `remotePort` | `8129` | 公网访问端口 |
| `frpsToken` | `''` | frps 的 `auth.token` |
| `tlsEnable` | `true` | 隧道 TLS（复用模式必须开） |
| `proxyName` | `dsh-web` | frps 上的代理名，多机共用需不同 |
| `autoConnect` | `true` | 配置完整时加载即连接 |

### 局域网
| 参数 | 默认 | 说明 |
|---|---|---|
| `lanEnabled` | `false` | 是否开启局域网直连 |
| `lanPort` | `3095` | 局域网监听端口（`0.0.0.0`） |
| `lanRequireToken` | `true` | 局域网是否也校验令牌；关掉后同网段任何人可直接打开（面板红色警示） |

### 本地代理
| 参数 | 默认 | 说明 |
|---|---|---|
| `localPortStart` | `3090` | 隧道代理起始端口（占用则顺延，只监听回环） |
| `frpcPath` | `''` | 留空自动探测 PATH / `~/.dsh/tools` / `C:\frp\frpc.exe` |
| `tokenMode` | `rotate` | `rotate` 每次重启换令牌；`fixed` 令牌落盘、重启后地址不变 |
| `stableToken` | `''` | `fixed` 模式下预置令牌；留空则首次生成后自动落盘 |

### 服务端部署（SSH）
| 参数 | 默认 | 说明 |
|---|---|---|
| `sshHost` / `sshPort` / `sshUser` | `''` / `22` / `root` | 部署目标；SSH **密码存 DSH credentials**，不进配置文件 |
| `frpsVersion` | `0.72.0` | frp 发行版版本 |
| `bindPort` | `7000` | frps 绑定端口（复用模式下仅监听回环） |
| `multiplex` | `true` | nginx 单端口复用 |
| `frpsDownloadUrl` | `''` | 自定义 frp 压缩包直链（内网/镜像） |

## 命令 / agent 工具

面板按钮与 agent 工具 `remote_access` 共用同一实现：

`info` · `connect` · `disconnect` · `renew` · `server_test` · `server_deploy` · `configure`

## 安装（分发给别人）

```bash
cd ~/.dsh/profiles/<你的 profile>
pnpm add github:langke06/dsh-web-remote-owner
```

然后在 profile 的 `package.json` 里把 `dsh-web-remote-owner` 加入 `dsh.profile.bundles`：

```json
{
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-web-remote-owner"]
    }
  }
}
```

或者免重启的本地挂载方式：把仓库放进 profile，在 `cordis.patch.yml` 追加

```yaml
- insert:
    - id: web-remote-owner
      name: 'dsh-web-remote-owner'
```

依赖 `ssh2`、`qrcode` 会随包安装。

## 已知限制

- 服务端部署只支持 systemd 的 Linux（Ubuntu/Debian/CentOS），需要 root；nginx 缺失时用 `apt-get` 自动安装（含 `libnginx-mod-stream`）。
- 需要一台有公网 IP 的服务器；插件不提供托管隧道。
- 令牌随 DSH 重启更换，链接请始终从面板取。
- 本地代理端口（`localPortStart`）与局域网端口（`lanPort`）被占用时会自动顺延，面板显示**实际生效的端口**并给出提示；重启 DSH 可回到配置值。扫码请以面板当前显示的地址为准。
