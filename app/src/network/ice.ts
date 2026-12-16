// 信令只负责房间发现与交换 SDP、候选。通道建立后还须通过游戏握手。
export const limits = {
  signal: 10500,
  negotiation: 13400,
  relay: 16900,
  stream: 6500,
  handshake: 5500,
  heartbeat: 3200,
  stale: 15500,
  grace: 6000,
  delay: [1400, 3400],
}

const defaults: RTCIceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
]
export function parseOptions(server: string, ice: string, relayOnly = false) {
  const url = new URL(server || 'https://0.peerjs.com')
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error('请填写信令服务的 HTTP 或 HTTPS 地址')
  const secure = url.protocol === 'https:'
  if (!secure && globalThis.location?.protocol === 'https:') throw Error('HTTPS 页面要求安全的信令服务')
  const list = ice.trim() ? JSON.parse(ice) : defaults
  if (!Array.isArray(list) || list.length > 16) throw Error('请检查 ICE 服务器列表')
  const iceServers: RTCIceServer[] = list.map((i) => {
    const urls = Array.isArray(i?.urls) ? i.urls : [i?.urls]
    if (
      !urls.length ||
      !urls.every(
        (s: unknown) =>
          typeof s === 'string' &&
          /^(?:stun|turns?):(?:[\w.-]+|\[[a-f0-9:]+\])(?::\d{1,5})?(?:\?transport=(?:tcp|udp))?$/.test(s),
      )
    )
      throw Error('请检查服务器地址')
    const relay = urls.some((s: string) => s.startsWith('turn'))
    if (
      relay &&
      !(
        typeof i.username === 'string' &&
        i.username.trim() &&
        typeof i.credential === 'string' &&
        i.credential
      )
    )
      throw Error('TURN 需要临时用户名和凭据')
    return relay ? { urls, username: i.username, credential: i.credential } : { urls }
  })
  const hasTurn = iceServers.some((i) => [i.urls].flat().some((s) => s.startsWith('turn')))
  if (relayOnly && !hasTurn) throw Error('仅中继模式需要配置 TURN')
  return {
    host: url.hostname,
    secure,
    port: Number(url.port) || (secure ? 443 : 80),
    path: url.pathname,
    config: { iceServers, iceTransportPolicy: (relayOnly ? 'relay' : 'all') as RTCIceTransportPolicy },
    hasTurn,
  }
}
export type Options = ReturnType<typeof parseOptions>
export function planIce(opts: Options, retry: number): RTCConfiguration {
  // 首轮浏览器同时检查直连和中继，第二轮优先排除不可达的直连路径，末轮重新开放全部候选。
  const relay = opts.config.iceTransportPolicy === 'relay' || (opts.hasTurn && retry === 1)
  return { ...opts.config, iceTransportPolicy: relay ? 'relay' : 'all' }
}

type Route = '中继' | '直连' | '未知'
export function selectedPath(report: RTCStatsReport): Route {
  let selected: string | undefined
  let chosen: RTCStats | undefined
  report.forEach((s) => {
    if (s.type === 'transport' && s.selectedCandidatePairId) selected = s.selectedCandidatePairId
    if (s.type === 'candidate-pair' && s.state === 'succeeded' && (s.selected || s.nominated)) chosen = s
  })
  const pair = selected ? report.get(selected) : chosen
  if (!pair) return '未知'
  const types = [pair.localCandidateId, pair.remoteCandidateId].map((id) => report.get(id)?.candidateType)
  if (types.includes('relay')) return '中继'
  return types.every((t) => ['host', 'srflx', 'prflx'].includes(t)) ? '直连' : '未知'
}

// 只记录有限枚举和计数。绝不存储地址、SDP、房号、凭据或任意错误对象。
export class Journal {
  private lines: string[] = []
  private origin = Date.now()
  log(line: string) {
    this.lines.push(((Date.now() - this.origin) / 1000).toFixed(2) + 's　' + line)
    if (this.lines.length > 96) this.lines.shift()
  }
  text() {
    return this.lines.join('\n')
  }
}
export class Candidates {
  local = { host: 0, srflx: 0, prflx: 0, relay: 0 }
  remote = 0
  record(c: RTCIceCandidate) {
    const t = c.type || c.candidate.match(/ typ (host|srflx|prflx|relay)\b/)?.[1]
    if (t && Object.hasOwn(this.local, t)) this.local[t as keyof typeof this.local]++
  }
  get count() {
    return Object.values(this.local).reduce((a, b) => a + b, 0)
  }
  summary() {
    const a = this.local
    return (
      '本地 host ' +
      a.host +
      ' / srflx ' +
      a.srflx +
      ' / prflx ' +
      a.prflx +
      ' / relay ' +
      a.relay +
      '，收到远端候选 ' +
      this.remote
    )
  }
}
export function iceReason(candidates: Candidates, turn: boolean, forced: boolean) {
  if (forced && !candidates.local.relay) return '未取得中继地址，请核对 TURN 服务、临时凭据及端口。'
  if (!candidates.count)
    return '未取得本机可用地址，请换网络或' + (turn ? '检查中继设置。' : '配置 TURN 中继。')
  if (!candidates.remote) return '未收到对方候选地址，请对方检查网络和中继设置。'
  return turn ? '通道协商失败，检查中继权限或换网络。' : '直连未打通，可换网络或配置 TURN 中继。'
}
