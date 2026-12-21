import { draw } from '../sim/note'
import type { CityFrame } from '../sim/city'

type Pen = CanvasRenderingContext2D
const width = 720, height = 240, curb = 153
const ink = '#0c0920', violet = '#6736b4', ice = '#42faff', rose = '#ff348a', amber = '#ffac66'

function box(p: Pen, color: string, x: number, y: number, w: number, h: number) {
  p.fillStyle = color
  p.fillRect(x, y, w, h)
}

function bloom(p: Pen, x: number, y: number, rx: number, ry: number, color: string, alpha = 0.6) {
  p.save()
  p.translate(x, y)
  p.scale(rx, ry)
  p.globalCompositeOperation = 'lighter'
  p.globalAlpha *= alpha
  const halo = p.createRadialGradient(0, 0, 0, 0, 0, 1)
  halo.addColorStop(0, color)
  halo.addColorStop(1, color + '00')
  p.fillStyle = halo
  p.fillRect(-1, -1, 2, 2)
  p.restore()
}

function polygon(p: Pen, color: string, ...xy: number[]) {
  p.fillStyle = color
  p.beginPath()
  for (let i = 0; i < xy.length; i += 2) p.lineTo(xy[i]!, xy[i + 1]!)
  p.closePath()
  p.fill()
}

function sign(p: Pen, x: number, y: number, color: string, text: string, size: number, vertical = false) {
  const w = vertical ? size * 1.7 : size * (0.82 * text.length + 1.2)
  const h = vertical ? size * (1.07 * text.length + 1) : size * 1.75
  box(p, '#070923', x - 2, y - 2, w + 4, h + 4)
  box(p, color, x, y, w, h)
  box(p, '#191134', x + 1, y + 1, w - 2, h - 2)
  p.save()
  p.font = 'bold ' + size + 'px monospace'
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  p.shadowBlur = 9
  p.fillStyle = p.shadowColor = color
  for (const [i, letter] of Array.from(text).entries()) {
    const a = i - (text.length - 1) / 2
    p.fillText(letter, x + w / 2 + (vertical ? 0 : a * size * 0.82), y + h / 2 + (vertical ? a * size * 1.07 : 0))
  }
  p.restore()
  bloom(p, x + w / 2, y + h / 2, w, h, color, 0.34)
}

function lamp(p: Pen, x: number, y: number, arm: number, color: string) {
  const w = (curb - y) * 0.042
  box(p, ink, x, y, w, curb - y)
  box(p, color, x, y, 0.6, curb - y)
  box(p, ink, x, y, arm, 2.5)
  const light = x + arm
  box(p, color, light - w * 2, y + 1, 4 * w, 1.8)
  bloom(p, light, y + 2, 15 * w, 6 * w, color, 0.79)
  bloom(p, light, y + 2, 24 * w, 0.7, color)
  polygon(p, color + '0e', light - w, y + 2, light + w, y + 2, light + 13 * w, curb, light - 13 * w, curb)
}

