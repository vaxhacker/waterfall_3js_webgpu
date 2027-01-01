import type { Context, Point } from '@4xsimulator/sdk/chart-ink'
import type { System } from '@4xsimulator/sdk/model'

const sprites = new Map<System['star'], HTMLCanvasElement>()
const tau = Math.PI * 2

// Keep saturated colour at the limb even when the centre clips to white.
const spectra = {
  Amber: { limb: '#ffb75c', halo: '#fe671a', radius: 1.18 },
  Red: { limb: '#ff7965', halo: '#ff3823', radius: 0.9 },
  Gold: { limb: '#ffde7c', halo: '#ff9e21', radius: 1 },
  White: { limb: '#e2e4ff', halo: '#a78cff', radius: 0.97 },
  Blue: { limb: '#95e2ff', halo: '#2780ff', radius: 1.1 },
  Pulsar: { limb: '#9ffffb', halo: '#08e9ff', radius: 0.75 },
  Binary: { limb: '#fff7aa', halo: '#ffbf49', radius: 0.72 },
}

function sun(c: Context, type: System['star'], x = 0, scale = 1) {
  const { limb, halo, radius } = spectra[type]
  const r = radius * scale
  const disk = c.createRadialGradient(x, 0, 0, x, 0, r * 7)
  disk.addColorStop(0, '#ffffff')
  disk.addColorStop(0.075, '#fffefa')
  disk.addColorStop(0.13, limb)
  disk.addColorStop(0.15, halo + 'ed')
  disk.addColorStop(0.21, halo + '83')
  disk.addColorStop(0.33, halo + '43')
  disk.addColorStop(0.6, halo + '15')
  disk.addColorStop(1, halo + '00')
  c.fillStyle = disk
  c.fillRect(x - r * 7, -r * 7, r * 14, r * 14)
}

// A stretched optical bloom paired with a sharp, tapered diffraction spike.
function ray(c: Context, angle: number, length: number, width: number, tint: string) {
  c.save()
  c.rotate(angle)
  c.scale(length, width)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, '#ffffff')
  fade.addColorStop(0.25, tint + 'ab')
  fade.addColorStop(0.55, tint + '4d')
  fade.addColorStop(1, tint + '00')
  c.fillStyle = fade
  c.fillRect(-1, -1, 2, 2)
  c.beginPath()
  c.moveTo(-1, 0)
  c.lineTo(0, -0.32)
  c.lineTo(1, 0)
  c.lineTo(0, 0.32)
  c.fill()
  c.restore()
}

export function star(type: System['star']): HTMLCanvasElement {
  const cached = sprites.get(type)
  if (cached) return cached
  const image = document.createElement('canvas')
  image.width = image.height = 256
  const c = image.getContext('2d')!
  c.translate(128, 128)
  // One unit is the chart's projected star radius. Bake the light once per type.
  c.scale(128 / 8.6, 128 / 8.6)
  const { limb, radius } = spectra[type]
  if (type === 'Binary') {
    c.rotate(-0.5)
    c.translate(-0.65, 0)
    sun(c, type)
    ray(c, 0.5, 4.6, 0.24, limb)
    c.globalCompositeOperation = 'lighter'
    sun(c, 'Blue', 1.79, 0.47)
  } else {
    sun(c, type)
    if (type === 'Pulsar') {
      c.rotate(0.44)
      ray(c, 0, 4.4, 0.72, limb)
      ray(c, tau / 4, 8.5, 0.38, limb)
      c.beginPath()
      c.ellipse(0, 0, 2.35, 0.74, 0, 0, tau)
      c.strokeStyle = '#a4fff5b0'
      c.lineWidth = 0.18
      c.stroke()
    } else {
      ray(c, 0, 6.9 * radius, 0.38, limb)
      ray(c, tau / 4, 4.9 * radius, 0.31, limb)
      ray(c, tau / 8, 3.7, 0.21, limb)
      ray(c, -tau / 8, 3.7, 0.21, limb)
    }
  }
  sprites.set(type, image)
  return image
}

export function reticle(c: Context, p: Point, radius: number, hover: boolean, time: number) {
  c.save()
  c.translate(p.x, p.y)
  const ink = hover ? '#ffd995' : '#86f8de'
  // Fixed registration marks keep the target steady as the brackets breathe.
  c.beginPath()
  c.arc(0, 0, radius, 0, tau)
  c.strokeStyle = ink + '6b'
  c.lineWidth = 0.9
  c.stroke()
  const span = 0.32 + 0.055 * Math.sin(time * 2)
  c.beginPath()
  for (let i = 0; i < 4; i++) {
    const angle = ((i + 0.5) * tau) / 4
    c.moveTo(radius * Math.cos(angle - span), radius * Math.sin(angle - span))
    c.arc(0, 0, radius, angle - span, angle + span)
  }
  for (const dir of [-1, 1]) {
    c.moveTo(0, dir * (radius - 1.5))
    c.lineTo(0, dir * (radius + 2.5))
  }
  c.lineCap = 'round'
  c.lineWidth = 4
  c.strokeStyle = '#03101ee6'
  c.stroke()
  c.lineWidth = 2
  c.strokeStyle = ink
  c.stroke()
  c.restore()
}
