export const light = ['Day', 'Sunset', 'Night'] as const
export type Light = typeof light[number]
type Brush = CanvasRenderingContext2D
const tau = Math.PI * 2

function gradient(ctx: Brush, y: number, bottom: number, from: string, to: string) {
  const g = ctx.createLinearGradient(0, y, 0, bottom)
  g.addColorStop(0, from)
  g.addColorStop(1, to)
  return g
}

function cactus(ctx: Brush, x: number, y: number, size: number, ink: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.strokeStyle = ink
  ctx.lineCap = 'round'
  for (const [path, w] of [
    ['M0 0Q-4 -82 0 -208', 25],
    ['M-3 -64Q-44 -64 -45 -94L-46 -125M0 -115Q40 -113 40 -142V-166', 17],
  ] as const) {
    ctx.lineWidth = w
    ctx.stroke(new Path2D(path))
  }
  ctx.strokeStyle = '#ffd07f88'
  ctx.lineWidth = 3
  ctx.stroke(new Path2D('M6 -20L7 -202M-40 -125V-93Q-40 -76 -22 -75M45 -164V-142Q45 -119 23 -114'))
  ctx.restore()
}

/** The distant scenery stays on one canvas while the player advances the rig. */
export function range(time: Light, river: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 800
  const ctx = canvas.getContext('2d')!
  const night = time === 'Night', day = time === 'Day'
  const ink = night ? '#131f3c' : day ? '#225050' : '#472d45'
  const horizon = night ? '#937d9a' : day ? '#fff4c6' : '#ffdc81'
  let seed = 1629
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const path = (d: string, color: string) => {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
  }
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  const sky = gradient(ctx, 0, 485, night ? '#121638' : day ? '#168ab0' : '#864474', horizon)
  sky.addColorStop(.46, night ? '#354078' : day ? '#6dd6d4' : '#ff8060')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1200, 800)
  if (night) {
    for (let i = 0; i < 210; i++) dot(random() * 1200, random() * 395, random() * 2, '#fffaddbd')
  }
  const sunX = day ? 959 : 278, sunY = night ? 132 : day ? 130 : 211
  const glow = ctx.createRadialGradient(sunX, sunY, 60, sunX, sunY, 290)
  glow.addColorStop(0, '#fff09566')
  glow.addColorStop(1, '#fff2ab00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1200, 500)
  dot(sunX, sunY, night ? 56 : day ? 82 : 121, night ? '#eae9ff' : '#fff5b1')
  if (!night) {
    for (const [x, y, s] of [[36, 98, 1], [126, 130, .6], [815, 178, 1.15], [425, 55, .48], [665, 245, .8]] as const) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(s, s)
      path('M-88 5L6 1Q8 -9 35 -10Q47 -19 65 -13Q78 -36 113 -25Q128 -22 130 -10Q161 -17 176 -5L296 1L204 5L133 3Z M139 11L239 10L207 15Z', '#fff4bfaa')
      ctx.restore()
    }
  }
  // Eroded buttes, from the faintest ridge to the shadowed faces.
  path('M0 381L144 315L174 329L267 307L343 346L434 305L510 327L630 276L652 277L686 309L729 318L815 287L912 315L1049 266L1200 304V560H0Z',
    night ? '#665387' : day ? '#ca9b87' : '#e48463')
  const face = night ? '#50466f' : day ? '#df8759' : '#c85b41'
  const shade = night ? '#353260' : day ? '#ad5b4b' : '#913d49'
  for (const [x, y, s] of [[-88, 160, 1.14], [335, 281, .57], [565, 341, .46], [1225, 196, -.98], [860, 338, -.44]] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, Math.abs(s))
    path('M0 0H82L91 8L136 7L140 17L164 20L166 80L179 113L187 143L220 153L223 177L345 244L411 276V370H0Z', face)
    path('M0 0H81L92 11L110 10L122 108L151 159L114 157L144 197L169 199L206 225L161 211L212 240L304 266L401 300V366H0Z', shade)
    path('M112 12L140 12L143 83L138 49L129 41L124 90Z M151 23L164 21L165 68Z M146 134L185 147L167 146L174 171Z M195 172L238 186L289 218L207 183Z', night ? '#776a8e' : '#ffb268')
    path('M0 96L141 122L154 135L117 130L134 145L46 143Z M0 193L99 190L172 226L72 208Z', '#35193724')
    ctx.restore()
  }
  path('M0 364Q88 387 188 376L324 434L558 409L748 452L908 399L1119 392L1200 324V560H0Z',
    night ? '#292950' : day ? '#8f5952' : '#74394b')
  // A hanging canyon. The first curtain breaks on a shelf, then the
  // water fans out into a second fall above the bunkhouse.
  const rim = night ? '#8d81aa' : '#ffd07c'
  const white = night ? '#bddef3' : '#fffade'
  const pool = night ? '#33588d' : '#168897'
  const spray = night ? '#77b9d5' : '#8de5da'
  path('M907 411L959 367L970 273L1023 248L1038 223L1040 110L1070 102L1079 82L1131 77L1166 92L1200 90V426Z', face)
  path('M945 395L999 348L995 292L1051 254L1060 195L1064 121L1096 96L1142 81L1200 97V405Z', shade)
  path('M1040 111L1062 99L1058 165L1052 138L1047 174Z M984 268L1043 243L1027 267L1006 266L988 302Z M1181 112L1200 105V127L1194 123L1184 199Z', rim)
  path('M1100 94L1174 93L1160 122L1172 229L1154 238L1178 285L1169 335L1194 363L1200 376V404H981Z', ink)
  const cascade = (x: number, y: number, w: number, h: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w / 100, h / 150)
    ctx.fillStyle = gradient(ctx, 0, 150, white, pool)
    ctx.fill(new Path2D('M0 0Q31 -5 100 0C84 42 91 102 101 150H-38Q-8 108 -10 52Q-10 12 0 0Z'))
    path('M0 0Q35 -5 100 0L93 16L92 5L84 11L86 2L56 5Q37 12 36 62Q33 18 45 4L20 5Q9 14 8 58Q6 23 14 4Q-4 11 -6 60L-10 104Q-16 17 0 0Z', white)
    path('M30 6Q21 35 19 93L15 69Q8 125 -9 150H55L39 128L31 85L23 123Z M76 4Q60 71 84 150H68L59 106L55 117Q49 14 76 4Z', spray)
    path('M3 20Q4 101 -28 148H-11Q2 113 3 20Z M32 43Q22 103 13 134L23 127Z M51 18Q41 51 51 113Z M83 30Q71 73 93 142L89 116Z', white)
    path('M-57 149L-11 141L91 144L121 154L88 159L17 156L-28 159Z', pool)
    for (let i = 0; i < 39; i++) {
      const u = random()
      dot(-40 + u * 143, 145 - random() * 13, 4 + random() * 11, (i % 3 ? white : spray) + 'ad')
      dot(-45 + random() * 152, 110 + 31 * random(), random() * 2.4, white)
    }
    path('M-55 149Q14 141 115 149L45 151L60 154L-31 153Z', white)
    ctx.restore()
  }
  cascade(1089, 92, 85, 154)
  path('M1000 263L1032 245L1179 245L1165 278L1097 279Z', face)
  path('M1009 258L1043 244H1177L1139 260L1098 266Z', spray)
  cascade(1027, 255, 111, 140)
  path('M883 405Q1018 390 1200 398V423H964L895 416L1012 412Z', pool)
  path('M916 405L1148 400L1091 406L1198 410L1055 412L1084 409Z', spray)
  path('M0 425L116 444L199 437L440 477L873 435L1087 471L1200 443V551H0Z', ink)
  ctx.fillStyle = gradient(ctx, 473, 815, night ? '#756283' : day ? '#f0ba70' : '#ef9960', night ? '#362d52' : day ? '#ce7446' : '#b75443')
  ctx.fillRect(0, 484, 1200, 316)
  for (let i = 0; i < 105; i++) {
    const x = random() * 1200, y = 477 + random() * 284
    ctx.fillStyle = i % 2 ? '#32193726' : '#ffebaa3d'
    ctx.fillRect(x, y, 16 + random() * 156, 1 + random() * 4)
  }
  // Bunkhouse, wind pump and split rail fence.
  path('M864 420H1040V490H864Z', night ? '#623951' : '#c46341')
  path('M906 390L946 420V490H866V420Z', night ? '#744862' : '#f6b169')
  path('M842 429L901 382L1002 382L1057 424H942L901 396L855 432Z M885 449H921V490H885Z', ink)
  ctx.fillStyle = night ? '#ffdd7b' : ink
  for (const x of [955, 993]) ctx.fillRect(x, 443, 19, 18)
  ctx.save()
  ctx.translate(1119, 378)
  ctx.scale(.78, .78)
  ctx.strokeStyle = ink
  ctx.lineWidth = 5
  ctx.stroke(new Path2D('M-22 153L0 0L23 153M-16 122L12 76H-12L16 122Z'))
  for (let i = 0; i < 12; i++) {
    ctx.rotate(tau / 12)
    path('M0 0L-7 -47L7 -51L4 -23Z', ink)
  }
  ctx.restore()
  ctx.fillStyle = ink
  for (let i = 0; i < 15; i++) ctx.fillRect(12 + i * 88, 460, 8, 63)
  for (const y of [470, 497]) ctx.fillRect(0, y, 1200, 7)
  cactus(ctx, 69, 549, 1.43, ink)
  cactus(ctx, 139, 523, .53, ink)
  cactus(ctx, 1180, 540, .76, ink)
  for (let i = 0; i < 470; i++) {
    ctx.fillStyle = i % 4 ? '#501e3838' : '#fff4b052'
    ctx.fillRect(random() * 1200, 516 + random() * 286, random() * 8, random() * 4)
  }
  if (river) {
    ctx.fillStyle = gradient(ctx, 530, 800, night ? '#503865' : '#86c9ba', night ? '#162654' : '#186376')
    ctx.fillRect(0, 535, 1200, 270)
    for (let i = 0; i < 145; i++) {
      ctx.fillStyle = i % 2 ? '#101a4144' : '#fff7c589'
      ctx.fillRect(random() * 1200, 535 + random() * 265, random() * 108 + 6, 1 + random() * 4)
    }
  }
  for (const [x, y, s] of [[0, 801, 1.1], [1213, 818, 1.5], [88, 810, .6], [1114, 816, .7]] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    for (let i = 0; i < 18; i++) {
      ctx.rotate(.2)
      path(`M0 0Q-10 39 -5 ${47 + random() * 89}L13 0Z`, ink)
    }
    ctx.restore()
  }
  return canvas
}

