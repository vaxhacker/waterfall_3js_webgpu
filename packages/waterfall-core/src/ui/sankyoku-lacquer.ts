// Original lacquer engraving for the two playing surfaces. Only the backing
// plates are painted here, once per resize. No raster assets or remote fonts.
type Pen = CanvasRenderingContext2D
type Pigment = string | CanvasGradient
const tau = 2 * Math.PI

export function fitCanvas(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect()
  const scale = Math.min(3, Math.max(2, window.devicePixelRatio))
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const pen = canvas.getContext('2d')
  pen?.scale(scale, scale)
  return pen
}

function dust(seed: number) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

function gild(pen: Pen, x: number, y: number, w: number, h: number, ...colors: string[]) {
  const brush = pen.createLinearGradient(x, y, x + w, y + h)
  for (const [i, color] of colors.entries()) brush.addColorStop(i / (colors.length - 1), color)
  return brush
}

function shell(pen: Pen, width: number) {
  return gild(pen, -width, -width, width * 1.7, width * 2, '#c39370', '#95c0bc', '#f8ecd3', '#b5dfd8', '#fff9f0', '#d9abcd')
}

function path(pen: Pen, d: string, fill: Pigment | null, stroke?: Pigment, size = 1) {
  const line = new Path2D(d)
  if (fill) {
    pen.fillStyle = fill
    pen.fill(line)
  }
  if (stroke) {
    pen.strokeStyle = stroke
    pen.lineWidth = size
    pen.stroke(line)
  }
}

function circle(pen: Pen, x: number, y: number, r: number, color: Pigment) {
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(x, y, r, 0, tau)
  pen.fill()
}

// A bird inlaid in shell with black lacquer flight feathers, fine gold
// divisions and a single patch of cinnabar on the crown.
function crane(pen: Pen, x: number, y: number, scale: number, tilt: number) {
  pen.save()
  pen.translate(x, y)
  pen.scale(scale, scale)
  pen.rotate(tilt)
  pen.lineJoin = pen.lineCap = 'round'
  const nacre = shell(pen, 40), ink = '#160f10', gold = '#eecd88'
  path(pen, 'M11 3Q31 3 62 11M13 5Q27 6 54 14', null, gold, 0.95)
  path(pen, 'M59 10l8 1m-14 3 7 1', null, gold, 0.56)
  path(pen, 'M-10 0Q-4-16 8-21Q21-27 36-25Q25-21 23-17Q19-6 9 1Z', nacre, gold, 0.8)
  for (let i = 0; i < 6; i++) {
    const px = 44 - i * 3, py = -27 + i * 3
    path(pen, `M7 -9Q14 ${py - 3} ${px} ${py}Q${px - 7} ${py} 12 -6Z`, ink, gold, 0.6)
  }
  path(pen, 'M-17 -1Q-9-6 2-5Q13-5 26 3L18 3L23 6Q-1 8-17 1Z', nacre, gold, 0.7)
  path(pen, 'M-10-1C-30-3-36-14-48-10Q-53-9-52-6Q-49-4-44-6Q-32 2-10 3Z', ink, gold, 0.72)
  path(pen, 'M-13-2Q-27-4-38-9Q-28-1-12 1Z', nacre)
  path(pen, 'M-53-8L-71-5L-52-6Z', gold)
  path(pen, 'M-52-8Q-49-13-43-10L-45-8Z', '#f34b3b')
  circle(pen, -49.6, -7.3, 0.7, '#fcf5d4')
  path(pen, 'M-11-1Q-22-19-17-36Q-15-50-4-57Q-7-44 4-36Q16-25 6-6Q-1 2-11-1Z', nacre, ink, 0.7)
  for (let i = 0; i < 8; i++) {
    const ex = -17 + i * 5.9, ey = -54 + i * i * 0.68
    path(pen, `M-9 -13Q${i - 16} ${ey + 12} ${ex} ${ey}Q${ex - 5} ${ey + 12} -2 -11Z`, ink, gold, 0.7)
  }
  path(pen, 'M-12-3Q-18-13-14-29Q-11-34-8-28Q-5-33-2-27Q3-30 4-20Q9-23 8-15Q8-6 3-2Q-3 1-12-3Z', nacre, gold, 0.4)
  for (let i = 0; i < 7; i++) {
    path(pen, `M-9 -4Q-10 -14 ${i * 3 - 13} ${-28 + i * i * 0.4}`, null, '#99704e', 0.51)
  }
  pen.restore()
}

