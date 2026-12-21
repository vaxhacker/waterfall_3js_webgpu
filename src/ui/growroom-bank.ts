import type { Settings } from '../sim/settings'
import { type Brush, circle, gradient, height, lensRadius, sequence, streamAxis, turn } from './growroom-glass'
import { foliageInk, leafBrush, type Ink } from './growroom-leaf'

function position(s: Settings, side: number, n: number, depth: number) {
  switch (s.plantLayout) {
    case 'Waterside': return 0.035 + n * 0.62 + 0.06 * depth
    case 'Grove': return 0.27 + (n > 0.52 ? 0.51 : 0) + Math.sin(n * 29 + side) * 0.125
    case 'Cultivated': return 0.24 + 0.62 * depth
    default: return 0.12 + n * 0.93
  }
}

function stand(c: Brush, ink: Ink, s: Settings) {
  const { leaf, profile, fibre, fullness, resin } = ink
  const fan = leafBrush(ink)
  const size = Math.sqrt(s.hempLeaf)
  return (x: number, y: number, length: number, side: number, depth: number, id: number) => {
    const random = sequence(403 + 83971 * id)
    c.save()
    c.translate(x, y)
    c.rotate(side * (random() - 0.62) * 0.4)
    const stem = length / 78
    c.fillStyle = gradient(c.createLinearGradient(-stem, 0, stem, 0), '#163321', leaf(0.34), '#b4c966', '#30441e')
    c.fillRect(-stem, -length, stem * 2, length)
    if (fibre) {
      c.fillStyle = '#f7f0ac98'
      c.fillRect(stem * 0.23, -length, fibre * 0.36, length)
    }
    const top = profile.branches
    for (let i = 0; i < top; i++) {
      const t = i / top
      const reach = profile.reach * (0.94 - t * 0.44) * size
      const level = -length * (profile.start + t * (1 - profile.start))
      for (const dir of [-1, 1]) {
        const dx = (0.75 + random() * 0.36) * dir * 95 * reach
        const dy = level - 3 - random() * 16
        c.strokeStyle = leaf(0.65)
        c.lineWidth = stem * 0.49
        c.beginPath()
        c.moveTo(0, level)
        c.quadraticCurveTo(dx * 0.5, level, dx, dy)
        c.stroke()
        c.save()
        c.translate(dx, dy)
        c.rotate(dir * (1.33 - t * 0.88 + random() * 0.58))
        c.scale(0.67 + random() * 0.39, 1)
        const light = 0.54 + 0.21 * depth + t * 0.22 + random() * 0.26
        fan(c, size * profile.length * (121 - t * 47) * (0.71 + random() * 0.51), light)
        c.restore()
      }
    }
    c.translate(0, -length)
    fan(c, 87 * profile.length * size, 1.25)
    if (fullness) {
      const scale = Math.sqrt(fullness)
      for (let n = 0; n < 18; n++) {
        const dx = (random() - 0.5) * profile.radius * 107 * scale
        const dy = n * profile.flower * -5 * scale
        circle(c, dx, dy, scale * (1.6 + random() * 1.4), n % 3 ? leaf(0.72) : '#f5a840')
        circle(c, dx, dy, resin * scale * 0.7, '#fffde7ba')
      }
    }
    c.restore()
  }
}

function fernBrush() {
  const blades = new Path2D()
  for (let i = 0; i < 13; i++) {
    const t = i / 13
    const reach = 2 + 12 * Math.sin((t * 0.84 + 0.16) * Math.PI)
    const ax = 16 * t * t, ay = -66 * t
    for (const side of [-1, 1]) {
      blades.moveTo(ax, ay)
      blades.quadraticCurveTo(ax + side * reach * 0.25, ay - 6, ax + side * reach, ay - 9)
      blades.quadraticCurveTo(ax + side * reach * 0.75, ay - 2, ax, ay)
    }
  }
  const stem = new Path2D()
  stem.moveTo(0, 0)
  stem.quadraticCurveTo(0, -36, 17, -67)
  return (c: Brush, x: number, y: number, size: number, a: number, shade: string) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(size, size)
    c.fillStyle = shade
    c.fill(blades)
    c.strokeStyle = '#bac85297'
    c.lineWidth = 1.4
    c.stroke(stem)
    c.restore()
  }
}