export function paint(
  ctx: Brush, landscape: HTMLCanvasElement, sheet: HTMLImageElement, cell: number, motion: boolean,
  index: number, time: Light,
) {
  ctx.save()
  ctx.drawImage(landscape, 0, 0)
  const w = motion ? 480 : 900, h = w * 2 / 3, cols = motion ? 6 : 3
  const draw = () => ctx.drawImage(sheet, cell % cols * w, Math.floor(cell / cols) * h, w, h, 0, 0, 1200, 800)
  const ground = [585, 682, 729, 711, 658, 674, 758, 0, 0, 0, 0, 0, 538, 0, 0][index]
  if (ground) {
    ctx.save()
    ctx.translate(576, ground)
    ctx.scale(index === 6 ? .32 : 1, .075)
    const shadow = ctx.createRadialGradient(0, 0, 40, 0, 0, 510)
    shadow.addColorStop(0, '#29162bb0')
    shadow.addColorStop(1, '#29162b00')
    ctx.fillStyle = shadow
    ctx.fillRect(-510, -510, 1020, 1020)
    ctx.restore()
  }
  if (index === 0) {
    ctx.save()
    ctx.translate(0, 1170)
    ctx.scale(1, -1)
    ctx.globalAlpha = .34
    draw()
    ctx.restore()
  }
  draw()
  if (time === 'Night') {
    ctx.fillStyle = '#151d554f'
    ctx.fillRect(0, 0, 1200, 800)
  }
  ctx.restore()
}
