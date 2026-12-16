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
  skin,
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

// 肩线与腰封分别绘制，保证缩放身体时头与手部仍在各自锚点。
export function garment(coat: Costume[2], edge: string) {
  const belt =
    p('M108 489Q229 531 348 480L360 528Q215 581 99 532Z', night, gold, 5) +
    line('M109 519Q232 554 350 508', edge, 9) +
    jewel(204, 521, 43) +
    tassel(175, 517, 0.86)
  const inner = p('M191 277L102 338L129 480L84 628H413L339 472L364 333L269 278L223 338Z', night, ink, 4)
  const collar =
    p('M180 268L238 349L285 270L317 331L201 468L223 388L143 312Z', paper, gold, 4) +
    p('M272 265L286 308L135 493L185 504L319 323Z', cloth, gold, 5)
  const plates = twins(
    repeat(3, (i) =>
      g(
        'translate(' + -i * 5 + ' ' + i * 43 + ')',
        p('M179 317L110 300L16 357L30 405L96 383L165 408Z', night, gold, 4) +
          p('M36 384L94 346L155 373L141 344L100 316Z', cloth) +
          line('M38 393L96 366L157 393', edge, 6) +
          dot(59, 363, 6) +
          dot(119, 342, 6),
      ),
    ),
  )
  const flared = twins(
    p('M154 293Q28 329 43 432L12 602L117 568L169 387Z', cloth, gold, 5) +
      line('M147 320Q67 349 72 431L36 586', pale, 3) +
      line('M91 352Q14 499 87 581', edge, 9),
  )
  const stole =
    p('M172 271Q192 370 304 275L339 327Q318 425 150 373L96 313Z', cloth, gold, 4) +
    line('M130 319Q225 391 320 311', edge, 10) +
    jewel(198, 365, 28)
  const silk = twins(
    p('M211 317L170 273Q124 305 93 324L137 415L114 530L63 621L137 632L198 476Z', cloth, gold, 3) +
      p('M106 331L158 312L128 344L155 435Z', edge),
  )
  const mantle = p(
    'M170 294Q95 274 40 379L2 552L135 491L175 354L337 397L480 625L514 537L419 332L279 282L233 369Z',
    cloth,
    gold,
    4,
  )
  const wing = twins(
    repeat(5, (i) => feather(144 - i * 10, 344 + i * 20, 1.34 - i * 0.1, -48 - i * 13)) +
      flower(145, 347, 0.81),
  )
  const plate =
    p('M117 345L215 382L343 344L350 422L308 539L213 571L147 503Z', night, gold, 6) +
    repeat(3, (i) =>
      at(225, 402 + 42 * i, p('M-91 -35L0 -3L91 -35L71 0L0 31L-80 6Z', cloth, gold, 3), 1 - i * 0.08),
    ) +
    jewel(225, 416, 48)
  const stud = twins(repeat(6, (i) => dot(112 + i * 15, 362 + i * 9, 5, i % 2 ? gold : paper, bronze)))
  const lapel = twins(
    p('M169 239L224 341L181 432L107 282Z', night, gold, 4) + p('M156 276L198 352L181 393L127 301Z', gem),
  )
  const sleeveArm =
    p('M149 322Q49 302 63 420L22 519L62 604L114 565L163 449L187 380Z', night, gold, 4) +
    repeat(4, (i) =>
      g(
        'translate(' + -6 * i + ' ' + 41 * i + ')',
        p('M75 384L164 418L147 451L57 429Z', cloth, gold, 3) + line('M78 402L151 434', pale, 2),
      ),
    )
  switch (coat) {
    case '剑客':
      return (
        mantle +
        inner +
        silk +
        collar +
        belt +
        sleeveArm +
        stole +
        line('M205 366Q320 433 327 355', pale, 3) +
        flower(145, 342, 0.87)
      )
    case '岩甲':
      return (
        inner +
        lapel +
        plate +
        plates +
        twins(
          p('M167 321L132 241L127 287L79 260L101 311L28 296L60 344L135 358Z', gold, bronze, 2) +
            p('M144 323L119 308L100 293L111 325L71 313L107 341Z', gem),
        ) +
        belt
      )
    case '祭司':
      return (
        inner +
        flared +
        collar +
        p('M147 292L211 392L161 593L93 616L123 425L94 329Z', paper, gold, 6) +
        p('M269 286L296 324L207 422L266 592L337 590L272 433L341 315Z', paper, gold, 4) +
        stud +
        repeat(4, (i) => jewel(224, 405 + i * 43, 26 - i * 3)) +
        twins(tassel(110, 349, 1.42))
      )
    case '医者':
      return (
        inner +
        flared +
        twins(
          p('M174 285L214 354L189 527L166 600L53 600L104 423L76 364Z', paper, gold, 3) +
            line('M91 346Q158 468 80 590', edge, 10) +
            flower(119, 408, 0.69),
        ) +
        collar +
        belt +
        stole +
        flower(151, 340, 1.23)
      )
    case '机巧':
      return (
        inner +
        silk +
        lapel +
        p('M128 341L270 529L312 485L160 322Z', bronze, gold, 4) +
        belt +
        twins(
          p('M47 334L112 273L160 287L174 338L123 427L22 441Z', night, gold, 6) +
            gear(108, 354, 65) +
            line('M57 407L78 485L166 513', gold, 10),
        ) +
        gear(218, 417, 56)
      )
    case '夜行':
      return (
        inner +
        silk +
        sleeveArm +
        p('M130 303L203 446L339 324L284 421L368 598L247 600L173 433L67 329Z', cloth, gold, 4) +
        belt +
        lapel +
        stole +
        twins(repeat(3, (i) => jewel(120 + 26 * i, 347 + 13 * i, 15)))
      )
    case '游侠':
      return (
        mantle +
        inner +
        silk +
        collar +
        sleeveArm +
        p('M110 308Q205 405 337 501L347 464L152 286Z', bronze, gold, 4) +
        repeat(4, (i) => jewel(150 + i * 42, 331 + i * 34, 13)) +
        belt +
        feather(144, 338, 1.08, -59)
      )
    case '将袍':
      return (
        mantle +
        inner +
        collar +
        plate +
        plates +
        stole +
        twins(
          at(
            110,
            329,
            fan(8, p('M0 -4L-12 -33L0 -54L12 -33Z', gold)) + dot(0, 0, 28, gem, pale, 3) + jewel(0, 0, 21),
            0.86,
          ),
        )
      )
    case '星袍':
      return (
        inner +
        flared +
        silk +
        lapel +
        twins(
          p('M141 319L163 425L72 590L137 586L231 451L178 334Z', night, gold, 5) +
            repeat(5, (i) => jewel(174 - i * 13, 428 + i * 31, i % 2 ? 6 : 12)),
        ) +
        stud +
        at(
          226,
          416,
          fan(8, p('M0 -3L-11 -32L0 -73L11 -32Z', gem, gold, 2)) +
            dot(0, 0, 35, night, gold, 4) +
            jewel(0, 0, 31),
        )
      )
    case '羽衣':
      return (
        mantle +
        inner +
        collar +
        silk +
        belt +
        wing +
        stud +
        stole +
        twins(repeat(3, (i) => feather(121 + i * 15, 387, 0.91 + i * 0.18, 193 + i * 7)))
      )
    case '隐士':
      return (
        inner +
        twins(
          p('M175 286L64 355L3 586L177 591L214 400Z', night, cloth, 8) +
            repeat(5, (i) =>
              line(
                'M' + (77 + i * 17) + ' 357Q' + (50 + i * 20) + ' 461 ' + (35 + i * 18) + ' 562',
                i % 2 ? pale : edge,
                2,
              ),
            ),
        ) +
        collar +
        belt +
        repeat(11, (i) => dot(124 + 19 * i, 335 + Math.sin((i * Math.PI) / 10) * 80, 13, gem, gold, 3)) +
        tassel(220, 420, 1.2)
      )
    case '拳师':
      return (
        inner +
        silk +
        twins(p('M139 293Q50 309 61 400L35 525L113 548L163 403Z', skin, bronze, 3)) +
        sleeveArm +
        collar +
        stole +
        belt +
        twins(gear(132, 352, 38))
      )
  }
}

