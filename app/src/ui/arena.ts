import { term, explain } from './glossary'
import { canSubmit, type Clock } from '../battle/timing'
import { cast, type Team, preview, positionRank, formationSpeed } from '../characters'
import {
  name,
  unavailable,
  nextActor,
  rank,
  castOrder,
  speed as initiative,
  type Battle,
  type Side,
  type Unit,
  type Orders,
} from '../battle/engine'
import { roles, chains, clans } from '../core/config'
import { btn, badge, title, rowName, card, esc } from './common'
import { portrait } from './art'
export function grid(team: Team, selected: number, editable: boolean, side: number) {
  return (
    '<div class="grid ' +
    (side ? 'right' : '') +
    '">' +
    Array.from({ length: 9 }, (_, i) => {
      const pos = side ? i : i + 2 - 2 * (i % 3),
        index = team.findIndex((n) => n.pos === pos),
        h = cast[team[index]?.id]
      return (
        '<button class="slot ' +
        (h?.id === selected ? ' selected' : '') +
        '" ' +
        (editable ? 'data-pos="' + pos + '" data-a="slot:' + pos + '"' : '') +
        (editable && h ? ' data-drag="p' + pos + '"' : '') +
        '>' +
        (h
          ? portrait(h.id) +
            badge(h.id) +
            '<strong>' +
            h.name +
            '</strong><small>' +
            positionRank(team, pos) +
            ' 位</small><i class="slotOrder">' +
            rowName(pos) +
            ' · 优' +
            h.arc.priority +
            ' · 先' +
            formationSpeed(h.id, pos) +
            '</i>'
          : '<span>' + rowName(pos) + '</span>') +
        '</button>'
      )
    }).join('') +
    '</div>'
  )
}
export function chainsUI(team: Team) {
  const chainsByHero = team.map((x) => preview(team, x.id)).sort((a, b) => b.length - a.length)
  const best = chainsByHero[0] || []
  return (
    '<div class="chain"><b>预计 ' +
    best.length +
    ' 连</b> ' +
    best
      .map((id, i) => (i ? '<small>' + term(chains[cast[id].input]) + ' › </small>' : '') + cast[id].name)
      .join(' ') +
    '</div>'
  )
}
export function roster(
  selected: number,
  team: Team,
  role: number,
  blocked: number[] = [],
  label = '上阵',
  hide = false,
  query = '',
) {
  return (
    '<div class="searchBox"><i aria-hidden="true"></i><input type="text" autocomplete="off" data-search aria-label="搜索灵将" placeholder="灵将名、首字母或全拼" value="' +
    esc(query) +
    '"><small class="hits"></small>' +
    btn('erase', '清除搜索', 'plain') +
    '</div><div class="filters">' +
    ['全部', ...roles].map((v, i) => btn('filter:' + (i - 1), v, role === i - 1 ? 'active' : '')).join('') +
    '</div><div class="collection"><p hidden class="noMatches">没有匹配的灵将，请尝试其他名称或切换职业。</p>' +
    cast
      .filter((h) => (role < 0 || h.role === role) && (!hide || !blocked.includes(h.id)))
      .map((h) =>
        card(
          h.id,
          'pick:' + h.id,
          selected === h.id,
          blocked.includes(h.id) ? '禁用' : team.some((v) => v.id === h.id) ? label : '',
        ),
      )
      .join('') +
    '</div>'
  )
}
export function selectedInfo(id: number) {
  const h = cast[id]
  return (
    '<div class="selectedInfo">' +
    btn('detail:' + id, title(id) + ' · ' + clans[h.clan] + ' ›', 'plain') +
    ' <small>' +
    h.arc.name +
    ' · ' +
    h.arc.cost +
    ' ' +
    term('能量') +
    '　' +
    term('追打') +
    ' ' +
    term(chains[h.input]) +
    ' → ' +
    term(chains[h.output]) +
    '</small></div>'
  )
}
const glyph: Record<string, string> = {
  中毒: '毒',
  燃烧: '炎',
  麻痹: '麻',
  封印: '封',
  沉默: '默',
  混乱: '乱',
  定身: '定',
  护盾: '盾',
  迅捷: '速',
  再生: '愈',
  攻升: '攻',
  破防: '破',
  暴升: '暴',
  免疫: '免',
  霸体: '霸',
  清醒: '醒',
}
export function orderGuide(team: Team) {
  return (
    '<div class="guideOrder">' +
    [...team]
      .sort((a, b) => positionRank(team, a.pos) - positionRank(team, b.pos))
      .map(
        ({ id, pos }) =>
          '<div>' +
          portrait(id) +
          '<span>' +
          cast[id].name +
          ' · ' +
          rowName(pos) +
          '排' +
          ['上', '中', '下'][Math.floor(pos / 3)] +
          '</span><b>' +
          positionRank(team, pos) +
          ' 号位</b><span>' +
          term('优先') +
          ' ' +
          cast[id].arc.priority +
          '</span><span>' +
          term('先攻') +
          ' ' +
          formationSpeed(id, pos) +
          '</span></div>',
      )
      .join('') +
    '</div>' +
    explain(
      '<p>前排到后排，同排由上到下，空格跳过。行动位在开战时固定。普攻按行动位、先攻依次比较。召唤物随后行动。</p><p>奥义先比技能优先级（大者先），再比行动位（小者先）、实时先攻（高者先）和前后排。仍相同时按战斗种子和回合交替先手。打断或失去合法目标时不扣能量。</p><p>追打仍由实时先攻决定。同值先看前后排，再看格号。</p>',
    )
  )
}
export function buffsUI(u: Unit, round: number) {
  const list = Object.entries(u.buffs)
  return (
    list
      .slice(0, 4)
      .map(([k, b]) => '<i>' + term(k, (glyph[k] || k[0]) + Math.max(1, b!.until - round + 1)) + '</i>')
      .join('') + (list.length > 4 ? '<i>+</i>' : '')
  )
}
export function battler(u: Unit, s: Battle) {
  return (
    '<button data-a="target:' +
    u.uid +
    '" data-hp="' +
    u.hp +
    '" data-unit="' +
    u.uid +
    '" class="unit ' +
    (u.summon ? 'summon' : '') +
    (u.buffs.定身 ? ' rooted' : '') +
    '"><span class="foot"></span>' +
    '<span class="sprite"><span class="reaction">' +
    portrait(u.id, true) +
    '</span></span>' +
    '<div class="health"><b>' +
    name(u) +
    '</b><div><i style="width:' +
    Math.ceil((100 * u.hp) / u.max) +
    '%"></i></div></div>' +
    '<i class="rank">' +
    (u.summon ? '灵' : rank(s, u)) +
    '</i><div class="buffs">' +
    buffsUI(u, s.round) +
    '</div><span class="mark"></span><span class="stateFlag"></span></button>'
  )
}
function field(s: Battle, side: number) {
  return (
    '<div class="field side' +
    side +
    '">' +
    Array.from({ length: 9 }, (_, i) => {
      const pos = side ? i : i + 2 - 2 * (i % 3)
      const u = s.units.find((u) => u.side === side && u.pos === pos && u.hp > 0)
      return '<div class="cell" data-cell="' + side + '-' + pos + '">' + (u ? battler(u, s) : '') + '</div>'
    }).join('') +
    '</div>'
  )
}
function banner(s: Battle, side: number, label: string) {
  return (
    '<div class="banner side' +
    side +
    '"><div><strong>' +
    label +
    '</strong><span class="focusLabel"></span><b>' +
    term('灵能') +
    ' <span class="energy">' +
    s.energy[side] +
    '</span></b></div><div class="bar"><i style="width:' +
    s.energy[side] +
    '%"></i></div></div>'
  )
}
export function updateFocus(root: HTMLElement, side: Side, ally: number, target: number) {
  for (const unit of root.querySelectorAll<HTMLElement>('[data-unit]')) {
    const uid = +unit.dataset.unit!
    const dead = unit.classList.contains('fallen')
    const which = dead ? '' : uid === ally ? '选中' : uid === target ? '目标' : ''
    unit.classList.toggle('ownPick', which === '选中')
    unit.classList.toggle('foePick', which === '目标')
    unit.setAttribute('aria-pressed', String(!!which))
    unit.querySelector('.mark')!.textContent = which ? (uid === ally ? '✓ ' : '◎ ') + which : ''
  }
  for (const i of [0, 1]) {
    const friend = side === i,
      uid = friend ? ally : target,
      el = root.querySelector<HTMLElement>('.banner.side' + i + ' .focusLabel')!
    const chosen = root.querySelector('[data-unit="' + uid + '"]:not(.fallen) .health b')
    el.textContent = chosen ? (friend ? '✓ ' : '◎ ') + chosen.textContent : ''
  }
  root
    .querySelectorAll<HTMLElement>('.art')
    .forEach((el) => el.classList.toggle('mySkill', el.dataset.a === 'cast:' + ally))
}
const shapes = [
  'M12 1Q10 8 5 11Q2 20 12 23Q22 20 21 12L16 15Q18 7 12 1Z',
  'M1 9Q22 -1 21 7Q20 14 7 13Q18 8 1 9M3 17Q22 8 22 19Q18 23 13 20Q20 15 3 17',
  'M14 1L3 14H11L9 23L21 9H13Z',
  'M1 20L8 6L12 12L16 3L23 20Z',
  'M12 1Q-5 22 12 23Q29 22 12 1Z',
]
function seal(el: number) {
  return (
    '<svg class="seal el' +
    el +
    '" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' +
    shapes[el] +
    '"/></svg>'
  )
}
function forecast(s: Battle, orders: Orders, i: Side, phase: Clock['phase'], side: Side) {
  const c = orders[i],
    who = side === i ? '我方' : '敌方'
  if (!c)
    return (
      '<div class="forecast absent">' + who + (phase === '演出' ? ' · 行动结算' : ' · 暂无奥义') + '</div>'
    )
  const u = s.units[c.actor],
    h = cast[u.id],
    other = orders[1 - i]
  const sequence = other ? (castOrder(s, c, other) < 0 ? '先发' : '后发') : ''
  const state = phase === '锁定' || phase === '演出' ? '锁定' : '准备'
  return (
    '<button class="forecast ' +
    (i === side ? 'mine' : 'theirs') +
    '" data-forecast="' +
    i +
    '" data-a="aim:' +
    u.uid +
    '" data-hold="' +
    u.id +
    '">' +
    portrait(u.id) +
    seal(h.el) +
    '<span><b>' +
    h.arc.name +
    '</b> <small>' +
    name(u) +
    ' → ' +
    name(s.units[c.target]) +
    '</small></span><em><span class="outcome">' +
    state +
    ' ' +
    sequence +
    '</span><small>优' +
    h.arc.priority +
    ' · ' +
    rank(s, u) +
    '位 · 先' +
    initiative(u) +
    '</small></em></button>'
  )
}
export function controlsUI(
  watch: boolean,
  auto: boolean,
  online: boolean,
  host: boolean,
  speed: number,
  paused: boolean,
) {
  return (
    (watch ? '' : btn('auto', auto ? '自动' : '手动', auto ? 'active' : '')) +
    (online && !host ? '<small>' + speed + ' 倍</small>' : btn('speed', speed + '倍速')) +
    (online ? btn('chat', '聊天') : btn('pause', paused ? '继续' : '暂停')) +
    btn('logs', '战报') +
    btn('quit', '退出')
  )
}
export function arena(
  s: Battle,
  side: Side,
  orders: Orders,
  mode: string,
  auto: boolean,
  paused: boolean,
  speed: number,
  online: boolean,
  watch: boolean,
  controls: (uid: number) => boolean,
  clock: Clock,
) {
  const next = nextActor(s),
    pending = clock.phase === '演出' ? null : orders[side]
  const step = clock.phase,
    playing = step === '演出'
  const close = step === '锁定' || playing
  const prompt =
    step === '反制'
      ? clock.replied[side]
        ? '应对已提交'
        : '可改一次奥义'
      : step === '锁定'
        ? '按顺位释放'
        : next
          ? '将出手 · ' + name(next)
          : '余效结算'
  return (
    '<div class="arena player' +
    side +
    '" data-phase="' +
    step +
    '"><div class="battleHead">' +
    banner(s, 0, side === 0 ? '我方' : '对手') +
    '<div><b>第 ' +
    s.round +
    ' / 10 回合</b><small class="upNext">' +
    (playing ? '行动结算' : prompt) +
    '</small></div>' +
    banner(s, 1, side === 1 ? '我方' : mode === '合战' ? '首领' : '对手') +
    '</div>' +
    '<div class="forecastRow">' +
    forecast(s, orders, 0, step, side) +
    '<div class="timer"><strong>' +
    step +
    '</strong><b id="counter"></b><i></i></div>' +
    forecast(s, orders, 1, step, side) +
    '</div>' +
    '<div class="fields">' +
    field(s, 0) +
    field(s, 1) +
    '</div><div class="ticker"><div class="actionText">' +
    (step === '反制'
      ? term('反制') + ' · ' + prompt + '，点敌方预告可选中施术者'
      : step === '锁定'
        ? '奥义已锁定 · 优先级 → 行动位 → 先攻'
        : watch
          ? '战卷回放'
          : playing
            ? '行动结算'
            : '点选目标后施放奥义 · 长按灵将或技能查看详情') +
    '</div>' +
    (!online && !watch && !close ? btn('confirm', '确认行动 ›', 'commit') : '') +
    '</div>' +
    '<div class="strip"><div class="skills">' +
    s.units
      .slice(side * 4, side * 4 + 4)
      .map((u) => {
        const h = cast[u.id],
          why = watch
            ? '回放'
            : !controls(u.uid)
              ? '队友'
              : u.hp === 0
                ? '已阵亡'
                : pending?.actor === u.uid
                  ? '已选择'
                  : unavailable(s, u) || (close || !canSubmit(clock, side) ? '等待' : '')
        return (
          '<button data-a="cast:' +
          u.uid +
          '" data-hold="' +
          u.id +
          '" class="art el' +
          h.el +
          (why ? ' locked' : '') +
          (pending?.actor === u.uid ? ' selected' : '') +
          '">' +
          portrait(u.id) +
          '<span><em>' +
          name(u) +
          '</em><b>' +
          h.arc.name +
          '</b><small>' +
          h.arc.cost +
          ' 灵能 · ' +
          (why || '可用') +
          '</small></span></button>'
        )
      })
      .join('') +
    '</div><div class="controls">' +
    controlsUI(watch, auto, online, controls(0), speed, paused) +
    '</div></div></div>'
  )
}
