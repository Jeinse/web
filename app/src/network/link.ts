import Peer, { type DataConnection } from 'peerjs'
import { version } from '../characters'
import { seed } from '../core/config'
export const protocol = 5
export const codePattern = /^[A-Z2-9]{6}$/
export function newCode() {
  return Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[seed() % 31]).join('')
}
export function parseOptions(server: string, ice: string) {
  const url = new URL(server || 'https://0.peerjs.com')
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error('请填写信令服务的 HTTP 或 HTTPS 地址')
  const secure = url.protocol === 'https:'
  if (!secure && location.protocol === 'https:') throw Error('HTTPS 页面要求安全的信令服务')
  const servers: RTCIceServer[] = ice.trim() ? JSON.parse(ice) : [{ urls: 'stun:stun.l.google.com:19302' }]
  if (
    !Array.isArray(servers) ||
    !servers.every(
      (i) => i && [i.urls].flat().every((s) => typeof s === 'string' && /^(stun|turn|turns):/.test(s)),
    )
  )
    throw Error('请检查 ICE 服务器列表')
  return {
    host: url.hostname,
    secure,
    port: Number(url.port) || (secure ? 443 : 80),
    path: url.pathname,
    config: { iceServers: servers },
  }
}
export const reason: Record<string, string> = {
  'peer-unavailable': '找不到房间，请检查房号、信令地址和房主是否在线。',
  'unavailable-id': '房号已占用，请创建新房间。',
  network: '信令连接中断，请检查网络或更换信令地址。',
  'browser-incompatible': '浏览器不支持 WebRTC，请换用新版浏览器。',
  'socket-error': '信令连接失败，请检查 WebSocket 网络权限或更换服务。',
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
export class Link {
  peer: Peer
  channel?: DataConnection
  connected = false
  status = '正在连接信令服务…'

  private key = ''
  private last = Date.now()
  private pulse = 0
  private timeout = 0
  private sendSeq = 0
  private inSeq = 0
  private closed = false
  private timer = 0
  private show = (msg: string) => {
    if (!this.closed) {
      this.status = msg
      this.change()
    }
  }
  constructor(
    public host: boolean,
    public code: string,
    options: ReturnType<typeof parseOptions>,
    private change: () => void,
    private receive: (k: string, d: any) => void,
  ) {
    const id = 'jzn-' + code
    const slot = 'friend:' + code
    if (!host) {
      this.key =
        sessionStorage.getItem(slot) ||
        crypto.randomUUID?.() ||
        Array.from(crypto.getRandomValues(new Uint8Array(18)), (v) => v.toString(16).padStart(2, '0')).join(
          '',
        )
      sessionStorage.setItem(slot, this.key)
    }
    this.peer = host ? new Peer(id, options) : new Peer(options)
    this.peer.on('open', () => {
      clearTimeout(this.timeout)
      if (this.connected) return
      if (host) this.show('信令已连接，等候好友加入')
      else this.call()
    })
    this.peer.on('connection', (c) => {
      if (!host || this.connected) {
        c.on('open', () => c.close())
        return
      }
      this.bind(c)
    })
    this.peer.on('error', (e) => {
      if (!this.connected) this.show(reason[e.type] || '连接失败，请检查信令地址或换用其他网络。')
    })
    this.peer.on('disconnected', () => {
      if (!this.connected) this.show('信令已断开，请尝试重连或更换服务。')
    })
    this.timeout = window.setTimeout(() => {
      if (!this.peer.open && !this.connected) this.show('信令连接超时，可在网络设置中更换 PeerServer。')
    }, 12500)
    this.pulse = window.setInterval(() => {
      if (!this.connected) return
      if (Date.now() - this.last > 16000) {
        this.lost()
        return
      }
      this.send('ping', null)
    }, 4000)
  }
  private call() {
    if (this.closed || this.connected) return
    this.show('正在建立 WebRTC 直连…')
    this.bind(this.peer.connect('jzn-' + this.code, { reliable: true }))
  }
  private bind(c: DataConnection) {
    if (!c) return
    let validated = false,
      asked = false,
      windowStart = Date.now(),
      count = 0
    const send = (k: string, d: unknown) => c.send({ p: protocol, v: version, n: 1, k, d })
    const expire = window.setTimeout(() => {
      if (!validated) {
        c.close()
        if (!this.connected && !this.host) this.show('直连超时，请确认房主在线，尝试更换网络或配置 TURN。')
      }
    }, 15000)
    c.on('open', () => {
      if (!this.host) send('hello', this.key)
    })
    c.on('data', (raw) => {
      if (this.closed) return
      if (Date.now() - windowStart > 1000) {
        count = 0
        windowStart = Date.now()
      }
      if (++count > 50) {
        c.close()
        return
      }
      if (!validPacket(raw)) {
        if ((raw as any)?.k === 'reject') {
          this.show('协议或角色版本不一致，请双方刷新页面。')
          c.close()
          return
        }
        if (!validated) {
          if (this.host) send('reject', null)
          this.show('协议或角色版本不一致，请双方刷新页面。')
        } else c.close()
        return
      }
      const { k, n, d } = raw
      if (!validated) {
        if (k === 'reject') {
          this.show('版本不一致或房间已锁定，请刷新、核对房号。')
          c.close()
          return
        }
        if (
          this.connected ||
          (this.host
            ? k !== 'hello' || typeof d !== 'string' || d.length !== 36 || (this.key && d !== this.key)
            : k !== 'welcome')
        ) {
          send('reject', null)
          return
        }
        if (this.host) {
          this.key = d as string
          send('welcome', null)
        }
        clearTimeout(expire)
        this.sendSeq = 1
        this.inSeq = 1
        validated = true
        this.channel = c
        this.last = Date.now()
        this.connected = true
        this.show('已通过 WebRTC 连接')
        if (this.host) this.receive('sync', null)
        return
      }
      if (this.channel !== c || n <= this.inSeq) return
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
    const fail = () => {
      clearTimeout(expire)
      if (c === this.channel) this.lost()
    }
    c.on('close', fail)
    c.on('error', fail)
  }
  private lost() {
    if (!this.connected || this.closed) return
    this.connected = false
    const old = this.channel
    this.channel = undefined
    old?.close()
    this.show('连接已断开，战局保留。请双方留在页面，等待重连。')
    if (!this.host) this.timer = window.setTimeout(() => this.retry(), 2200)
  }
  retry() {
    if (this.closed || this.connected) return
    clearTimeout(this.timer)
    if (this.peer.destroyed) this.show('信令实例已关闭，请返回大厅重新连接。')
    else if (this.peer.disconnected) {
      this.show('正在重连信令…')
      this.peer.reconnect()
    } else if (!this.host) this.call()
    else this.show('房主在线，等待好友重新加入')
  }
  send(k: string, d: unknown) {
    if (!this.connected || !this.channel?.open) return
    try {
      this.channel.send(JSON.parse(JSON.stringify({ p: protocol, v: version, k, n: ++this.sendSeq, d })))
    } catch {
      this.lost()
    }
  }
  destroy() {
    this.closed = true
    clearInterval(this.pulse)
    clearTimeout(this.timer)
    clearTimeout(this.timeout)
    this.channel?.close()
    this.peer.destroy()
  }
}
