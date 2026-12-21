// An illustrated lunar globe, independent of the reel index and audio.
// Cache one plate per page. Generate the limb from a lit hemisphere, then
// flatten each crater along the local radius as it approaches the horizon.
let backdrop: HTMLCanvasElement | undefined
const pi = Math.PI
function lunarPlate() {
  const plate = document.createElement('canvas')
  const scale = 3
  plate.width = 300 * scale
  plate.height = 200 * scale
  const c = plate.getContext('2d')
  if (!c) return plate
  c.scale(scale, scale)
  let seed = 1969
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return seed / 4294967296
  }
  const stars = c.createRadialGradient(92, 127, 43, 133, 117, 175)
  stars.addColorStop(0, '#436079')
  stars.addColorStop(.44, '#132840')
  stars.addColorStop(1, '#03070f')
  c.fillStyle = stars
  c.fillRect(0, 0, 300, 200)
  for (let i = 0; i < 1450; i++) {
    const x = random() * 300, y = random() * 200
    const size = .22 + random() ** 6 * .86
    c.globalAlpha = random() ** 2 * .86 + .14
    c.fillStyle = i % 7 ? '#daeeff' : '#ffe5b7'
    c.fillRect(x, y, size, size)
    if (i % 117 === 0) {
      c.fillRect(x - 2, y, 4, .24)
      c.fillRect(x, y - 2, .24, 4)
    }
  }
  c.globalAlpha = 1
  c.translate(109, 115)
  const radius = 76
  const diameter = radius * scale * 2
  // Multiple octaves of granular albedo and a rough day/night edge.
  const surface = c.getImageData((109 - radius) * scale, (115 - radius) * scale, diameter, diameter)
  const heights = Float32Array.from({ length: 65536 }, () => random() - .5)
  function noise(x: number, y: number) {
    const ix = Math.floor(x), iy = Math.floor(y)
    const at = (ix & 255) + ((iy & 255) << 8)
    const a = x - ix, b = y - iy
    const top = heights[at] ?? 0, lower = heights[(at + 256) & 65535] ?? 0
    return (top + ((heights[(at + 1) & 65535] ?? 0) - top) * a) * (1 - b)
      + (lower + ((heights[(at + 257) & 65535] ?? 0) - lower) * a) * b
  }
  for (let i = 0; i < diameter ** 2; i++) {
    const x = 2 * (i % diameter) / diameter - 1
    const y = 2 * Math.floor(i / diameter) / diameter - 1
    const r = x * x + y * y
    if (r >= 1) continue
    const z = Math.sqrt(1 - r)
    const u = 116 + 88 * x / (1 + z), v = 92 + 88 * y / (1 + z)
    const dust = random() - .5
    const stone = noise(u * 2, v * 2) + .6 * dust
    const sea = noise(u / 18, v / 18) + .5 * noise(u / 7, v / 7) + .16 * noise(u / 2, v / 2)
    const light = Math.max(0, .45 * z - .75 * x - .45 * y + stone * .15)
    const value = Math.sqrt(light) * (216 + 48 * stone + 31 * dust - Math.max(0, Math.min(96, sea * 470)))
    const edge = 1 - z
    const start = i * 4
    surface.data[start] = 9 + value * 1.06 + edge * 12
    surface.data[start + 1] = 16 + value + edge * 17
    surface.data[start + 2] = 29 + value * .89 + edge * 29
  }
  c.putImageData(surface, (109 - radius) * scale, (115 - radius) * scale)
  c.beginPath()
  c.arc(0, 0, radius, 0, 2 * pi)
  c.strokeStyle = '#9acfff88'
  c.lineWidth = .6
  c.stroke()
  c.clip()
  for (let i = 0; i < 1280; i++) {
    const angle = random() * 2 * pi, r = Math.sqrt(random())
    const x = r * Math.cos(angle), y = r * Math.sin(angle), z = Math.sqrt(1 - r * r)
    const light = Math.min(1, Math.max(0, .45 * z - .75 * x - .45 * y + .04))
    if (!light) continue
    const size = .3 + random() ** 7 * (i < 110 ? 6.5 : 2)
    const rim = (offset: number, color: string) => {
      c.beginPath()
      c.ellipse(x * radius + offset, y * radius + offset, size * z, size, angle, 0, pi * 2)
      c.fillStyle = color
      c.fill()
    }
    c.globalAlpha = light ** .35 * .60
    rim(size * .14, '#fffae6')
    rim(0, '#777b7d')
    rim(-size * .2, '#252a30a6')
  }
  return plate
}

export function paintMoon(canvas: HTMLCanvasElement) {
  backdrop ??= lunarPlate()
  canvas.getContext('2d')?.drawImage(backdrop, 0, 0)
}
