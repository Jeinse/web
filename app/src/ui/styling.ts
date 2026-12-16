import type { Costume } from './designs'
import {
  gold,
  paper,
  night,
  gem,
  cloth,
  pale,
  ink,
  bronze,
  hair,
  p,
  line,
  g,
  at,
  dot,
  repeat,
  fan,
  twins,
  jewel,
  flower,
  gear,
  tassel,
  feather,
} from './shapes'

export function locks(cut: Costume[0], dark: string, shine: string) {
  const coil = at(
    0,
    0,
    dot(0, 0, 43, hair, dark) +
      p('M-38 0Q-27 -48 16 -28Q30 -24 19 9Q19 -18 -4 -15Q-10 -17 -38 0', shine) +
      line('M-22 -6Q-8 30 12 12Q31 -5 5 -18', dark, 3),
  )
  const wave =
    p('M148 87Q43 152 90 285Q116 361 16 457L86 437Q23 508 13 538Q178 471 196 317L179 139Z', hair, dark, 3) +
    line('M125 118Q75 178 116 288Q140 366 65 416M146 133Q127 227 144 295Q164 386 68 485', shine, 3)
  const twin =
    p(
      'M156 94Q0 46 47 259Q82 358 10 382Q91 392 85 303Q126 341 85 407Q175 319 112 232Q81 151 152 160Z',
      hair,
      dark,
      3,
    ) +
    line('M127 116Q39 97 73 236Q84 261 78 311', shine, 5) +
    at(120, 109, flower(0, 0, 1.14))
  switch (cut) {
    case '高束':
      return (
        p(
          'M218 79C259 -26 380 6 417 92Q442 179 510 118Q505 192 448 185Q525 234 505 313Q487 237 429 218Q378 209 360 130Q335 48 249 112Z',
          hair,
          dark,
          2,
        ) +
        repeat(5, (i) =>
          line(
            'M247 60Q362 ' + (-25 + i * 8) + ' 392 122Q432 ' + (201 + i * 6) + ' 498 ' + (147 + i * 13),
            shine,
            1 + (i % 3),
          ),
        ) +
        p('M229 70L278 16L288 89L275 114Z', gold)
      )
    case '短翘':
      return twins(
        p('M226 66L140 20L159 67L72 48L111 115L42 106L98 177L54 178L146 258Z', hair, dark, 3) +
          p('M87 69L139 99L116 112Z', shine),
      )
    case '双尾':
      return twins(twin)
    case '披发':
      return (
        twins(wave) +
        g(
          'translate(452 0) scale(-1 1)',
          p('M145 161Q79 258 -35 218Q7 273 91 263Q-30 355 -54 307Q1 401 135 305L192 181Z', hair),
        )
      )
    case '长卷':
      return twins(
        wave +
          repeat(6, (i) => at(101 - 28 * Math.sin(i * 1.7), 211 + i * 40, coil, 1.12 - i * 0.108, i * 41)),
      )
    case '团髻':
      return twins(
        at(117, 75, coil, 1.49, 32) + line('M56 66Q90 124 167 94', gold, 11) + tassel(79, 115, 1.68),
      )
    case '分辫':
      return twins(
        repeat(10, (i) =>
          at(
            109 + 18 * Math.sin(0.69 * i),
            191 + i * 25,
            p('M-3 -34Q-57 10 0 34Q49 22 5 -26Q-18 -22 -7 -3Z', hair, dark, 2) +
              line('M-16 -14Q-30 15 11 24', shine, 3),
            1.24 - 0.06 * i,
            (i % 2 ? 1 : -1) * 23,
          ),
        ) +
          flower(107, 432, 0.63) +
          tassel(108, 444),
      )
    case '齐肩':
      return twins(
        p('M227 53Q67 34 89 204Q104 277 54 311Q107 348 185 294L225 138Z', hair, dark, 2) +
          line('M97 161Q121 270 80 302', shine, 5),
      )
    case '侧束':
      return g('translate(461 43) scale(-1 1)', twin + wave)
    case '凌发':
      return (
        p(
          'M84 181L28 105L104 127L41 38L153 78L147 12L227 65L336 8L310 78L420 38L345 163L419 130L347 221L384 237L282 247L128 241L51 214Z',
          hair,
          dark,
          3,
        ) + p('M91 71L184 109L175 134Z M378 73L309 101L317 127Z', shine)
      )
    case '长直':
      return twins(
        p('M224 48Q99 41 96 180L55 500L171 526L180 190L228 157Z', hair, dark, 3) +
          repeat(3, (i) => line('M' + (101 + 14 * i) + ' 148l-36 335', shine, i + 1)),
      )
    case '蓬卷':
      return repeat(11, (i) =>
        at(
          221 - 129 * Math.cos(i * 0.33),
          183 - 105 * Math.sin(i * 0.33),
          coil,
          1.19 + 0.22 * (i % 2),
          i * 35,
        ),
      )
  }
}
export function ornament(item: Costume[1], edge: string) {
  const cross = twins(line('M124 133Q175 165 228 147', gold, 5))
  const leaf = p('M3 3Q-43 -7 -27 -70Q19 -46 3 3Z', gem, gold, 3) + line('M0 0L-24 -61', pale, 2)
  const horns = twins(
    p('M147 151Q47 111 106 8Q90 94 184 110Z', gold, bronze, 2) +
      p('M156 137Q97 99 104 51L128 94L166 120Z', cloth),
  )
  switch (item) {
    case '焰冠':
      return twins(p('M228 152L191 154L137 122L153 164L227 175Z', gold, bronze, 2)) + jewel(228, 157, 27)
    case '龙角':
      return horns + cross + jewel(228, 148, 17)
    case '额镜':
      return (
        line('M98 133Q231 78 349 133', night, 42) +
        twins(
          dot(168, 112, 48, night, gold, 8) +
            dot(168, 112, 34, gem, pale, 2) +
            p('M139 107Q147 75 184 87L158 107Z', paper),
        ) +
        line('M206 116H250', gold, 14)
      )
    case '花枝':
      return at(
        123,
        116,
        at(16, -16, leaf, 1, 15) +
          at(-8, 8, leaf, 1, -41) +
          flower(0, 0, 1.53) +
          flower(32, -41, 0.91) +
          flower(-33, 31, 0.77) +
          tassel(-24, 60, 1.35),
      )
    case '天翎':
      return (
        twins(
          at(121, 146, repeat(4, (i) => feather(0, 0, 1.33 - i * 0.14, -32 - i * 21)) + jewel(0, 0, 39)),
        ) + cross
      )
    case '发带':
      return (
        p('M112 114Q215 144 341 99L336 143Q210 190 111 149Z', cloth, gold, 5) +
        repeat(7, (i) => jewel(129 + i * 29, 137 + 7 * Math.sin(0.6 * i), 11)) +
        p('M107 136Q15 143 18 265L55 238L77 254Q51 173 123 156Z', cloth, gold, 3)
      )
    case '笠':
      return (
        p('M20 157L205 23L257 23L440 157Q223 194 20 157Z', night, gold, 6) +
        repeat(13, (i) =>
          line('M231 35L' + (41 + i * 31) + ' ' + (153 + 13 * Math.sin(i * 0.26)), i % 2 ? pale : edge, 2),
        ) +
        line('M21 158Q215 194 440 157', gold, 9) +
        twins(tassel(66, 169, 1.65)) +
        jewel(228, 103, 42)
      )
    case '狐面':
      return at(
        139,
        117,
        p('M-61 1L-73 -86L-15 -49L14 -51L70 -86L59 4Q63 56 0 76Q-63 58 -61 1', paper, gold, 4) +
          twinsEye() +
          jewel(0, -17, 20),
        1.09,
        -31,
      )
    case '齿轮':
      return (
        at(115, 131, gear(0, 0, 67) + gear(55, -57, 36) + gear(-42, 56, 33) + tassel(-43, 85)) +
        at(344, 186, gear(0, 0, 42))
      )
    case '鹿角':
      return twins(
        line('M154 112Q75 89 79 20M107 81L55 68L37 32M137 98L120 66L133 29', gold, 15) +
          flower(130, 111, 1.1) +
          tassel(96, 121, 1.3),
      )
    case '月冕':
      return (
        cross +
        at(
          229,
          95,
          p('M-76 -50A92 92 0 1 0 76 -50A76 76 0 1 1 -76 -50Z', gold, bronze, 1.5) + jewel(0, 0, 58),
        ) +
        twins(tassel(132, 138, 1.21))
      )
    case '兜帽':
      return (
        p(
          'M114 332C-40 260 59 89 79 36Q125 84 213 17Q345 11 398 189Q426 261 349 316L307 288Q384 173 230 107Q94 164 146 279Z',
          night,
          gold,
          6,
        ) +
        line('M82 260Q50 152 142 87L229 49Q375 84 377 216', cloth, 19) +
        jewel(226, 91, 43)
      )
    case '小礼帽':
      return at(
        166,
        76,
        p('M-121 31Q-95 9 -57 14L-67 -57L56 -64L60 11Q141 22 114 46Q12 74 -121 31Z', night, gold, 5) +
          line('M-60 2H61', cloth, 20) +
          flower(42, 8, 1.29) +
          feather(64, 7, 0.86, 35),
        1,
        -17,
      )
    case '战盔':
      return (
        p(
          'M77 246L73 142Q118 10 228 46Q346 10 387 167L369 274L315 303L304 184L228 154L148 181L144 302Z',
          night,
          gold,
          5,
        ) +
        twins(
          p('M81 239L70 310L122 345L145 221Z', cloth, gold, 4) +
            line('M87 268L124 298M82 285L121 319', pale, 4) +
            p('M220 138Q119 131 57 21Q85 137 222 168Z', gold, bronze, 3),
        ) +
        jewel(228, 102, 71)
      )
    case '星纱':
      return (
        twins(
          p('M171 84Q25 114 47 281T15 423L124 328L129 144Z', paper, gold, 3) +
            repeat(6, (i) => dot(119 - i * 7, 143 + i * 28, 7, gem, pale)),
        ) +
        p('M89 111Q203 -75 370 111Q238 16 89 111', paper, gold, 5) +
        cross +
        jewel(228, 146, 20)
      )
    case '蝶簪':
      return at(
        149,
        101,
        fan(
          2,
          p('M0 0Q-92 -128 -98 -27Q-97 -2 -50 1Q-77 58 1 12', gem, gold, 3) +
            line('M0 0L-74 -40 M0 1L-50 23', pale, 2) +
            dot(-64, -20, 10, edge),
        ) +
          jewel(0, 0, 21) +
          tassel(-47, 25, 1.74),
        1,
        -31,
      )
    case '猫耳':
      return twins(
        p('M88 139Q52 97 63 5Q141 18 188 85L158 73L160 118Z', hair, ink, 3) +
          p('M99 119L77 28L149 85L109 78L125 106Z', cloth, pale, 3) +
          dot(114, 138, 18) +
          tassel(109, 151, 1.09),
      )
    case '珠帘':
      return (
        p('M96 114Q228 36 357 119L340 155Q221 90 114 154Z', cloth, gold, 5) +
        repeat(13, (i) =>
          at(109 + 20 * i, 125 - 34 * Math.sin(i * 0.26), line('M0 0V51') + dot(0, 51, 7, paper, bronze)),
        ) +
        flower(224, 94, 1.05) +
        twins(tassel(105, 152, 1.61))
      )
  }
}
function twinsEye() {
  const half =
    p('M-52 -4L-13 15L-21 25L-41 18Z M-43 -18L-14 -23L-42 -11 M-41 27L-23 33L-43 35Z', '#bb3e32') +
    line('M-41 7L-19 17', ink, 4)
  return half + g('scale(-1 1)', half) + dot(0, 48, 6, ink)
}
export function accents(m: Costume[4], dark: string, edge: string) {
  switch (m) {
    case '覆面':
      return (
        p('M143 222Q185 251 228 226Q269 250 312 222L290 286L228 316L158 278Z', night, gold, 3) +
        twins(line('M155 249L214 278L190 251', edge, 3)) +
        jewel(228, 251, 18)
      )
    case '眼罩':
      return (
        line('M141 159L270 219L300 223', ink, 12) +
        at(270, 207, p('M-32 -8Q-4 -26 28 -13L24 21Q-13 44 -32 -8', night, gold, 3) + jewel(0, 3, 13))
      )
    case '镜片':
      return (
        twins(
          dot(185, 211, 34, '#b8fbff33', bronze, 5) + line('M157 201L173 185M164 211L185 187', paper, 2),
        ) +
        line('M219 206H237', bronze, 4) +
        line('M155 213Q137 278 181 288', gold, 2)
      )
    case '髭须':
      return (
        p(
          'M150 221Q162 248 209 270L228 264L246 271Q282 248 306 224L284 289L260 286L246 323L235 305L220 342L203 298L176 305Z',
          hair,
          dark,
          2,
        ) + twins(p('M227 247Q174 257 180 276L210 265L228 256Z', hair, dark, 1.5))
      )
    case '战纹':
      return twins(p('M158 225L198 242L164 235L194 253L174 248Z', edge, ink, 1))
    case '开朗':
      return twins(repeat(3, (i) => line('M' + (170 + i * 8) + ' 227l-4 7', '#d47872', 3)))
    case '轻愁':
      return at(273, 241, jewel(0, 0, 10))
    default:
      return ''
  }
}
export function atmosphere(el: number, shade: string) {
  const shape = [
    p('M0 0Q-42 -32 -10 -93Q-12 -50 14 -62Q46 -27 0 0', gem, pale, 2) +
      p('M0 -9Q-11 -40 1 -52Q26 -24 0 -9', paper),
    p('M0 0Q15 -44 -26 -76Q-66 -13 0 0', gem, pale, 2) + line('M-17 -54L0 0', paper, 2),
    p('M21 -81L-37 -25L-6 -30L-29 17L34 -48L0 -42Z', paper, shade, 4),
    jewel(0, -24, 48) + dot(15, 10, 5),
    fan(6, p('M0 -8L-4 -20L0 -48L6 -24Z', paper, shade, 2)),
  ][el]
  return repeat(7, (i) =>
    at(
      [42, 73, 49, 459, 453, 418, 474][i],
      [530, 289, 211, 340, 516, 143, 233][i],
      shape,
      [0.6, 0.38, 0.42, 0.57, 0.87, 0.56, 0.4][i],
      15 + i * 39,
    ),
  )
}
