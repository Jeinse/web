import { cast } from '../characters'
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
function image(id: number, full: boolean) {
  const h = cast[id],
    r = h.role,
    v = h.v
  const [shine, light, shade, dark] = hair[(id * 3 + Math.floor(id / 7)) % 7],
    [edge, cloth] = robes[h.el]
  const gold = '#f6d290',
    ink = '#132438',
    g = '#b57b43',
    long = (v + r) % 3 !== 1
  const group = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
  const twins = (d: string) => '<g>' + d + '</g><g transform="translate(456 0) scale(-1 1)">' + d + '</g>'
  const flower = (x: number, y: number, size: number) =>
    `<g transform="translate(${x} ${y}) scale(${size})">${group(6, (i) => `<path d="M0 0Q-25 -19 0 -35Q23 -18 0 0" transform="rotate(${i * 60})" fill="url(#gem)" stroke="${gold}" stroke-width="2"/>`)}<circle r="8" fill="${gold}"/></g>`
  const eye = `<g transform="translate(186 211) scale(1 ${[1, 0.8, 0.96, 1.08, 1, 0.89][r]})">
 <path d="M-24 -7Q-10 -19 20 -2Q-1 22 -20 7Z" fill="#fffbef"/>
 <ellipse cx="0" cy="0" rx="11" ry="11.7" fill="${ink}"/><ellipse cx="0" cy="1" rx="9.3" ry="10" fill="url(#gem)"/><ellipse cy="-2" rx="5" ry="8" fill="#172038"/>
 <path d="M-7 5Q1 14 7 4Q3 15 -7 5" fill="#fff7bd"/><circle cx="-4" cy="-6" r="3.2" fill="white"/><circle cx="5" cy="4" r="1.6" fill="white"/>
 <path d="M20 -1Q-5 -20 -24 -13L-33 -18L-27 -10L-33 -11L-23 -5L-19 6Q-18 -18 20 -1" fill="#241c30"/>
 <path d="M-17 9L-9 11M-20 -17Q-6 -20 5 -14" fill="none" stroke="#7e433e" stroke-width="1.3"/>
 <path d="M-28 -25Q-12 -33 16 ${-16 - (r % 4) * 3}L18 ${-13 - (r % 4) * 3}Q-13 -26 -28 -25" fill="${dark}"/>
 </g>`
  const crown = [
    `<path d="M142 154Q202 183 228 144Q254 183 314 154L282 177L232 170L228 188L224 170L174 177Z" fill="url(#gold)"/><path d="M228 129L239 151L228 170L217 151Z" fill="url(#gem)" stroke="${gold}" stroke-width="3"/>`,
    twins(
      `<path d="M155 183Q92 134 109 58Q129 117 184 123Z" fill="url(#gold)"/><path d="M150 152L121 104L164 135" fill="${cloth}"/>`,
    ),
    `<path d="M109 152Q224 86 347 152L315 177Q224 151 130 177Z" fill="url(#fold)" stroke="${gold}" stroke-width="4"/>${flower(225, 148, 0.82)}`,
    `${flower(136, 135, 1.25)}${flower(166, 111, 0.75)}${flower(109, 152, 0.55)}`,
    twins(
      `<path d="M140 159L47 82L117 110L84 61L157 119Z" fill="url(#gold)" stroke="${g}"/><path d="M128 148L76 98L139 125" fill="${edge}"/>`,
    ),
    `<path d="M125 180L157 130Q190 152 228 117Q258 147 301 130L324 180L274 156L228 183L184 156Z" fill="url(#gold)" stroke="${g}"/><path d="M225 137L242 153L228 177L211 151Z" fill="url(#gem)"/>`,
  ][r]
  const fringe = [
    'M219 88Q273 112 259 178Q253 137 233 135Q223 186 176 203Q196 180 193 151Q174 182 136 193Q126 94 219 88',
    'M143 187Q151 88 247 88Q307 95 319 183L274 149L283 181L243 147L250 172L194 144L205 164L169 143Z',
    'M307 109Q222 50 164 139L128 211Q181 172 208 142Q191 181 142 203Q242 184 282 115Z',
    'M216 69Q143 87 138 174L153 169L156 189L175 175L174 186L222 178L225 140L230 177L286 183L280 166L303 188Q320 82 216 69',
    'M116 186L126 101L210 68L246 77L277 133L247 112Q240 176 219 192Q221 163 205 146L168 186L173 135Z',
    'M160 120Q180 44 282 96Q298 117 318 194Q260 178 223 121Q235 166 275 188Q193 173 174 115Z',
  ][(r + 2 * v) % 6]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${full ? '0 0 520 600' : '88 48 284 290'}" fill-rule="nonzero">
 <defs>
 <linearGradient id="silk" x2=".35" y2="1"><stop stop-color="${shine}"/><stop offset=".36" stop-color="${light}"/><stop offset=".81" stop-color="${shade}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
 <linearGradient id="gold" x2=".8" y2=".6"><stop stop-color="#8e552c"/><stop offset=".3" stop-color="#fff2bb"/><stop offset=".57" stop-color="#c98136"/><stop offset=".8" stop-color="#ffe6a4"/><stop offset="1" stop-color="#a46534"/></linearGradient>
 <linearGradient id="skin" x2="0" y2="1"><stop stop-color="#cb7869"/><stop offset=".45" stop-color="#ffe3cd"/><stop offset=".77" stop-color="#ffecdb"/><stop offset="1" stop-color="#ffd5ba"/></linearGradient>
 <linearGradient id="gem" x2="0" y2="1"><stop stop-color="${ink}"/><stop offset=".45" stop-color="${cloth}"/><stop offset="1" stop-color="${edge}"/></linearGradient>
 <linearGradient id="fold" x2=".8" y2="1"><stop stop-color="${edge}"/><stop offset=".4" stop-color="${cloth}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
 <linearGradient id="night" x2=".8" y2=".5"><stop stop-color="#45627b"/><stop offset=".45" stop-color="#1e3145"/><stop offset="1" stop-color="#081526"/></linearGradient>
 </defs>
 <g stroke-linejoin="round">
 ${long ? `<path fill="url(#silk)" d="M148 115Q80 214 127 296Q169 375 10 420Q67 421 116 400Q109 484 7 508Q122 505 185 429L395 511Q544 534 514 371Q486 465 375 375Q457 387 493 292Q389 353 339 196Q315 44 148 115"/>` : ''}
 <path fill="url(#fold)" d="M213 154Q390 80 422 170T520 219Q511 277 457 251Q380 233 393 162Q349 107 224 183Z"/>
 <path fill="none" stroke="${gold}" stroke-width="2" d="M217 175Q379 91 399 176T520 228"/>
 ${
   v % 3 === 0 || r === 1
     ? `<path d="M218 79C259 -26 380 6 417 92Q442 179 514 118Q505 192 448 185Q525 234 505 313Q487 237 429 218Q378 209 360 130Q335 48 249 112Z" fill="url(#silk)"/>
 ${group(6, (i) => `<path d="M247 60Q362 ${-25 + i * 8} 392 122Q432 ${201 + i * 6} 498 ${147 + i * 13}" stroke="${shine}" stroke-width="${1 + (i % 3)}" fill="none" opacity=".6"/>`)}
 <path d="M229 70L278 16L288 89L275 114Z" fill="url(#gold)"/>`
     : ''
 }
 <path d="M194 59Q118 42 91 113L78 88L99 151Q88 225 142 289L146 260L189 314L175 249L284 289L304 268L343 285L326 229L366 257L332 161L364 143L307 93L323 73L251 63L260 43Z" fill="url(#silk)" stroke="${dark}" stroke-width="2"/>
 <path d="M199 231L194 311L119 355L241 442L349 331L268 311L257 230" fill="url(#skin)"/>
 <path d="M196 258L262 255L265 298L232 322L195 309" fill="#bd6665" opacity=".6"/>
 <path d="M198 284L136 296L102 336L45 363L0 528L0 600H520V558L468 412L411 352L304 317L282 278L267 264L255 336L214 370L186 335Z" fill="url(#night)" stroke="${ink}" stroke-width="3"/>
 <path d="M204 291Q139 303 163 345L58 423L23 600H163L221 409L281 486L436 600H520L470 445L334 357L268 287L225 363Z" fill="url(#fold)"/>
 <path d="M181 259L156 317L290 498L303 447L203 339Z" fill="#fff1dd" stroke="${gold}" stroke-width="4"/>
 <path d="M271 258L279 325L115 532L210 513L316 332Z" fill="${r % 2 ? '#8bbec0' : '#f8ead2'}" stroke="url(#gold)" stroke-width="5"/>
 <path d="M272 264L302 314Q253 427 79 563L58 600H380L273 489L346 345L307 304Z" fill="url(#night)" stroke="url(#gold)" stroke-width="6"/>
 <path d="M316 353Q315 424 199 514L302 489L385 540L414 478Z" fill="${cloth}"/>
 <path d="M151 289L72 313L19 410L115 374L182 439L211 411Z" fill="url(#fold)" stroke="url(#gold)" stroke-width="6"/>
 <path d="M312 307L388 323L467 369L515 444L414 417L350 452L297 404Z" fill="url(#fold)" stroke="url(#gold)" stroke-width="6"/>
 ${group(3, (i) => `<path fill="none" stroke="${gold}" stroke-width="${i === 1 ? 4 : 1.5}" d="M${325 + i * 11} 343Q399 ${325 + i * 15} 463 ${396 + i * 7}M${84 + i * 11} 337L142 315L173 ${400 - i * 9}"/>`)}
 <path d="M51 600L174 449L240 478L184 600" fill="url(#fold)" stroke="url(#gold)" stroke-width="5"/>
 <path d="M190 468Q265 510 379 414M184 472Q268 545 395 418" stroke="${gold}" fill="none" stroke-width="2"/>
 <g transform="translate(245 502)"><path d="M0 -46L37 0L0 65L-37 0Z" fill="url(#gold)"/><path d="M0 -24L21 0L0 34L-21 0Z" fill="url(#gem)"/></g>
 ${flower(133, 363, 1)}${flower(391, 384, 1.3)}
 <g transform="rotate(${[-5, 1, -3, 4, -6, 2][v % 6]} 228 225)">
 ${twins('<path d="M151 211Q119 175 134 224Q148 251 163 239" fill="#d59280" stroke="#8d5655" stroke-width="2"/>')}
 <path d="M142 154Q144 213 161 246Q164 262 222 294L236 293Q294 258 297 244Q318 188 309 136Q212 73 142 154" fill="url(#skin)" stroke="#9a5350" stroke-width="2"/>
 <path d="M144 172L153 218L163 232L171 167L214 155L228 170L246 138L295 187L300 221L314 134Z" fill="#d98779" opacity=".45"/>
 ${twins(eye)}
 <path d="M226 223L221 237L229 239" fill="#e9a68e"/><path d="M215 257Q229 ${r === 3 ? 265 : 252} 242 255" fill="none" stroke="#9c514f" stroke-width="2.3" stroke-linecap="round"/>
 <path d="M223 262L232 263" stroke="white" stroke-width="2" />
 ${v % 2 ? '<path d="M169 230L192 224L180 232L191 232L173 235" fill="' + cloth + '"/>' : ''}
 <path d="M140 206Q84 83 196 62Q311 38 332 158L309 205Q296 159 258 128Q254 176 222 198Q242 145 207 131Q151 141 140 206" fill="url(#silk)" stroke="${shade}" stroke-width="2"/>
 <path d="${fringe}" fill="${light}" stroke="${shade}" stroke-width="1.5"/>
 ${twins(`<path d="M178 87Q118 119 135 204Q146 276 ${long ? '108 343Q192 289 152 199' : '149 270L157 238'}Q137 170 178 87" fill="url(#silk)" stroke="${shade}" stroke-width="2"/>
 <path d="M166 93Q109 149 147 244Q101 184 121 141Z" fill="${shine}" opacity=".6"/>`)}
 ${group(7, (i) => `<path d="M${159 + i * 17} ${82 - (i % 3) * 3}q${i < 4 ? -28 : 20} 21 ${i < 4 ? -25 : 27} ${38 - (i % 3) * 5}" fill="none" stroke="${shine}" stroke-width="${(i % 3) + 2}" opacity=".66"/>`)}
 ${crown}
 ${twins(`<path d="M127 147L143 162L132 183L120 160Z" fill="url(#gold)"/><path d="M130 169Q119 208 129 230L128 276" fill="none" stroke="${gold}" stroke-width="2"/><circle cx="129" cy="232" r="6" fill="${gold}"/><path d="M129 242L137 264L128 300L119 265Z" fill="url(#gem)" stroke="${gold}" stroke-width="2"/>`)}
 </g>
 ${
   v % 2 === 0
     ? `<path d="M131 266Q213 370 306 280Q417 271 514 171L483 270L520 272Q437 337 320 338Q238 443 134 352L89 304Z" fill="url(#fold)" stroke="${gold}" stroke-width="3"/>
 <path d="M149 301Q212 367 310 303Q413 296 486 213Q392 333 296 317Q218 385 149 301" fill="${edge}" opacity=".6"/>
 <path d="M121 322Q225 394 319 319" stroke="${gold}" stroke-width="2" fill="none"/>${flower(316, 313, 0.94)}`
     : ''
 }
 </g></svg>`
}
export function portrait(id: number, full = false) {
  const k = id + ':' + full
  if (!cache.has(k)) cache.set(k, URL.createObjectURL(new Blob([image(id, full)], { type: 'image/svg+xml' })))
  return '<img draggable="false" class="portrait" src="' + cache.get(k) + '" alt="">'
}