// A stepped spillway in the hotel garden. Draw it before the railway
// and the street reflection so both have the same perspective and occlusion.
function skyGarden(p: Pen) {
  const sample = (i: number, salt: number) => draw(2815, i, 481 + salt)
  p.save()
  // Amber rooms behind two blue cantilevered terraces.
  polygon(p, '#302064', 295,37, 359,37, 391,48, 391,147, 295,147)
  box(p, '#392775', 359,48,32,93)
  for (let i = 0; i < 16; i++) {
    const y = 43 + i * 6
    box(p, '#170e4266', 295,y,63,4)
    for (let j = 0; j < 17; j++) {
      const n = sample(i, j)
      if (n > .64) box(p, n > .84 ? '#ffbc95' : '#b09eef', 297 + 5.5 * j, y + (j > 11 ? 7 : 0), 3, 1)
    }
  }
  function garden(x: number, y: number, span: number) {
    const length = Math.round(span)
    for (let i = 0; i < length; i++) {
      const h = 3 + 3 * Math.cos(i * .28) + sample(i,y) * 5
      box(p, '#15173D', x + i, y - h, 1.4, h)
      box(p, i % 2 ? '#4394AC' : '#99DCCC', x + i, y - h, 1, 1)
    }
    box(p, ink, x - 3, y - 1, span + 7, 6)
    box(p, rose, x - 3, y + 2, span + 7, .8)
    box(p, '#afffff', x - 3, y - 1, span + 7, .7)
  }
  function spill(x: number, y: number, span: number, end: number, drift: number) {
    const h = end - y
    const center = x + span / 2
    bloom(p, center, y + h * .45, span * 1.6, h * .9, '#228bff', .69)
    const tint = p.createLinearGradient(0, y, 0, end)
    tint.addColorStop(0, '#f3ffff')
    tint.addColorStop(.12, ice)
    tint.addColorStop(.55, '#609bffab')
    tint.addColorStop(.85, '#b89effbe')
    tint.addColorStop(1, '#ffcffb')
    p.strokeStyle = tint
    p.lineCap = 'round'
    for (let i = 0; i < span * 2; i++) {
      const u = i / (span * 2)
      const left = x + i * .5
      const spread = (u - .5) * 6 + sample(i, 50) * 3
      const curve = drift * (.55 + .5 * Math.sin(u * 10)) + sample(i, 52) * 2
      const shine = .5 + .5 * Math.sin(u * 23)
      p.lineWidth = .4 + sample(i, 53)
      p.globalAlpha = .16 + .54 * shine + .24 * sample(i, 54)
      p.beginPath()
      p.moveTo(left - 3, y)
      p.bezierCurveTo(left + curve, y, left + curve, y + h * .28, left + curve + spread, end)
      p.stroke()
    }
    p.globalAlpha = 1
    bloom(p, center + drift, y, span, 5, ice, .7)
    bloom(p, center + drift, end, span * 1.3, 13, '#e4cbff', .88)
    for (let i = 0; i < span * 2; i++) {
      const spray = center + drift + (sample(i, 41) - .5) * span * 1.48
      const rise = sample(i, 42) ** 3
      box(p, '#f0e9ffbb', spray, end - .5 - rise * 11, .55 + sample(i, 43), .5 + rise)
    }
  }
  garden(292,38,68)
  garden(307,80,81)
  spill(308,37,35,78,5)
  spill(330,79,37,143,4)
  spill(376,79,6,143,-2)
  box(p, '#201332', 320,144,65,4)
  box(p, '#ffb6ce', 319,144,67,1)
  p.restore()
}

