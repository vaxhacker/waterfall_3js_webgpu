// The background is a single distant disc. Its unresolved stars and dust
// share a seed with the chart but never change the simulation's random stream.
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

  return (x: number, y: number) => {
    let value = 0
    let weight = 0.58
    for (let i = 0; i < 6; i++) {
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

/** Generate once per seed. Keep the returned canvas for all camera positions. */
export function createSky(seed: number, w = 900): HTMLCanvasElement {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const cloud = turbulence(random)
  const tilt = 0.23 + 0.12 * random()
  const phase = random() * Math.PI * 2
  const gas = document.createElement('canvas')
  const h = Math.round((w * 550) / 900)
  gas.width = w
  gas.height = h
  const raster = gas.getContext('2d', { alpha: false })!
  const image = raster.createImageData(w, h)
  const pixels = image.data
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const x = (col - 0.52 * w) / (w * 0.43)
      const y = (row - 0.48 * h) / (w * 0.43)
      const u = x - tilt * y
      const v = (y + tilt * x) * 2.8
      const r2 = u * u + v * v
      const r = Math.sqrt(r2)
      const gasField = cloud(5 * u, 2.8 * v)
      const dust = cloud(23 + 19 * u + gasField, 10 * v - gasField)
      const swirl = 2 * Math.atan2(v, u) + 6.6 * Math.log(0.23 + r) + phase
      const arm = 0.5 + 0.5 * Math.cos(swirl + 1.8 * gasField + 0.6 * dust)
      const envelope = Math.exp(-2.35 * r2)
      const knots = Math.max(0, 0.87 + gasField + 0.9 * dust)
      // Dust absorbs both the starlight and the diffuse reflection nebulae.
      const lane = 2.6 * (arm - 0.63) + 1.3 * dust
      const transmission = 1 - 0.76 / (1 + 7 * lane * lane)
      const disc = envelope * (0.3 + 1.65 * arm ** 3) * knots * transmission * Math.min(1, 5 * r)
      const plume = Math.max(0, 0.55 + gasField - 0.45 * dust)
      const haze = plume * plume * Math.exp(-0.8 * v * v - 0.54 * u * u)
      const rose = Math.min(1, Math.max(0, 0.42 + 0.64 * u - gasField))
      const core = Math.exp(-5.8 * r) * (0.23 + 0.77 * transmission)
      const bulge = Math.exp(-360 * (u * u + v * v * 0.36))
      const grain = (random() - 0.5) * (3 + 12 * disc + 8 * core)
      const i = 4 * (row * w + col)
      pixels[i] = 3 + grain + (13 + 34 * rose) * disc + 17 * haze + 94 * core + 72 * bulge
      pixels[i + 1] = 7 + grain + (43 - 23 * rose) * disc + 14 * haze + 63 * core + 60 * bulge
      pixels[i + 2] = 17 + grain + (64 - 9 * rose) * disc + 36 * haze + 57 * core + 42 * bulge
      pixels[i + 3] = 255
    }
  }
  raster.putImageData(image, 0, 0)

  // Resolve pinpoints at full resolution. Higher surface brightness means
  // denser star clusters, with gaps cut out by the same dust as the disc.
  const sky = document.createElement('canvas')
  sky.width = w * 2
  sky.height = h * 2
  const c = sky.getContext('2d', { alpha: false })!
  c.drawImage(gas, 0, 0, sky.width, sky.height)
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 90000 * (w / 900) ** 2; i++) {
    const x = random() * sky.width
    const y = random() * sky.height
    const idx = 4 * (Math.floor(y / 2) * w + Math.floor(x / 2))
    const intensity = pixels[idx + 2]!
    if (random() > 0.075 + Math.max(0, intensity - 20) * 0.009) continue
    const luminosity = random() ** 6
    const size = 0.55 + luminosity * 0.92
    c.fillStyle = random() < 0.17 || pixels[idx]! > intensity ? '#ffcd94' : '#b8dbff'
    c.globalAlpha = 0.16 + 0.65 * luminosity
    c.fillRect(x - size / 2, y - size / 2, size, size)
    if (luminosity > 0.97) {
      c.globalAlpha = 0.12
      c.fillRect(x - 2.7, y - 0.4, 5.4, 0.8)
      c.fillRect(x - 0.4, y - 2.7, 0.8, 5.4)
    }
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  // Feather the outer dust into deep space during an orbit.
  const edge = c.createRadialGradient(0, 0, 0.76, 0, 0, 1)
  edge.addColorStop(0, '#050b1b00')
  edge.addColorStop(1, '#050b1b')
  c.translate(w, h)
  c.scale(w, h)
  c.fillStyle = edge
  c.fillRect(-1, -1, 2, 2)
  return sky
}
