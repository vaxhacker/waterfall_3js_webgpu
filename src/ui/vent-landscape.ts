/** Ink layers for FUMAR0LE. A single backing canvas per visible plot keeps
 * all the trees, rock faces and foam out of the meter's refresh loop. */
type Ink = CanvasRenderingContext2D
type Shelf = readonly [number, number, number, number]
const falls: readonly Shelf[] = [
  [.195, .298, .275, .84], [.322, .338, .33, .84],
  [.488, .536, .52, .82], [.742, .797, .36, .855], [.808, .828, .33, .85],
]
function randomInk() {
  let seed = 721031
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function wash(c: Ink, color: string, x: number, y: number, w: number, h: number) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function valley(c: Ink, w: number, h: number) {
  const roll = randomInk()
  const sunset = .605 * w, horizon = .34 * h, sun = Math.min(.125 * h, w * .085)
  function gradient(top: number, bottom: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    for (const [i, color] of colors.entries()) g.addColorStop(i / (colors.length - 1), color)
    return g
  }
  function patch(ink: string, ...pts: number[]) {
    c.beginPath()
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!)
    c.closePath()
    c.fillStyle = ink
    c.fill()
  }
  function pine(x: number, y: number, height: number, color: string) {
    const breadth = height * (.13 + .09 * roll())
    const lean = (roll() - .5) * height * .09
    c.fillStyle = color
    c.fillRect(x - .5, y - .8 * height, 1, height)
    for (let i = 0; i < 7; i++) {
      const level = (i + 2) / 10, spread = breadth * level
      const center = x + lean * (1 - level), base = y - height * (1 - level)
      patch(color, center, base - height * .225, center - spread, base,
        center - .2 * spread, base - .18 * spread, center, base + .24 * spread,
        center + spread, base + (roll() - .5) * spread * .5)
    }
  }

  c.fillStyle = gradient(0, h * .62, '#091b2d', '#1f4f60', '#a57064', '#ffb86b', '#fde0a3')
  c.fillRect(0, 0, w, h)
  wash(c, '#fc9d57b0', sunset, horizon, w * .34, h * .48)
  c.fillStyle = '#ffe9b6'
  c.beginPath()
  c.arc(sunset, horizon, sun, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 39; i++) {
    const x = roll() * w, y = (.12 + .28 * roll()) * h
    const len = (.015 + roll() * .14) * w
    patch(i % 3 ? '#feb97c58' : '#f9986650', x, y, x + len, y + roll() * 2, x + .3 * len, y + roll() * 4)
  }

  // Jagged ridges progressively separate from the warm sky.
  for (let row = 0; row < 3; row++) {
    const color = ['#78545c', '#3e4953', '#20404b'][row]!
    const ridges = 42
    const y = (u: number) => h * (.445 + .068 * row - .64 * Math.abs(u - .57) +
      .061 * Math.sin(21 * u + row * 3) + .018 * Math.cos(76 * u - row))
    let last = y(0)
    for (let i = 0; i < ridges; i++) {
      const x = w * i / ridges, end = x + w / ridges
      const next = y((i + 1) / ridges) + (roll() - .5) * .05 * h
      patch(color, x - 1, last, end + 1, next, end + 1, h, x - 1, h)
      if ((next > last) === (x < sunset)) {
        patch(row === 2 ? '#49716b' : '#e6996a70', x, last, end, next, end + (roll() - .5) * h * .09,
          next + roll() * .2 * h)
      }
      if (row > 0) {
        const trees = Math.ceil(w / ridges / 3)
        for (let j = 0; j < trees; j++) {
          const t = j / trees
          pine(x + t * (end - x), last + t * (next - last) + 3, (row + .5) * (.017 + roll() * .026) * h, color)
        }
      }
      last = next
    }
  }

  // Columnar basalt. Cluster tall columns into shelves rather than
  // stretching one background picture across different editor sizes.
  const basin = h * .84
  function cliff(from: number, to: number, top: number, shade: string, face: string) {
    const start = from * w, end = to * w
    for (let x = start; x < end;) {
      const dx = Math.min(end - x, 4 + roll() * h * .052)
      const crest = top * h + (roll() - .5) * h * .055
      const level = crest + roll() * 7
      patch(shade, x - 1, crest, x + dx + 1, level, x + dx + 1, basin + 16, x - 1, basin + 16)
      const length = h * (.11 + .54 * roll())
      const rim = x < sunset ? x + dx : x, inner = x < sunset ? x + dx * .48 : x + dx * .61
      patch(face, rim, level, inner, crest + 2, rim + .5, level + length)
      patch('#ba925c77', x, crest, x + dx, level, inner, level + roll() * 5)
      if (roll() < .7) pine(x, crest + 3, (.03 + roll() * .108) * h, shade)
      x += Math.max(1, dx)
    }
  }
  cliff(.405, .70, .53, '#264c50', '#537267')
  cliff(.69, 1, .37, '#15323a', '#28585a')
  cliff(.84, 1, .26, '#112933', '#305356')
  cliff(0, .415, .34, '#16323c', '#39615e')
  cliff(0, .29, .28, '#102b34', '#39615e')
  cliff(0, .14, .205, '#0a232c', '#1b4243')

  c.fillStyle = gradient(.813 * h, h, '#518880', '#255359', '#102837', '#071f2c')
  c.fillRect(0, h * .817, w, .2 * h)
  for (let i = 0; i < 245; i++) {
    const x = w * roll(), y = (.825 + .17 * roll()) * h
    c.fillStyle = Math.abs(x - sunset) < (y - .7 * h) * .6 ? '#ffd178af' : '#abd8be52'
    c.fillRect(x, y, 1 + roll() * w * .042, roll() + .3)
  }
  for (const [a, b, lip, floor] of falls) {
    const x = a * w, crown = lip * h, width = (b - a) * w, height = (floor - lip) * h
    c.fillStyle = gradient(crown, floor * h, '#ffe3ac', '#98ddd0', '#50a7ac', '#589f9a', '#bce9d5')
    c.beginPath()
    c.moveTo(x - 2, crown)
    c.bezierCurveTo(x + 2, crown - 3, x + width, crown + 1, x + width, crown)
    c.quadraticCurveTo(x + width - 1, crown + height * .82, x + width * 1.15, crown + height)
    c.lineTo(x - width * .1, crown + height)
    c.quadraticCurveTo(x + width * .16, crown + height * .1, x - 2, crown)
    c.fill()
    for (let j = 0; j < width * 1.4; j++) {
      const t = roll(), at = x + t * width
      const start = crown + height * (roll() ** 3)
      const extent = (crown + height - start) * (.37 + .63 * roll())
      const plume = (t - .5) * width * .19 * (extent / height)
      const ink = j % 3 === 1 ? '#10485565' : j % 3 ? '#f0fff1c5' : '#e5f9c577'
      patch(ink, at, start, at + .4 + roll() * 1.6, start, at + plume, start + extent)
    }
    for (let j = 0; j < 23; j++) {
      const start = x + width * (roll() * 1.5 - .25), base = h * floor + h * .026 * (roll() - .5)
      wash(c, '#daffdf98', start, base, .017 * w + roll() * width * .47, h * (.014 + roll() * .13))
      c.fillStyle = '#bde6cc9d'
      c.fillRect(start - width * .22, base, width * (.16 + roll() * .67), 1)
    }
  }
  // Flecks and rings of foam catch the light in front of the mist.
  for (const [a, b, , floor] of falls) {
    const width = w * (b - a), mid = w * (a + b) / 2
    for (let j = 0; j < width * 3; j++) {
      const across = roll() + roll() - 1, x = mid + across * (width + 15)
      const y = h * (floor - .072 * (roll() ** 2) * (1 - Math.abs(across)) + .018 * roll())
      c.fillStyle = j % 2 ? '#f6ffdd94' : '#c0f5f17f'
      c.fillRect(x, y, .6 + roll() * 1.5, .6 + roll() * 1.1)
      if (j % 6 === 0) c.fillRect(x, h * (floor + .024 + .048 * roll()), 2 + roll() * width * .34, .7)
    }
  }
  // Dark foreground boulders and conifers frame the two outer corners.
  for (const sign of [-1, 1]) {
    const side = sign === 1 ? w : 0
    for (let i = 0; i < 52; i++) {
      const t = roll(), x = side - sign * w * .175 * t, y = (.54 + .4 * t + .08 * roll()) * h
      const width = .022 * w * (1 + roll())
      patch('#08232b', x - width, y + 18, x, y, x + width, y + 7, x + width, h, x - width, h)
      if (i % 3 === 0) pine(x, y + 12, (.1 + roll() * .39) * (1.13 - t) * h, '#08232b')
    }
  }
  // Transparent ink keeps the response and labels legible over the paper.
  c.fillStyle = gradient(0, h, '#031720ac', '#051e2909', '#091d2544', '#03182010', '#08202acc')
  c.fillRect(0, 0, w, h)
}