function flower(pen: Pen, x: number, y: number, size: number, pearl: boolean) {
  pen.save()
  pen.translate(x, y)
  pen.rotate(x)
  pen.scale(size, size)
  const ivory = shell(pen, 1)
  const amber = gild(pen, -1, -1, 1.4, 2, '#ebc66c', '#a26132', '#f9cf83', '#a36223')
  for (let i = 0; i < 5; i++) {
    path(pen, 'M0 0C-1-.75-.21-1.33 0-.97C.27-1.27 .96-.69 0 0Z', pearl ? ivory : amber, '#33201c', 0.054)
    path(pen, 'M0-.2L-.052-.64', null, '#a4793b', 0.04)
    pen.rotate(tau / 5)
  }
  circle(pen, 0, 0, 0.24, '#6b231b')
  for (let i = 0; i < 9; i++) {
    circle(pen, 0, 0.28, 0.065, '#fff3b3')
    pen.rotate(tau / 9)
  }
  pen.restore()
}

// Gold-powder spray and the ragged reflection at the edge of the moon.
function moon(pen: Pen, x: number, y: number, r: number) {
  const rand = dust(338)
  const disc = gild(pen, x - r, y - r, 1.7 * r, 1.6 * r, '#815126', '#d19448', '#ffe398', '#f2bf66', '#a97832')
  circle(pen, x, y, r + 1.2, '#bb814e')
  circle(pen, x, y, r + 0.7, '#331913')
  circle(pen, x, y, r, disc)
  for (let i = 0; i < 1100; i++) {
    const a = rand() * tau, f = (rand() ** 0.53) * r
    pen.fillStyle = rand() < 0.5 ? '#6836114f' : '#fff2c083'
    pen.fillRect(x + Math.cos(a) * f, y + Math.sin(a) * f, rand() + 0.2, rand() + 0.12)
  }
}

function plum(pen: Pen, x: number, y: number, scale: number) {
  pen.save()
  pen.translate(x, y)
  pen.scale(scale, scale)
  const bronze = gild(pen, 0, 0, 112, 25, '#744422', '#e0ac55', '#b6844d', '#ffe6a3', '#87552c')
  path(pen, 'M-3 51Q21 30 50 32Q67 33 73 26Q83 18 118 23Q90 21 75 32Q59 39 44 38Q22 36 -4 63Z', bronze, '#e0af6d', 0.7)
  path(pen, 'M-2 59Q22 33 44 36Q64 36 80 26M10 50Q30 30 59 34', null, '#422215', 0.82)
  path(pen, 'M35 36Q47 17 82 9L93-4M48 22Q59 18 54-5M63 16Q87 12 112 2M83 28Q101 21 119 40L140 41M91 24Q108 15 135 14M18 43Q3 34 21 15L45 9', null, bronze, 1.65)
  path(pen, 'M8 44L12 17L2 10M36 25L32 6M96 22Q145 20 163 1M116 37Q139 32 147 28M47 30L22 21', null, bronze, 0.95)
  for (const [px, py, size] of [[14, 26, 10], [29, 13, 6], [45, 25, 12], [56, 11, 8], [68, 13, 4],
    [81, 6, 6], [82, 23, 9], [103, 28, 6], [121, 15, 6], [132, 39, 5], [149, 11, 4], [25, 43, 6]] as const) {
    flower(pen, px, py, size, px % 3 !== 0)
  }
  for (const [px, py] of [[12, 15], [36, 8], [116, 39], [116, 8], [71, 19], [102, 12], [144, 27], [155, 6], [4, 10]] as const) {
    circle(pen, px, py, 2, '#d6a25c')
    circle(pen, px - 0.42, py - 0.52, 1.3, '#982b21')
  }
  pen.restore()
}