// One seeded, static street painting. Traffic has a separate transparent
// surface, so glass, windows, wires and wet reflections are drawn once.
export function paintStreet(canvas: HTMLCanvasElement) {
  const p = canvas.getContext('2d')
  if (!p) return
  canvas.width = width * 2
  canvas.height = height * 2
  p.scale(2, 2)
  let seed = 0
  const pick = () => draw(2815, seed++, 77)
  const sky = p.createLinearGradient(0, 0, 0, curb)
  sky.addColorStop(0, '#161243')
  sky.addColorStop(0.47, '#6049c5')
  sky.addColorStop(0.8, '#f683ca')
  sky.addColorStop(1, '#ffcbab')
  p.fillStyle = sky
  p.fillRect(0, 0, width, curb)
  bloom(p, 358, 126, 119, 104, rose, 0.34)

  // Successive blocks grow taller and sharper on either side of the avenue.
  for (let layer = 0; layer < 4; layer++) {
    const palette = ['#8a54b1', '#443689', '#1e1652', '#100e2c'][layer]!
    for (let x = -18; x < width;) {
      const w = (9 + 21 * pick()) * (1 + layer * 0.45)
      const h = (0.55 + pick() * 0.74) * (51 + layer * 25) * Math.min(1.42, 0.39 + Math.abs(x - 345) / 136)
      if (Math.abs(x - 346) < 18 + layer * 18) {
        x += w
        continue
      }
      const y = curb - h
      box(p, palette, x, y, w, h)
      box(p, palette, x + w * 0.07, y - 5, w * 0.39, 7)
      box(p, '#140d353f', x + w * 0.74, y, w * 0.26, h)
      if (pick() > 0.57) {
        box(p, palette, x + w * 0.31, y - 18, 0.8, 19)
        box(p, '#ff767e', x + w * 0.31 - 0.4, y - 19, 1.6, 1.7)
        bloom(p, x + w * 0.31, y - 18, 6, 6, rose)
      }
      const pitch = 3 + layer * 1.76
      for (let row = y + 3; row < curb; row += pitch) {
        if (layer > 1) box(p, '#120d2d90', x, row, w, pitch * 0.65)
        const color = [amber, '#f485c3', ice, '#c2b4ff', '#6971df'][Math.floor(pick() * 5)]!
        for (let col = x + 1; col < x + w - pitch * 0.7; col += pitch * 0.83) {
          if (pick() > 0.37) continue
          p.globalAlpha = pick() * 0.7 + 0.18
          box(p, color, col, row + 0.5, pitch * 0.62, pitch * 0.35)
          p.globalAlpha = 1
        }
      }
      if (pick() > 0.73) box(p, layer % 2 ? rose : ice, x, y, 0.7, h)
      x += w
    }
  }
  // Rooftop broadcast mast above the haze.
  polygon(p, '#352061', 396, 119, 411, 8, 423, 119, 418, 119, 411, 46, 401, 119)
  for (let i = 0; i < 5; i++) {
    const y = 10 + i * 18
    box(p, i === 2 ? rose : '#f9b7dc', 410 - i * 2, y, 2 + i * 4, 1.3)
  }
  box(p, '#241358', 404, 39, 14, 6)
  box(p, ice, 405, 40, 12, 1)
  bloom(p, 411, 11, 7, 8, rose)
  bloom(p, 351, 145, 108, 58, '#fe5089', 0.43)
  for (let x = 296; x < 410; x += 7) {
    const h = 14 + 32 * draw(2815, x, 126)
    box(p, '#482071a8', x, curb - h, 7, h)
    for (let y = 3; y < h; y += 4) {
      if (draw(2815, x, y) > 0.5) box(p, '#ffdcabce', x + 1, curb - y, 4, 1)
    }
  }
  skyGarden(p)
  for (const x of [330, 337, 349, 359, 367, 384]) {
    box(p, ink, x, 148, 7, 5)
    box(p, '#fbdec4', x, 150, 1, 1)
    box(p, '#fbdec4', x + 5, 150, 1, 1)
    bloom(p, x + 2, 150, 9, 5, x > 350 ? amber : rose)
  }

  // The elevated line and lit platforms recede behind the shops.
  polygon(p, ink, 105, 80, 486, 110, 490, 114, 105, 96)
  polygon(p, '#9470ed', 105, 81, 486, 110, 490, 111, 105, 83)
  for (let i = 0; i < 8; i++) {
    const x = 121 + i * 45
    const y = 82 + (x - 105) * 0.079
    box(p, ink, x, y, 8 - i * 0.76, curb - y)
    box(p, rose, x, y, 0.64, curb - y)
  }
  for (let i = 0; i < 27; i++) {
    const x = 237 + i * 5
    const y = 82 + (x - 105) * 0.079
    box(p, '#1a1642', x, y - 8, 5, 7)
    if (i % 7) box(p, '#fedbaf', x, y - 6, 3.5, 3)
  }
  bloom(p, 312, 97, 104, 10, '#ff9670', 0.32)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const w = 15 + i * 19
      const base = 31 + i * (5.5 + i * 9.5)
      const x = side < 0 ? 349 - base - w : 349 + base
      const top = 134 - i * 11.6
      const color = [amber, ice, violet, rose, ice, rose][i]!
      box(p, '#100c25', x, top - 5, w + 1, curb - top + 5)
      box(p, color, x + 2, top + 3, w - 4, curb - top - 6)
      box(p, '#160d39c9', x + 2, top + 4, w - 4, curb - top - 7)
      const glass = (w - 4) / 5
      for (let j = 0; j < 5; j++) {
        const left = x + 2 + j * glass
        box(p, color + (pick() > 0.5 ? '4d' : '20'), left, top + 4, glass - 2, curb - top - 8)
        box(p, '#08091f', left, top + 4, 1, curb - top - 6)
        box(p, '#f5d2c2bb', left + 1, top + 7, glass * 0.65, 0.8)
        for (let n = 0; n < 4; n++) {
          box(p, '#110d28dc', left + glass * pick(), curb - 3, glass * 0.24, -(0.6 + pick() * 0.32) * (6 + i * 2))
        }
      }
      box(p, color, x - 3, top - 2, w + 4, 1.5)
      box(p, color, x - 2, top + 1, w + 4, 0.5)
      bloom(p, x + w * 0.5, top, w, 14, color, 0.43)
    }
  }
  sign(p, 124, 7, rose, 'NITE', 18, true)
  sign(p, 182, 67, ice, 'METRO', 13)
  sign(p, 251, 49, amber, 'BAR', 9, true)
  sign(p, 308, 111, ice, 'B1', 6)
  sign(p, 427, 64, rose, 'LUNA', 10, true)
  sign(p, 463, 87, amber, 'HOTEL', 8)
  sign(p, 544, 10, ice, '24H', 16, true)
  sign(p, 609, 65, rose, 'COFFEE', 14)
  // Neon waterfall over the diner. The wet street picks it up with the shop signs.
  p.save()
  p.translate(652, 33)
  bloom(p, 0, 0, 48, 34, ice, .32)
  p.lineCap = 'round'
  p.strokeStyle = amber
  p.lineWidth = 2.2
  p.beginPath()
  p.arc(7, -5, 11, Math.PI * .45, Math.PI * 1.49, true)
  p.stroke()
  p.strokeStyle = ice
  p.stroke(new Path2D('M-27 -10H-12Q-6 -10 -5 3T4 17M-26 -4H-15Q-11 -4 -10 5T-4 16M-10 -15Q-1 -15 0 -2T11 12M-19 17H-9M7 17H22M-9 22H11'))
  p.restore()
  for (let n = 0; n < 15; n++) {
    const x = 464 + n * 5
    box(p, '#04081a', x, 107, 1.4, 45)
  }
  box(p, ink, 462, 107, 77, 5)
  box(p, rose, 465, 108, 74, 1)
  // People clustered by station steps.
  for (const x of [203, 208, 224, 299, 403, 417, 512, 521, 526, 660]) {
    const s = 0.55 + Math.abs(x - 358) / 254
    box(p, ink, x - 1.4 * s, curb - 15 * s, 2.7 * s, 3 * s)
    box(p, ink, x - 2 * s, curb - 12 * s, 4 * s, 7 * s)
    box(p, ink, x - 1.5 * s, curb - 6 * s, s, 6 * s)
    box(p, ink, x + 0.5 * s, curb - 6 * s, s, 6 * s)
    box(p, rose, x - 2 * s, curb - 12 * s, 0.5, 5 * s)
  }
  lamp(p, 176, 55, 45, ice)
  lamp(p, 289, 107, 17, amber)
  lamp(p, 414, 118, -16, amber)
  lamp(p, 600, 70, -22, '#ff70a9')
  box(p, ink, 518, 89, 2.5, 64)
  box(p, ink, 510, 86, 18, 7)
  for (const [x, color] of [[513, rose], [519, '#4d2535'], [525, '#2b374d']] as const) {
    box(p, color, x - 1, 88, 3, 3)
  }
  bloom(p, 514, 89, 17, 13, rose, 0.71)
  for (let n = 0; n < 6; n++) {
    p.beginPath()
    p.moveTo(-10, 18 + n * 4)
    p.quadraticCurveTo(346, 38 + n * 24, 725, (n % 3) * 29 - 16)
    p.lineWidth = 0.45 + (n % 3) * 0.26
    p.strokeStyle = '#09081ddd'
    p.stroke()
  }

  // Mirror the shop fronts in uneven horizontal strips of asphalt.
  box(p, '#090c20', 0, curb, width, height - curb)
  for (let y = 0; y < height - curb; y += 0.5) {
    const offset = (pick() - 0.5) * (3 + y * 0.25)
    const row = 2 * (curb - 2 - y * (0.61 + 0.74 * pick()))
    p.globalAlpha = (0.58 + 0.41 * pick()) * (1 - y / 133)
    p.drawImage(canvas, 0, row, width * 2, 1.5, offset, curb + y, width, 0.5)
  }
  p.globalAlpha = 1
  for (const x of [95, 133, 221, 290, 340, 347, 390, 429, 514, 549, 694]) {
    const color = x % 2 ? rose : ice
    bloom(p, x, curb + 19, 13, 71, color, 0.37)
    for (let i = 0; i < 82; i++) {
      const y = pick() ** 2 * 84
      box(p, color + '6e', x + (pick() - 0.5) * (14 + y * 0.41), curb + y, 9 * pick(), 0.5)
    }
  }
  polygon(p, '#efa67996', 0, 192, width, 192, width, 193, 0, 193)
  for (let i = 0; i < 7; i++) {
    const x = 353 + i * 9
    const dx = 9 + 12 * i
    polygon(p, '#c9bff259', x, 159, x + 5, 159, x + dx + 16, 240, x + dx, 240)
  }
  for (let i = 0; i < 7400; i++) {
    const color = pick() > 0.35 ? '#04091d78' : '#d4b9ff2e'
    box(p, color, width * pick(), curb + (height - curb) * pick(), 0.5 + pick() ** 3 * 13, 0.5)
  }
  const shade = p.createLinearGradient(0, 158, 0, 240)
  shade.addColorStop(0, '#08081d00')
  shade.addColorStop(1, '#09081ccd')
  p.fillStyle = shade
  p.fillRect(0, 158, width, 82)
  // A parked car at the curb keeps its lights on.
  auto(p, 260, 161, 0.7, -1)
}

