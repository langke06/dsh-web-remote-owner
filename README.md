# dsh-web-remote-owner

自部署型远程访问插件：用自己的服务器，把桌面版 DSH 开到公网，也支持同一 WiFi 下直连。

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

1. **点面板右上角「部署服务器」**——在一个弹窗里填公网 Linux 的 IP / SSH 端口 / 用户 / root 密码，先点「测试连接」确认。
2. 同一个弹窗里点「开始部署」。插件会：装 frps → 写 `/etc/frp/frps.toml` → 建 `frps.service`（开机自启）→ 配 nginx 单端口复用（`ssl_preread`，安全组只需放行一个端口）。**安装日志在弹窗里逐步滚出来**。改写前都先备份，遇到已有 nginx 配置监听同端口会**跳过写入**而不是覆盖。
3. 部署成功后自动回填隧道参数并连上。面板出现带 token 的公网链接，点「显示二维码」用手机扫。

同一 WiFi 想直连，打开「局域网直连」；面板只列地址，点某个地址的「二维码」在弹窗里扫码，不占版面。

## 面板与弹窗

面板本身保持精简，只有三块内容：状态、公网链接、局域网地址列表（外加访问记录与 frpc 日志）。有两类操作走弹窗：

| 弹窗 | 入口 | 内容 |
|---|---|---|
| **部署 frps 服务端** | 右上角「部署服务器」 | SSH 表单 → 测试连接 → 开始部署 → **安装日志逐步显示**（每完成一步追加一行） |
| **扫码打开** | 公网「显示二维码」/ 局域网每个地址的「二维码」 | 大图二维码 + 可复制链接 |

弹窗支持 `Esc` 关闭、点遮罩关闭，并锁定背景滚动。二维码**默认不在面板里显示**。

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

### 隧道
| 参数 | 默认 | 说明 |
|---|---|---|
| `serverAddr` | `''` | frps 地址，**留空 = 未配置** |
| `serverPort` | `8129` | frpc 连接端口（单端口复用时 = 公网端口） |
| `remotePort` | `8129` | 公网访问端口 |
| `frpsToken` | `''` | frps 的 `auth.token` |
| `tlsEnable` | `true` | 隧道 TLS（复用模式必须开） |
| `proxyName` | `dsh-web` | frps 上的代理名，多机共用需不同 |
| `autoConnect` | `true` | 有 `serverAddr` 时加载即连接 |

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