export function lacquerScene(canvas: HTMLCanvasElement) {
  const pen = fitCanvas(canvas)
  if (!pen) return
  const w = canvas.clientWidth, h = canvas.clientHeight
  const rand = dust(518)
  pen.fillStyle = gild(pen, 0, 0, w * 0.35, h, '#1d0c11', '#371b18', '#190f14', '#110f16', '#17171c')
  pen.fillRect(0, 0, w, h)
  const haze = pen.createRadialGradient(w * 0.72, h * 0.22, 0, w * 0.72, h * 0.22, h * 0.69)
  haze.addColorStop(0, '#ef9c3580')
  haze.addColorStop(1, '#de773700')
  pen.fillStyle = haze
  pen.fillRect(0, 0, w, h)
  for (let i = 0; i < 2100; i++) {
    const x = w * rand(), y = h * (0.05 + 0.39 * rand() ** 0.48)
    pen.fillStyle = rand() > 0.65 ? '#ffdc8c95' : '#f4b35359'
    pen.fillRect(x, y, rand() * 1.45, rand() * 0.93)
  }
  moon(pen, w * 0.711, h * 0.196, h * 0.163)

  // Mountain silhouettes and fine parallel ridges sinking into the water.
  pen.save()
  pen.scale(w / 500, h / 180)
  path(pen, 'M0 80L56 59Q85 48 132 46L167 33L178 35L202 26L209 29L221 27L276 50L301 48L322 56L380 43L404 46Q454 22 500 16V114H0Z',
    gild(pen, 0, 13, 0, 69, '#cd9758', '#745239', '#281a19', '#14131b'), '#b68747', 0.56)
  path(pen, 'M159 40L202 26L194 33L217 28L236 36L220 35L230 41L209 35L200 43L203 35L178 45L190 35Z', '#efc377')
  // The gold thread falls between the crane and mountain on the upper lacquer rail.
  path(pen, 'M236 51L259 40H279L293 49L303 48L332 55L286 62H216Z', '#382629')
  path(pen, 'M257 40L285 40L282 42Q281 50 294 57L245 55Q259 52 257 41Z',
    gild(pen, 250, 0, 292, 0, '#aa7842', '#f6d68f', '#fff1b4', '#d99b50', '#70473c'))
  path(pen, 'M256 40H283M263 41Q264 51 256 55M271 40Q270 47 269 50M277 42Q277 48 283 54', null, '#8d542d', .9)
  path(pen, 'M238 56Q244 51 251 53Q261 49 269 53Q285 51 299 57H240Z', '#ecbc72')
  const hill = 'M-4 48Q69 65 127 58Q197 48 235 56Q289 68 352 58Q462 32 516 50'
  for (let i = 0; i < 9; i++) {
    path(pen, hill, null, '#ffcd7735', 0.67)
    pen.translate(0, i * 0.43 + 1.2)
  }
  pen.restore()
  // Flat, drifting gold ribbons cut across the disc and ridges.
  for (const [x, y, length] of [[0.39, 0.081, 0.11], [0.58, 0.267, 0.18], [0.76, 0.172, 0.12], [0.22, 0.28, 0.13]] as const) {
    const gold = gild(pen, w * x, 0, w * length, 0, '#ca8a3e', '#ffda79', '#d39042')
    pen.strokeStyle = gold
    pen.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const xx = w * (x + (i === 1 ? 0.38 : i === 2 ? 0.21 : 0) * length)
      pen.lineWidth = i === 1 ? 1.1 : 1.95
      pen.beginPath()
      pen.moveTo(xx, h * y + 2.2 * i)
      pen.lineTo(xx + w * length * (i === 1 ? 0.39 : i ? 0.9 : 1), h * y + 2.2 * i)
      pen.stroke()
    }
  }
  const size = Math.min(w / 480, h / 173)
  crane(pen, w * 0.695, h * 0.274, 0.76 * size, -0.15)
  crane(pen, w * 0.87, h * 0.159, 0.44 * size, 0.27)
  plum(pen, 0, 0, Math.min(w / 410, h / 160))
  for (let i = 0; i < 600; i++) {
    const x = w * rand(), y = h * (0.93 + 0.05 * Math.sin(10 * x / w) - rand() ** 2 * 0.29)
    pen.fillStyle = rand() > 0.5 ? '#ffb75455' : '#ffb75424'
    pen.fillRect(x, y, rand() * 1.47, rand() * 1.05)
  }
}

