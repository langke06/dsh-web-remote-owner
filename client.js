/**
 * dsh-web-remote-owner — Client half.
 *
 * 侧栏「远程访问」+ 中央面板：
 *   状态/公网链接/二维码 → 局域网直连 → 自己的服务器（SSH 一键部署 frps）→ 访问记录 → 日志
 */
window.__ModuleLoader__.load({
  id: 'dsh-web-remote-owner',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const NS = 'dsh-web-remote-owner'
    const PANEL_ID = 'web-remote-owner'

    const zh = {
      nav: '远程访问',
      title: '远程访问（自部署）',
      subtitle: '用自己的服务器把 DSH 开到公网；同一 WiFi 也可以直连。安装后在这里完成全部配置。',
      connected: '隧道已连接', disconnected: '未连接', connecting: '正在连接…', notConfigured: '尚未配置服务器',
      btnConnect: '连接公网', btnDisconnect: '断开', btnRenew: '换链接', btnCopy: '复制', btnRefresh: '刷新', btnSave: '保存',
      publicUrl: '公网链接（手机可直接打开）', scan: '手机扫码打开', copied: '已复制',
      tokenNote: '链接里的 token 是唯一钥匙，每次重启 DSH 会更换。拿到链接的人拥有与本机相同的操作权限——只发给你自己。',
      cardLan: '局域网直连', lanOn: '已开启', lanOff: '已关闭', lanEnable: '开启局域网',
      lanLinks: '同 WiFi 下用这些地址访问', lanNoLinks: '未检测到局域网地址',
      lanPort: '局域网端口', lanRequireToken: '局域网也要求令牌',
      lanWarn: '已关闭令牌校验：同一网段任何人都能直接打开这个 DSH，包括改配置、跑工具。仅在可信网络下使用。',
      lanScanHint: '手机连同一个 WiFi，扫这个码直接打开（无需输入地址）',
      lanOthers: '其他网卡地址（上面扫不开就试这些）',
      lanQrAlt: '局域网访问二维码',
      btnQr: '二维码',
      curEntry: '当前入口',
      cardServer: '① 自己的服务器（一键部署 frps）',
      serverHint: '填一台有公网 IP 的 Linux（Ubuntu/Debian/CentOS，需 root）。插件会自动装 frps、写配置、建 systemd 服务，并用 nginx 做单端口复用（安全组只需放行一个端口）。',
      fHost: '服务器地址', fSshPort: 'SSH 端口', fUser: '用户名', fPassword: '密码',
      fPasswordSet: '已保存（留空不改）', fPasswordUnset: '首次请填写',
      fVersion: 'frps 版本', fBind: 'bindPort', fPublic: '公网端口', fMultiplex: '单端口复用（推荐）',
      btnTest: '测试连接', btnDeploy: '一键部署', deploying: '部署中…（约 1-2 分钟）',
      stepsTitle: '部署步骤', securityTitle: '安全组放行',
      probeOs: '系统', probeRoot: 'root', probeNginx: 'nginx', probeFrps: 'frps',
      cardAccess: '最近访问', accessEmpty: '（暂无记录）',
      accessNote: '记录来自隧道与局域网的真实请求，可用来确认有没有别人在用。',
      cardLogs: 'frpc 日志',
      hintFirst: '第一次使用：先在下面「自己的服务器」里填 SSH 信息点「一键部署」，完成后会自动接上隧道。',
      yes: '是', no: '否', none: '无', busy: '处理中…',
    }

    const en = {
      nav: 'Remote access',
      title: 'Remote access (self-hosted)',
      subtitle: 'Expose this DSH through your own server, and optionally over the local network. Configure everything here.',
      connected: 'Tunnel connected', disconnected: 'Not connected', connecting: 'Connecting…', notConfigured: 'No server configured',
      btnConnect: 'Connect', btnDisconnect: 'Disconnect', btnRenew: 'New link', btnCopy: 'Copy', btnRefresh: 'Refresh', btnSave: 'Save',
      publicUrl: 'Public link (open on your phone)', scan: 'Scan to open on your phone', copied: 'Copied',
      tokenNote: 'The token is the only key and rotates on every restart. Anyone with the link can operate this DSH — share it only with yourself.',
      cardLan: 'Local network', lanOn: 'On', lanOff: 'Off', lanEnable: 'Enable LAN access',
      lanLinks: 'Open one of these on the same WiFi', lanNoLinks: 'No LAN address detected',
      lanPort: 'LAN port', lanRequireToken: 'Require token on LAN',
      lanWarn: 'Token check is off: anyone on the same network can open this DSH, change settings and run tools. Use only on a trusted network.',
      lanScanHint: 'On the same WiFi, scan this code to open directly (no address typing)',
      lanOthers: 'Other interface addresses (try these if the one above fails)',
      lanQrAlt: 'LAN access QR code',
      btnQr: 'QR',
      curEntry: 'current',
      cardServer: '① Your own server (one-click frps)',
      serverHint: 'Enter a Linux host with a public IP (Ubuntu/Debian/CentOS, root). The plugin installs frps, writes its config, creates a systemd service, and sets up nginx single-port multiplexing so only one port must be opened.',
      fHost: 'Server address', fSshPort: 'SSH port', fUser: 'User', fPassword: 'Password',
      fPasswordSet: 'Saved (leave blank to keep)', fPasswordUnset: 'Enter once',
      fVersion: 'frps version', fBind: 'bindPort', fPublic: 'Public port', fMultiplex: 'Single-port multiplexing (recommended)',
      btnTest: 'Test connection', btnDeploy: 'Deploy', deploying: 'Deploying… (1-2 min)',
      stepsTitle: 'Steps', securityTitle: 'Security group',
      probeOs: 'OS', probeRoot: 'root', probeNginx: 'nginx', probeFrps: 'frps',
      cardAccess: 'Recent access', accessEmpty: '(none)',
      accessNote: 'Real requests through the tunnel and LAN, so you can confirm nobody else is using it.',
      cardLogs: 'frpc log',
      hintFirst: 'First run: fill the SSH details under "Your own server" and press Deploy; the tunnel connects automatically afterwards.',
      yes: 'Yes', no: 'No', none: 'none', busy: 'Working…',
    }

    const CSS = `
.frpso{height:100%;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:21px 24px;display:flex;flex-direction:column;gap:14px;max-width:900px;box-sizing:border-box}
.frpso *{box-sizing:border-box}
.frpso-head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.frpso-head h2{font-size:16px;font-weight:600;margin:0}
.frpso-sub{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6;flex:1 1 320px}
.frpso-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 15px;display:flex;flex-direction:column;gap:11px}
.frpso-card.focus{border-color:var(--dsw-alias-brand-primary)}
.frpso-cardtitle{font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px}
.frpso-row{display:flex;gap:9px;flex-wrap:wrap;align-items:flex-end}
.frpso-field{display:flex;flex-direction:column;gap:4px;flex:1 1 150px;min-width:120px}
.frpso-field.narrow{flex:0 0 100px;min-width:96px}
.frpso-field>label{font-size:12px;color:var(--dsw-alias-label-secondary)}
.frpso-input{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);border-radius:6px;padding:7px 10px;font-size:13px;width:100%;outline:none}
.frpso-input.mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}
.frpso-input:focus{border-color:var(--dsw-alias-brand-primary)}
.frpso-btn{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:6px;padding:7px 13px;font-size:12px;cursor:pointer;flex:0 0 auto}
.frpso-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary)}
.frpso-btn.primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff}
.frpso-btn.danger:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.frpso-btn:disabled{opacity:.55;cursor:default}
.frpso-status{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600}
.frpso-dot{width:9px;height:9px;border-radius:50%;flex:0 0 auto}
.frpso-dot.on{background:var(--dsw-alias-state-success-primary)}
.frpso-dot.off{background:var(--dsw-alias-state-idle-primary)}
.frpso-dot.busy{background:var(--dsw-alias-state-warn-primary)}
.frpso-dot.err{background:var(--dsw-alias-state-error-primary)}
.frpso-msg{border-radius:8px;padding:9px 12px;font-size:12px;line-height:1.6}
.frpso-msg.err{border:1px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;word-break:break-word}
.frpso-msg.ok{border:1px solid var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.frpso-msg.warn{border:1px solid var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.frpso-kv{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px}
.frpso-kv .k{color:var(--dsw-alias-label-secondary)}
.frpso-kv .v{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-all}
.frpso-hint{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6}
.frpso-qr{display:flex;justify-content:center;padding:4px 0}
.frpso-qr img{width:220px;height:220px;border-radius:10px;background:#fff;padding:8px}
.frpso-qr.small{padding:2px 0}
.frpso-qr.small img{width:150px;height:150px}
.frpso-pre{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:10px 12px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;white-space:pre-wrap;word-break:break-all;max-height:220px;overflow:auto;margin:0;color:var(--dsw-alias-label-secondary)}
.frpso-step{display:flex;gap:9px;font-size:12px;padding:4px 0;line-height:1.5;border-bottom:1px dashed var(--dsw-alias-border-l1)}
.frpso-step:last-child{border-bottom:none}
.frpso-step .n{flex:0 0 120px;font-weight:600}
.frpso-step .d{color:var(--dsw-alias-label-secondary);word-break:break-all}
.frpso-check{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer;padding-bottom:2px}
.frpso-linkrow{display:flex;gap:8px;align-items:center;font-size:12px}
.frpso-linkrow .tag{flex:0 0 auto;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,monospace}
.frpso-linkrow input{flex:1 1 auto;min-width:0}
`

    async function api(path, body) {
      const has = body !== undefined
      const res = await fetch(path, {
        method: has ? 'POST' : 'GET',
        headers: has ? { 'content-type': 'application/json' } : undefined,
        body: has ? JSON.stringify(body) : undefined,
      })
      let data = {}
      try { data = await res.json() } catch { /* ignore */ }
      if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`)
      if (data && data.ok === false) throw new Error(data.error || 'operation failed')
      return data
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

    function Panel(props) {
      const t = props.t || ((k) => zh[k] || k)
      const [d, setD] = useState(null)
      const [busy, setBusy] = useState('')
      const [msg, setMsg] = useState(null)
      const [steps, setSteps] = useState(null)
      const [lanQr, setLanQr] = useState('')
      const [serverForm, setServerForm] = useState({ sshHost: '', sshPort: 22, sshUser: 'root', password: '', frpsVersion: '0.72.0', remotePort: 8129, bindPort: 7000, multiplex: true })
      const timer = useRef(null)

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
        } catch (e) { setMsg({ kind: 'err', text: e.message }) }
      }, [])

      useEffect(() => { load() }, [load])
      useEffect(() => {
        if (!d) return
        if (!(d.connecting || !d.connected)) return
        timer.current = setTimeout(load, 2500)
        return () => { if (timer.current) clearTimeout(timer.current) }
      }, [d, load])

      const run = async (name, fn) => {
        if (busy) return
        setBusy(name); setMsg(null)
        try { await fn() } catch (e) { setMsg({ kind: 'err', text: e.message }); load() } finally { setBusy('') }
      }

      const connect = () => run('connect', async () => { setD(await api('/web-remote-owner/connect')) })
      const disconnect = () => run('disconnect', async () => { setD(await api('/web-remote-owner/disconnect')) })
      const renew = () => run('renew', async () => { setD(await api('/web-remote-owner/renew')) })
      const copy = async (text) => {
        try { await navigator.clipboard.writeText(text); setMsg({ kind: 'ok', text: t('copied') }) } catch (e) { setMsg({ kind: 'err', text: String(e) }) }
      }
      const toggleLan = () => run('lan', async () => {
        await api('/web-remote-owner/save', { lanEnabled: !d?.lan?.enabled })
        setMsg({ kind: 'ok', text: t('busy') })
        setTimeout(load, 2500)
      })
      const testServer = () => run('test', async () => {
        const r = await api('/web-remote-owner/server/test', serverForm)
        setMsg({ kind: 'ok', text: `${t('probeOs')}: ${r.probe?.os || '-'} · ${t('probeRoot')}: ${r.probe?.isRoot ? t('yes') : t('no')} · nginx: ${r.probe?.tools?.nginx ? t('yes') : t('no')} · frps: ${r.probe?.frpsVersion || t('none')}` })
        load()
      })
      const deploy = () => run('deploy', async () => {
        setMsg({ kind: 'warn', text: t('deploying') })
        const r = await api('/web-remote-owner/server/deploy', serverForm)
        setSteps(r.steps || null)
        setMsg({ kind: r.ok ? 'ok' : 'err', text: r.ok ? `OK · ${r.tokenNote || ''}` : 'FAIL' })
        setTimeout(load, 2500)
      })

      const connected = Boolean(d?.connected)
      const connecting = Boolean(d?.connecting)
      const dot = connecting ? 'busy' : connected ? 'on' : (d?.error ? 'err' : 'off')
      const label = connecting ? t('connecting') : connected ? t('connected') : (d?.configured ? t('disconnected') : t('notConfigured'))
      const lan = d?.lan

      // 局域网：把「当前正在用的地址」提到主位，其余按可达性排在后面
      const currentHost = (typeof window !== 'undefined' && window.location) ? window.location.hostname : ''
      const lanLinks = (lan?.links || []).slice()
      const hitIdx = lanLinks.findIndex((l) => l.address === currentHost)
      if (hitIdx > 0) {
        const [picked] = lanLinks.splice(hitIdx, 1)
        lanLinks.unshift(picked)
      }
      const lanPrimary = lanLinks[0]
      const lanOthers = lanLinks.slice(1)

      return h('div', { className: 'frpso' },
        h('style', null, CSS),
        h('div', { className: 'frpso-head' },
          h('h2', null, t('title')),
          h('span', { className: 'frpso-sub' }, t('subtitle')),
          h('button', { className: 'frpso-btn', onClick: () => { setMsg(null); load() } }, t('btnRefresh'))),

        // 1) 状态
        h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-status' }, h('span', { className: `frpso-dot ${dot}` }), h('span', null, label)),
          d?.error ? h('div', { className: 'frpso-msg err' }, d.error) : null,
          h('div', { className: 'frpso-kv' },
            h('span', { className: 'k' }, 'frps:'),
            h('span', { className: 'v' }, d?.configured ? `${d.config.serverAddr}:${d.config.remotePort}` : t('none')),
            h('span', { className: 'k' }, 'proxy:'),
            h('span', { className: 'v' }, d?.tunnelPort ? String(d.tunnelPort) : '-')),
          h('div', { className: 'frpso-row' },
            connecting
              ? h('button', { className: 'frpso-btn', disabled: true }, t('busy'))
              : connected
                ? h('button', { className: 'frpso-btn danger', disabled: Boolean(busy), onClick: disconnect }, t('btnDisconnect'))
                : h('button', { className: 'frpso-btn primary', disabled: Boolean(busy) || !d?.configured, onClick: connect }, t('btnConnect')),
            h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: renew }, t('btnRenew'))),
          msg ? h('div', { className: `frpso-msg ${msg.kind}` }, msg.text) : null),

        // 2) 公网链接
        connected && d.url
          ? h('div', { className: 'frpso-card' },
            h('div', { className: 'frpso-cardtitle' }, t('publicUrl')),
            h('div', { className: 'frpso-row' },
              h('input', { className: 'frpso-input mono', readOnly: true, value: d.url, onFocus: (e) => e.target.select() }),
              h('button', { className: 'frpso-btn primary', onClick: () => copy(d.url) }, t('btnCopy'))),
            d.qr ? h('div', { className: 'frpso-qr' }, h('img', { src: d.qr, alt: t('scan') })) : null,
            h('div', { className: 'frpso-cardtitle' }, t('scan')),
            h('div', { className: 'frpso-hint' }, t('tokenNote')))
          : null

        // 3) 局域网
        , h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-cardtitle' }, t('cardLan'),
            h('span', { className: `frpso-dot ${lan?.enabled ? 'on' : 'off'}` }),
            h('span', { style: { fontSize: '12px', fontWeight: 400, color: 'var(--dsw-alias-label-secondary)' } }, lan?.enabled ? t('lanOn') : t('lanOff'))),
          h('div', { className: 'frpso-row' },
            h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: toggleLan }, lan?.enabled ? t('lanOff') : t('lanEnable'))),
          lan?.enabled && lanPrimary
            ? h('div', null,
              h('div', { className: 'frpso-hint' }, t('lanScanHint')),
              lanPrimary.qr ? h('div', { className: 'frpso-qr' }, h('img', { src: lanPrimary.qr, alt: t('lanQrAlt') })) : null,
              h('div', { className: 'frpso-linkrow' },
                h('span', { className: 'tag' }, `${lanPrimary.name}${lanPrimary.address === currentHost ? ' · ' + t('curEntry') : ''}`),
                h('input', { className: 'frpso-input mono', readOnly: true, value: lanPrimary.url, onFocus: (e) => e.target.select() }),
                h('button', { className: 'frpso-btn', onClick: () => copy(lanPrimary.url) }, t('btnCopy'))),
              lanOthers.length
                ? h('div', null,
                  h('div', { className: 'frpso-hint' }, t('lanOthers')),
                  lanOthers.map((l) => h('div', { key: l.address },
                    h('div', { className: 'frpso-linkrow' },
                      h('span', { className: 'tag' }, `${l.name}${l.address === currentHost ? ' · ' + t('curEntry') : ''}`),
                      h('input', { className: 'frpso-input mono', readOnly: true, value: l.url, onFocus: (e) => e.target.select() }),
                      h('button', {
                        className: 'frpso-btn',
                        onClick: () => setLanQr(lanQr === l.address ? '' : l.address),
                      }, t('btnQr')),
                      h('button', { className: 'frpso-btn', onClick: () => copy(l.url) }, t('btnCopy'))),
                    lanQr === l.address && l.qr
                      ? h('div', { className: 'frpso-qr small' }, h('img', { src: l.qr, alt: t('lanQrAlt') }))
                      : null)))
                : null)
            : lan?.enabled ? h('div', { className: 'frpso-hint' }, t('lanNoLinks')) : null,
          lan?.enabled && !lan.requireToken ? h('div', { className: 'frpso-msg warn' }, t('lanWarn')) : null),

        // 4) 自己的服务器
        h('div', { className: `frpso-card${d?.configured ? '' : ' focus'}` },
          h('div', { className: 'frpso-cardtitle' }, t('cardServer')),
          h('div', { className: 'frpso-hint' }, t('serverHint')),
          h('div', { className: 'frpso-row' },
            h(Field, { label: t('fHost') },
              h('input', { className: 'frpso-input', value: serverForm.sshHost, placeholder: '203.0.113.10',
                onChange: (e) => setServerForm({ ...serverForm, sshHost: e.target.value }) })),
            h(Field, { label: t('fSshPort'), narrow: true },
              h('input', { className: 'frpso-input', type: 'number', value: serverForm.sshPort,
                onChange: (e) => setServerForm({ ...serverForm, sshPort: e.target.value }) })),
            h(Field, { label: t('fUser'), narrow: true },
              h('input', { className: 'frpso-input', value: serverForm.sshUser,
                onChange: (e) => setServerForm({ ...serverForm, sshUser: e.target.value }) })),
            h(Field, { label: t('fPassword') },
              h('input', { className: 'frpso-input', type: 'password', value: serverForm.password,
                placeholder: d?.server?.tested ? t('fPasswordSet') : t('fPasswordUnset'),
                onChange: (e) => setServerForm({ ...serverForm, password: e.target.value }) }))),
          h('div', { className: 'frpso-row' },
            h(Field, { label: t('fVersion'), narrow: true },
              h('input', { className: 'frpso-input', value: serverForm.frpsVersion,
                onChange: (e) => setServerForm({ ...serverForm, frpsVersion: e.target.value }) })),
            h(Field, { label: t('fBind'), narrow: true },
              h('input', { className: 'frpso-input', type: 'number', value: serverForm.bindPort,
                onChange: (e) => setServerForm({ ...serverForm, bindPort: e.target.value }) })),
            h(Field, { label: t('fPublic'), narrow: true },
              h('input', { className: 'frpso-input', type: 'number', value: serverForm.remotePort,
                onChange: (e) => setServerForm({ ...serverForm, remotePort: e.target.value }) })),
            h('label', { className: 'frpso-check' },
              h('input', { type: 'checkbox', checked: Boolean(serverForm.multiplex),
                onChange: (e) => setServerForm({ ...serverForm, multiplex: e.target.checked }) }),
              t('fMultiplex'))),
          h('div', { className: 'frpso-row' },
            h('button', { className: 'frpso-btn', disabled: Boolean(busy), onClick: testServer }, t('btnTest')),
            h('button', { className: 'frpso-btn primary', disabled: Boolean(busy), onClick: deploy }, busy === 'deploy' ? t('deploying') : t('btnDeploy'))),
          d?.server?.probe ? h('div', { className: 'frpso-kv' },
            h('span', { className: 'k' }, `${t('probeOs')}:`), h('span', { className: 'v' }, d.server.probe.os || '-'),
            h('span', { className: 'k' }, 'arch:'), h('span', { className: 'v' }, d.server.probe.arch || '-'),
            h('span', { className: 'k' }, `${t('probeRoot')}:`), h('span', { className: 'v' }, d.server.probe.isRoot ? t('yes') : t('no')),
            h('span', { className: 'k' }, `${t('probeFrps')}:`), h('span', { className: 'v' }, d.server.probe.frpsVersion || t('none'))) : null,
          h('div', { className: 'frpso-hint' }, t('hintFirst')),
          steps ? h('div', null,
            h('div', { className: 'frpso-cardtitle' }, t('stepsTitle')),
            steps.map((s, i) => h('div', { className: 'frpso-step', key: i },
              h('span', { className: `frpso-dot ${s.ok ? 'on' : 'err'}` }),
              h('span', { className: 'n' }, s.name),
              h('span', { className: 'd' }, s.detail || '')))) : null),

        // 5) 访问记录
        h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-cardtitle' }, t('cardAccess')),
          d?.access && d.access.length
            ? h('pre', { className: 'frpso-pre' }, d.access.map((a) => `${a.at}  ${a.ip.padEnd(15)}  ${a.path}`).join('\n'))
            : h('div', { className: 'frpso-hint' }, t('accessEmpty')),
          h('div', { className: 'frpso-hint' }, t('accessNote'))),

        // 6) 日志
        d?.logs ? h('div', { className: 'frpso-card' },
          h('div', { className: 'frpso-cardtitle' }, t('cardLogs')),
          h('pre', { className: 'frpso-pre' }, d.logs.split('\n').slice(-16).join('\n'))) : null)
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
