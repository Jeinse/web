import { bindPress } from './ui/press'
import { applySearch } from './ui/search'
import { bindTerms, term } from './ui/glossary'
import './ui/style.css'
import './ui/feedback.css'
import './ui/round2.css'
import { GAME, chains, copy, seed } from './core/config'
import { cast, line, place, preview, validTeam, type Team } from './characters'
import {
  create,
  step,
  canCast,
  defaultTarget,
  unavailable,
  friendly,
  digest,
  name,
  type Command,
  type Orders,
  type Battle,
  type Side,
} from './battle/engine'
import { formation, plan, counterPlan } from './ai'
import { startTape, replay, read, save, record, type Tape } from './storage'
import {
  app,
  overlay,
  $,
  btn,
  icon,
  toast,
  modal,
  close,
  head,
  details,
  skillInfo,
  card,
  title,
  tutorial,
  esc,
} from './ui/common'
import { orderGuide, updateFocus, controlsUI, arena, grid, chainsUI, roster, selectedInfo } from './ui/arena'
import { portrait } from './ui/art'
import { sequence } from './animations/timeline'
import {
  canSubmit,
  period,
  opensRound,
  nextPeriod,
  timing,
  planning,
  clockRate,
  type Clock,
} from './battle/timing'
import { Presentation, tone, tune } from './animations'
import { trials, shufflePool, advance, bracket, recovery, squadName } from './scenes/trials'
import { Link, codePattern, newCode, parseOptions } from './network/link'
import { validRequest, validText, coTeam, validateSnapshot } from './network/protocol'
type Page = 'home' | 'formation' | 'gallery' | 'battle' | 'result' | 'online' | 'room'
let page: Page = 'home',
  mode = '人机',
  team = read<Team>('team', line([0, 1, 2, 3])),
  foes: Team = [],
  role = -1,
  selected = 0,
  difficulty = 1
if (!validTeam(team)) team = line([0, 1, 2, 3])
let editFoe = false,
  blocked: number[] = [],
  featured = 0,
  speed = 1,
  paused = false,
  auto = false,
  sound = read('sound', false),
  reduced = read('motion', matchMedia('(prefers-reduced-motion: reduce)').matches)
let battle: Battle | null = null,
  watch: Tape | null = null,
  side: Side = 0,
  target = -1,
  pending: Orders = [null, null],
  orders: Orders[] = [],
  logs: string[] = [],
  timer = 0,
  lastTurn = -1
document.title = GAME
bindTerms()
let query = ''
function filterRoster(reset = false) {
  const container = $('.gallery,.pool')
  if (!container) return
  applySearch(container)
  if (reset) $('.collection').scrollTop = 0
}
document.addEventListener('input', (e) => {
  const field = e.target as HTMLInputElement
  if (!field.matches('[data-search]')) return
  query = field.value
  filterRoster(true)
})
function moveTo(where: Page) {
  close()
  if (where !== page) query = ''
  page = where
  document.body.dataset.page = page
  app.scrollTop = 0
}
function home() {
  leave()
  clearTimeout(timer)
  presentation = null
  battle = null
  watch = null
  moveTo('home')
  app.innerHTML =
    '<section class="landing"><div class="homeHead"><b>五 灵 战 纪</b>' +
    btn('guide', '新手教程', 'plain') +
    btn('settings', '设置', 'plain') +
    btn('sound', icon(sound ? 'volume-2' : 'volume-x'), 'sound') +
    '</div><div class="heroArt">' +
    portrait(featured, true) +
    '</div><div class="heroName">' +
    btn('heroPrev', '‹', 'plain') +
    btn('detail:' + featured, title(featured), 'plain') +
    btn('heroNext', '›', 'plain') +
    '</div><section class="logo"><h1>' +
    GAME +
    '</h1><p>九 宫 布 阵　 ·　 五 灵 连 携</p><div>' +
    btn('single', '人机对战', 'primary') +
    btn('online', '好友对战') +
    '</div></section><nav>' +
    [
      ['gallery', '灵将图鉴'],
      ['setup', '我的阵容'],
      ['trials', '试炼场'],
      ['records', '战斗记录'],
    ]
      .map(([a, t]) =>
        btn(
          a,
          icon(
            (
              { gallery: 'book-open', setup: 'layout-grid', trials: 'trophy', records: 'history' } as Record<
                string,
                string
              >
            )[a],
          ) + t,
        ),
      )
      .join('') +
    '</nav></section>'
}
function gallery() {
  moveTo('gallery')
  app.innerHTML =
    head('灵将图鉴', cast.length + ' 位灵将 · 全部开放') +
    '<div class="gallery">' +
    roster(-1, [], role, [], '上阵', false, query) +
    '</div>'
  filterRoster()
}
let wave = 1,
  carry: number[] | undefined,
  teams: Team[] = [],
  picks: number[] = [],
  drawSeed = 0