const page =
  p('M0 0L-86 -19L-83 -132Q-43 -134 0 -102Q52 -134 86 -122L81 -20Z', paper, gold, 5) +
  repeat(6, (i) => line('M-68 ' + (-106 + 12 * i) + 'l50 15 M18 ' + (-92 + 12 * i) + 'l51 -13', ink, 2))
const wingFeather = repeat(6, (i) => feather(0, 0, 1.1 - i * 0.12, 47 + i * 15))
const wand =
  p('M-8 138V-220H8V138L0 152Z', night, gold, 4) +
  repeat(5, (i) => line('M-9 ' + (-97 + i * 14) + 'l18 11', pale, 5)) +
  tassel(10, -140, 0.78)
const grip =
  p('M-16 19Q-39 7 -30 -21L-8 -34L8 -29L-2 -15Q29 -21 18 1L10 24L-10 30Z', skin, bronze, 2) +
  line('M-9 -14L14 -10M-4 -3L16 0M-4 8L12 12', bronze, 1.6) +
  p('M-28 13L12 25L24 58L-31 48Z', night, gold, 4)
const hand =
  p(
    'M-28 12Q-73 -9 -57 -30L-32 -9L-13 -17L-39 -41Q-39 -54 -23 -46L0 -21L30 -30L55 -51Q69 -45 55 -27L34 -4L12 20L-2 42L-34 24Z',
    skin,
    bronze,
    2.5,
  ) +
  line('M12 -11L35 -19L51 -36', bronze, 1.6) +
  p('M-40 8L9 31L8 63L-49 44Z', cloth, gold, 4)
