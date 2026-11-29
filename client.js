/**
 * dsh-web-remote-owner — Client half.
 *
 * 侧栏「远程访问」+ 中央面板。
 * 面板保持精简：顶部只有「部署服务器」与「刷新」，二维码与部署过程都在弹窗里。
 */
window.__ModuleLoader__.load({
  id: 'dsh-web-remote-owner',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React
    const ReactDOM = (() => { try { return require('react-dom') } catch { return null } })()

    const NS = 'dsh-web-remote-owner'
    const PANEL_ID = 'web-remote-owner'

    const zh = {
      nav: '远程访问',
      title: '远程访问（自部署）',
      subtitle: '用自己的服务器把 DSH 开到公网；同一 WiFi 也可以扫码直连。',
      connected: '隧道已连接', disconnected: '未连接', connecting: '正在连接…', notConfigured: '尚未配置服务器',
      btnConnect: '连接公网', btnDisconnect: '断开', btnRenew: '换链接', btnCopy: '复制', btnRefresh: '刷新',
      btnDeployTop: '部署服务器', btnShowQr: '显示二维码', btnQr: '二维码', btnClose: '关闭',
      publicUrl: '公网链接（手机可直接打开）',
      tokenNote: '链接里的 token 是唯一钥匙，每次重启 DSH 会更换。拿到链接的人拥有与本机相同的操作权限——只发给你自己。',
      cardLan: '局域网直连', lanOn: '已开启', lanOff: '已关闭', lanEnable: '开启局域网', lanDisable: '关闭局域网',
      lanHint: '同一 WiFi 下点「二维码」让手机扫码，或复制地址。',
      lanNoLinks: '未检测到局域网地址', lanWarn: '已关闭令牌校验：同一网段任何人都能直接打开这个 DSH。仅在可信网络下使用。',
      curEntry: '当前入口',
      cardAccess: '最近访问', accessEmpty: '（暂无记录）',
      accessNote: '记录来自隧道与局域网的真实请求，可用来确认有没有别人在用。',
      cardLogs: 'frpc 日志',
      qrTitle: '扫码打开', qrHint: '手机连同一网络后扫描',
      deployTitle: '部署 frps 服务端',
      modeLabel: '传输方式',
      modeFrp: '自建服务器（frp）',
      modeCfQuick: 'Cloudflare Quick · 随机域名',
      modeCfNamed: 'Cloudflare Named · 固定域名',
      modeCloudflare: 'Cloudflare 隧道（无需服务器）',
      cfTitle: 'Cloudflare Tunnel 设置',
      cfHint: '不需要自己的服务器：cloudflared 会主动连到 Cloudflare，把你的 DSH 暴露成一个公网 HTTPS 地址。令牌校验、Host 改写、WebSocket 转发全部复用现有链路。',
      cfQuick: 'Quick Tunnel（零配置，随机域名）',
      cfQuickHint: '免费、无需账号，几秒拿到 https://xxx.trycloudflare.com。地址和 token 每次重启都会变，需要重新扫码；Cloudflare 官方把它定位为测试用途（无可用性保证，约 200 并发的在途请求上限）。',
      cfNamed: 'Named Tunnel（固定域名）',
      cfNamedHint: '同样免费（额度充足），但需要一个托管在 Cloudflare 的域名。地址稳定，适合长期使用。',
      cfHostname: '对外域名',
      cfHostnamePh: 'dsh.example.com',
      cfToken: 'Tunnel token',
      cfTokenHint: '在 Cloudflare Zero Trust → Networks → Tunnels 创建隧道后获得的 token；留空则使用 Quick Tunnel。',
      btnCfSettings: '隧道设置',
      cfSave: '保存并应用',
      cfSaved: '已保存，插件将重启并重新连接',
      cfPrivacy: '流量会经过 Cloudflare（TLS 在边缘终止），Cloudflare 可看到内容并记录你的源 IP。操作自己的 DSH 属于可接受权衡，但请知悉。',
      cfUrlUnstable: '⚠ Quick Tunnel 的地址和 token 每次重启 DSH 都会变，重启后请重新扫码取新链接。',
      cfUrlChanged: '⚠ 地址已更换：上次是 {prev}。旧链接与旧二维码已失效，请用下面的新地址重新扫码。',
      cfNamedStable: 'Named Tunnel：地址固定，重启后无需重新扫码。',
      btnPush: '推送通知',
      pushTitle: '地址变化推送',
      pushHint: '地址一变就把新链接推到手机，不用回电脑看。Quick Tunnel 每次重启都会换地址，这个功能最有用。',
      pushEnable: '地址变化时自动推送',
      pushChannelsLabel: '推送渠道',
      chFeishu: '飞书', chWecom: '企业微信', chDingtalk: '钉钉', chPushplus: 'PushPlus', chWxpusher: 'WxPusher',
      pushFeishuHint: '飞书群 → 设置 → 群机器人 → 添加「自定义机器人」，复制 webhook',
      pushWecomHint: '企业微信群 → 群机器人 → 添加，复制 webhook',
      pushDingtalkHint: '钉钉群 → 智能群助手 → 添加「自定义」机器人，复制 webhook',
      pushPlusHint: 'pushplus.plus 微信扫码登录，在「一对一推送」复制 token',
      pushWxpusherHint: '填 SPT_ 开头（极简推送，个人自推，无需 UID）或 AT_ 开头的应用 token；用 Atoken 时可填 UID 限定接收者',
      fWebhook: 'Webhook 地址', fToken: 'Token', fAppToken: 'SPT / appToken', fUid: 'UID（可选）',
      btnPushTest: '发送测试', pushTesting: '发送中…',
      btnPreview: '预览内容', previewTitle: '推送内容预览（Markdown）',
      cardStable: '固定访问地址（做 App / 书签用）',
      stableHint: '开启后令牌会保存到本地，重启 DSH 地址也不变——适合把链接打包成 APK、做成书签或贴到固定位置。',
      stableWarn: '代价：这是一个长期有效的凭据，谁拿到链接谁就能操作你的 DSH。建议只在自己设备上使用；怀疑泄露时点「换链接」立即作废旧地址（新地址同样固定）。',
      stableOn: '已开启：重启后地址保持 {url}',
      stableOff: '当前每次重启都会换地址，APK / 书签会失效',
      btnStableOn: '开启固定地址',
      btnStableOff: '恢复每次轮换',
      stableApplied: '已切换，插件将重启生效',
      tokenAge: '令牌创建于',
      renewTitle: '确认更换访问令牌？',
      renewWarnFixed: '当前是固定地址模式。更换后旧地址会立即永久失效：已打包的 APK、已保存的书签、推送过的链接全部作废，需要重新获取并更新。',
      renewWarnRotate: '更换后旧链接立即失效，需要重新获取新链接。',
      renewHint: '只有在你怀疑链接泄露时才需要更换。',
      btnRenewConfirm: '确认更换',
      btnCancel: '取消',
      pushOk: '推送成功', pushFail: '推送失败',
      pushNoChannel: '请至少勾选一个渠道',
      pushLast: '最近一次推送',
      pushNever: '还没有推送记录',
      pushTestNote: '测试用当前表单内容发送，不需要先保存。',
      pushSave: '保存推送设置',
      pushSaved: '已保存，地址变化时会自动推送',
      deployHint: '填一台有公网 IP 的 Linux（Ubuntu/Debian/CentOS，需 root）。插件会装 frps、写配置、建 systemd 服务，并用 nginx 做单端口复用（安全组只需放行一个端口）。',
      fHost: '服务器地址', fSshPort: 'SSH 端口', fUser: '用户名', fPassword: '密码',
      fPasswordSet: '已保存（留空不改）', fPasswordUnset: '请填写',
      fVersion: 'frps 版本', fBind: 'bindPort', fPublic: '公网端口', fMultiplex: '单端口复用（推荐）',
      btnTest: '测试连接', btnDeploy: '开始部署', deploying: '部署中…',
      deployRunning: '正在部署，约需 1-2 分钟，期间会自动刷新进度。',
      stepsTitle: '安装日志', stepsEmpty: '（尚未开始）',
      securityTitle: '安全组放行',
      probeTitle: '服务器探测',
      yes: '是', no: '否', none: '无', busy: '处理中…',
      copyOk: '已复制',
      deployDone: '部署完成，隧道参数已自动回填。',
      deployFail: '部署失败，请查看下方日志。',
      portConflict: '局域网端口 {want} 被占用，当前临时使用 {got}。',
      portConflictDown: '局域网端口 {want} 被占用，局域网暂时无法使用。',
      btnFixPort: '清理并切回 {want}',
      fixingPort: '正在清理…',
      fixPortHint: '只会关闭本插件早前版本遗留在该端口上的监听；不会动其他程序，也不会影响 DSH 本身。清理后会重建本地代理并自动重连隧道。',
      fixPortOk: '已切回端口 {port}，局域网地址已更新，请重新取二维码。',
      fixPortFail: '清理失败：',
    }

    const en = {
      nav: 'Remote access',
      title: 'Remote access (self-hosted)',
      subtitle: 'Expose this DSH through your own server; scan to open over the local network too.',
      connected: 'Tunnel connected', disconnected: 'Not connected', connecting: 'Connecting…', notConfigured: 'No server configured',
      btnConnect: 'Connect', btnDisconnect: 'Disconnect', btnRenew: 'New link', btnCopy: 'Copy', btnRefresh: 'Refresh',
      btnDeployTop: 'Deploy server', btnShowQr: 'Show QR', btnQr: 'QR', btnClose: 'Close',
      publicUrl: 'Public link (open on your phone)',
      tokenNote: 'The token is the only key and rotates on every restart. Anyone with the link can operate this DSH — share it only with yourself.',
      cardLan: 'Local network', lanOn: 'On', lanOff: 'Off', lanEnable: 'Enable LAN', lanDisable: 'Disable LAN',
      lanHint: 'On the same WiFi, press "QR" to scan, or copy the address.',
      lanNoLinks: 'No LAN address detected', lanWarn: 'Token check is off: anyone on the same network can open this DSH. Use only on a trusted network.',
      curEntry: 'current',
      cardAccess: 'Recent access', accessEmpty: '(none)',
      accessNote: 'Real requests through the tunnel and LAN, so you can confirm nobody else is using it.',
      cardLogs: 'frpc log',
      qrTitle: 'Scan to open', qrHint: 'Connect your phone to the same network and scan',
      deployTitle: 'Deploy frps server',
      modeLabel: 'Transport',
      modeFrp: 'Own server (frp)',
      modeCfQuick: 'Cloudflare Quick · random hostname',
      modeCfNamed: 'Cloudflare Named · stable hostname',
      modeCloudflare: 'Cloudflare Tunnel (no server)',
      cfTitle: 'Cloudflare Tunnel settings',
      cfHint: 'No server needed: cloudflared dials out to Cloudflare and exposes this DSH on a public HTTPS URL. Token gate, Host rewrite and WebSocket forwarding all reuse the existing path.',
      cfQuick: 'Quick Tunnel (zero config, random hostname)',
      cfQuickHint: 'Free, no account, gives https://xxx.trycloudflare.com in seconds. Both the URL and token change on every restart, so you must rescan; Cloudflare positions this for testing (no uptime guarantee, ~200 in-flight request cap).',
      cfNamed: 'Named Tunnel (stable hostname)',
      cfNamedHint: 'Also free with generous quota, but requires a domain hosted on Cloudflare. Stable URL, suitable for long-term use.',
      cfHostname: 'Public hostname',
      cfHostnamePh: 'dsh.example.com',
      cfToken: 'Tunnel token',
      cfTokenHint: 'Token from Cloudflare Zero Trust → Networks → Tunnels. Leave blank to use a Quick Tunnel.',
      btnCfSettings: 'Tunnel settings',
      cfSave: 'Save and apply',
      cfSaved: 'Saved; the plugin restarts and reconnects',
      cfPrivacy: 'Traffic passes through Cloudflare (TLS terminates at the edge), so Cloudflare can see content and logs your source IP. Acceptable for your own DSH, but be aware.',
      cfUrlUnstable: '⚠ A Quick Tunnel gets a new hostname and token on every DSH restart — rescan for a fresh link afterwards.',
      cfUrlChanged: '⚠ Address changed: it was {prev}. The old link and QR code are dead — rescan with the new address below.',
      cfNamedStable: 'Named Tunnel: the address is stable, no rescan needed after a restart.',
      btnPush: 'Notifications',
      pushTitle: 'Address change notifications',
      pushHint: 'Push the new link to your phone whenever the address changes. Quick Tunnels get a new address on every restart, so this matters most there.',
      pushEnable: 'Push automatically when the address changes',
      pushChannelsLabel: 'Channels',
      chFeishu: 'Feishu', chWecom: 'WeCom', chDingtalk: 'DingTalk', chPushplus: 'PushPlus', chWxpusher: 'WxPusher',
      pushFeishuHint: 'Feishu group → Settings → Bots → add a custom bot, copy the webhook',
      pushWecomHint: 'WeCom group → Group bot → add, copy the webhook',
      pushDingtalkHint: 'DingTalk group → Smart assistant → add a custom bot, copy the webhook',
      pushPlusHint: 'Sign in to pushplus.plus with WeChat, copy the token from one-to-one push',
      pushWxpusherHint: 'Use an SPT_ token (simple push, personal, no UID needed) or an AT_ app token; with a token you may set UIDs to target recipients',
      fWebhook: 'Webhook URL', fToken: 'Token', fAppToken: 'SPT / appToken', fUid: 'UID (optional)',
      btnPushTest: 'Send test', pushTesting: 'Sending…',
      btnPreview: 'Preview', previewTitle: 'Push content preview (Markdown)',
      cardStable: 'Stable address (for apps & bookmarks)',
      stableHint: 'When on, the token is saved locally so the address survives DSH restarts — suitable for packaging into an APK, a bookmark, or a fixed shortcut.',
      stableWarn: 'Trade-off: this becomes a long-lived credential — anyone with the link can operate your DSH. Use it on your own devices only; if you suspect a leak, press "New link" to revoke it (the new address stays fixed).',
      stableOn: 'On: the address stays {url} across restarts',
      stableOff: 'Currently rotates on every restart, so APKs and bookmarks break',
      btnStableOn: 'Make address stable',
      btnStableOff: 'Back to rotating',
      stableApplied: 'Switched; the plugin restarts to apply',
      tokenAge: 'Token created at',
      renewTitle: 'Rotate the access token?',
      renewWarnFixed: 'Stable address mode is on. Rotating permanently invalidates the current address: any packaged APK, saved bookmark, or pushed link stops working and must be updated.',
      renewWarnRotate: 'The current link stops working immediately; you need to grab the new one.',
      renewHint: 'Only needed if you suspect the link leaked.',
      btnRenewConfirm: 'Rotate now',
      btnCancel: 'Cancel',
      pushOk: 'Push succeeded', pushFail: 'Push failed',
      pushNoChannel: 'Select at least one channel',
      pushLast: 'Last push',
      pushNever: 'No push yet',
      pushTestNote: 'The test uses the current form values; saving first is not required.',
      pushSave: 'Save notification settings',
      pushSaved: 'Saved; notifications fire when the address changes',
      deployHint: 'Enter a Linux host with a public IP (Ubuntu/Debian/CentOS, root). The plugin installs frps, writes its config, creates a systemd service, and sets up nginx single-port multiplexing so only one port must be opened.',
      fHost: 'Server address', fSshPort: 'SSH port', fUser: 'User', fPassword: 'Password',
      fPasswordSet: 'Saved (leave blank to keep)', fPasswordUnset: 'Required',
      fVersion: 'frps version', fBind: 'bindPort', fPublic: 'Public port', fMultiplex: 'Single-port multiplexing (recommended)',
      btnTest: 'Test connection', btnDeploy: 'Start deploy', deploying: 'Deploying…',
      deployRunning: 'Deploying, about 1-2 minutes; progress refreshes automatically.',
      stepsTitle: 'Install log', stepsEmpty: '(not started)',
      securityTitle: 'Security group',
      probeTitle: 'Server probe',
      yes: 'Yes', no: 'No', none: 'none', busy: 'Working…',
      copyOk: 'Copied',
      deployDone: 'Deployed; tunnel settings filled in automatically.',
      deployFail: 'Deploy failed — see the log below.',
      portConflict: 'LAN port {want} is taken; using {got} for now.',
      portConflictDown: 'LAN port {want} is taken; LAN access is unavailable.',
      btnFixPort: 'Release and switch back to {want}',
      fixingPort: 'Releasing…',
      fixPortHint: 'Only closes listeners this plugin left on that port in an earlier version. Other programs are untouched, and DSH itself is not affected. The proxy is rebuilt and the tunnel reconnects afterwards.',
      fixPortOk: 'Switched back to port {port}; LAN addresses changed, take a new QR code.',
      fixPortFail: 'Release failed: ',
    }

    const CSS = `
:root{--fs-accent:#3b82f6;--fs-accent-2:#6366f1;--fs-page:#f6f7f9;--fs-card:#ffffff;--fs-sunken:#f2f4f7;--fs-ring:0 0 0 3px rgba(59,130,246,.16);--fs-shadow:0 1px 2px rgba(15,17,21,.05)}
@media (prefers-color-scheme:dark){:root{--fs-accent:#60a5fa;--fs-accent-2:#818cf8;--fs-page:#0d0f12;--fs-card:#16181c;--fs-sunken:#1e2127;--fs-ring:0 0 0 3px rgba(96,165,250,.2);--fs-shadow:0 1px 2px rgba(0,0,0,.4)}}
html[data-theme="dark"],html.dark,body.dark{--fs-accent:#60a5fa;--fs-accent-2:#818cf8;--fs-page:#0d0f12;--fs-card:#16181c;--fs-sunken:#1e2127;--fs-ring:0 0 0 3px rgba(96,165,250,.2);--fs-shadow:0 1px 2px rgba(0,0,0,.4)}
.frpso{height:100%;overflow:auto;color:var(--dsw-alias-label-primary);padding:26px 28px 40px;display:flex;flex-direction:column;gap:16px;max-width:1560px;box-sizing:border-box;--fs-r:12px;--fs-mono:ui-monospace,SFMono-Regular,Consolas,monospace;background:var(--fs-page)}
.frpso>*{flex:0 0 auto}
.frpso *,.frpso-modal,.frpso-modal *,.frpso-mask *{box-sizing:border-box}
.frpso-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.frpso-grid>.frpso-card{min-width:0}
.frpso-grid>.frpso-card.span2{grid-column:1/-1}
@media (max-width:900px){.frpso-grid{grid-template-columns:minmax(0,1fr)}}

.frpso-head{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.frpso-headtext{flex:1 1 320px;display:flex;flex-direction:column;gap:6px;min-width:0}
.frpso-head h2{font-size:18px;font-weight:650;margin:0;letter-spacing:-.012em;line-height:1.3}
.frpso-sub{font-size:var(--fs-r);color:var(--dsw-alias-label-secondary);line-height:1.65}
.frpso-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}

.frpso-card{background:var(--fs-card);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:13px;transition:border-color .16s ease,box-shadow .16s ease;box-shadow:var(--fs-shadow)}
.frpso-card.focus{border-color:color-mix(in srgb,var(--fs-accent) 58%,var(--dsw-alias-border-l1));box-shadow:0 0 0 3px color-mix(in srgb,var(--fs-accent) 10%,transparent),var(--fs-shadow)}
.frpso-cardtitle{font-size:13px;font-weight:650;display:flex;align-items:center;gap:9px;flex-wrap:wrap;letter-spacing:.005em}
.frpso-cardtitle::before{content:'';width:3px;height:13px;border-radius:2px;background:var(--fs-accent);flex:0 0 auto}
.frpso-cardtitle.plain::before{display:none}

.frpso-hero{position:relative;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:14px;overflow:hidden;background:linear-gradient(135deg,color-mix(in srgb,var(--fs-accent) 13%,var(--fs-card)) 0%,color-mix(in srgb,var(--fs-accent-2) 6%,var(--fs-card)) 42%,var(--fs-card) 72%);box-shadow:var(--fs-shadow)}
.frpso-hero::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--dsw-alias-state-idle-primary)}
.frpso-hero.on::before{background:var(--dsw-alias-state-success-primary)}
.frpso-hero.busy::before{background:var(--dsw-alias-state-warn-primary)}
.frpso-hero.err::before{background:var(--dsw-alias-state-error-primary)}
.frpso-hero::after{content:'';position:absolute;right:-46px;top:-56px;width:168px;height:168px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--fs-accent) 20%,transparent) 0%,transparent 70%);pointer-events:none}
.frpso-hero-main{display:flex;align-items:center;gap:14px;flex-wrap:wrap;position:relative;z-index:1}
.frpso-hero-status{display:flex;align-items:center;gap:11px;flex-wrap:wrap;flex:1 1 240px;min-width:0}
.frpso-hero-actions{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}
.frpso-hero-detail{color:var(--dsw-alias-label-secondary);line-height:1.6;font-size:var(--fs-r)}

.frpso-pill{display:inline-flex;align-items:center;gap:7px;padding:5px 12px 5px 10px;border-radius:999px;font-size:var(--fs-r);font-weight:600;border:1px solid var(--dsw-alias-border-l1);background:var(--fs-sunken);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.frpso-pill.on{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 13%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 38%,transparent);color:var(--dsw-alias-state-success-primary)}
.frpso-pill.busy{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 13%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);color:var(--dsw-alias-state-warn-primary)}
.frpso-pill.err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,transparent);color:var(--dsw-alias-state-error-primary)}
.frpso-status{display:inline-flex;align-items:center;gap:9px;font-size:13px;font-weight:600}
.frpso-dot{width:8px;height:8px;border-radius:50%;flex:0 0 auto;background:var(--dsw-alias-state-idle-primary)}
.frpso-dot.on{background:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,transparent)}
.frpso-dot.busy{background:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,transparent)}
.frpso-dot.err{background:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary) 20%,transparent)}

.frpso-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px 22px}
.frpso-kv .item{display:grid;grid-template-columns:58px minmax(0,1fr);gap:10px;align-items:baseline;font-size:var(--fs-r);min-width:0}
.frpso-kv .k{color:var(--dsw-alias-label-secondary);white-space:nowrap}
.frpso-kv .v{font-family:var(--fs-mono);font-size:11.5px;word-break:break-all;line-height:1.5}
.frpso-kv .item.wide{grid-column:1/-1;grid-template-columns:78px minmax(0,1fr)}

.frpso-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:13px 15px;align-items:start}
.frpso-form.two{grid-template-columns:repeat(2,minmax(0,1fr))}
@media (max-width:520px){.frpso-form.two{grid-template-columns:minmax(0,1fr)}}
.frpso-row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.frpso-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.frpso-field>label{font-size:11.5px;font-weight:500;color:var(--dsw-alias-label-secondary);letter-spacing:.005em;line-height:1.4}
.frpso-input{background:var(--fs-sunken);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);border-radius:8px;padding:8px 11px;font-size:12.5px;width:100%;outline:none;transition:border-color .14s ease,box-shadow .14s ease;line-height:1.5}
.frpso-input:hover:not(:disabled):not(:focus){border-color:color-mix(in srgb,var(--fs-accent) 45%,var(--dsw-alias-border-l1))}
.frpso-input:focus{border-color:var(--fs-accent);box-shadow:var(--fs-ring)}
.frpso-input.mono{font-family:var(--fs-mono);font-size:11.5px}
.frpso-input:disabled{opacity:.6;cursor:default}

.frpso-btn{border:1px solid var(--dsw-alias-border-l2);background:var(--fs-card);color:var(--dsw-alias-label-primary);border-radius:8px;padding:8px 14px;font-size:var(--fs-r);font-weight:500;cursor:pointer;flex:0 0 auto;transition:background .14s ease,border-color .14s ease,color .14s ease,transform .1s ease;line-height:1.4;white-space:nowrap}
.frpso-btn:hover:not(:disabled){border-color:color-mix(in srgb,var(--fs-accent) 60%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--fs-accent) 8%,var(--fs-card))}
.frpso-btn:active:not(:disabled){transform:translateY(1px)}
.frpso-btn.primary{background:var(--fs-accent);border-color:var(--fs-accent);color:#fff;font-weight:600;box-shadow:0 1px 2px rgba(59,130,246,.3)}
.frpso-btn.primary:hover:not(:disabled){background:color-mix(in srgb,var(--fs-accent) 86%,#000);border-color:var(--fs-accent);color:#fff}
.frpso-btn.danger:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--fs-card))}
.frpso-btn.sm{padding:5px 10px;font-size:11.5px;border-radius:7px}
.frpso-btn:disabled{opacity:.5;cursor:default;box-shadow:none}

.frpso-msg{border-radius:9px;padding:10px 13px;font-size:var(--fs-r);line-height:1.62;border:1px solid transparent}
.frpso-msg.err{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent);color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;word-break:break-word}
.frpso-msg.ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 9%,transparent);color:var(--dsw-alias-state-success-primary)}
.frpso-msg.warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:var(--dsw-alias-state-warn-primary)}
.frpso-hint{font-size:var(--fs-r);color:var(--dsw-alias-label-secondary);line-height:1.65}
.frpso-pre{background:var(--fs-sunken);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:11px 13px;font-family:var(--fs-mono);font-size:11.5px;white-space:pre-wrap;word-break:break-all;max-height:260px;overflow:auto;margin:0;color:var(--dsw-alias-label-secondary);line-height:1.6}

.frpso-lanrow{display:grid;grid-template-columns:172px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 0;font-size:var(--fs-r);border-bottom:1px dashed var(--dsw-alias-border-l1)}
.frpso-lanrow:last-child{border-bottom-color:transparent}
.frpso-lanrow .tag{color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.frpso-lanrow .tag b{color:var(--dsw-alias-label-primary);font-weight:600}
.frpso-lanrow .addr{font-family:var(--fs-mono);font-size:11.5px;word-break:break-all;min-width:0}
.frpso-lanrow .act{display:flex;gap:6px;flex:0 0 auto}
@media (max-width:600px){.frpso-lanrow{grid-template-columns:minmax(0,1fr) auto}.frpso-lanrow .tag{grid-column:1/-1}}

.frpso-step{display:grid;grid-template-columns:9px 116px minmax(0,1fr);gap:11px;align-items:baseline;font-size:var(--fs-r);padding:8px 0;line-height:1.55;border-bottom:1px dashed var(--dsw-alias-border-l1)}
.frpso-step:last-child{border-bottom-color:transparent}
.frpso-step .n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frpso-step .d{color:var(--dsw-alias-label-secondary);word-break:break-all;min-width:0}

.frpso-checks{display:flex;gap:8px;flex-wrap:wrap}
.frpso-check{display:inline-flex;gap:8px;align-items:center;font-size:var(--fs-r);cursor:pointer;padding:5px 11px 5px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--fs-sunken);transition:border-color .14s ease,background .14s ease;user-select:none;max-width:100%}
.frpso-check:hover{border-color:color-mix(in srgb,var(--fs-accent) 50%,var(--dsw-alias-border-l1))}
.frpso-check:has(input:checked){border-color:color-mix(in srgb,var(--fs-accent) 62%,transparent);background:color-mix(in srgb,var(--fs-accent) 11%,transparent);color:var(--dsw-alias-label-primary)}
.frpso-check input{accent-color:var(--fs-accent);cursor:pointer;margin:0}

.frpso-mask{position:fixed;inset:0;background:rgba(8,10,14,.52);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;z-index:2147483000;padding:24px;animation:frpso-fade .14s ease}
@keyframes frpso-fade{from{opacity:0}to{opacity:1}}
.frpso-modal{background:var(--fs-card);border:1px solid var(--dsw-alias-border-l2);border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,.46),0 2px 8px rgba(0,0,0,.2);width:min(560px,100%);max-height:86vh;display:flex;flex-direction:column;overflow:hidden;animation:frpso-pop .16s cubic-bezier(.2,.9,.3,1)}
@keyframes frpso-pop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
.frpso-modal.wide{width:min(700px,100%)}
.frpso-modal-head{display:flex;align-items:center;gap:10px;padding:15px 18px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:14px;font-weight:650;background:linear-gradient(180deg,color-mix(in srgb,var(--fs-accent) 9%,transparent),transparent)}
.frpso-modal-head .sp{flex:1}
.frpso-x{border:none;background:transparent;color:var(--dsw-alias-label-secondary);font-size:21px;line-height:1;cursor:pointer;padding:0 4px;border-radius:6px;transition:color .14s ease,background .14s ease}
.frpso-x:hover{color:var(--dsw-alias-label-primary);background:var(--fs-sunken)}
.frpso-modal-body{padding:17px 18px 19px;display:flex;flex-direction:column;gap:14px;overflow:auto;min-height:0}
.frpso-qrbig{display:flex;justify-content:center;padding:6px 0}
.frpso-qrbig img{width:262px;height:262px;border-radius:12px;background:#fff;padding:11px;box-shadow:0 2px 10px rgba(0,0,0,.14),0 0 0 1px rgba(15,17,21,.06)}
.frpso-empty{display:flex;flex-direction:column;align-items:center;gap:7px;padding:22px 12px;color:var(--dsw-alias-label-secondary);font-size:var(--fs-r);text-align:center;line-height:1.6}
`

    async function api(path, body, retries = 2) {
      const has = body !== undefined
      let lastErr = null
      // 网络层失败（TypeError: Failed to fetch）多是连接被中间层重置或插件
      // 正在重启，重试一次基本能成功；HTTP 错误则不重试。
      for (let i = 0; i <= retries; i++) {
        try {
          const res = await fetch(path, {
            method: has ? 'POST' : 'GET',
            headers: has ? { 'content-type': 'application/json' } : undefined,
            body: has ? JSON.stringify(body) : undefined,
          })
          let data = {}
          try { data = await res.json() } catch { /* 非 JSON 响应 */ }
          if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`)
          if (data && data.ok === false) throw new Error(data.error || 'operation failed')
          return data
        } catch (e) {
          const network = e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(String(e && e.message))
          lastErr = e
          if (!network || i === retries) break
          await new Promise((r) => setTimeout(r, 700 * (i + 1)))
        }
      }
      const network = lastErr instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(String(lastErr && lastErr.message))
      throw new Error(network
        ? '浏览器未能连上插件（连接被中断）。可能插件正在重启或网络抖动，请稍后重试；若持续失败，刷新页面后重新操作。'
        : (lastErr && lastErr.message) || String(lastErr))
    }

    function Portal({ children }) {
      if (ReactDOM && typeof ReactDOM.createPortal === 'function') return ReactDOM.createPortal(children, document.body)
      return children
    }

    /** 弹窗：Escape 关闭、点遮罩关闭、锁定背景滚动（与宿主 Modal 行为一致）。 */
    function Modal({ title, onClose, children, wide }) {
      useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose() }
        document.addEventListener('keydown', onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
          document.removeEventListener('keydown', onKey)
          document.body.style.overflow = prev
        }
      }, [onClose])
      return h(Portal, null,
        h('div', { className: 'frpso-mask', onClick: onClose },
          h('div', {
            className: 'frpso-modal' + (wide ? ' wide' : ''),
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': title,
            onClick: (e) => e.stopPropagation(),
          },
          h('div', { className: 'frpso-modal-head' },
            h('span', null, title),
            h('span', { className: 'sp' }),
            h('button', { className: 'frpso-x', onClick: onClose, 'aria-label': 'close', type: 'button' }, '×')),
          h('div', { className: 'frpso-modal-body' }, children))))
    }

    function Icon({ size }) {
      const s = size || 16
      return h('svg', { viewBox: '0 0 36 36', width: s, height: s, 'aria-hidden': true },
        h('rect', { x: 4.5, y: 7, width: 11.5, height: 22, rx: 2.6, fill: '#43709e' }),
        h('path', { d: 'M4.5 9.6 A2.6 2.6 0 0 1 7.1 7 L13.4 7 A2.6 2.6 0 0 1 16 9.6 L16 10.8 L4.5 10.8 Z', fill: '#33587e' }),
        h('rect', { x: 6.6, y: 13, width: 7.3, height: 9.2, rx: 1.1, fill: '#a8c4e0' }),
        h('rect', { x: 8, y: 24.4, width: 4.5, height: 1.4, rx: 0.7, fill: '#274a70' }),
        h('path', { d: 'M16.8 15.5 A5.4 5.4 0 0 1 16.8 20.5', fill: 'none', stroke: '#e8a33d', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('circle', { cx: 26.2, cy: 18, r: 6.6, fill: '#5d84b0' }),
        h('ellipse', { cx: 26.2, cy: 18, rx: 3, ry: 6.6, fill: 'none', stroke: '#33587e', strokeWidth: 1.1 }),
        h('path', { d: 'M19.6 18 L32.8 18 M20.8 14.4 L31.6 14.4 M20.8 21.6 L31.6 21.6', stroke: '#33587e', strokeWidth: 1.1, fill: 'none' }))
    }

    function Field({ label, children, narrow }) {
      return h('div', { className: 'frpso-field' + (narrow ? ' narrow' : '') }, h('label', null, label), children)
    }

    /** 极简模板替换：把 {name} 换成 vars[name]。 */
    function fmt(text, vars) {
      return String(text).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ''))
    }

    function Panel(props) {
      const t = props.t || ((k) => zh[k] || k)
      const [d, setD] = useState(null)
      const [busy, setBusy] = useState('')
      const [msg, setMsg] = useState(null)
      const [modal, setModal] = useState(null)
      const [serverForm, setServerForm] = useState({
        sshHost: '', sshPort: 22, sshUser: 'root', password: '',
        frpsVersion: '0.72.0', remotePort: 8129, bindPort: 7000, multiplex: true,
      })
      const [cfForm, setCfForm] = useState({ named: false, hostname: '', token: '' })
      const [pushForm, setPushForm] = useState({
        enabled: false, channels: [],
        feishu: '', wecom: '', dingtalk: '', pushplus: '', appToken: '', uid: '',
      })

      const load = useCallback(async () => {
        try {
          const info = await api('/web-remote-owner/info')
          setD(info)
          setServerForm((f) => ({
            ...f,
            sshHost: f.sshHost || info.config.sshHost || '',
            sshPort: info.config.sshPort || f.sshPort,
            sshUser: info.config.sshUser || f.sshUser,
            frpsVersion: info.config.frpsVersion || f.frpsVersion,
            remotePort: info.config.remotePort || f.remotePort,
            bindPort: info.config.bindPort || f.bindPort,
            multiplex: info.config.multiplex !== false,
          }))
          // token 不回填（敏感），只用已有状态判断 Quick / Named
          setCfForm((f) => ({
            named: f.named || Boolean(info.cloudflare?.hasToken),
            hostname: f.hostname || info.config.cloudflareHostname || '',
            token: f.token,
          }))
          setPushForm((f) => ({
            enabled: info.push?.enabled ?? f.enabled,
            channels: (info.push?.channels && info.push.channels.length) ? info.push.channels : f.channels,
            feishu: f.feishu || info.config.pushFeishuWebhook || '',
            wecom: f.wecom || info.config.pushWecomWebhook || '',
            dingtalk: f.dingtalk || info.config.pushDingtalkWebhook || '',
            pushplus: f.pushplus || info.config.pushPlusToken || '',
            appToken: f.appToken || info.config.wxpusherAppToken || '',
            uid: f.uid || info.config.wxpusherUid || '',
          }))
        } catch (e) { setMsg({ kind: 'err', text: e.message }) }
      }, [])

      useEffect(() => { load() }, [load])

      // 未连接时轻量轮询，让状态自己更新
      useEffect(() => {
        if (!d || d.connected || d.connecting) return
        const id = setTimeout(load, 2500)
        return () => clearTimeout(id)
      }, [d, load])

      // 部署中轮询：逐步把安装日志显示出来
      useEffect(() => {
        if (busy !== 'deploy') return
        const id = setInterval(load, 1500)
        return () => clearInterval(id)
      }, [busy, load])

      const connected = Boolean(d?.connected)
      const connecting = Boolean(d?.connecting)
      const dot = connecting ? 'busy' : connected ? 'on' : (d?.error ? 'err' : 'off')
      const label = connecting ? t('connecting') : connected ? t('connected') : (d?.configured ? t('disconnected') : t('notConfigured'))
      const lan = d?.lan

      // 局域网：当前正在访问的地址提到最前
      const currentHost = (typeof window !== 'undefined' && window.location) ? window.location.hostname : ''
      const lanLinks = (lan?.links || []).slice()
      const hitIdx = lanLinks.findIndex((l) => l.address === currentHost)
      if (hitIdx > 0) {
        const [picked] = lanLinks.splice(hitIdx, 1)
        lanLinks.unshift(picked)
      }

      const copy = async (text) => {
        try { await navigator.clipboard.writeText(text); setMsg({ kind: 'ok', text: t('copyOk') }) }
        catch (e) { setMsg({ kind: 'err', text: String(e) }) }
      }

      const run = async (name, fn) => {
        if (busy) return
        setBusy(name); setMsg(null)
        try { await fn() } catch (e) { setMsg({ kind: 'err', text: e.message }); load() } finally { setBusy('') }
      }

      const toggleLan = () => run('lan', async () => {
        await api('/web-remote-owner/save', { lanEnabled: !d?.lan?.enabled })
        setTimeout(load, 2500)
      })

      // 配置端口与实际监听端口不一致 = 被占用后顺延
      const lanWanted = d?.config?.lanPort
      const lanConflict = Boolean(lan?.enabled && lanWanted && (!lan.port || lan.port !== lanWanted))

      const fixPort = async () => {
        if (busy) return
        setBusy('fix'); setMsg(null)
        try {
          const r = await api('/web-remote-owner/ports/release', { port: lanWanted })
          setMsg({ kind: 'ok', text: fmt(t('fixPortOk'), { port: r.port || lanWanted }) })
        } catch (e) {
          setMsg({ kind: 'err', text: t('fixPortFail') + e.message })
        } finally {
          setBusy('')
          load()
        }
      }

      const testServer = () => run('test', async () => {
        const r = await api('/web-remote-owner/server/test', serverForm)
        setMsg({
          kind: 'ok',
          text: `${t('probeTitle')}: ${r.probe?.os || '-'} · root=${r.probe?.isRoot ? t('yes') : t('no')} · nginx=${r.probe?.tools?.nginx ? t('yes') : t('no')} · frps=${r.probe?.frpsVersion || t('none')}`,
        })
        load()
      })

      /** 保存 Cloudflare 设置：Named 需要域名 + token；清空则回到 Quick。 */
      const saveCf = async () => {
        if (busy) return
        setBusy('cf'); setMsg(null)
        try {
          await api('/web-remote-owner/save', {
            cloudflareHostname: cfForm.named ? cfForm.hostname.trim() : '',
            cloudflareToken: cfForm.named ? cfForm.token.trim() : '',
          })
          setMsg({ kind: 'ok', text: t('cfSaved') })
          setTimeout(load, 2600)
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        } finally { setBusy('') }
      }

      /** 保存推送设置（会重启插件，之后地址变化自动推送）。 */
      const savePush = async () => {
        if (busy) return
        setBusy('push'); setMsg(null)
        try {
          await api('/web-remote-owner/save', {
            pushEnabled: pushForm.enabled,
            pushChannels: pushForm.channels.join(','),
            pushFeishuWebhook: pushForm.feishu,
            pushWecomWebhook: pushForm.wecom,
            pushDingtalkWebhook: pushForm.dingtalk,
            pushPlusToken: pushForm.pushplus,
            wxpusherAppToken: pushForm.appToken,
            wxpusherUid: pushForm.uid,
          })
          setMsg({ kind: 'ok', text: t('pushSaved') })
          setTimeout(load, 2600)
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        } finally { setBusy('') }
      }

      /** 用当前表单值发一条测试推送，不必先保存。 */
      const testPush = async () => {
        if (busy) return
        if (!pushForm.channels.length) { setMsg({ kind: 'warn', text: t('pushNoChannel') }); return }
        setBusy('pushtest'); setMsg(null)
        try {
          const r = await api('/web-remote-owner/push/test', {
            pushChannels: pushForm.channels.join(','),
            pushFeishuWebhook: pushForm.feishu,
            pushWecomWebhook: pushForm.wecom,
            pushDingtalkWebhook: pushForm.dingtalk,
            pushPlusToken: pushForm.pushplus,
            wxpusherAppToken: pushForm.appToken,
            wxpusherUid: pushForm.uid,
          })
          const detail = (r.results || [])
            .map((x) => `${x.channel}:${x.ok ? 'ok' : (x.skipped || x.error || `fail(${x.status || '?'})`)}`)
            .join(' / ')
          setMsg({ kind: r.ok ? 'ok' : 'err', text: `${r.ok ? t('pushOk') : t('pushFail')} · ${detail}` })
          load()
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        } finally { setBusy('') }
      }

      const [preview, setPreview] = useState(null)
      const toggleStable = () => run('stable', async () => {
        await api('/web-remote-owner/save', { tokenMode: d?.tokenFixed ? 'rotate' : 'fixed' })
        setMsg({ kind: 'ok', text: t('stableApplied') })
        setTimeout(load, 2600)
      })

      const loadPreview = async () => {
        if (preview) { setPreview(null); return }
        try {
          const r = await api('/web-remote-owner/push/preview')
          setPreview({ title: r.title, markdown: r.markdown })
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        }
      }

      const toggleChannel = (c) => setPushForm((f) => ({
        ...f,
        channels: f.channels.includes(c) ? f.channels.filter((x) => x !== c) : [...f.channels, c],
      }))

      const startDeploy = async () => {        if (busy) return
        setBusy('deploy'); setMsg({ kind: 'warn', text: t('deployRunning') })
        try {
          const r = await api('/web-remote-owner/server/deploy', serverForm)
          setMsg({ kind: r.ok ? 'ok' : 'err', text: r.ok ? t('deployDone') : t('deployFail') })
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        } finally {
          setBusy('')
          load()
        }
      }

      const steps = d?.server?.steps || null
      const probe = d?.server?.probe || null
      const isCf = (d?.mode || d?.config?.tunnelMode) === 'cloudflare'
      const cf = d?.cloudflare || null

      const switchMode = async (mode) => {
        if (busy || !d || mode === (d.mode || d.config?.tunnelMode)) return
        setBusy('mode'); setMsg(null)
        try {
          await api('/web-remote-owner/save', { tunnelMode: mode })
          setMsg({ kind: 'ok', text: t('cfSaved') })
          setTimeout(load, 2600)
        } catch (e) {
          setMsg({ kind: 'err', text: e.message })
        } finally { setBusy('') }
      }

      return h('div', { className: 'frpso' },
        h('style', null, CSS),
        h('div', { className: 'frpso-head' },
          h('div', { className: 'frpso-headtext' },
            h('h2', null, t('title')),
            h('span', { className: 'frpso-sub' }, t('subtitle'))),
          h('div', { className: 'frpso-actions' },
            h('select', {
              className: 'frpso-input',
              style: { width: '210px' },
              value: d?.mode || d?.config?.tunnelMode || 'frp',
              disabled: Boolean(busy),
              title: t('modeLabel'),
              onChange: (e) => switchMode(e.target.value),
            },
            h('option', { value: 'frp' }, t('modeFrp')),
            h('option', { value: 'cloudflare' }, t('modeCloudflare'))),
            isCf
              ? h('button', { className: 'frpso-btn primary', onClick: () => { setModal({ kind: 'cf' }); setMsg(null) } }, t('btnCfSettings'))
              : h('button', { className: 'frpso-btn primary', onClick: () => { setModal({ kind: 'deploy' }); setMsg(null) } }, t('btnDeployTop')),
            h('button', { className: 'frpso-btn', onClick: () => { setModal({ kind: 'push' }); setMsg(null) } }, t('btnPush')),
            h('button', { className: 'frpso-btn', onClick: () => { setMsg(null); load() } }, t('btnRefresh')))),

        h('div', { className: `frpso-hero ${dot}` },
          h('div', { className: 'frpso-hero-main' },
            h('div', { className: 'frpso-hero-status' },
              h('span', { className: `frpso-pill ${dot}` },
                h('span', { className: `frpso-dot ${dot}` }),
                label),
              h('span', { className: 'frpso-hero-detail' },
                isCf
                  ? (cf?.hasToken ? t('modeCfNamed') : t('modeCfQuick'))
                  : t('modeFrp'))),
            h('div', { className: 'frpso-hero-actions' },
              connecting
                ? h('button', { className: 'frpso-btn', disabled: true }, t('busy'))
                : connected
                  ? h('button', { className: 'frpso-btn danger', disabled: Boolean(busy), onClick: () => run('dc', async () => { setD(await api('/web-remote-owner/disconnect')) }) }, t('btnDisconnect'))
                  : h('button', { className: 'frpso-btn primary', disabled: Boolean(busy) || !d?.configured, onClick: () => run('cc', async () => { setD(await api('/web-remote-owner/connect')) }) }, t('btnConnect')),
              h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: () => setModal({ kind: 'renew' }) }, t('btnRenew')))),
          h('div', { className: 'frpso-kv' },
            h('div', { className: 'item' },
              h('span', { className: 'k' }, isCf ? 'CF' : 'frps'),
              h('span', { className: 'v' },
                isCf
                  ? (cf?.hasToken ? (cf.hostname || 'named') : 'quick')
                  : (d?.configured ? `${d.config.serverAddr}:${d.config.remotePort}` : '—'))),
            h('div', { className: 'item' },
              h('span', { className: 'k' }, 'proxy'),
              h('span', { className: 'v' }, d?.tunnelPort ? `127.0.0.1:${d.tunnelPort}` : '—')),
            h('div', { className: 'item' },
              h('span', { className: 'k' }, 'target'),
              h('span', { className: 'v' }, d?.targetOrigin ? d.targetOrigin.replace('http://', '') : '—'))),
          isCf && !cf?.hasToken ? h('div', { className: 'frpso-hint' }, t('cfQuickHint')) : null,
          d?.error ? h('div', { className: 'frpso-msg err' }, d.error) : null,
          msg ? h('div', { className: `frpso-msg ${msg.kind}` }, msg.text) : null),

        h('div', { className: 'frpso-grid' },
        connected && d.url
          ? h('div', { className: 'frpso-card' },
            h('div', { className: 'frpso-cardtitle' }, t('publicUrl')),
            // Cloudflare 模式下的地址稳定性提示：Quick 每次重启都会变
            isCf
              ? h('div', { className: `frpso-msg ${cf?.hasToken ? 'ok' : 'warn'}` },
                cf?.hasToken
                  ? t('cfNamedStable')
                  : (cf?.urlChanged
                    ? fmt(t('cfUrlChanged'), { prev: cf.previousUrl })
                    : t('cfUrlUnstable')))
              : null,
            h('div', { className: 'frpso-row' },
              h('input', { className: 'frpso-input mono', readOnly: true, value: d.url, onFocus: (e) => e.target.select() }),
              h('button', { className: 'frpso-btn', onClick: () => copy(d.url) }, t('btnCopy')),
              h('button', { className: 'frpso-btn primary', onClick: () => setModal({ kind: 'qr', url: d.url, label: t('publicUrl') }) }, t('btnShowQr'))),
            h('div', { className: 'frpso-hint' }, t('tokenNote')))
          : null,

        h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-cardtitle' }, t('cardLan'),
            h('span', { className: `frpso-dot ${lan?.enabled ? 'on' : 'off'}` }),
            h('span', { style: { fontSize: '12px', fontWeight: 400, color: 'var(--dsw-alias-label-secondary)' } }, lan?.enabled ? t('lanOn') : t('lanOff')),
            h('span', { style: { flex: 1 } }),
            h('button', { className: 'frpso-btn sm', disabled: Boolean(busy), onClick: toggleLan }, lan?.enabled ? t('lanDisable') : t('lanEnable'))),
          lan?.enabled && lanLinks.length
            ? h('div', null,
              h('div', { className: 'frpso-hint' }, t('lanHint')),
              lanLinks.map((l) => h('div', { className: 'frpso-lanrow', key: l.address },
                h('span', { className: 'tag' },
                  h('b', null, l.name),
                  l.address === currentHost ? ` · ${t('curEntry')}` : ''),
                h('span', { className: 'addr' }, `${l.address}:${lan.port || '-'}`),
                h('span', { className: 'act' },
                  h('button', {
                    className: 'frpso-btn sm',
                    disabled: !l.qr,
                    onClick: () => setModal({ kind: 'qr', url: l.url, label: `${l.name} · ${l.address}` }),
                  }, t('btnQr')),
                  h('button', { className: 'frpso-btn sm', onClick: () => copy(l.url) }, t('btnCopy'))))))
            : lan?.enabled ? h('div', { className: 'frpso-hint' }, t('lanNoLinks')) : null,
          lanConflict
            ? h('div', { className: 'frpso-msg warn' },
              h('div', null, lan.port
                ? fmt(t('portConflict'), { want: lanWanted, got: lan.port })
                : fmt(t('portConflictDown'), { want: lanWanted })),
              h('div', { className: 'frpso-hint', style: { marginTop: '6px' } }, t('fixPortHint')),
              h('div', { className: 'frpso-row', style: { marginTop: '8px' } },
                h('button', {
                  className: 'frpso-btn primary',
                  disabled: Boolean(busy),
                  onClick: fixPort,
                }, busy === 'fix' ? t('fixingPort') : fmt(t('btnFixPort'), { want: lanWanted }))))
            : null,
          lan?.enabled && !lan.requireToken ? h('div', { className: 'frpso-msg warn' }, t('lanWarn')) : null),

        h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-cardtitle' }, t('cardAccess')),
          d?.access && d.access.length
            ? h('pre', { className: 'frpso-pre' }, d.access.map((a) => `${a.at}  ${a.ip.padEnd(15)}  ${a.path}`).join('\n'))
            : h('div', { className: 'frpso-hint' }, t('accessEmpty')),
          h('div', { className: 'frpso-hint' }, t('accessNote'))),

        d?.logs
          ? h('div', { className: 'frpso-card' },
            h('div', { className: 'frpso-cardtitle' }, t('cardLogs')),
            h('pre', { className: 'frpso-pre' }, d.logs.split('\n').slice(-16).join('\n')))
          : null,

        // 固定访问地址：做 App / 书签时令牌不能每次重启都变
        h('div', { className: 'frpso-card span2' },
          h('div', { className: 'frpso-cardtitle' }, t('cardStable'),
            h('span', { className: `frpso-dot ${d?.tokenFixed ? 'on' : 'off'}` })),
          d?.tokenFixed
            ? h('div', { className: 'frpso-msg ok' }, fmt(t('stableOn'), { url: d?.url || '——' }))
            : h('div', { className: 'frpso-msg warn' }, t('stableOff')),
          h('div', { className: 'frpso-hint' }, t('stableHint')),
          h('div', { className: 'frpso-hint' }, t('stableWarn')),
          h('div', { className: 'frpso-row' },
            h('button', {
              className: 'frpso-btn' + (d?.tokenFixed ? '' : ' primary'),
              disabled: Boolean(busy),
              onClick: toggleStable,
            }, d?.tokenFixed ? t('btnStableOff') : t('btnStableOn')),
            d?.tokenFixed && d?.tokenCreatedAt
              ? h('span', { className: 'frpso-hint' }, `${t('tokenAge')} ${new Date(d.tokenCreatedAt).toLocaleString('zh-CN', { hour12: false })}`)
              : null))),

        // ---- 换链接二次确认 ----
        modal && modal.kind === 'renew'
          ? h(Modal, { title: t('renewTitle'), onClose: () => setModal(null) },
            h('div', { className: 'frpso-msg warn' },
              fmt(d?.tokenFixed ? t('renewWarnFixed') : t('renewWarnRotate'), {})),
            h('div', { className: 'frpso-hint' }, t('renewHint')),
            d?.url ? h('div', { className: 'frpso-kv' },
              h('div', { className: 'item wide' },
                h('span', { className: 'k' }, '当前'),
                h('span', { className: 'v' }, d.url))) : null,
            h('div', { className: 'frpso-row' },
              h('button', { className: 'frpso-btn', onClick: () => setModal(null) }, t('btnCancel')),
              h('button', {
                className: 'frpso-btn danger',
                disabled: Boolean(busy),
                onClick: () => { setModal(null); run('rn', async () => { setD(await api('/web-remote-owner/renew')) }) },
              }, t('btnRenewConfirm'))))
          : null,

        // ---- 二维码弹窗 ----
        modal && modal.kind === 'qr'
          ? h(Modal, { title: t('qrTitle'), onClose: () => setModal(null) },
            h('div', { className: 'frpso-hint' }, modal.label || ''),
            h('div', { className: 'frpso-qrbig' }, h('img', { src: modal.url ? ((lan?.links || []).find((x) => x.url === modal.url)?.qr || d?.qr || '') : '', alt: t('qrTitle') })),
            h('div', { className: 'frpso-hint' }, t('qrHint')),
            h('div', { className: 'frpso-row' },
              h('input', { className: 'frpso-input mono', readOnly: true, value: modal.url, onFocus: (e) => e.target.select() }),
              h('button', { className: 'frpso-btn primary', onClick: () => copy(modal.url) }, t('btnCopy'))))
          : null,

        // ---- 部署弹窗 ----
        modal && modal.kind === 'deploy'
          ? h(Modal, { title: t('deployTitle'), onClose: () => setModal(null), wide: true },
            h('div', { className: 'frpso-hint' }, t('deployHint')),
            h('div', { className: 'frpso-form two' },
              h(Field, { label: t('fHost') },
                h('input', { className: 'frpso-input', value: serverForm.sshHost, placeholder: '203.0.113.10',
                  onChange: (e) => setServerForm({ ...serverForm, sshHost: e.target.value }) })),
              h(Field, { label: t('fSshPort') },
                h('input', { className: 'frpso-input', type: 'number', value: serverForm.sshPort,
                  onChange: (e) => setServerForm({ ...serverForm, sshPort: e.target.value }) })),
              h(Field, { label: t('fUser') },
                h('input', { className: 'frpso-input', value: serverForm.sshUser,
                  onChange: (e) => setServerForm({ ...serverForm, sshUser: e.target.value }) })),
              h(Field, { label: t('fPassword') },
                h('input', { className: 'frpso-input', type: 'password', value: serverForm.password,
                  placeholder: probe ? t('fPasswordSet') : t('fPasswordUnset'),
                  onChange: (e) => setServerForm({ ...serverForm, password: e.target.value }) }))),
            h('div', { className: 'frpso-form' },
              h(Field, { label: t('fVersion') },
                h('input', { className: 'frpso-input', value: serverForm.frpsVersion,
                  onChange: (e) => setServerForm({ ...serverForm, frpsVersion: e.target.value }) })),
              h(Field, { label: t('fBind') },
                h('input', { className: 'frpso-input', type: 'number', value: serverForm.bindPort,
                  onChange: (e) => setServerForm({ ...serverForm, bindPort: e.target.value }) })),
              h(Field, { label: t('fPublic') },
                h('input', { className: 'frpso-input', type: 'number', value: serverForm.remotePort,
                  onChange: (e) => setServerForm({ ...serverForm, remotePort: e.target.value }) }))),
            h('div', { className: 'frpso-row' },
              h('label', { className: 'frpso-check' },
                h('input', { type: 'checkbox', checked: Boolean(serverForm.multiplex),
                  onChange: (e) => setServerForm({ ...serverForm, multiplex: e.target.checked }) }),
                t('fMultiplex'))),
            h('div', { className: 'frpso-row' },
              h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: testServer }, t('btnTest')),
              h('button', { className: 'frpso-btn primary', disabled: Boolean(busy), onClick: startDeploy }, busy === 'deploy' ? t('deploying') : t('btnDeploy'))),
            probe ? h('div', { className: 'frpso-kv' },
              h('div', { className: 'item' }, h('span', { className: 'k' }, t('probeOs')), h('span', { className: 'v' }, probe.os || '—')),
              h('div', { className: 'item' }, h('span', { className: 'k' }, 'arch'), h('span', { className: 'v' }, probe.arch || '—')),
              h('div', { className: 'item' }, h('span', { className: 'k' }, 'root'), h('span', { className: 'v' }, probe.isRoot ? t('yes') : t('no'))),
              h('div', { className: 'item' }, h('span', { className: 'k' }, 'frps'), h('span', { className: 'v' }, probe.frpsVersion || t('none')))) : null,
            msg ? h('div', { className: `frpso-msg ${msg.kind}` }, msg.text) : null,
            h('div', { className: 'frpso-cardtitle' }, t('stepsTitle')),
            steps && steps.length
              ? h('div', null, steps.map((s, i) => h('div', { className: 'frpso-step', key: i },
                h('span', { className: `frpso-dot ${s.ok ? 'on' : 'err'}` }),
                h('span', { className: 'n' }, s.name),
                h('span', { className: 'd' }, s.detail || ''))))
              : h('div', { className: 'frpso-hint' }, t('stepsEmpty')))
          : null,

        // ---- Cloudflare 设置弹窗 ----
        modal && modal.kind === 'cf'
          ? h(Modal, { title: t('cfTitle'), onClose: () => setModal(null), wide: true },
            h('div', { className: 'frpso-hint' }, t('cfHint')),
            h('div', { className: 'frpso-row' },
              h('button', {
                className: 'frpso-btn' + (cfForm.named ? '' : ' primary'),
                onClick: () => setCfForm({ ...cfForm, named: false }),
              }, t('cfQuick')),
              h('button', {
                className: 'frpso-btn' + (cfForm.named ? ' primary' : ''),
                onClick: () => setCfForm({ ...cfForm, named: true }),
              }, t('cfNamed'))),
            cfForm.named
              ? h('div', null,
                h('div', { className: 'frpso-hint' }, t('cfNamedHint')),
                h('div', { className: 'frpso-form' },
                  h(Field, { label: t('cfHostname') },
                    h('input', { className: 'frpso-input', value: cfForm.hostname, placeholder: t('cfHostnamePh'),
                      onChange: (e) => setCfForm({ ...cfForm, hostname: e.target.value }) })),
                  h(Field, { label: t('cfToken') },
                    h('input', { className: 'frpso-input mono', type: 'password', value: cfForm.token,
                      onChange: (e) => setCfForm({ ...cfForm, token: e.target.value }) }))))
              : h('div', null,
                h('div', { className: 'frpso-hint' }, t('cfQuickHint')),
                h('div', { className: 'frpso-form' },
                  h(Field, { label: t('cfHostname') + '（Named 可选）' },
                    h('input', { className: 'frpso-input', value: cfForm.hostname, placeholder: t('cfHostnamePh'),
                      onChange: (e) => setCfForm({ ...cfForm, hostname: e.target.value }) })),
                  h(Field, { label: t('cfToken') + '（Named 可选）' },
                    h('input', { className: 'frpso-input mono', type: 'password', value: cfForm.token,
                      onChange: (e) => setCfForm({ ...cfForm, token: e.target.value }) })))),
            h('div', { className: 'frpso-hint' }, t('cfTokenHint')),
            h('div', { className: 'frpso-hint' }, t('cfPrivacy')),
            cf?.path ? h('div', { className: 'frpso-kv' },
              h('div', { className: 'item wide' },
                h('span', { className: 'k' }, 'cloudflared'),
                h('span', { className: 'v' }, cf.path))) : null,
            msg ? h('div', { className: `frpso-msg ${msg.kind}` }, msg.text) : null,
            h('div', { className: 'frpso-row' },
              h('button', { className: 'frpso-btn primary', disabled: Boolean(busy), onClick: saveCf }, t('cfSave'))))
          : null,

        // ---- 推送通知弹窗 ----
        modal && modal.kind === 'push'
          ? h(Modal, { title: t('pushTitle'), onClose: () => setModal(null), wide: true },
            h('div', { className: 'frpso-hint' }, t('pushHint')),
            h('label', { className: 'frpso-check' },
              h('input', { type: 'checkbox', checked: pushForm.enabled,
                onChange: (e) => setPushForm({ ...pushForm, enabled: e.target.checked }) }),
              t('pushEnable')),
            h('div', { className: 'frpso-cardtitle plain' }, t('pushChannelsLabel')),
            h('div', { className: 'frpso-checks' },
              [['feishu', t('chFeishu')], ['wecom', t('chWecom')], ['dingtalk', t('chDingtalk')], ['pushplus', t('chPushplus')], ['wxpusher', t('chWxpusher')]]
                .map(([id, label]) => h('label', { key: id, className: 'frpso-check' },
                  h('input', { type: 'checkbox', checked: pushForm.channels.includes(id), onChange: () => toggleChannel(id) }),
                  label))),
            pushForm.channels.includes('feishu')
              ? h('div', null,
                h(Field, { label: t('chFeishu') + ' · ' + t('fWebhook') },
                  h('input', { className: 'frpso-input mono', value: pushForm.feishu,
                    placeholder: 'https://open.feishu.cn/open-apis/bot/v2/hook/...',
                    onChange: (e) => setPushForm({ ...pushForm, feishu: e.target.value }) })),
                h('div', { className: 'frpso-hint' }, t('pushFeishuHint')))
              : null,
            pushForm.channels.includes('wecom')
              ? h('div', null,
                h(Field, { label: t('chWecom') + ' · ' + t('fWebhook') },
                  h('input', { className: 'frpso-input mono', value: pushForm.wecom,
                    placeholder: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...',
                    onChange: (e) => setPushForm({ ...pushForm, wecom: e.target.value }) })),
                h('div', { className: 'frpso-hint' }, t('pushWecomHint')))
              : null,
            pushForm.channels.includes('dingtalk')
              ? h('div', null,
                h(Field, { label: t('chDingtalk') + ' · ' + t('fWebhook') },
                  h('input', { className: 'frpso-input mono', value: pushForm.dingtalk,
                    placeholder: 'https://oapi.dingtalk.com/robot/send?access_token=...',
                    onChange: (e) => setPushForm({ ...pushForm, dingtalk: e.target.value }) })),
                h('div', { className: 'frpso-hint' }, t('pushDingtalkHint')))
              : null,
            pushForm.channels.includes('pushplus')
              ? h('div', null,
                h(Field, { label: t('chPushplus') + ' · ' + t('fToken') },
                  h('input', { className: 'frpso-input mono', type: 'password', value: pushForm.pushplus,
                    onChange: (e) => setPushForm({ ...pushForm, pushplus: e.target.value }) })),
                h('div', { className: 'frpso-hint' }, t('pushPlusHint')))
              : null,
            pushForm.channels.includes('wxpusher')
              ? h('div', null,
                h('div', { className: 'frpso-form' },
                  h(Field, { label: t('chWxpusher') + ' · ' + t('fAppToken') },
                    h('input', { className: 'frpso-input mono', type: 'password', value: pushForm.appToken,
                      onChange: (e) => setPushForm({ ...pushForm, appToken: e.target.value }) })),
                  h(Field, { label: t('fUid') },
                    h('input', { className: 'frpso-input mono', value: pushForm.uid, placeholder: 'UID_xxx,UID_yyy',
                      onChange: (e) => setPushForm({ ...pushForm, uid: e.target.value }) }))),
                h('div', { className: 'frpso-hint' }, t('pushWxpusherHint')))
              : null,
            h('div', { className: 'frpso-hint' }, t('pushTestNote')),
            msg ? h('div', { className: `frpso-msg ${msg.kind}` }, msg.text) : null,
            d?.push?.last
              ? h('div', { className: 'frpso-kv' },
                h('div', { className: 'item' },
                  h('span', { className: 'k' }, t('pushLast')),
                  h('span', { className: 'v' },
                    `${new Date(d.push.last.at).toLocaleTimeString('zh-CN', { hour12: false })} · ${d.push.last.ok ? t('pushOk') : t('pushFail')}`)))
              : h('div', { className: 'frpso-hint' }, t('pushNever')),
            h('div', { className: 'frpso-row' },
              h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: loadPreview }, t('btnPreview')),
              h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: testPush },
                busy === 'pushtest' ? t('pushTesting') : t('btnPushTest')),
              h('button', { className: 'frpso-btn primary', disabled: Boolean(busy), onClick: savePush }, t('pushSave'))),
            preview
              ? h('div', null,
                h('div', { className: 'frpso-cardtitle plain' }, `${t('previewTitle')} · ${preview.title}`),
                h('pre', { className: 'frpso-pre' }, preview.markdown))
              : null)
          : null)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-web-remote-owner: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 4, label: () => t('nav'), locale: NS,
        }, (owner = {}) => h(Icon, { size: owner.size ?? 16 })))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t }),
        }, (p) => h(Panel, p)))
      },
    }
  },
})