export class VentValley {
  private layer: HTMLCanvasElement | undefined
  private cssWidth = 0
  private cssHeight = 0
  release() { this.layer = undefined }
  paint(c: Ink, width: number, height: number, seconds: number, energy: number) {
    if (width <= 0 || height <= 0) return
    const density = Math.min(2, c.getTransform().a)
    const w = Math.max(1, Math.round(width * density)), h = Math.max(1, Math.round(height * density))
    const canvas = this.layer ?? document.createElement('canvas')
    if (!this.layer || canvas.width !== w || canvas.height !== h || width !== this.cssWidth || height !== this.cssHeight) {
      this.cssWidth = width
      this.cssHeight = height
      this.layer = canvas
      canvas.width = w
      canvas.height = h
      const ink = canvas.getContext('2d')!
      ink.scale(w / width, h / height)
      valley(ink, width, height)
    }
    c.drawImage(canvas, 0, 0, width, height)
    if (energy < .01) return
    c.save()
    c.globalAlpha = .14 + .55 * energy
    c.strokeStyle = '#edffe4'
    c.lineWidth = 1
    c.beginPath()
    for (const [a, b, lip, floor] of falls) {
      for (let j = 0; j < 12; j++) {
        const t = (j * .347 + seconds * (1.1 + j * .052)) % 1
        const x = width * (a + (.075 + .85 * ((j * .72) % 1)) * (b - a))
        const y = height * (lip + (floor - lip) * t * t)
        c.moveTo(x, y)
        c.lineTo(x, Math.min(height * floor, y + t * height * .12))
      }
    }
    c.stroke()
    c.restore()
  }
}