const contest = () => mode === '锦标赛'
function seasonLabel() {
  return contest() ? ['八强赛', '半决赛', '决赛'][wave - 1] : mode === '生存' ? '第 ' + wave + ' 关' : ''
}
function trialMenu() {
  modal(
    '试炼场',
    trials
      .map(([action, label, desc]) =>
        btn('trial:' + action, '<b>' + label + '</b><small>' + desc + '</small>', 'record trial'),
      )
      .join(''),
  )
}
function banMenu() {
  modal(
    '禁选竞技场 · ' + picks.length + ' / 2',
    '<p>选择 2 位灵将禁用，确认后对手将再禁 2 位。　' +
      btn('confirmBan', '确认禁选', 'primary', picks.length !== 2) +
      '</p><div class="collection bans">' +
      cast
        .map((h) => card(h.id, 'ban:' + h.id, picks.includes(h.id), picks.includes(h.id) ? '禁用' : ''))
        .join('') +
      '</div>',
    true,
  )
}
function setup(which = '人机') {
  mode = which
  role = -1
  editFoe = false
  blocked = []
  team = read<Team>('team', line([0, 1, 2, 3]))
  if (!validTeam(team)) team = line([0, 1, 2, 3])
  wave = 1
  carry = undefined
  teams = []
  drawSeed = seed()
  if (mode === '随机') blocked = shufflePool(drawSeed).slice(12)
  if (mode === '禁选') blocked = [...picks, ...shufflePool(drawSeed, picks).slice(0, 2)]
  if (blocked.length || mode === '随机') team = formation(seed(), blocked)
  foes = formation(seed(), blocked)
  selected = team[0].id
  moveTo('formation')
  drawSetup()
}
function currentTeam() {
  return editFoe ? foes : team
}
function update(t: Team) {
  if (editFoe) foes = t
  else team = t
}
function drawSetup() {
  const old = $('.collection')?.scrollTop || 0
  const t = currentTeam()
  if (contest() && validTeam(team)) {
    teams = bracket(team, drawSeed)
    foes = teams[1]
  }
  const notice =
    mode === '禁选'
      ? '禁用 ' + blocked.map((id) => cast[id].name).join(' ')
      : mode === '随机'
        ? '限选 12 将'
        : mode === '沙盒'
          ? '编辑' + (editFoe ? '对手' : '己方')
          : seasonLabel()
  app.innerHTML =
    head(mode + (notice ? ' · ' + notice : '') + ' · 布阵', '火 → 风 → 雷 → 土 → 水 → 火') +
    '<div class="setup"><section class="board"><div class="row">' +
    btn('sequence', '顺位') +
    btn('recommend', '推荐') +
    btn('clear', '清空') +
    btn('save', '保存') +
    btn('remove', '移除', '', !t.some((n) => n.id === selected)) +
    '</div>' +
    grid(t, selected, true, +editFoe) +
    chainsUI(t) +
    selectedInfo(selected) +
    '<div class="row">' +
    ['简单', '普通', '困难'].map((n, i) => btn('diff:' + i, n, difficulty === i ? 'active' : '')).join('') +
    btn('enemy', contest() ? '赛程' : mode === '沙盒' ? (editFoe ? '编辑己方' : '编辑对手') : '查看对手') +
    '</div>' +
    '<div class="row">' +
    btn('combo', '追打预览') +
    btn('fight', '开始战斗', 'primary', !validTeam(team) || !validTeam(foes)) +
    '</div></section>' +
    '<section class="pool"><p>拖放或点选上阵　·　' +
    term('行动位') +
    ' 小者先动　·　' +
    term('优先') +
    '级与' +
    term('先攻') +
    '</p>' +
    roster(selected, t, role, blocked, '上阵', mode === '随机', query) +
    '</section></div>'
  filterRoster()
  $('.collection').scrollTop = old
}
function renderList() {
  if (page === 'room') drawRoom()
  if (page === 'gallery') gallery()
  if (page === 'formation') drawSetup()
}
function choosePos(pos: number, id = selected) {
  if (blocked.includes(id) || (link && ready[link.host ? 0 : 1])) return
  const t = currentTeam(),
    next = place(t, id, pos)
  if (next === t) {
    toast('阵容已满，请选择要替换的格子')
    return
  }
  selected = id
  update(next)
  renderList()
}
function startLocal() {
  if (!validTeam(team) || !validTeam(foes)) return
  if (mode === '人机') save('team', team)
  begin(create(team, foes, seed(), false, carry), 0)
}
function nextStage() {
  if (wave >= 3 || !battle || battle.winner === 1 || watch || link) return
  if (contest()) {
    const { winners, results } = advance(teams, battle.seed)
    const rival = winners[1]
    modal(
      '晋级 · ' + ['半决赛', '决赛'][wave - 1],
      results.map((r) => '<p>' + r + '</p>').join('') +
        '<h3>下一场 · ' +
        squadName(rival) +
        '</h3>' +
        grid(rival, -1, false, 1) +
        btn('nextFight', '迎战', 'primary'),
    )
  } else if (mode === '生存' && battle.winner === 0) {
    wave++
    carry = recovery(battle)
    foes = formation(seed())
    startLocal()
  }
}
let clock: Clock = period('决策', 1),
  stamped = 0,
  ally = -1
