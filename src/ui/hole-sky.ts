// Draw the static, lensed disk once per page. Only the short arcs, particles
// and level glow move. The camera keeps the central shadow at phone widths.
const width = 1000, height = 320, radius = 74, tilt = -.154
let sky: HTMLCanvasElement | undefined
function background() {
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const c = layer.getContext('2d')!
  let seed = 5143
  const random = () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  const space = c.createRadialGradient(500, 160, 36, 500, 160, 519)
  space.addColorStop(0, '#39203d')
  space.addColorStop(.43, '#13152e')
  space.addColorStop(1, '#070919')
  c.fillStyle = space
  c.fillRect(0, 0, width, height)
  c.translate(500, 160)
  c.rotate(tilt)
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 2350; i++) {
    const x = random() * 1100 - 550, y = random() * 500 - 250
    const brightness = random() ** 4
    c.fillStyle = i % 5 ? '#b3dfff' : '#ffb69a'
    c.globalAlpha = .11 + .84 * brightness
    const size = .48 + brightness * 1.12
    c.fillRect(x, y, size, size)
    if (i % 93 === 0) {
      c.globalAlpha = .28
      c.fillRect(x - 5, y, 11, 1)
      c.fillRect(x, y - 5, 1, 11)
    }
  }
  function halo(x: number, y: number, rx: number, ry: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const mist = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    mist.addColorStop(0, color)
    mist.addColorStop(1, 'transparent')
    c.fillStyle = mist
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  c.globalAlpha = 1
  halo(-120, 6, 445, 108, '#ff426866')
  halo(140, -8, 408, 125, '#746cff76')
  halo(0, 0, 215, 170, '#ff7e3c7a')
  const spectrum = c.createLinearGradient(-490, 0, 490, 0)
  for (const [offset, color] of [
    [0, '#cb212800'], [.23, '#c73312'], [.4, '#fe9041'], [.5, '#ffcf85'],
    [.59, '#e57751'], [.8, '#4869ee'], [1, '#61b1fc00'],
  ] as const) spectrum.addColorStop(offset, color)
  c.strokeStyle = spectrum
  // The upper image of the far side wraps over the shadow. The inverted
  // secondary image sits just below it, with a thin bright photon ring.
  for (let i = 0; i < 360; i++) {
    const f = random() ** 2, r = radius + 3 + 53 * f
    c.globalAlpha = (.025 + random() * .15) * (1 - f)
    c.lineWidth = .35 + random() * 1.8
    c.beginPath()
    c.ellipse(0, 2, r * (1.11 + .55 * f), r, 0, Math.PI, 2 * Math.PI)
    c.stroke()
    c.globalAlpha *= .56
    c.beginPath()
    c.ellipse(0, 0, r * (1.08 + .52 * f), radius + 3 + f * 21, 0, 0, Math.PI)
    c.stroke()
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#02020a'
  c.beginPath()
  c.arc(0, 0, radius, 0, 2 * Math.PI)
  c.fill()
  c.strokeStyle = '#ffdfae'
  c.lineWidth = 1.6
  c.stroke()
  c.globalCompositeOperation = 'lighter'
  c.strokeStyle = spectrum
  for (let i = 0; i < 510; i++) {
    const x = 110 + random() * 430, t = random() * 2 - 1
    const h = t * Math.abs(t) * (12 + x * .04)
    c.lineWidth = .4 + 1.6 * random()
    c.globalAlpha = (.013 + random() * .108) * (1 - Math.abs(t) * .85)
    c.beginPath()
    c.moveTo(-x, h * 1.3 - 8)
    c.bezierCurveTo(-.42 * x, 1 + h, -.22 * x, 18 + h * .38, 0, 18 + h * .38)
    c.bezierCurveTo(.22 * x, 18 + h * .38, .42 * x, 1 + h, x, h * 1.3 - 8)
    c.stroke()
  }
  c.globalAlpha = 1
  halo(-122, 5, 216, 20, '#fa532287')
  halo(136, 4, 279, 16, '#7356f686')
  return layer
}

export function drawHole(canvas: HTMLCanvasElement, time: number, energy: number, brilliance: number, orbit: number) {
  const c = canvas.getContext('2d')
  if (!c) return
  sky ??= background()
  c.drawImage(sky, 0, 0)
  c.save()
  c.translate(width / 2, height / 2)
  c.rotate(tilt)
  c.globalCompositeOperation = 'lighter'
  c.lineCap = 'round'
  const t = time / 1000
  for (let i = 0; i < 156; i++) {
    const a = (i * 2.39996 + t * (.27 + (i % 9) * .036)) % (Math.PI * 2)
    const z = Math.sin(a)
    const r = 138 + i * 2.34
    const x = r * Math.cos(a)
    if (z < 0 && Math.abs(x) < radius + 3) continue
    c.globalAlpha = (.2 + energy * .52) * (1 - i / 185)
    c.strokeStyle = x < 0 ? '#ffb76e' : '#9ddcff'
    c.lineWidth = i % 8 ? .88 : 1.85
    c.beginPath()
    c.ellipse(0, 6, r, 13 + i * .35, 0, a, a + .054 + energy * .085)
    c.stroke()
  }
  for (let i = 0; i < 5; i++) {
    const at = t * (.095 + .023 * i) + orbit + i * 1.36
    const r = radius + 1.5 + i * 2.75 + energy * i
    c.globalAlpha = (.2 + .35 * brilliance + .45 * energy) * (1 - .13 * i)
    c.strokeStyle = i % 2 ? '#ff8452' : '#8ddfff'
    c.lineWidth = 1.2 + energy * 3
    c.beginPath()
    c.arc(0, 0, r, at, at + 1.28 + energy)
    c.stroke()
  }
  c.restore()
}
