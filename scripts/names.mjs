// 只在本地读取 private/source。原始姓名或已人工核定的首字母均可。
import { pinyin } from 'pinyin-pro'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { randomInt } from 'node:crypto'
const initials = (s) =>
  pinyin(s, { pattern: 'first', type: 'array', toneType: 'none', surname: 'all' }).join('').toUpperCase()
const letters =
  '安奥岸傲 暮 明 竹月君 星天辰川初春尘赤苍长 白冰碧北柏步半 灵蓝岚流林洛落雷凌兰璃 暗云羽雨夜影银音玉遥叶衣烟渊月炎尧阳悠岩 炫雪霄溪星心玄弦霞晓夏香霜 水松山石树时诗沙双上深神朔 海寒红河鹤花火虹辉华衡鸿湖恒 秋清青琴晴千泉祈轻桥七丘 沧 念凝宁南暖诺霓凝 金剑镜九霁江静锦绝景烬寄 风飞枫凤繁峰芳飞凡符帆 归光歌谷孤古高 公空珂葵澜可空开客 王雾微望温晚文无舞万未巫 破平珀澎飘平 铃 逐知照紫竹昭之真镇舟织昼卓追止湛泽 月 如容若日刃然然燃荣柔锐 梅梦木暮墨鸣明眠满莫眉 丹冬道蝶东渡灯笛定鼎 天庭棠听桃桐踏潭铁庭涛瞳太 欧鸥 恩儿尔二娥'.replaceAll(
    ' ',
    '',
  )
const lines = readFileSync('private/source', 'utf8').trim().split(/\r?\n/)
const previous = existsSync('private/review.json')
  ? JSON.parse(readFileSync('private/review.json', 'utf8'))
  : []
const used = new Set(),
  seen = new Set(),
  out = []
for (const [i, text] of lines.entries()) {
  const [raw, ...rest] = text.trim().split(/\s+/)
  if (!raw) continue
  const anonymous = /^[A-Z]+$/.test(raw)
  const no = () => {
    throw Error('请在本地检查第 ' + (i + 1) + ' 行的读音或幻想名')
  }
  if (!anonymous && seen.has(raw)) continue
  if (!anonymous && !/^[\u3400-\u9fff]{2,6}$/.test(raw)) no()
  seen.add(raw)
  const prefix = anonymous
    ? raw
    : /^[A-Za-z]+$/.test(rest[0] || '')
      ? rest.shift().toUpperCase()
      : initials(raw)
  if (prefix.length !== raw.length || !/^[A-Z]{2,6}$/.test(prefix)) no()
  const valid = (n) =>
    n &&
    /^[\u3400-\u9fff]{2,6}$/.test(n) &&
    n.length === raw.length &&
    initials(n) === prefix &&
    !used.has(n) &&
    ![...n].some((c) => raw.includes(c))
  let name = rest[0]
  if (name && !valid(name)) no()
  if (!name) {
    const suggestion = previous.find(([row, key]) => row === i + 1 && key === prefix)?.[2]
    if (valid(suggestion)) name = suggestion
  }
  if (!name) {
    const pool = [...prefix].map((c) => [...letters].filter((x) => initials(x) === c && !raw.includes(x)))
    if (pool.some((l) => !l.length)) no()
    for (let j = 0; j < 100 && !valid(name); j++) name = pool.map((a) => a[randomInt(a.length)]).join('')
  }
  if (!valid(name)) no()
  used.add(name)
  out.push([i + 1, prefix, name])
}
if (out.length < 12) throw Error('至少需要 12 个不同的角色')
writeFileSync('private/review.json', JSON.stringify(out, null, 2), { mode: 0o600 })
console.log('已核验不同幻想名', used.size, '个。请在 private/review.json 复核。')
if (process.argv.includes('--apply')) {
  const aliases = [...used]
  for (let i = aliases.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[aliases[i], aliases[j]] = [aliases[j], aliases[i]]
  }
  writeFileSync('app/src/characters/cast.json', JSON.stringify(aliases, null, 2) + '\n')
  console.log('已打乱顺序并仅导出幻想名。')
}
