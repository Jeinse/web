import { limits, type Options, Candidates, Journal, planIce, iceReason, selectedPath } from './ice'
import Peer, { type DataConnection } from 'peerjs'
import { version } from '../characters'
import { seed } from '../core/config'
export const protocol = 5
export const codePattern = /^[A-Z2-9]{6}$/
export function newCode() {
  return Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[seed() % 31]).join('')
}
export { parseOptions } from './ice'
export const reason: Record<string, string> = {
  'peer-unavailable': '找不到房间，请检查房号、信令地址和房主是否在线。',
  'unavailable-id': '房号已占用，请创建新房间。',
  network: '信令连接中断，请检查网络或更换信令地址。',
  'browser-incompatible': '浏览器不支持 WebRTC，请换用新版浏览器。',
  'socket-error': '信令连接失败，请检查 WebSocket 网络权限或更换服务。',
  'socket-closed': '信令连接已关闭，请检查网络。',
  'invalid-key': '信令设置无效，请核对服务地址。',
  'server-error': '信令服务不可用，请稍后再试或设置自己的 PeerServer。',
  webrtc: '点对点协商失败，请换用其他网络或配置 TURN。',
}
type Packet = { p: number; v: string; k: string; n: number; d: unknown }
export function validPacket(o: unknown): o is Packet {
  const m = o as Packet
  const allowed = [
    'ping',
    'cast',
    'room',
    'auto',
    'sync',
    'snapshot',
    'hello',
    'welcome',
    'reject',
    'ready',
    'again',
    'chat',
    'notice',
    'leave',
  ]
  return (
    !!m &&
    typeof m === 'object' &&
    Number.isSafeInteger(m.n) &&
    m.n > 0 &&
    typeof m.k === 'string' &&
    allowed.includes(m.k) &&
    m.p === protocol &&
    m.v === version
  )
}
type Trial = {
  c: DataConnection
  pc: RTCPeerConnection
  ice: Candidates
  relay: boolean
  expired: number
  grace: number
  abort: AbortController
}
export class Link {
  private peer?: Peer
  private active?: Trial
  private pending?: Trial
  connected = false
  status = '正在连接信令服务器…'
  readonly diagnostics = new Journal()
  private key = ''
  private last = Date.now()
  private pulse = 0
  private deadline = 0
  private timer = 0
  private tries = 0
  private socketRetries = 0
  private closed = false
  private sendSeq = 0
  private inSeq = 0
  private log = (m: string) => this.diagnostics.log(m)
  private show = (msg: string) => {
    if (this.closed || this.status === msg) return
    this.status = msg
    this.log(msg)
    this.change()
  }
  constructor(
    public host: boolean,
    public code: string,
    private options: Options,
    private change: () => void,
    private receive: (k: string, d: any) => void,
  ) {
    if (!host) {
      const slot = 'friend:' + code
      this.key =
        sessionStorage.getItem(slot) ||
        crypto.randomUUID?.() ||
        Array.from(crypto.getRandomValues(new Uint8Array(18)), (v) => v.toString(16).padStart(2, '0')).join(
          '',
        )
      sessionStorage.setItem(slot, this.key)
    }
    this.log(
      (host ? '房主' : '客方') +
        ' · 协议 ' +
        protocol +
        ' · ' +
        (options.hasTurn ? '已配置 TURN' : '无 TURN'),
    )
    window.addEventListener('online', this.online)
    window.addEventListener('offline', this.offline)
    window.addEventListener('pageshow', this.resume)
    document.addEventListener('visibilitychange', this.resume)
    this.pulse = window.setInterval(this.check, limits.heartbeat)
    this.start()
  }
  private online = () => {
    this.log('设备恢复网络')
    if (!this.connected && (!this.host || !this.peer?.open) && !this.pending) this.retry()
    else this.check()
  }
  private offline = () => {
    this.log('设备离线')
    if (this.connected) this.lost('网络已断开。')
    else this.fail('设备离线，恢复网络后重试。', false)
  }
  private resume = () => {
    if (!document.hidden) this.check()
  }
  private check = () => {
    if (!this.connected) return
    const pc = this.active!.pc
    if (['failed', 'closed'].includes(pc.connectionState) || !this.active!.c.open) this.lost('数据通道关闭。')
    else if (Date.now() - this.last > limits.stale) this.lost('好友响应超时。')
    else this.send('ping', null)
  }
  private release(t?: Trial) {
    if (!t) return
    if (this.pending === t) this.pending = undefined
    if (this.active === t) this.active = undefined
    clearTimeout(t.expired)
    clearTimeout(t.grace)
    t.abort.abort()
    t.c.close()
  }
  private discardPeer() {
    clearTimeout(this.deadline)
    const old = this.peer
    this.peer = undefined
    old?.destroy()
  }
  private start() {
    if (this.closed || this.connected) return
    clearTimeout(this.timer)
    this.release(this.pending)
    this.discardPeer()
    this.socketRetries = 0
    if (!window.RTCPeerConnection) return this.fail(reason['browser-incompatible'], false)
    const { hasTurn, ...base } = this.options
    const config = planIce(this.options, this.tries)
    this.log('第 ' + (this.tries + 1) + ' 次连接 · ICE ' + config.iceTransportPolicy)
    this.show(this.host ? '正在连接信令服务器，创建房间…' : '正在连接信令服务器…')
    // 客方使用一次性匿名 ID，省去向 PeerServer 预取 ID 的 HTTP 请求。重连身份只走加密数据通道。
    const id = this.host ? 'jzn-' + this.code : 'guest-' + newCode() + '-' + newCode()
    let p: Peer
    try {
      p = this.peer = new Peer(id, { ...base, config })
    } catch {
      return this.fail('无法初始化信令，请检查浏览器和网络设置。', false)
    }
    const live = () => this.peer === p && !this.closed
    this.deadline = window.setTimeout(() => {
      if (live() && !p.open) this.fail('信令连接超时，请检查网络或更换信令服务。')
    }, limits.signal)
    p.on('open', () => {
      if (!live()) return
      clearTimeout(this.deadline)
      this.log('信令已注册')
      if (this.connected) return
      if (this.host) {
        this.tries = 0
        this.show(this.key ? '房主在线，等待好友重连' : '信令已连接，等候好友加入')
        return
      }
      this.show('正在寻找对方玩家…')
      try {
        const c = p.connect('jzn-' + this.code, { reliable: true })
        if (c && live()) this.bind(c)
        else if (live()) this.fail('无法找到房主，请核对房号。')
      } catch {
        this.fail('无法发起协商，请核对 ICE 配置。', false)
      }
    })
    p.on('connection', (c) => {
      if (!live() || !this.host) {
        c.close()
        return
      }
      // 新拨号可以取代挂起的协商。已验证的通道必须等新通道验证同一会话后才交接。
      this.release(this.pending)
      this.bind(c)
    })
    p.socket.on('message', (msg: { type: string; payload?: { connectionId?: string } }) => {
      const t = this.pending
      if (!live() || !t || msg.payload?.connectionId !== t.c.connectionId) return
      if (msg.type === 'CANDIDATE') t.ice.remote++
      if (msg.type === 'ANSWER') this.log('收到 SDP 应答')
    })
    p.on('error', (e) => {
      if (!live()) return
      const type = e.type
      this.log('信令或协商错误 · ' + (Object.hasOwn(reason, type) ? type : '其他'))
      if (this.connected) return
      const msg = reason[type] || '连接失败，请检查信令服务或更换网络。'
      if (this.pending && this.host && type === 'webrtc') this.breakTrial(this.pending, msg)
      else this.fail(msg, !['browser-incompatible', 'invalid-key', 'invalid-id'].includes(type))
    })
    p.on('disconnected', () => {
      if (!live()) return
      this.log('信令已断开')
      // 信令闪断期间保留仍然可用的数据通道，避免误伤正常战局。
      if (!this.connected) return this.fail(reason.network)
      const delay = limits.delay[this.socketRetries++]
      if (delay === undefined) return this.log('停止信令重试，保留已验证通道')
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => {
        if (!live() || !p.disconnected || !this.connected) return
        try {
          p.reconnect()
        } catch {
          this.log('信令恢复失败，继续使用已验证通道')
        }
      }, delay)
    })
  }
  private fail(why: string, again = true) {
    if (this.closed || this.connected) return
    this.release(this.pending)
    this.discardPeer()
    clearTimeout(this.timer)
    const delay = limits.delay[this.tries]
    if (!again || !navigator.onLine || delay === undefined) {
      this.show(why + (again && navigator.onLine ? ' 已停止自动重试。' : ''))
      return
    }
    this.tries++
    this.show(why + ' 自动重试 ' + this.tries + '/' + limits.delay.length)
    this.timer = window.setTimeout(() => this.start(), delay)
  }
  private breakTrial(t: Trial, msg: string, again = true) {
    if (this.closed) return
    if (t === this.active) return this.lost(msg)
    if (t !== this.pending) return
    this.log(t.ice.summary())
    this.release(t)
    if (this.connected) return
    // 仅客方拨号。房主保留已注册的六位房号，等客方重新协商。
    if (this.host && this.peer?.open) this.show(msg + ' 等待好友重新加入。')
    else this.fail(msg, again)
  }
  private monitor(t: Trial) {
    const { pc, ice, relay } = t,
      opts = { signal: t.abort.signal }
    const progress = (msg: string) => {
      if (t === this.pending && !this.connected) this.show(msg)
    }
    const abort = () => this.breakTrial(t, iceReason(ice, this.options.hasTurn, relay))
    const timeout = (ms: number, explain: () => string) => {
      clearTimeout(t.expired)
      t.expired = window.setTimeout(() => {
        if (t === this.pending) this.breakTrial(t, explain())
      }, ms)
    }
    const negotiated = () => !!pc.localDescription && !!pc.remoteDescription
    const gathering = () =>
      progress(
        relay
          ? '正在尝试 TURN 中继连接…'
          : this.options.hasTurn
            ? '正在尝试直连和中继…'
            : '正在尝试 P2P 直连…',
      )
    if (this.host) progress('正在交换连接信息…')
    pc.addEventListener(
      'signalingstatechange',
      () => {
        this.log('SDP ' + pc.signalingState)
        if (negotiated()) gathering()
        else if (pc.signalingState === 'have-remote-offer') progress('正在交换连接信息…')
        else if (pc.signalingState === 'have-local-offer') progress('正在寻找房主，等待协商应答…')
      },
      opts,
    )
    pc.addEventListener(
      'icecandidate',
      (e) => {
        if (!e.candidate?.candidate) return
        ice.record(e.candidate)
        if (negotiated() && ice.local.relay && t === this.pending && !t.c.open) progress('正在检查中继路径…')
      },
      opts,
    )
    pc.addEventListener(
      'icecandidateerror',
      (e) => {
        this.log('ICE 服务错误码 ' + Number(e.errorCode))
      },
      opts,
    )
    pc.addEventListener(
      'icegatheringstatechange',
      () => {
        this.log('收集候选 ' + pc.iceGatheringState)
        if (pc.iceGatheringState === 'complete') {
          this.log(ice.summary())
          if (!ice.count && !pc.localDescription?.sdp.includes('a=candidate:') && t === this.pending)
            timeout(1200, () => iceReason(ice, this.options.hasTurn, relay))
        }
      },
      opts,
    )
    let channel = false
    const inspect = () => {
      if (t.abort.signal.aborted) return
      const state = pc.connectionState,
        check = pc.iceConnectionState
      this.log('ICE ' + check + ' · 连接 ' + state)
      if (['failed', 'closed'].includes(state) || ['failed', 'closed'].includes(check)) return abort()
      if (state === 'disconnected' || check === 'disconnected') {
        if (!t.grace) t.grace = window.setTimeout(() => this.breakTrial(t, '网络路径中断。'), limits.grace)
        return
      }
      clearTimeout(t.grace)
      t.grace = 0
      if (t !== this.pending || t.c.open || channel) return
      if (['connected', 'completed'].includes(check) || state === 'connected') {
        channel = true
        progress('正在建立数据通道…')
        timeout(limits.stream, () => '数据通道建立超时，请重试。')
      } else if (check === 'checking') gathering()
    }
    pc.addEventListener('iceconnectionstatechange', inspect, opts)
    pc.addEventListener('connectionstatechange', inspect, opts)
    pc.addEventListener('datachannel', () => this.log('收到数据通道'), opts)
    timeout(this.options.hasTurn ? limits.relay : limits.negotiation, () =>
      !negotiated()
        ? '交换连接信息超时，请确认房主在线。'
        : '连接超时。' + iceReason(ice, this.options.hasTurn, relay),
    )
    t.c.on('open', () => {
      if (this.pending !== t) return
      this.log('DataChannel 已打开')
      progress('正在校验房间与版本…')
      timeout(limits.handshake, () => '房间验证超时，请双方刷新。')
    })
  }

  private bind(c: DataConnection) {
    const pc = c.peerConnection
    const t: Trial = {
      c,
      pc,
      ice: new Candidates(),
      relay: pc.getConfiguration().iceTransportPolicy === 'relay',
      expired: 0,
      grace: 0,
      abort: new AbortController(),
    }
    this.pending = t
    this.monitor(t)
    let asked = false,
      windowStart = Date.now(),
      count = 0
    const send = (k: string, d: unknown) => c.send({ p: protocol, v: version, n: 1, k, d })
    const reject = (msg: string) => {
      if (this.host && c.open) send('reject', null)
      this.breakTrial(t, msg, false)
    }
    c.on('open', () => {
      if (this.pending === t && !this.host) send('hello', this.key)
    })
    c.on('data', (raw) => {
      if (this.closed || t.abort.signal.aborted) return
      if (Date.now() - windowStart > 1000) {
        count = 0
        windowStart = Date.now()
      }
      if (++count > 50) return this.breakTrial(t, '消息过于频繁。', false)
      if (!validPacket(raw)) return reject('协议或角色版本不一致，请双方刷新页面。')
      const { k, n, d } = raw
      if (this.pending === t) {
        if (
          n !== 1 ||
          k === 'reject' ||
          (this.host
            ? k !== 'hello' || typeof d !== 'string' || d.length !== 36 || !!(this.key && d !== this.key)
            : k !== 'welcome')
        )
          return reject('版本不一致或房间已锁定，请刷新并核对房号。')
        if (this.host) {
          this.key = d as string
          send('welcome', null)
        }
        clearTimeout(t.expired)
        clearTimeout(this.timer)
        this.release(this.active)
        this.active = t
        this.pending = undefined
        this.last = Date.now()
        this.tries = 0
        this.inSeq = this.sendSeq = 1
        this.connected = true
        this.log(t.ice.summary())
        this.show('连接成功，已通过房间验证')
        if (this.host) this.receive('sync', null)
        pc.getStats()
          .then((report) => {
            if (this.active !== t) return
            const route = selectedPath(report)
            this.log('实际路径 · ' + route)
            if (route !== '未知') this.status = '连接成功 · ' + route
            if (this.refresh) this.refresh()
          })
          .catch(() => this.log('浏览器未提供选路统计'))
        return
      }
      if (this.active !== t || n <= this.inSeq) return
      this.last = Date.now()
      const gap = n !== this.inSeq + 1
      this.inSeq = n
      if (gap) {
        if (this.host) this.receive('sync', null)
        else {
          asked = true
          this.send('sync', null)
        }
        return
      }
      if (k === 'ping') return
      if (asked && k !== 'snapshot' && k !== 'room') return
      asked = false
      this.receive(k, d)
    })
    c.on('close', () => this.breakTrial(t, '对方通道已关闭。'))
    c.on('error', () =>
      this.breakTrial(
        t,
        t === this.active ? '通道连接已断开。' : iceReason(t.ice, this.options.hasTurn, t.relay),
      ),
    )
  }
  refresh?: () => void
  private lost(why: string) {
    if (!this.connected || this.closed) return
    this.connected = false
    this.release(this.active)
    this.release(this.pending)
    clearTimeout(this.timer)
    this.tries = 0
    if (!navigator.onLine) return this.fail('设备离线，已保留战局。', false)
    if (this.host && this.peer?.open) {
      this.show(why + ' 已保留战局，等待好友重连。')
      return
    }
    this.fail(why + ' 战局保留。')
  }
  retry() {
    if (this.closed || this.connected) return
    this.log('重新请求连接')
    this.tries = 0
    this.start()
  }
  send(k: string, d: unknown) {
    if (!this.connected || !this.active?.c.open) return
    try {
      this.active.c.send(JSON.parse(JSON.stringify({ p: protocol, v: version, k, n: ++this.sendSeq, d })))
    } catch {
      this.lost('发送中断。')
    }
  }
  destroy() {
    this.closed = true
    this.connected = false
    clearInterval(this.pulse)
    clearTimeout(this.timer)
    window.removeEventListener('online', this.online)
    window.removeEventListener('offline', this.offline)
    window.removeEventListener('pageshow', this.resume)
    document.removeEventListener('visibilitychange', this.resume)
    this.release(this.pending)
    this.release(this.active)
    this.discardPeer()
  }
}
