// Dust and stars have independent streams so changing texture resolution
// leaves the brightest background stars in place.
function stream(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function turbulence(random: () => number) {
  const field = new Float32Array(256 * 256)
  for (let i = 0; i < field.length; i++) field[i] = 2 * random() - 1

  function sample(x: number, y: number) {
    const u = Math.floor(x)
    const v = Math.floor(y)
    const left = u & 255
    const right = (u + 1) & 255
    const top = (v & 255) << 8
    const bottom = ((v + 1) & 255) << 8
    const dx = x - u
    const dy = y - v
    const a = dx * dx * (3 - 2 * dx)
    const b = dy * dy * (3 - 2 * dy)
    const upper = field[top + left]! * (1 - a) + field[top + right]! * a
    const lower = field[bottom + left]! * (1 - a) + field[bottom + right]! * a
    return upper * (1 - b) + lower * b
  }

  return (x: number, y: number, octaves: number) => {
    let value = 0
    let weight = 0.58
    for (let i = 0; i < octaves; i++) {
      value += sample(x, y) * weight
      // Rotate successive octaves to break up the lattice.
      const next = 1.7 * x + 1.16 * y
      y = 1.7 * y - 1.16 * x + 54
      x = next + 17
      weight *= 0.56
    }
    return value
  }
}

function square(x: number) {
  return x * x
}

// The distant disc is nearly edge-on. Warp the gas, then use a different
// depth through the same clouds for the foreground dust silhouettes.
function nebula(seed: number, w: number, h: number, pixels: Uint8ClampedArray) {
  const random = stream(seed)
  const cloud = turbulence(random)
  const tilt = 0.28 + 0.18 * random()
  const bend = (random() - 0.5) * 0.55
  const centre = (random() - 0.5) * 0.18
  for (let row = 0; row < h; row++) {
    const y = (row + 0.5 - h / 2) / w
    for (let col = 0; col < w; col++) {
      const x = (col + 0.5) / w - 0.5
      const u = x - tilt * y
      const v = y + tilt * x + bend * (u * u - 0.04)
      const gas = cloud(6.8 * u + 4, 10 * v + 5, 5)
      const folds = cloud(20 * u + 1.2 * gas, 36 * v + 1.7 * gas, 5)
      const wisps = cloud(77 * u + folds, 105 * v + 3 * gas + 1.4 * folds, 3)
      const ridge = v + 0.055 * gas + 0.024 * folds + 0.009 * wisps
      const lane = ridge - 0.052 * folds - 0.016 * wisps
      const depth = lane / (0.021 + 0.01 * gas)
      const transmission = 1 - 0.94 / (1 + depth * depth)
      // Light catches the far edge of each dust cloud. Let the silhouette
      // break up into knots before it meets the cool outer reflection nebula.
      const edge = 1 / (1 + square((lane + 0.02 + 0.013 * gas) * 170))
      const knots = square(Math.max(0, 0.72 + 0.49 * gas + 0.54 * folds + 0.27 * wisps))
      const halo = Math.exp(-39 * v * v) * square(0.72 + 0.46 * gas + 0.2 * folds)
      const band = Math.exp(-140 * ridge * ridge)
      const emission = knots * band * (0.57 + 0.95 * band ** 4 + 0.68 * edge)
      // Roll off the brightest gas so map lights retain distinct white cores.
      const light = (transmission * emission) / (0.88 + 0.55 * emission)
      const haze = halo * (0.25 + 0.75 * transmission)
      const violet = Math.min(1, Math.max(0, 0.43 + 1.8 * u + 0.46 * gas - 0.38 * folds))
      const bulge = Math.exp(-94 * square(u - centre) - 460 * ridge * ridge)
      const amber = bulge * (0.16 + transmission * 0.57 + light * 0.68)
      const cool = light * (1 - 0.69 * bulge)
      const grain = (random() - 0.5) * (2.4 + 19 * light + 16 * amber)
      const i = 4 * (row * w + col)
      pixels[i] = 3 + grain + (12 + 68 * violet) * cool + 14 * haze + 126 * amber
      pixels[i + 1] = 7 + grain + (98 - 56 * violet) * cool + 23 * haze + 79 * amber
      pixels[i + 2] = 18 + grain + (123 + 6 * violet) * cool + 55 * haze + 48 * amber
      pixels[i + 3] = 255
    }
  }
}

function starlight(
  c: CanvasRenderingContext2D,
  seed: number,
  w: number,
  h: number,
  pixels: Uint8ClampedArray,
) {
  const random = stream(seed ^ 0x84bd213a)
  const scale = w / 900
  c.save()
  c.globalCompositeOperation = 'lighter'
  // A thin foreground of field stars, then increasingly faint pinpoints
  // concentrated in the bright gas, with gaps along the obscuring lane.
  const count = Math.round(98000 * scale * scale)
  for (let i = 0; i < count; i++) {
    const x = random() * 2 * w
    const y = random() * 2 * h
    const idx = 4 * (Math.floor(y / 2) * w + Math.floor(x / 2))
    const red = pixels[idx]!
    const blue = pixels[idx + 2]!
    const density = Math.max(0, blue - 20, red - 8)
    const chance = random()
    const brightness = random()
    const warmth = random()
    if (chance > (i < 8000 ? 0.14 : 0.062 + density * 0.007)) continue
    const power = brightness ** 5 * (i < 24000 ? 1 : 0.37)
    const size = 0.52 + power * scale
    c.fillStyle = warmth < (red > blue ? 0.66 : 0.16) ? '#ffdda4' : warmth > 0.74 ? '#e4efff' : '#9fcaff'
    c.globalAlpha = 0.19 + 0.68 * power
    c.fillRect(x - size / 2, y - size / 2, size, size)
    // A few bright stars illuminate tight associations of faint companions.
    // Give each group its own stream so it cannot move later stars.
    if (power > 0.95 && density > 52) {
      const cluster = stream(seed ^ Math.imul(i, 0x9e3779b1))
      const radius = (10 + cluster() * 30) * scale
      for (let k = 0; k < 75; k++) {
        const angle = cluster() * Math.PI * 2
        const distance = cluster() * radius
        c.globalAlpha = 0.16 + 0.36 * cluster()
        c.fillRect(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, scale, scale)
      }
      c.globalAlpha = 0.19 + 0.68 * power
    }
    if (power > 0.83) {
      const r = 7 * scale
      const bloom = c.createRadialGradient(x, y, 0, x, y, r)
      bloom.addColorStop(0, '#f0f8ff91')
      bloom.addColorStop(0.32, '#9ed7ff2a')
      bloom.addColorStop(1, '#8caeff00')
      c.fillStyle = bloom
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
  }
  c.restore()
}

/** Generate once per seed and detail level. Keep the result for all camera positions. */
export function createSky(seed: number, w = 900): HTMLCanvasElement {
  const h = Math.round((w * 550) / 900)
  const gas = document.createElement('canvas')
  gas.width = w
  gas.height = h
  const raster = gas.getContext('2d', { alpha: false })!
  const image = raster.createImageData(w, h)
  nebula(seed, w, h, image.data)
  raster.putImageData(image, 0, 0)
  const sky = document.createElement('canvas')
  sky.width = w * 2
  sky.height = h * 2
  const c = sky.getContext('2d', { alpha: false })!
  c.drawImage(gas, 0, 0, sky.width, sky.height)
  starlight(c, seed, w, h, image.data)
  return sky
}