function auto(p: Pen, x: number, y: number, scale: number, lane: number) {
  p.save()
  p.translate(x, y)
  p.scale(lane * scale, scale)
  box(p, '#080720cd', -48, -2, 96, 3)
  polygon(p, '#0a0b21', -44,-4, -45,-17, -31,-18, -20,-26, 7,-26, 24,-16, 42,-14, 46,-6, 43,-4)
  box(p, '#7d5081', -44, -5, 85, 0.6)
  for (const side of [-1, 1]) {
    p.fillStyle = '#050515'
    p.beginPath()
    p.arc(side * 29, -6, 6.7, 0, Math.PI * 2)
    p.fill()
    p.fillStyle = '#8d789d'
    p.beginPath()
    p.arc(side * 29, -6, 3.5, 0, Math.PI * 2)
    p.fill()
    p.fillStyle = '#2b2142'
    p.beginPath()
    p.arc(side * 29, -6, 2.5, 0, Math.PI * 2)
    p.fill()
  }
  polygon(p, '#262447', -25,-17, -18,-24, 6,-24, 20,-16)
  polygon(p, '#49aacb', 7,-24, 12,-23, 24,-16, 19,-16)
  box(p, '#080617', -6, -25, 3, 12)
  box(p, '#eb5995b3', -46, -16, 38, 1)
  box(p, '#70c8f6a0', -6, -15, 48, 1)
  box(p, '#b272e7', -17, -27, 24, 1)
  box(p, '#d787a4', -16, -13, 4, 0.9)
  box(p, '#7db9da', 0, -13, 4, 0.9)
  box(p, '#493863', -5, -15, 0.6, 9)
  box(p, '#232644', 19, -16, 0.65, 11)
  box(p, '#ff225f', -46, -14, 5, 4)
  box(p, '#ffd9da', 38, -13, 7, 3)
  bloom(p, -45, -12, 29, 14, '#ff084c', 0.9)
  bloom(p, 44, -11, 25, 12, '#ffddb9', 0.92)
  bloom(p, 66, -10, 70, 3, '#ffb862', 0.49)
  bloom(p, 69, 8, 40, 13, '#ffae8c', 0.39)
  bloom(p, -45, 9, 13, 26, '#ff255a', 0.42)
  for (let i = 0; i < 16; i++) {
    box(p, '#fe335d9c', -53 + 12 * draw(2815, i, 100), 1 + i * 1.4, 8, 0.52)
    box(p, '#ffe2b684', 40 + 45 * draw(2815, i, 101), 2 + i * 0.75, 13, 0.52)
  }
  p.restore()
}

export function trafficLights(canvas: HTMLCanvasElement, frame?: CityFrame) {
  const p = canvas.getContext('2d')
  if (!p) return
  p.setTransform(1, 0, 0, 1, 0, 0)
  p.clearRect(0, 0, canvas.width, canvas.height)
  if (!frame) return
  if (frame.siren) {
    bloom(p, 336, 147, 46, 29, '#3276ff', frame.siren * 0.92)
    bloom(p, 370, 148, 39, 25, rose, frame.siren * 0.77)
  }
  for (const lane of [-1, 1]) {
    for (const car of frame.cars ?? []) {
      if (car.lane !== lane || car.intensity < 0.007) continue
      const size = lane === 1 ? 1.41 : 0.96
      auto(p, width * (0.5 + car.x * 0.66), lane === 1 ? 216 : 183, size, lane)
    }
  }
}
