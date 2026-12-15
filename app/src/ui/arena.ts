import { cast, type Team, preview } from '../characters'
import {
  name,
  unavailable,
  nextActor,
  alive,
  type Battle,
  type Side,
  type Unit,
  type Command,
} from '../battle/engine'
import { roles, chains, clans } from '../core/config'
import { btn, badge, title, rowName, card } from './common'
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
          ? portrait(h.id) + badge(h.id) + '<strong>' + h.name + '</strong><small>' + (index + 1) + '</small>'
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
      .map((id, i) => (i ? '<small>' + chains[cast[id].input] + ' › </small>' : '') + cast[id].name)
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
) {
  return (
    '<div class="filters">' +
    ['全部', ...roles].map((v, i) => btn('filter:' + (i - 1), v, role === i - 1 ? 'active' : '')).join('') +
    '</div><div class="collection">' +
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
    ' 能量　追打 ' +
    chains[h.input] +
    ' → ' +
    chains[h.output] +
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
function battler(u: Unit, s: Battle, selected: boolean) {
  const stats = Object.entries(u.buffs)
  return (
    '<button data-a="target:' +
    u.uid +
    '" data-unit="' +
    u.uid +
    '" class="unit ' +
    (selected ? 'focus ' : '') +
    (nextActor(s) === u ? 'acting ' : '') +
    (u.summon ? 'summon' : '') +
    '">' +
    portrait(u.id) +
    '<div class="health"><b>' +
    name(u) +
    '</b><div><i style="width:' +
    Math.ceil((100 * u.hp) / u.max) +
    '%"></i></div></div>' +
    '<div class="buffs">' +
    stats
      .slice(0, 4)
      .map(([k, b]) => '<i title="' + k + '">' + (glyph[k] || k[0]) + (b!.until - s.round + 1) + '</i>')
      .join('') +
    (stats.length > 4 ? '<i>+</i>' : '') +
    '</div></button>'
  )
}
function field(s: Battle, side: number, target: number) {
  return (
    '<div class="field side' +
    side +
    '">' +
    Array.from({ length: 9 }, (_, i) => {
      const u = alive(s, side).find((u) => u.pos === (side ? i : i + 2 - 2 * (i % 3)))
      return '<div class="cell">' + (u ? battler(u, s, target === u.uid) : '') + '</div>'
    }).join('') +
    '</div>'
  )
}
function banner(s: Battle, side: number, label: string) {
  return (
    '<div class="banner side' +
    side +
    '"><div>' +
    label +
    '<b>灵能 ' +
    s.energy[side] +
    '</b></div><div class="bar"><i style="width:' +
    s.energy[side] +
    '%"></i></div></div>'
  )
}
export function arena(
  s: Battle,
  side: Side,
  target: number,
  pending: Command | null,
  mode: string,
  auto: boolean,
  paused: boolean,
  speed: number,
  online: boolean,
  watch: boolean,
  controls: (uid: number) => boolean,
) {
  const next = nextActor(s)
  return (
    '<div class="arena"><div class="battleHead">' +
    banner(s, 0, side === 0 ? '我方' : mode === '合战' ? '同盟' : '对手') +
    '<div><b>第 ' +
    s.round +
    ' / 10 回合</b><small>' +
    (s.phase === '行动' && next ? '将出手 · ' + name(next) : s.phase) +
    '</small></div>' +
    banner(s, 1, side === 1 ? '我方' : mode === '合战' ? '首领' : '对手') +
    '</div>' +
    '<div class="fields">' +
    field(s, 0, target) +
    field(s, 1, target) +
    '</div><div class="strip"><div class="skills">' +
    s.units
      .slice(side * 4, side * 4 + 4)
      .map((u) => {
        const h = cast[u.id],
          why = !controls(u.uid)
            ? '队友'
            : u.hp === 0
              ? '已退场'
              : pending?.actor === u.uid
                ? '已选择'
                : unavailable(s, u)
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
          h.name +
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
    (watch ? '' : btn('auto', auto ? '自动' : '手动', auto ? 'active' : '')) +
    (online && !controls(0) ? '<small>' + speed + ' 倍</small>' : btn('speed', speed + '倍速')) +
    (online ? btn('chat', '聊天') : btn('pause', paused ? '继续' : '暂停')) +
    btn('logs', '战报') +
    btn('quit', '退出') +
    '</div></div><div class="ticker">' +
    s.events
      .filter((e) => e.art || e.chain || e.text.includes('退场'))
      .map((e) => e.text)
      .slice(-2)
      .join('　') +
    '</div></div>'
  )
}
