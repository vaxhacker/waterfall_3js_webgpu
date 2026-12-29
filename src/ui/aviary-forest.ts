import { plumage } from '@waterfallsim/studio/ui/aviary-birds'

/** Layered tropical plate. Draw just once per size, never on a meter
 * tick or a pan gesture. Portraits keep their aspect as the valley widens. */
export function paintForest(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth, height = canvas.clientHeight
  if (!width || !height) return
  const density = Math.min(2, Math.max(1.5, devicePixelRatio))
  // Most sizes share the same 5:1 plate. Keep one high-resolution
  // backing store through a window drag, including fractional CSS sizes.
  const span = Math.round(width / height * 20) * 10
  const h = Math.ceil(height * density / 72) * 72
  const w = Math.round(h * span / 200)
  if (w === canvas.width && h === canvas.height) return
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { alpha: false })
  if (!c) return
  c.scale(h / 200, h / 200)
  drawValley(c, span)
}

function drawValley(c: CanvasRenderingContext2D, span: number) {
  const mid = span / 2
  let seed = 3982
  const noise = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function wash(...colors: string[]) {
    const ink = c.createLinearGradient(0, 0, 0, 200)
    for (const [i, color] of colors.entries()) ink.addColorStop(i / (colors.length - 1), color)
    return ink
  }
  c.fillStyle = wash('#23818a', '#90dcb4', '#ffe78e', '#ffe2a0', '#8bd6a5')
  c.fillRect(0, 0, span, 200)
  const sun = c.createRadialGradient(mid, 51, 0, mid, 51, 230)
  sun.addColorStop(0, '#fffee2')
  sun.addColorStop(0.083, '#fffbda')
  sun.addColorStop(0.088, '#ffdc69')
  sun.addColorStop(0.19, '#ffd66ee4')
  sun.addColorStop(0.48, '#ffdb80ae')
  sun.addColorStop(1, '#fff1b400')
  c.fillStyle = sun
  c.fillRect(0, 0, span, 200)
  for (let i = 0; i < 39; i++) {
    c.fillStyle = '#fff0b741'
    c.beginPath()
    c.ellipse(0.21 * span + noise() * 0.6 * span, noise() * 79, noise() ** 2 * 76, 0.3 + noise() * 1.9, -0.075, 0, Math.PI * 2)
    c.fill()
  }

  // Ridges recede into the spray below the sun.
  const forest = [
    ['#5b9f8770', '#cbe5a9'], ['#3794889e', '#a2deb4'],
    ['#267f7c', '#65bbae'], ['#176766', '#348f78'], ['#11463e', '#164b4d'],
  ] as const
  for (const [layer, [up, low]] of forest.entries()) {
    const crest = 76 + 27 * layer
    const ink = c.createLinearGradient(0, crest - 36, 0, crest + 27)
    ink.addColorStop(0, up)
    ink.addColorStop(1, low)
    c.fillStyle = ink
    const ridge = (x: number) => {
      const v = (x - mid) / span
      return crest - Math.abs(v * 195) + 7 * Math.sin(24 * v + layer * 1.3)
        + 7 * Math.sin(36 * v + 2.17 * layer) - 3.5 * Math.cos(63 * v + layer * 4)
        + 1.7 * Math.cos(x / 9) - (v < 0 && layer === 2 ? 13 : 0)
    }
    c.beginPath()
    c.moveTo(0, 200)
    for (let i = 0; i <= 678; i++) {
      const x = span * i / 678
      c.lineTo(x, ridge(x) - noise() * (layer + 3))
    }
    c.lineTo(span, 200)
    c.fill()
    if (layer === 2) {
      c.fillStyle = wash('#ffe7a167', '#ffffee99', '#cdf9ffd1', '#f2ebaf70')
      for (const lane of [-0.176, -0.116, -0.068, 0.02, 0.04, 0.104, 0.148]) {
        const x = mid + span * lane
        const y = ridge(x) - 1
        const size = lane === -0.068 ? 21 : lane === 0.04 ? 14 : 8
        for (let i = 0; i < size; i++) {
          const dx = x + noise() * size
          c.beginPath()
          c.moveTo(dx, y + 1)
          c.bezierCurveTo(dx + 2, y + 5, dx + 1, y + 23, dx + noise() * 4, 185)
          c.lineTo(dx - 1 + noise() * 6, 185)
          c.quadraticCurveTo(dx - 4, y, dx + noise() * 2.1, y + noise())
          c.fill()
        }
      }
    }
    for (let u = 1; u < 1000; u += 3 + noise() * 9) {
      const x = u * span / 1000
      const y = ridge(x)
      const r = noise() * (2 + layer * 1.8)
      c.beginPath()
      c.fillStyle = noise() < 0.38 ? '#c4f98f21' : '#09393d20'
      c.ellipse(x, y + noise() * 33, r * 1.4, r, 0, 0, Math.PI * 2)
      c.fill()
    }
  }
  const mist = c.createRadialGradient(mid, 154, 3, mid, 154, span * 0.3)
  mist.addColorStop(0, '#fff5bfbb')
  mist.addColorStop(1, '#76e2b300')
  c.fillStyle = mist
  c.fillRect(0, 0, span, 200)

  const blade = new Path2D('M0 0Q18 -32 79 -12L100 -6Q54 -2 38 8Q20 15 0 0Z')
  const vein = new Path2D('M0 0Q34 -12 99 -6Q35 -9 0 0Z')
  function leaf(x: number, y: number, angle: number, length: number, width: number, bright: string, dark: string) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(length / 100, width / 28)
    const green = c.createLinearGradient(34, -13, 37, 14)
    green.addColorStop(0, bright)
    green.addColorStop(0.57, dark)
    green.addColorStop(1, bright)
    c.fillStyle = green
    c.fill(blade)
    c.fillStyle = '#eee89938'
    c.fill(vein)
    c.restore()
  }
  function palm(x: number, y: number, scale: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.fillStyle = color
    c.fill(new Path2D('M0 0Q5 76 -30 130L-21 135Q11 61 2 0Z'))
    for (const angle of [-3.1, -2.3, -1.55, -0.9, -0.12, 0.57, 2.2]) {
      c.save()
      c.rotate(angle)
      const length = 37 + noise() * 28
      c.beginPath()
      for (let i = 0; i < 22; i++) {
        const s = i / 22
        const u = s * length
        const v = 19 * s * (s - 0.86)
        const dy = 4 + 11 * Math.sin(Math.PI * s)
        c.moveTo(u, v)
        c.quadraticCurveTo(u + 6, v + 4, u + 9, v + dy)
        c.lineTo(u + 3.5, v - 0.7)
        c.lineTo(u + 14, v - dy * 0.48)
        c.closePath()
      }
      c.fill()
      c.restore()
    }
    c.restore()
  }
  const portraits = plumage(c)
  for (const right of [false, true]) {
    // Each bank keeps its foliage even when the other bank changes size.
    seed = right ? 38 : 776
    c.save()
    if (right) {
      c.translate(span, 0)
      c.scale(-1, 1)
    }
    const edge = Math.min(1.08, span / 760)
    c.translate(0, (1 - edge) * 58)
    c.scale(edge, edge)
    for (const x of [256, 302, 321]) palm(x, 75 + noise() * 38, 0.56 + noise() * 0.38, '#07504dae')
    palm(199, 47, 1.45, '#073934')
    for (let i = 0; i < 38; i++) {
      leaf(noise() * 304, -62, 1 + noise() * 1.8, 46 + noise() * 81, 7 + noise() * 29, '#248355', '#003b3e')
      leaf(noise() * 305, 212, -2.5 + noise() * 1.8, 36 + noise() * 84, 7 + noise() * 34, '#287f52', '#02282d')
    }
    c.lineWidth = 1.75
    for (let i = 0; i < 6; i++) {
      const x = 250 + noise() * 135
      const length = 54 + noise() * 76
      c.strokeStyle = '#18482e'
      c.beginPath()
      c.moveTo(x - 36, -98)
      c.quadraticCurveTo(x + 6, -46, x, length - 65)
      c.stroke()
      for (let n = -36; n < length - 70; n += 7) {
        leaf(x, n, noise() < 0.5 ? 0.7 : 2.04, 5 + noise() * 12, 4 + noise() * 7, '#8fba4b', '#11643c')
      }
    }
    if (right) portraits.macaw()
    else portraits.toucan()
    for (let i = 0; i < 18; i++) {
      const x = 112 + noise() * 102
      const warm = i % 3 === 0
      leaf(x, 227, -1.93 + noise() * 1.8, 68 + noise() * 48, 27 + noise() * 20,
        warm ? '#8cb92d' : '#1c9f78', warm ? '#194a32' : '#05493e')
      leaf(-15, 202 - noise() * 53, -2.2 + noise() * 2.6, 56 + noise() * 59, 17 + noise() * 28, '#3ba569', '#0a4341')
    }
    const stalk = right ? 206 : 188
    c.fillStyle = '#9fce4b'
    c.fillRect(stalk, 105, 1.65, 97)
    for (let i = 0; i < 7; i++) {
      leaf(stalk, 178 - 10 * i, i % 2 ? -2.4 : -0.7, 45 - 3 * i, 20 - i * 1.8, '#ffee63', i < 4 ? '#da173e' : '#ff510f')
    }
    leaf(stalk, 126, -1.64, 26, 10, '#fff184', '#ff5712')
    for (let i = 0; i < 14; i++) {
      leaf(174 + noise() * 97, 241, -2 + noise() * 1.5, 42 + noise() * 56, 17 + noise() * 20, '#0f8d71', '#072d32')
    }
    if (edge < 0.95) {
      const ground = 58 + 142 / edge
      for (let i = 0; i < 80; i++) {
        leaf(noise() * 304, ground + noise() * 47, -2.43 + noise() * 1.87, 58 + noise() * 69,
          20 + noise() * 35, i % 2 ? '#177968' : '#46933f', '#032931')
      }
    }
    c.restore()
  }
}