const hoop =
  dot(0, 0, 69, 'none', gold, 10) +
  dot(0, 0, 52, 'none', pale, 2) +
  fan(4, p('M0 -48Q99 -59 108 -125Q103 -33 0 -48Z', gem, gold, 4) + jewel(0, -61, 14))
export function artifact(prop: Costume[3], x: number, y: number, angle: number, edge: string) {
  let art = '',
    a = angle
  // 较大的道具随手腕外移，为图鉴小头像留出眼睛和表情。
  if (['符箓', '莲灯', '卷册', '羽扇', '团扇', '星仪'].includes(prop)) {
    x = Math.max(x, 364)
    y = Math.max(y, 435)
    a = Math.max(a, 1)
  }
  if (prop === '双轮' && angle < 12) {
    a = 5
    y = Math.max(442, y)
  }
  if (prop === '团扇') a = 8
  switch (prop) {
    case '断霞':
      art =
        p('M-9 98L-19 -30L-16 -295L3 -376L22 -307L19 -30L8 98Z', paper, gold, 4) +
        p('M-9 -36L4 -367L15 -84L0 -56Z', gem) +
        p('M0 -74L24 -45L69 -70L46 -25L5 -15L-42 -24L-64 -67L-21 -45Z', gold, bronze, 2) +
        jewel(0, -38, 28) +
        tassel(-32, -34, 1.5) +
        grip
      a = x > 350 ? 11 : 21
      break
    case '角盾':
      art =
        p('M-115 -91L-38 -106L0 -154L39 -106L111 -91L86 43L0 126L-95 48Z', night, gold, 9) +
        p('M0 -128L86 -68L59 35L0 99L-69 18L-95 -67Z', cloth, gold, 5) +
        p('M0 -102L67 -36L0 72L-64 -38Z', night, pale, 4) +
        jewel(0, -25, 73) +
        repeat(5, (i) => dot(-54 + 27 * i, 50 - Math.abs(i - 2) * 19, 5))
      break
    case '壁垒':
      art =
        dot(0, 0, 122, night, gold, 8) +
        dot(0, 0, 99, gem, pale, 3) +
        fan(12, at(0, -108, dot(0, 0, 6)) + p('M-24 -62L0 -96L24 -62L0 -47Z', gold, bronze, 2)) +
        gear(0, 0, 58)
      break
    case '符箓':
      art =
        hand +
        repeat(3, (i) =>
          at(
            (i - 1) * 50,
            -103 - (i % 2) * 51,
            p('M-25 -65H25V65H-25Z', paper, gold, 3) +
              line('M-17 -53H17 M-7 -46L14 -41L-10 -31L14 -16L-14 -4L0 22L16 0L-11 -14M0 -50V26', cloth, 5) +
              flower(0, 43, 0.4),
            0.93,
            (i - 1) * 27,
          ),
        )
      break
    case '莲灯':
      art =
        hand +
        at(
          0,
          -69,
          dot(0, -12, 81, 'url(#mist)') +
            p('M-38 -16Q-11 -55 -9 -113Q39 -69 29 -4Z', gem, gold, 3) +
            dot(0, -34, 19, paper) +
            repeat(5, (i) =>
              g(
                'rotate(' + (i * 35 - 70) + ' 0 47)',
                p('M0 48Q-39 15 0 -34Q38 13 0 48', i % 2 ? paper : cloth, gold, 4),
              ),
            ) +
            jewel(0, 36, 17),
        )
      break
    case '星仪':
      art =
        hand +
        at(
          0,
          -130,
          dot(0, 0, 100, 'url(#mist)') +
            dot(0, 0, 68, 'none', gold, 5) +
            fan(8, jewel(0, -67, 18)) +
            g('rotate(-35) scale(1 .32)', dot(0, 0, 99, 'none', paper, 7)) +
            dot(0, 0, 38, gem, gold, 4) +
            fan(4, p('M-10 -8L0 -56L10 -8L0 4Z', paper)) +
            dot(56, 33, 10),
        )
      break
    case '双轮':
      art = at(0, -93, hoop, 0.92) + grip + at(-223, -42, hoop, 0.72, 35)
      break
    case '羽弓':
      art =
        p(
          'M-32 -300Q-7 -227 54 -175Q71 -122 8 -23Q-26 43 45 145L7 154Q-71 32 -21 -61Q35 -164 -32 -300Z',
          gem,
          gold,
          6,
        ) +
        line('M-32 -300L-99 -39L24 149', paper, 2) +
        at(22, -125, wingFeather, 0.71, -20) +
        jewel(20, -144, 28) +
        grip
      break
    case '卷册':
      art =
        hand +
        at(
          1,
          -32,
          page +
            p('M-89 -91L0 -52L91 -91V0L0 37L-89 -1Z', night, gold, 5) +
            line('M0 -53V35', gold, 6) +
            jewel(46, -22, 32) +
            flower(-45, -26, 0.64),
          1.04,
          -10,
        )
      break
    case '灵铃':
      art =
        grip +
        line('M0 -15Q-44 -137 10 -205Q77 -151 12 -123L-17 -111', gold, 12) +
        repeat(3, (i) =>
          at(
            48 * (i - 1),
            -139 + 17 * i,
            line('M0 0V54') +
              p('M-30 84L-19 51Q-3 29 18 47L30 84Z', gold, bronze, 3) +
              dot(0, 91, 9, gem) +
              tassel(0, 90, 0.7),
            0.9,
            24 - i * 15,
          ),
        ) +
        flower(2, -198, 0.93)
      break
    case '羽扇':
      art =
        repeat(9, (i) => feather(0, -20, 1.75 - Math.abs(i - 4) * 0.15, (i - 4) * 14)) +
        at(0, -29, flower(0, 0, 0.91)) +
        grip
      a = -5
      break
    case '拳铠':
      art = at(
        -41,
        -40,
        p('M-76 -68L-27 -106L68 -91L92 -36L67 64L19 100L-64 61Z', night, gold, 7) +
          repeat(4, (i) =>
            at(-54 + 37 * i, -76, p('M-16 31L-20 -11L0 -24L18 -9L14 30Z', cloth, gold, 4) + jewel(0, 1, 12)),
          ) +
          gear(-3, 8, 57),
        0.95,
        -18,
      )
      break
    case '长锋':
      art =
        wand +
        at(
          0,
          -226,
          p('M0 29L-46 -37L-21 -29L0 -158L24 -25L55 -58L28 4Z', paper, gold, 4) +
            p('M0 -122L15 -19L0 2L-12 -30Z', gem) +
            jewel(0, 7, 29),
        ) +
        grip
      break
    case '灵杖':
      art =
        wand +
        at(
          0,
          -235,
          dot(0, 0, 76, 'url(#mist)') +
            dot(0, 0, 61, 'none', gold, 6) +
            fan(4, jewel(0, -55, 28)) +
            flower(0, 0, 1.36),
        ) +
        grip
      break
    case '团扇':
      art =
        line('M0 -82V61', gold, 10) +
        dot(0, -130, 87, paper, gold, 6) +
        at(0, -132, fan(7, p('M0 0Q49 -19 10 -76Q16 -30 0 0Z', cloth)) + flower(0, 0, 1.15)) +
        grip +
        tassel(0, 51)
      break
    case '绘伞':
      art =
        wand +
        at(
          0,
          -187,
          p('M-101 71L-42 -97L0 -163L43 -98L83 78Z', cloth, gold, 6) +
            repeat(5, (i) => line('M0 -144L' + (-89 + i * 41) + ' 67', pale, 3)) +
            flower(-7, 15, 0.85),
        ) +
        grip
      break
    case '冰晶':
      art =
        hand +
        at(
          0,
          -134,
          dot(0, 0, 80, 'url(#mist)') +
            fan(6, p('M0 -97L19 -53L0 4L-18 -54Z', gem, paper, 3) + line('M0 -91V-18', pale, 2)) +
            jewel(0, 0, 35),
        )
      break
    case '灵鸟':
      art =
        hand +
        at(
          0,
          -74,
          wingFeather +
            p(
              'M-31 -3L-87 -38L-53 -46Q-34 -100 2 -40Q36 -25 61 -26L96 52Q43 39 11 21Q-11 18 -31 -3Z',
              paper,
              gold,
              3,
            ) +
            dot(-33, -43, 6, ink) +
            at(-3, -13, wingFeather, 0.72, -63) +
            tassel(34, 12, 0.72),
          0.92,
          -6,
        )
      break
  }
  const sleeve =
    p(
      'M316 339Q405 354 424 489L386 563L307 514L' +
        (x - 26) +
        ' ' +
        (y + 30) +
        'L' +
        (x + 19) +
        ' ' +
        (y + 14) +
        'L383 441L321 415Z',
      cloth,
      gold,
      5,
    ) + line('M340 374Q426 429 396 526', edge, 5)
  return sleeve + at(x, y, art, 1, a)
}