let presentation: Presentation | null = null
function begin(s: Battle, mySide: Side, tape: Tape | null = null) {
  clearTimeout(timer)
  moveTo('battle')
  battle = s
  side = mySide
  target = ally = -1
  watch = tape
  paused = false
  auto = false
  lastTurn = -1
  orders = []
  logs = []
  pending = [null, null]
  presentation = null
  resolveTurn()
}
function control(uid: number) {
  return !!battle && battle.units[uid]?.side === side && (!link || !coop || (link.host ? uid < 2 : uid >= 2))
}
function manual(uid: number) {
  if (watch) return false
  if (!link) return uid < 4 && !auto
  if (coop) return uid < 4 && !autos[uid < 2 ? 0 : 1]
  return !autos[uid < 4 ? 0 : 1]
}
function botOrders(s: Battle): Orders {
  if (watch) return watch.orders[s.turn]
  if (!link) return [auto ? plan(s, 0, 2) : null, plan(s, 1, difficulty)]
  if (coop)
    return [plan(s, 0, 2, (id) => autos[s.teams[0].findIndex((t) => t.id === id) < 2 ? 0 : 1]), plan(s, 1, 2)]
  return [autos[0] ? plan(s, 0, 2) : null, autos[1] ? plan(s, 1, 2) : null]
}
function logStep(s: Battle) {
  if (s.turn === lastTurn) return
  lastTurn = s.turn
  logs.push(...s.events.map((e) => '第' + s.round + '轮 · ' + e.text))
}
function focusUnits() {
  const view = presentation?.view || battle!
  if (!view.units[ally]?.hp) ally = -1
  if (!view.units[target]?.hp) target = -1
  updateFocus(app, side, ally, target)
}
function drawBattle(before?: Battle) {
  if (page !== 'battle') return
  const s = battle!,
    show = before || s
  presentation = null
  const visible = before ? orders[s.turn - 1] || pending : pending
  app.innerHTML = arena(show, side, visible, mode, auto, paused, speed, !!link, !!watch, control, clock)
  if (before) presentation = new Presentation($('.arena'), before, s, reduced)
  if (clock.phase === '决策' && clock.left === clock.duration && opensRound(s)) {
    const healing = new Map<number, number>()
    for (const e of s.events)
      if (e.to !== undefined && e.amount && e.amount < 0)
        healing.set(e.to, (healing.get(e.to) || 0) - e.amount)
    for (const [uid, amount] of healing) {
      const label = document.createElement('span')
      label.className = 'openingHeal'
      label.textContent = '+' + amount
      $('[data-unit="' + uid + '"]')?.append(label)
    }
  }
  for (const command of visible) {
    if (!command) continue
    const el = $('[data-unit="' + command.actor + '"]')
    if (el) {
      el.classList.add('preparing')
      el.querySelector('.stateFlag')!.textContent = clock.phase === '锁定' ? '锁定' : '准备'
    }
  }
  focusUnits()
  paint()
}
function updateControls() {
  if (page !== 'battle') return
  $('.controls').innerHTML = controlsUI(!!watch, auto, !!link, !link || link.host, speed, paused)
  paint()
}
function paint() {
  if (page !== 'battle') return
  const elapsed = clock.duration - clock.left
  const early = clock.phase === '决策' && opensRound(battle!) && elapsed < timing.opening
  $('.arena').classList.toggle('paused', paused)
  const state = paused ? '已暂停' : early ? '回合开始' : clock.phase
  const countdown =
    clock.phase === '演出' ? speed + '×' : (Math.ceil(clock.left / 100) / 10).toFixed(1) + ' 秒'
  const set = (selector: string, val: string) => {
    const el = $(selector)
    if (el.textContent !== val) el.textContent = val
  }
  set('.timer strong', state)
  set('#counter', countdown)
  $('.timer i').style.transform = 'scaleX(' + Math.max(0, clock.left / clock.duration) + ')'
  if (!early) app.querySelectorAll('.openingHeal').forEach((e) => e.remove())
  if (early && !paused) {
    set('.actionText', '第 ' + battle!.round + ' 回合开始　·　双方恢复 40 灵能')
  } else if (clock.phase === '决策' && $('.actionText').textContent?.includes('双方恢复')) {
    set(
      '.actionText',
      watch
        ? '战卷回放'
        : pending[1 - side]
          ? '点敌方预告选中施术者 · 可用打断或保护技能应对'
          : '点选目标后施放奥义 · 长按灵将或技能查看详情',
    )
  }
  if (presentation) presentation.advance(elapsed)
}
function elapse() {
  const now = performance.now()
  if (!paused && (!link || link.connected))
    clock.left = Math.max(0, clock.left - (now - stamped) * clockRate(clock, speed))
  stamped = now
}
function schedule() {
  clearTimeout(timer)
  if (page !== 'battle' || paused || (link && !link.connected)) return
  stamped = performance.now()
  timer = window.setTimeout(tick, clock.phase === '演出' ? 24 : 65)
}
function tick() {
  if (page !== 'battle' || paused || (link && !link.connected)) return
  elapse()
  paint()
  if (clock.left <= 0) {
    if (link && !link.host) return
    advancePhase()
  } else schedule()
}
function present(next: Clock, before?: Battle) {
  clock = next
  stamped = performance.now()
  drawBattle(before)
  snapshot()
  schedule()
}
function openPlan() {
  const s = battle!
  pending = botOrders(s)
  present(planning(s, manual))
}
// 每个普攻前先公开已提交指令，再进行一轮有界反制，最后锁定。仅房主推进逻辑步。
function advancePhase(confirm = false) {
  if (page !== 'battle' || (link && !link.host)) return
  const s = battle!
  if (clock.phase === '演出') {
    logStep(s)
    if (s.phase === '结束') {
      finish()
      return
    }
    if (s.phase === '行动') {
      openPlan()
      return
    }
    resolveTurn()
    return
  }
  const next = nextPeriod(clock, pending, confirm)
  if (next) present(next)
  else resolveTurn()
}
function resolveTurn() {
  const s = battle!,
    before = copy(s)
  const commands: Orders = watch ? watch.orders[s.turn] : pending
  orders.push(commands)
  step(s, commands)
  pending = [null, null]
  if (opensRound(s)) {
    logStep(s)
    openPlan()
    return
  }
  const timeline = sequence(s.events)
  present(period('演出', timeline.duration), before)
}
function autoChanged() {
  if (!link || link.host) {
    if (clock.phase === '决策') {
      const requests = botOrders(battle!)
      for (const i of [0, 1] as const) if (!pending[i]) pending[i] = requests[i]
      const fresh = planning(battle!, manual)
      if (fresh.quick !== clock.quick) clock = fresh
      drawBattle()
      schedule()
    } else updateControls()
    snapshot()
  } else updateControls()
}
function submit(i: Side, cmd: Command | null) {
  if (!canSubmit(clock, i)) return
  if (clock.phase === '反制') clock.replied[i] = true
  pending[i] = cmd
  if (!link && i === 0 && clock.phase === '决策' && cmd && !clock.replied[1]) {
    const counter = counterPlan(battle!, 1, cmd, difficulty)
    if (counter) {
      pending[1] = counter
      clock.replied[1] = true
    }
  }
  drawBattle()
  snapshot()
}
function castSkill(uid: number) {
  const s = battle!,
    u = s.units[uid]
  if (watch || !control(uid)) return modal('灵将技能', skillInfo(u.id))
  if (link && !link.connected) return toast('等待重新连接')
  elapse()
  if (!canSubmit(clock, side))
    return toast(clock.replied[side] ? '本轮反制已提交' : '请在决策或反制时选择奥义')
  const chosen = s.units[friendly(u) ? ally : target]
  const proposed = { actor: uid, target: chosen?.hp ? chosen.uid : (defaultTarget(s, u)?.uid ?? -1) }
  const prev = pending[side],
    cmd = prev?.actor === uid && prev.target === proposed.target ? null : proposed
  if (cmd && !canCast(s, side, cmd)) return toast(unavailable(s, u) || '请选择有效目标')
  if (link && !link.host) {
    link.send('cast', { seed: s.seed, turn: s.turn, phase: clock.phase, cmd })
    return
  }
  if (link && coop && pending[0] && pending[0].actor >= 2) return toast('队友已选招，下一步再试')
  submit(side, cmd)
}
function finish() {
  const s = battle!
  if (page === 'result') return
  presentation = null
  clearTimeout(timer)
  logStep(s)
  if (!watch && !record(s, orders, side, mode)) toast('本机存储不可用，未能保存录像')
  moveTo('result')
  snapshot()
  const pass = !watch && !link && (contest() ? s.winner !== 1 : mode === '生存' && s.winner === 0)
  const result =
    pass && wave === 3
      ? contest()
        ? '夺冠'
        : '通关'
      : s.winner === 2
        ? '平局'
        : s.winner === side
          ? '胜利'
          : '惜败'
  const stats = (i: number) =>
    '<section><h3>' +
    (side === i ? '我方' : '对方') +
    '</h3>' +
    s.units
      .filter((u) => u.side === i && !u.summon)
      .map(
        (u) =>
          '<div class="resultRow">' +
          portrait(u.id) +
          '<b>' +
          name(u) +
          '</b><span>伤害 ' +
          u.damage +
          '<br>治疗 ' +
          u.heal +
          '</span></div>',
      )
      .join('') +
    '</section>'
  app.innerHTML =
    '<div class="result"><small>' +
    mode +
    ' ' +
    seasonLabel() +
    ' · 第 ' +
    s.round +
    ' 回合</small><h2>' +
    result +
    '</h2><div class="row">' +
    stats(0) +
    stats(1) +
    '</div><div class="row">' +
    btn('home', '主菜单') +
    btn('logs', '战报') +
    (link ? btn('chat', '聊天') : btn('records', '录像')) +
    (watch
      ? ''
      : pass && wave < 3
        ? btn('next', '继续挑战', 'primary')
        : btn('again', contest() || mode === '生存' ? '重新挑战' : '再战一局', 'primary')) +
    '</div></div>'
}
function records() {
  const tapes = read<Tape[]>('tapes', [])
  modal(
    '战斗记录',
    tapes.length
      ? tapes
          .map((t, i) =>
            btn(
              'replay:' + i,
              esc(t.mode) +
                ' · ' +
                new Date(t.when).toLocaleString('zh-CN') +
                ' · ' +
                (t.winner === 2 ? '平' : t.winner === t.side ? '胜' : '负') +
                '　回放 ›',
              'record',
            ),
          )
          .join('')
      : '还没有战斗记录。完成一场对战后可在此复盘。',
  )
}
function click(a: string) {
  const [act, raw] = a.split(':'),
    id = Number(raw)
  switch (act) {
    case 'trials':
      trialMenu()
      break
    case 'trial':
      if (raw === '禁选') {
        picks = []
        banMenu()
      } else if (raw === '双人') lobby()
      else setup(raw)
      break
    case 'ban': {
      const old = $('.bans').scrollTop
      if (picks.includes(id)) picks = picks.filter((n) => n !== id)
      else if (picks.length < 2) picks.push(id)
      else return toast('最多禁用两位，可点选已禁角色取消')
      banMenu()
      $('.bans').scrollTop = old
      break
    }
    case 'confirmBan':
      if (picks.length === 2) setup('禁选')
      break
    case 'next':
      nextStage()
      break
    case 'nextFight':
      teams = advance(teams, battle!.seed).winners
      foes = teams[1]
      wave++
      startLocal()
      break
    case 'online':
      lobby()
      break
    case 'network':
      network()
      break
    case 'applyNet':
      try {
        const host = $<HTMLInputElement>('#server').value.trim(),
          ice = $<HTMLTextAreaElement>('#ice').value.trim()
        const relay = $<HTMLInputElement>('#relay').checked
        const opts = parseOptions(host, ice, relay)
        // 在保存前用浏览器本身校验所支持的 ICE 地址和凭据格式，不会发起拨号。
        const probe = new RTCPeerConnection(opts.config)
        probe.close()
        netRelay = relay
        sessionStorage.setItem('relay', String(relay))
        netServer = host
        netIce = ice
        sessionStorage.setItem('server', host)
        sessionStorage.setItem('ice', ice)
        close()
        toast('已保存到当前标签页')
      } catch {
        toast('请检查信令、ICE 地址与 TURN 临时凭据。仅中继需配置 TURN。')
      }
      break
    case 'host':
    case 'boss':
      connect(true, act === 'boss')
      break
    case 'join':
      connect(false)
      break
    case 'ready':
      readyUp()
      break
    case 'retryDialog':
      close()
      netChanged()
      break
    case 'diagnose':
      if (link) {
        modal(
          '连接诊断',
          '<p>仅记录本次房间的连接阶段、候选计数和错误码。可复制给开发者。</p><pre id="netJournal"></pre>' +
            btn('copyLog', '复制诊断') +
            (!link.connected ? btn('retryNet', '重连') : ''),
        )
        refreshNet()
      }
      break
    case 'copyLog':
      if (link)
        navigator.clipboard
          ?.writeText(link.diagnostics.text())
          .then(() => toast('已复制诊断记录'))
          .catch(() => toast('请长按日志手动复制'))
      break
    case 'exitRoom': {
      const code = link?.code
      home()
      lobby()
      if (code) $<HTMLInputElement>('#code').value = code
      break
    }
    case 'retryNet':
      close()
      link?.retry()
      break
    case 'share':
      share()
      break
    case 'chat':
      showChat()
      break
    case 'send':
      sendChat()
      break
    case 'home':
      home()
      break
    case 'close':
      close()
      break
    case 'guide':
      modal('新手教程', tutorial())
      break
    case 'heroPrev':
    case 'heroNext':
      featured = (featured + (act === 'heroNext' ? 1 : -1) + cast.length) % cast.length
      home()
      break
    case 'detail':
      modal('灵将详录', details(id), true)
      break
    case 'gallery':
      role = -1
      gallery()
      break
    case 'single':
    case 'setup':
      setup()
      break
    case 'settings':
      modal(
        '设置',
        btn('sound', sound ? '音乐与音效 · 开' : '音乐与音效 · 关') +
          ' ' +
          btn('motion', reduced ? '简化动效 · 开' : '简化动效 · 关') +
          '<p>进度保存在本机。切换浏览器不会自动同步。</p>',
      )
      break
    case 'sound':
      sound = !sound
      save('sound', sound)
      tune(sound)
      if (overlay.innerHTML) click('settings')
      else home()
      break
    case 'motion':
      reduced = !reduced
      save('motion', reduced)
      click('settings')
      break
    case 'erase': {
      const input = $<HTMLInputElement>('[data-search]')
      input.value = query = ''
      filterRoster(true)
      input.focus()
      break
    }
    case 'sequence': {
      const t = currentTeam()
      modal('站位与出手', orderGuide(t))
      break
    }
    case 'filter':
      role = id
      renderList()
      break
    case 'pick':
      if (page === 'gallery') click('detail:' + id)
      else if (!blocked.includes(id)) {
        selected = id
        renderList()
      }
      break
    case 'slot':
      choosePos(id)
      break
    case 'recommend':
      update(formation(seed(), blocked))
      selected = currentTeam()[0].id
      renderList()
      break
    case 'clear':
      update([])
      renderList()
      break
    case 'remove':
      update(currentTeam().filter((l) => l.id !== selected))
      renderList()
      break
    case 'save':
      if (validTeam(team) && save('team', team)) toast('已保存本机阵容')
      else toast('请上阵四名灵将并允许本地存储')
      break
    case 'combo':
      modal(
        '追打预览',
        currentTeam()
          .map(
            (v) =>
              '<h3>' +
              cast[v.id].name +
              ' · ' +
              term(chains[cast[v.id].start]) +
              '起手</h3><p>' +
              preview(currentTeam(), v.id)
                .map((id) => cast[id].name)
                .join(' → ') +
              '</p>',
          )
          .join('') + '<small>按普攻触发、全员未受控且次数充足估算。实际状态会影响追打顺序。</small>',
      )
      break
    case 'diff':
      difficulty = id
      renderList()
      break
    case 'enemy':
      if (contest()) {
        if (!validTeam(team)) toast('请先选好四人')
        else
          modal(
            '八强赛 · 对阵表',
            teams
              .map(
                (t, i) =>
                  '<p>' +
                  (i % 2 ? '客方　' : '<b>第 ' + (i / 2 + 1) + ' 场</b>　守方　') +
                  t.map((h) => cast[h.id].name).join(' · ') +
                  '</p>',
              )
              .join(''),
          )
      } else if (mode === '沙盒') {
        editFoe = !editFoe
        renderList()
      } else modal('敌方阵容', grid(foes, -1, false, 1) + chainsUI(foes))
      break
    case 'fight':
      startLocal()
      break
    case 'target':
    case 'aim': {
      const v = presentation?.view || battle!
      if (v.units[id]?.hp) {
        if (v.units[id].side === side) ally = id
        else target = id
        focusUnits()
      }
      break
    }
    case 'cast':
      castSkill(id)
      break
    case 'confirm':
      if (!link && !watch && !paused && (clock.phase === '决策' || clock.phase === '反制')) advancePhase(true)
      else if (paused) toast('请先继续战斗')
      break
    case 'pause':
      if (link) return
      elapse()
      paused = !paused
      updateControls()
      schedule()
      break
    case 'speed':
      if (link && !link.host) return
      elapse()
      speed = (speed % 3) + 1
      updateControls()
      schedule()
      snapshot()
      break
    case 'auto':
      elapse()
      auto = !auto
      if (link?.host) autos[0] = auto
      else link?.send('auto', auto)
      autoChanged()
      break
    case 'logs':
      modal(
        '战报',
        logs
          .slice()
          .reverse()
          .map((t) => '<p>' + esc(t) + '</p>')
          .join(''),
      )
      break
    case 'quit':
      modal('退出战局', btn('home', '确认退出，放弃本局', 'primary'))
      break
    case 'again':
      if (link) restartRoom()
      else if (contest() || mode === '生存') setup(mode)
      else startLocal()
      break
    case 'records':
      records()
      break
    case 'replay': {
      const t = read<Tape[]>('tapes', [])[id]
      try {
        replay(t)
        mode = '录像'
        begin(startTape(t), t.side, t)
      } catch {
        toast('战卷无法复现，可能来自旧版本')
      }
      break
    }
  }
}
let pointer: { id: number; x: number; y: number; data: string; el: HTMLElement; moving: boolean } | undefined
let suppress = 0
bindPress((unit, skill) => {
  if (page !== 'battle' || overlay.innerHTML) return
  if (skill !== undefined) return modal('技能详情', skillInfo(+skill))
  if (unit === undefined) return
  const view = presentation?.view || battle!,
    u = view.units[+unit]
  if (!u?.hp) return
  const buffs = Object.entries(u.buffs)
    .map(([k, v]) => term(k) + ' ' + v!.value + ' · 余' + Math.max(1, v!.until - view.round + 1) + '轮')
    .join('，')
  modal(
    name(u) + ' · ' + u.hp + '/' + u.max,
    '<div class="unitSummary">查看时的状态　' + (buffs || '无附加状态') + '</div>' + details(u.id),
    true,
  )
})
document.addEventListener('pointerdown', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-drag]')
  if (!el || page === 'gallery' || el.closest('.bans')) return
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, data: el.dataset.drag!, el, moving: false }
})
document.addEventListener('pointermove', (e) => {
  const p = pointer
  if (!p || p.id !== e.pointerId) return
  if (!p.moving && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return
  if (!p.moving) {
    if (p.data[0] === 'p' && !currentTeam().some((v) => v.pos === +p.data.slice(1))) return
    if (p.data.startsWith('h') && blocked.includes(+p.data.slice(1))) return
    p.moving = true
    const id =
      p.data[0] === 'p' ? currentTeam().find((v) => v.pos === +p.data.slice(1))!.id : +p.data.slice(1)
    const ghost = document.createElement('div')
    ghost.id = 'ghost'
    ghost.innerHTML = portrait(id)
    document.body.append(ghost)
  }
  $('#ghost').style.transform = 'translate(' + (e.clientX - 36) + 'px,' + (e.clientY - 36) + 'px)'
})
function endDrag(e: PointerEvent) {
  const p = pointer
  pointer = undefined
  $('#ghost')?.remove()
  if (!p?.moving || e.type === 'pointercancel' || (link && ready[link.host ? 0 : 1])) return
  suppress = performance.now() + 220
  const dest = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-pos]')
  const id = p.data[0] === 'p' ? currentTeam().find((v) => v.pos === +p.data.slice(1))?.id : +p.data.slice(1)
  if (id === undefined) return
  if (dest) choosePos(+dest.dataset.pos!, id)
  else if (p.data[0] === 'p' && !document.elementFromPoint(e.clientX, e.clientY)?.closest('.grid')) {
    selected = id
    click('remove')
  }
}
document.addEventListener('pointerup', endDrag)
document.addEventListener('pointercancel', endDrag)
document.addEventListener('click', (e) => {
  const elem = e.target as HTMLElement
  if (performance.now() < suppress) return
  if (elem.classList.contains('shade')) return close()
  const a = elem.closest<HTMLElement>('[data-a]')?.dataset.a
  if (a) {
    if (sound) {
      tune(true)
      tone()
    }
    click(a)
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && $('#words')) sendChat()
  if (e.key === 'Escape') {
    if (overlay.innerHTML) close()
    else if (page === 'battle') click('pause')
  }
})
let link: Link | null = null,
  ready = [false, false],
  autos = [false, false],
  coop = false,
  chat: string[] = [],
  guestTeam: Team = [],
  retrying = false