/** The bridges, silk and pitch labels are real controls above this carving.
 * Rotate the board at narrow widths to retain generous string targets. */
export function woodPlate(canvas: HTMLCanvasElement) {
  const pen = fitCanvas(canvas)
  if (!pen) return
  const vertical = canvas.clientWidth < canvas.clientHeight
  const w = vertical ? canvas.clientHeight : canvas.clientWidth
  const h = vertical ? canvas.clientWidth : canvas.clientHeight
  if (vertical) {
    pen.translate(h, 0)
    pen.rotate(Math.PI / 2)
  }
  const rand = dust(8472)
  pen.fillStyle = gild(pen, 0, 0, w, h * 0.17, '#4b210e', '#bc793f', '#df9951', '#b26933', '#874321', '#c98749', '#794623')
  pen.fillRect(0, 0, w, h)
  for (let i = 0; i < w * 2; i++) {
    const x = rand() * w
    const curve = (y: number) =>
      x + 0.011 * h * Math.sin(x * 0.15 + 3 * y / h) + 0.015 * h * Math.cos(x * 0.09 - 6 * y / h)
    const y = h * (rand() * 0.96 - 0.4)
    pen.beginPath()
    pen.moveTo(curve(y), y)
    for (let step = y + 3; step <= y + h * 0.95; step += 3) pen.lineTo(curve(step), step)
    pen.lineWidth = 0.25 + rand() * 1.36
    pen.strokeStyle = rand() < 0.45 ? '#fcd98a39' : '#421e0b40'
    pen.stroke()
  }
  pen.fillStyle = gild(pen, 0, 0, 0, h, '#1c0806d9', '#8f3c1240', '#ffc88523', '#1f0d0460', '#200805e8')
  pen.fillRect(0, 0, w, h)
  // Lacquered end rails with diagonal shell and gold lozenges.
  const foot = h - 23
  for (const y of [0, foot]) {
    const depth = y === 0 ? 13 : 23
    pen.fillStyle = gild(pen, 0, y, 0, depth, '#0e0304', '#763121', '#46180e', '#240e09', '#100906')
    pen.fillRect(0, y, w, depth)
    pen.fillStyle = gild(pen, 0, y, w, 0, '#b0824c', '#f0ca85', '#a17140', '#ffe8a3', '#bd8f4e')
    pen.fillRect(0, y === 0 ? 11 : foot, w, 1.3)
  }
  for (let i = 0; i < 13; i++) {
    const x = w * (i + 0.5) / 13
    pen.save()
    pen.translate(x, 6.5)
    path(pen, 'M-7 0L0-4 7 0 0 4Z', i % 3 ? '#68361e' : shell(pen, 3), '#d5a356', 0.65)
    circle(pen, 0, 0, 2.9, '#2f150b')
    circle(pen, 0, 0, 1.66, '#f1c488')
    pen.restore()
  }
  pen.save()
  pen.translate(w, foot - 2)
  pen.scale(-1, -1)
  plum(pen, 0, 0, Math.min(w / 476, h / 214))
  pen.restore()
}
