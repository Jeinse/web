import { cast } from '../characters'
import { looks, stances } from './designs'
import { at, g, twins, repeat, p, line, paper, skin, tassel } from './shapes'
import { locks, ornament, accents, atmosphere } from './styling'
import { garment, artifact } from './wardrobe'
// 原创分层矢量纸偶。运行时按灵将编号缓存；可用同尺寸的整身与半身图片替换。
const cache = new Map<string, string>()
const hair = [
  ['#f9f8ec', '#c8dade', '#69869e', '#364358'],
  ['#56788f', '#243b57', '#11192d', '#0a1023'],
  ['#dca584', '#a55243', '#682738', '#331a33'],
  ['#a899cc', '#615887', '#38335e', '#211f3b'],
  ['#7bbdb6', '#34777a', '#1d4f5b', '#163044'],
  ['#ffecb3', '#dfaa66', '#aa663f', '#663834'],
  ['#ffcdd5', '#e78e9c', '#934664', '#4b2340'],
]
const robes = [
  ['#ed6849', '#9b2134'],
  ['#5bdbc2', '#107575'],
  ['#b59bee', '#634397'],
  ['#efb054', '#a15721'],
  ['#76c6f3', '#24639c'],
]
export function image(id: number, full: boolean) {
  const h = cast[id],
    [cut, decoration, coat, prop, mood, stance, bangs, tint] = looks(id)
  const [x, lean, width, turn, scale, wx, wy, angle, dir] = stances[stance]
  const [shine, light, shade, dark] = hair[tint],
    [edge, cloth] = robes[h.el]
  const ink = '#132438'
  const long = ['披发', '长直', '双尾', '长卷', '分辫', '侧束'].includes(cut)
  const broad = ['战纹', '髭须', '冷峻'].includes(mood)
  const gentle = ['开朗', '眯眼', '微笑', '轻愁'].includes(mood)
  const eyeTilt = gentle ? -6 : mood === '凝神' ? 12 : 6
  const eyeSize = gentle ? 1.16 : broad ? 0.75 : 0.98
  const eye = `<g transform="translate(186 211) rotate(${eyeTilt}) scale(1 ${eyeSize})">
 <path d="M-24 -7Q-10 -19 20 -2Q-1 22 -20 7Z" fill="#fffbef"/>
 <ellipse cx="0" cy="0" rx="11" ry="11.7" fill="${ink}"/><ellipse cx="0" cy="1" rx="9.3" ry="10" fill="url(#gem)"/><ellipse cy="-2" rx="5" ry="8" fill="#172038"/>
 <path d="M-7 5Q1 14 7 4Q3 15 -7 5" fill="#fff7bd"/><circle cx="-4" cy="-6" r="3.2" fill="white"/><circle cx="5" cy="4" r="1.6" fill="white"/>
 <path d="M20 -1Q-5 -20 -24 -13L-33 -18L-27 -10L-33 -11L-23 -5L-19 6Q-18 -18 20 -1" fill="#241c30"/>
 <path d="M-17 9L-9 11M-20 -17Q-6 -20 5 -14" fill="none" stroke="#7e433e" stroke-width="1.3"/>
 <path d="M-28 -25Q-12 -33 16 ${gentle ? -28 : -19}L18 ${gentle ? -24 : -14}Q-13 -26 -28 -25" fill="${dark}"/>
 </g>`
  const closed = at(
    184,
    211,
    line('M-26 1Q-1 -18 21 1 M-24 0L-30 -7', dark, 6) + line('M-20 -21Q-8 -32 14 -24', dark, 4),
  )
  const eyes =
    mood === '眯眼'
      ? twins(closed)
      : mood === '得意'
        ? closed + g('translate(456 0) scale(-1 1)', eye)
        : twins(eye)
  const mouth =
    mood === '开朗'
      ? p('M207 250Q225 259 247 249Q233 282 207 250', '#bd585e', '#994545', 2) +
        line('M213 254Q226 258 241 254', paper, 4)
      : line(
          mood === '得意'
            ? 'M211 253Q226 264 246 247'
            : gentle && mood !== '轻愁'
              ? 'M214 253Q228 265 243 253'
              : 'M215 257Q229 252 242 255',
          '#9c514f',
          2.8,
        )
  const fringe = [
    'M219 88Q273 112 259 178Q253 137 233 135Q223 186 176 203Q196 180 193 151Q174 182 136 193Q126 94 219 88',
    'M143 187Q151 88 247 88Q307 95 319 183L274 149L283 181L243 147L250 172L194 144L205 164L169 143Z',
    'M307 109Q222 50 164 139L128 211Q181 172 208 142Q191 181 142 203Q242 184 282 115Z',
    'M216 69Q143 87 138 174L153 169L156 189L175 175L174 186L222 178L225 140L230 177L286 183L280 166L303 188Q320 82 216 69',
    'M116 186L126 101L210 68L246 77L277 133L247 112Q240 176 219 192Q221 163 205 146L168 186L173 135Z',
    'M160 120Q180 44 282 96Q298 117 318 194Q260 178 223 121Q235 166 275 188Q193 173 174 115Z',
  ][bangs]
  const face = `
 ${twins('<path d="M151 211Q119 175 134 224Q148 251 163 239" fill="#d59280" stroke="#8d5655" stroke-width="2"/>')}
 <path d="${broad ? 'M142 148L151 226L175 268L209 289L246 289L283 267L301 221L310 139Q224 61 142 148' : 'M142 154Q144 213 161 246Q164 262 222 294L236 293Q294 258 297 244Q318 188 309 136Q212 73 142 154'}" fill="url(#skin)" stroke="#9a5350" stroke-width="2"/>
 <path d="M144 172L153 218L163 232L171 167L214 155L228 170L246 138L295 187L300 221L314 134Z" fill="#d98779" opacity=".45"/>
 ${eyes}
 <path d="M226 223L221 237L229 239" fill="#e9a68e"/>${mouth}
 ${accents(mood, dark, edge)}
 <path d="M140 206Q84 83 196 62Q311 38 332 158L309 205Q296 159 258 128Q254 176 222 198Q242 145 207 131Q151 141 140 206" fill="url(#silk)" stroke="${shade}" stroke-width="2"/>
 <path d="${fringe}" fill="${light}" stroke="${shade}" stroke-width="1.5"/>
 ${twins(`<path d="M178 87Q118 119 135 204Q146 276 ${long ? '108 343Q192 289 152 199' : '149 270L157 238'}Q137 170 178 87" fill="url(#silk)" stroke="${shade}" stroke-width="2"/>
 <path d="M166 93Q109 149 147 244Q101 184 121 141Z" fill="${shine}" opacity=".6"/>`)}
 ${repeat(7, (i) => `<path d="M${159 + i * 17} ${82 - (i % 3) * 3}q${i < 4 ? -28 : 20} 21 ${i < 4 ? -25 : 27} ${38 - (i % 3) * 5}" fill="none" stroke="${shine}" stroke-width="${(i % 3) + 2}" opacity=".66"/>`)}

 ${['双尾', '披发', '高束', '侧束', '长直', '长卷'].includes(cut) ? twins(tassel(140, 193, 1.02)) : ''}
 ${ornament(decoration, edge)}`
  const headBase = p(
    'M194 59Q118 42 91 113L78 88L99 151Q88 225 142 289L146 260L189 314L175 249L284 289L304 268L343 285L326 229L366 257L332 161L364 143L307 93L323 73L251 63L260 43Z',
    'url(#silk)',
    dark,
    2,
  )
  const head = (art: string) => at(x, 284, g('translate(-228 -284)', art), scale, turn)
  const neck =
    p('M197 249L183 335L227 380L277 329L253 236Z', skin) +
    p('M191 264L258 249L261 305L229 334L190 310', '#b96960')
  const figure =
    head(locks(cut, dark, shine) + headBase) +
    g(
      'translate(' + x + ' 297) rotate(' + lean + ') scale(' + width + ' 1) translate(-228 -297)',
      neck + garment(coat, edge),
    ) +
    head(face) +
    artifact(prop, wx, wy, angle, edge)
  const anchor = dir > 0 ? x + 1.5 * turn : 520 - x - 1.5 * turn
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${full ? '0 0 520 600' : anchor - 180 + ' 13 360 378'}" stroke-linecap="round" stroke-linejoin="round">
 <defs>
 <linearGradient id="silk" x2=".35" y2="1"><stop stop-color="${shine}"/><stop offset=".36" stop-color="${light}"/><stop offset=".81" stop-color="${shade}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
 <linearGradient id="gold" x2=".8" y2=".6"><stop stop-color="#8e552c"/><stop offset=".3" stop-color="#fff2bb"/><stop offset=".57" stop-color="#c98136"/><stop offset=".8" stop-color="#ffe6a4"/><stop offset="1" stop-color="#a46534"/></linearGradient>
 <linearGradient id="skin" x2="0" y2="1"><stop stop-color="#cb7869"/><stop offset=".45" stop-color="#ffe3cd"/><stop offset=".77" stop-color="#ffecdb"/><stop offset="1" stop-color="#ffd5ba"/></linearGradient>
 <linearGradient id="gem" x2="0" y2="1"><stop stop-color="${ink}"/><stop offset=".45" stop-color="${cloth}"/><stop offset="1" stop-color="${edge}"/></linearGradient>
 <linearGradient id="fold" x2=".8" y2="1"><stop stop-color="${edge}"/><stop offset=".4" stop-color="${cloth}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
 <linearGradient id="night" x2=".8" y2=".5"><stop stop-color="#45627b"/><stop offset=".45" stop-color="#1e3145"/><stop offset="1" stop-color="#081526"/></linearGradient>

 <radialGradient id="mist"><stop stop-color="white"/><stop offset=".55" stop-color="${edge}" stop-opacity=".7"/><stop offset="1" stop-color="${edge}" stop-opacity="0"/></radialGradient>
 </defs>
 ${g(dir > 0 ? 'translate(0 0)' : 'translate(520 0) scale(-1 1)', figure)}
 ${full ? atmosphere(h.el, edge) : ''}
 </svg>`
}
export function portrait(id: number, full = false) {
  const k = id + ':' + full
  if (!cache.has(k)) cache.set(k, URL.createObjectURL(new Blob([image(id, full)], { type: 'image/svg+xml' })))
  return '<img draggable="false" class="portrait" src="' + cache.get(k) + '" alt="">'
}