let netServer = sessionStorage.getItem('server') || '',
  netIce = sessionStorage.getItem('ice') || '',
  netRelay = sessionStorage.getItem('relay') === 'true'
const invitation = () => new URLSearchParams(location.search).get('room') || ''
function lobby() {
  moveTo('online')
  app.innerHTML =
    head('好友对战', '仅交换操作与战局数据') +
    '<section class="lobby paper"><h2>相邀论剑</h2><p>创建房间后分享房号，双方各自布阵并准备。请保持页面在前台。</p><div class="row">' +
    btn('host', '创建对战房', 'primary') +
    btn('boss', '双人合战首领') +
    '</div><div class="row"><input id="code" aria-label="房间号" maxlength="6" placeholder="六位房号" value="' +
    esc(invitation()) +
    '">' +
    btn('join', '加入房间') +
    '</div>' +
    btn('network', '网络设置', 'plain') +
    '<p>使用公共信令发现好友。若直连失败，双方可换用其他网络或配置可信的 TURN 中继。房间不设账号，请只分享给信任的好友。</p></section>'
}
function network() {
  modal(
    '网络设置',
    '<p>双方须使用同一信令服务。以下选项仅保存在当前标签页，不随邀请链接发送。请使用可信服务和临时凭据。</p>信令地址<input id="server" placeholder="https://0.peerjs.com" value="' +
      esc(netServer) +
      '"><p>ICE 列表留空使用三组公共 STUN。自填列表将替换默认值，填 [] 仅使用本地网络。</p><textarea id="ice" placeholder=\'[{"urls":"stun:stun.l.google.com:19302"}]\'>' +
      esc(netIce) +
      '</textarea><p>受限网络建议双方配置自有 TURN，优先尝试支持 TCP 或 TLS 443 的服务。需提供 urls、username 和 credential，可能产生中继流量费用。</p><label class="relayPref"><input type="checkbox" id="relay" ' +
      (netRelay ? 'checked' : '') +
      '>仅使用 TURN 中继</label>' +
      btn('applyNet', '保存设置', 'primary'),
  )
}
function leave() {
  link?.send('leave', null)
  link?.destroy()
  $('#lostBanner')?.remove()
  link = null
  ready = [false, false]
  guestTeam = []
  autos = [false, false]
  chat = []
  coop = false
  retrying = false
  speed = 1
}
function connect(host: boolean, boss = false) {
  const code = host ? newCode() : $<HTMLInputElement>('#code').value.trim().toUpperCase()
  if (!codePattern.test(code)) return toast('请输入六位房号')
  try {
    const opts = parseOptions(netServer, netIce, netRelay)
    leave()
    team = read('team', line([0, 1, 2, 3]))
    if (!validTeam(team)) team = line([0, 1, 2, 3])
    coop = boss
    editFoe = false
    blocked = []
    role = -1
    selected = team[0].id
    side = host ? 0 : 1
    link = new Link(host, code, opts, netChanged, message)
    link.refresh = refreshNet
    moveTo('room')
    drawRoom()
  } catch {
    leave()
    lobby()
    toast('浏览器或网络配置不支持 WebRTC，请检查设置')
  }
}
function refreshNet() {
  if (!link) return
  const el = $('#linkProgress'),
    log = $('#netJournal')
  if (el) el.textContent = link.status
  if (log) {
    log.textContent = link.diagnostics.text()
    log.scrollTop = log.scrollHeight
  }
}
function netChanged() {
  const l = link
  if (!l) return
  refreshNet()
  if (page === 'room') {
    if (!!$('[data-a="ready"]') !== l.connected) drawRoom()
  } else if (page === 'battle' || page === 'result') {
    if (!l.connected) {
      clearTimeout(timer)
      if (!$('#lostBanner')) {
        const banner = document.createElement('button')
        banner.id = 'lostBanner'
        banner.dataset.a = 'retryDialog'
        banner.textContent = '连接中断 · 查看与重连'
        document.body.append(banner)
      }
      if (!$('#netJournal') && !$('#linkProgress'))
        modal(
          '连接中断',
          '<p id="linkProgress" role="status">' +
            esc(l.status) +
            '</p>' +
            btn('retryNet', '重连') +
            btn('diagnose', '诊断') +
            btn('exitRoom', '退出房间'),
        )
    } else {
      $('#lostBanner')?.remove()
      close()
      if (l.host) schedule()
    }
  }
}
function drawRoom() {
  if (!link) return
  const i = link.host ? 0 : 1,
    status = link.status
  const old = $('.collection')?.scrollTop || 0
  app.innerHTML =
    head((coop ? '双人合战' : '好友对战') + ' · ' + link.code, link.host ? '房主' : '客方', 'exitRoom') +
    '<div class="setup room"><section class="board"><div class="row"><strong id="roomcode">' +
    link.code +
    '</strong>' +
    btn('share', '复制邀请') +
    btn('chat', '聊天 ' + chat.length, '', !link.connected) +
    btn('diagnose', '诊断') +
    '</div>' +
    '<div class="netStatus" role="status"><span id="linkProgress">' +
    esc(status) +
    '</span>' +
    (link.connected ? '　好友' + (ready[1 - i] ? '已准备' : '布阵中') : '') +
    '</div>' +
    grid(team, selected, !ready[i], i) +
    chainsUI(team) +
    '<p>' +
    (coop ? '同盟各取前两位，客方冲突位置顺移，共享灵能。' : '点击或拖动布阵，双方准备后开战。') +
    '</p>' +
    '<div class="row">' +
    btn('sequence', '顺位') +
    btn('recommend', '推荐', '', ready[i]) +
    btn('remove', '移除', '', ready[i]) +
    (link.connected
      ? btn('ready', ready[i] ? '取消准备' : '准备', 'primary', !validTeam(team))
      : btn('retryNet', '重连')) +
    '</div></section><section class="pool">' +
    selectedInfo(selected) +
    roster(selected, team, role, [], '上阵', false, query) +
    '</section></div>'
  filterRoster()
  $('.collection').scrollTop = old
}
function pushRoom() {
  if (!link?.host) return
  link.send('room', { coop, ready, hasGame: !!battle })
}
function readyUp() {
  if (!link?.connected || page !== 'room' || !validTeam(team)) return
  if (!link.host) {
    link.send('ready', { team, on: !ready[1] })
    return
  }
  ready[0] = !ready[0]
  checkStart()
}
function checkStart() {
  if (!link?.host) return
  if (ready.every(Boolean) && validTeam(team) && validTeam(guestTeam)) {
    const ours = coop ? coTeam(team, guestTeam) : team
    if (!ours) {
      ready = [false, false]
      toast('合战的前两名灵将不能重复，请调整')
      link.send('notice', '冲突')
      pushRoom()
      drawRoom()
      return
    }
    autos = [false, false]
    mode = coop ? '合战' : '好友'
    begin(create(ours, coop ? formation(seed()) : guestTeam, seed(), coop), 0)
  } else {
    pushRoom()
    drawRoom()
  }
}
function snapshot() {
  const l = link,
    s = battle
  if (!l?.host) return
  if (!s) {
    pushRoom()
    return
  }
  l.send('snapshot', {
    state: s,
    clock,
    checksum: digest(s),
    orders,
    pending,
    speed,
    autos,
    ready,
    done: page === 'result',
    coop,
  })
}
function sendChat() {
  const input = $<HTMLInputElement>('#words'),
    txt = input.value.trim()
  if (!validText(txt) || !link?.connected) return
  link.send('chat', txt)
  chat.push('我 · ' + txt)
  chat = chat.slice(-30)
  showChat()
}
function showChat() {
  modal(
    '房间聊天',
    '<div class="messages">' +
      chat.map((msg) => '<p>' + esc(msg) + '</p>').join('') +
      '</div><div class="row"><input id="words" placeholder="请勿发送真实姓名等个人信息" maxlength="120">' +
      btn('send', '发送', 'primary', !link?.connected) +
      '</div>',
  )
  $('.messages').scrollTop = 99999
  $('#words').focus()
}
function message(kind: string, d: any) {
  const l = link
  if (!l) return
  if (kind === 'leave') {
    leave()
    clearTimeout(timer)
    if (page === 'result') {
      document.querySelector('[data-a=again]')?.remove()
      document.querySelector('[data-a=chat]')?.remove()
      close()
    } else home()
    toast(l.host ? '好友已退出，房间已关闭' : '房主已退出，房间已关闭')
    return
  }
  if (kind === 'chat' && validText(d)) {
    chat.push('好友 · ' + d)
    chat = chat.slice(-30)
    if ($('#words')) {
      const input = $<HTMLInputElement>('#words').value
      showChat()
      $<HTMLInputElement>('#words').value = input
    } else {
      if (page === 'room') drawRoom()
      toast('好友 · ' + d)
    }
    return
  }
  if (l.host) {
    if (kind === 'sync') {
      snapshot()
      return
    }
    if (kind === 'ready' && page === 'room' && typeof d?.on === 'boolean' && validTeam(d.team)) {
      guestTeam = d.team
      ready[1] = d.on
      checkStart()
      return
    }
    if (kind === 'again' && page === 'result') {
      restartRoom()
      return
    }
    if (page !== 'battle' || !battle) return
    if (kind === 'auto' && typeof d === 'boolean') {
      elapse()
      autos[1] = d
      autoChanged()
      return
    }
    if (kind === 'cast') elapse()
    if (kind === 'cast' && validRequest(battle, d, coop, clock)) {
      const i = coop ? 0 : 1
      if (!coop || !pending[i] || pending[i]!.actor >= 2) {
        submit(i, d.cmd)
        return
      }
    }
    l.send('notice', '拒绝')
    snapshot()
  } else if (kind === 'notice') {
    toast(d === '冲突' ? '前两名灵将重复，请调整阵容' : '操作已过期、能量不足或队友已选招')
  } else if (
    kind === 'room' &&
    typeof d?.coop === 'boolean' &&
    Array.isArray(d.ready) &&
    d.ready.length === 2 &&
    d.ready.every((v: any) => typeof v === 'boolean') &&
    !d.hasGame
  ) {
    if (!coop && d.coop && !d.ready[1] && team.every((t, i) => t.id === i)) {
      team = line([4, 5, 6, 7])
      selected = team[0].id
    }
    ready = d.ready
    coop = d.coop
    if (page !== 'room') {
      battle = null
      moveTo('room')
    }
    drawRoom()
  } else if (kind === 'snapshot') {
    try {
      let before: Battle | undefined
      const s = validateSnapshot(d, (previous) => {
        before = previous
      })
      if (battle && s.seed === battle.seed && s.turn < battle.turn) return
      if (!battle || battle.seed !== s.seed) {
        moveTo('battle')
        logs = []
        lastTurn = -1
        watch = null
        target = ally = -1
        paused = false
        presentation = null
      }
      const previous = battle?.seed === s.seed ? battle.turn : 0
      const sameShow = presentation && previous === s.turn && d.clock.phase === '演出'
      battle = s
      clock = d.clock
      stamped = performance.now()
      orders = d.orders
      pending = d.pending
      autos = d.autos
      auto = autos[1]
      speed = d.speed
      coop = d.coop
      side = coop ? 0 : 1
      mode = coop ? '合战' : '好友'
      retrying = false
      if (previous !== s.turn && previous !== lastTurn && s.turn === previous + 1 && before) logStep(before)
      if (s.turn > previous + 1) {
        const reconstruction = create(...s.teams, s.seed, s.boss)
        logs = []
        for (const cmd of orders.slice(0, -1)) {
          step(reconstruction, cmd)
          logs.push(...reconstruction.events.map((e) => '第' + reconstruction.round + '轮 · ' + e.text))
        }
      }
      if (d.done) {
        finish()
        return
      }
      if (clock.phase !== '演出') logStep(s)
      if (sameShow) updateControls()
      else drawBattle(clock.phase === '演出' ? before : undefined)
      schedule()
    } catch {
      if (!retrying) {
        retrying = true
        l.send('sync', null)
        toast('检测到同步异常，正在重新校验')
      } else toast('复算不一致，请双方刷新并检查版本')
    }
  }
}
function restartRoom() {
  if (!link?.host) {
    link?.send('again', null)
    return
  }
  clearTimeout(timer)
  presentation = null
  battle = null
  ready = [false, false]
  side = 0
  selected = team[0].id
  moveTo('room')
  drawRoom()
  pushRoom()
}
async function share() {
  if (!link) return
  const url = new URL(location.href)
  url.search = '?room=' + link.code
  url.hash = ''
  try {
    await navigator.clipboard.writeText(url.href)
    toast('邀请链接已复制')
  } catch {
    modal('邀请链接', '<input readonly value="' + esc(url.href) + '">')
  }
}

if (codePattern.test(invitation())) lobby()
else home()