export function paintBank(c: Brush, width: number, s: Settings) {
  if (!s.foliage) return
  const fern = fernBrush()
  const random = sequence(711)
  const axis = streamAxis(width)
  const space = width - lensRadius(width) * 1.4
  const unit = Math.min(1, width / 540)
  const between = (side: number) => side < 0 ? axis : space - axis
  const site = (side: number, n: number, depth: number) => axis + side *
    (Math.min(48, axis * 0.41) + position(s, side, n, depth) * Math.max(18, between(side) - 48))
  const variation = () => 1 + (random() - 0.46) * s.plantVariation * 0.78

  // Each family gets its own fixed sequence. Bringing in a clump never
  // rerolls the sites of its neighbours or a different kind of plant.
  for (let i = 0; i < 36; i++) {
    const side = i % 2 ? -1 : 1, depth = random()
    const x = site(side, random(), depth), y = 197 + depth * 51
    const size = (0.51 + 0.43 * depth) * variation()
    if (i >= s.shrubs * 0.36) continue
    for (let j = 0; j < 6; j++) {
      const a = j * 0.57 - 1.82
      fern(c, x, y, size, a, j % 2 ? '#2e8045' : '#14533f')
    }
  }
  const grass = sequence(8327)
  c.lineWidth = 1.5
  for (let i = 0; i < 42; i++) {
    const side = i % 2 ? -1 : 1, depth = grass()
    const x = site(side, grass(), depth), y = 203 + depth * 52
    const size = 36 + grass() * 58 * (0.66 + s.plantVariation * 0.62)
    if (i >= s.grass * 0.42) continue
    for (let j = 0; j < 10; j++) {
      const hx = x + (grass() - 0.47) * size * 0.72, hy = y - size * (0.61 + grass() * 0.4)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x, y - size * 0.7, hx, hy)
      c.strokeStyle = j % 3 ? '#a5c760' : '#f1da73'
      c.stroke()
      if (j % 4 === 0) {
        c.beginPath()
        c.ellipse(hx, hy, 1.4, 7, (hx - x) * 0.026, 0, turn)
        c.fillStyle = '#fff4bf'
        c.fill()
      }
    }
  }

  const ink = foliageInk(s)
  const plant = stand(c, ink, s)
  const shoots = sequence(39891)
  const spread = s.hemp / 100 * (8 + Math.round(width / 80))
  const plants = Array.from({length: Math.ceil(spread)}, (_, i) => {
    const side = i % 2 ? 1 : -1
    const roll = shoots()
    const depth = s.plantLayout === 'Cultivated' ? 1 - i / 21 : 0.33 + shoots() * 0.67
    const x = site(side, i < 2 ? 0.41 : roll, depth)
    const y = 192 + depth * 66
    const scale = 1 + (shoots() - 0.4) * s.plantVariation
    const length = Math.min(y - 37, 100 * scale * (0.46 + depth * 0.69) * Math.sqrt(s.hempHeight * ink.profile.height))
    return { x, y, length, side, depth, id: i }
  }).sort((a, b) => a.depth - b.depth)
  for (const {x, y, length, side, depth, id} of plants) {
    c.globalAlpha = (0.83 + 0.17 * depth) * Math.min(1, spread - id)
    plant(x, y, length, side, depth, id)
  }
  c.globalAlpha = 1
  if (s.shrubs || s.hemp || s.grass || s.foreground) {
    const shade = c.createLinearGradient(0, 170, 0, height)
    shade.addColorStop(0, '#071e2200')
    shade.addColorStop(1, `rgba(6,20,22,${s.rootShade * 0.48})`)
    c.fillStyle = shade
    c.fillRect(0, 170, width, height - 170)
  }
  if (s.hemp) {
    const fan = leafBrush(ink)
    const count = Math.min(5, Math.ceil(s.hemp / 20))
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1
      c.save()
      c.translate(side < 0 ? 35 + 39 * i : width - 37 * i, 275 + (i % 3) * 6)
      c.rotate(-side * 0.27)
      fan(c, 95 * Math.sqrt(s.hempLeaf) * (1 - 0.11 * i) * unit, 0.91)
      c.restore()
    }
  }
  const near = sequence(6998)
  for (let i = 0; i < 38 * s.foreground; i++) {
    const side = i % 2 ? 1 : -1
    const x = site(side, near(), near())
    const shade = i % 3 === 0 ? '#5d962f' : i % 3 === 1 ? '#0b472b' : '#126c46'
    fern(c, x, 296, (0.68 + near() * 0.67) * (0.75 + 0.25 * unit), near() * 2.28 - 1.26, shade)
  }
}
