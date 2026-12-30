import type { Environment, Layer, Region, SurfaceMap } from '@4xsimulator/sdk/surface'

// Keep color stops and legend values together so the atlas and globe share a scale.
type Scale = readonly (readonly [number, number, string])[]
const relief: Scale = [
  [-4500, 0x101e4a, '−4.5 km'],
  [-1, 0x42c9d6, 'Shelf'],
  [0, 0x68a372, '0 m'],
  [1200, 0xe7c77f, '1.2 km'],
  [3000, 0xb26b54, '3 km'],
  [5500, 0xfff9eb, '5.5 km+'],
]
const rainfall: Scale = [
  [0, 0x874e3f, '0'],
  [30, 0xecc886, '30'],
  [80, 0xa5e4bf, '80'],
  [160, 0x3dabc7, '160'],
  [300, 0x393a9a, '300+ mm/mo'],
]
const fertility: Scale = [
  [0, 0x262440, '0'],
  [25, 0x4a4c89, '25'],
  [50, 0x218e96, '50'],
  [75, 0x79ce78, '75'],
  [100, 0xffed83, '100'],
]
const belt = 0x854454,
  clouds = 0xffe9ca
const shelf = 0x46d0c4,
  sea = 0x15558c,
  ice = 0xe0f8ff,
  woods = 0x18604a,
  stream = 0x52d9f6
const rock = {
  Garden: [0xd6b878, 0x857a72],
  Gaia: [0x9dda4c, 0x2c9760],
  Tomb: [0x996448, 0xb5a492],
  Machine: [0x152b42, 0x42708d],
  Ecumenopolis: [0x34233b, 0x895663],
  Forest: [0xb1b36e, 0x6b7765],
  Ocean: [0xf2d591, 0x8c7769],
  Ice: [0x6395b1, 0xbbdcea],
  Tundra: [0xaaa67e, 0x697481],
  Desert: [0xffce7e, 0xa34e38],
  Barren: [0x736877, 0xe3c4ac],
  Toxic: [0x634157, 0xe2c84e],
  Crystal: [0x492180, 0xd69eff],
  Volcanic: [0x2c2136, 0x94423a],
  'Gas giant': [belt, clouds],
} as const

const districts: Record<string, number> = {
  'Reactor core': 0xffb34c,
  'Heat sink': 0x0a1c31,
  'Power bus': 0x37f9ff,
  'Cooling fins': 0x5796a5,
  'Service trench': 0x020919,
  'Data vault': 0x153250,
  'Fabricator array': 0x315672,
  'Central spire': 0xfff7dc,
  'Ring railway': 0xffc460,
  'Transit corridor': 0xea8636,
  Arcology: 0x925668,
  Skyport: 0x534767,
  'Industrial district': 0x362238,
  'Fallout crater': 0xb4cb3b,
  'Blast zone': 0x30252c,
  'Impact rim': 0xefbb7a,
}
export function luminous(c: Region) {
  return (
    c.biome === 'Power bus' ||
    c.biome === 'Reactor core' ||
    c.biome === 'Central spire' ||
    c.biome === 'Ring railway' ||
    c.biome === 'Transit corridor'
  )
}
function scale(layer: Layer, env: Environment): Scale {
  const gas = env.climate === 'Gas giant'
  if (layer === 'Rainfall') return rainfall
  if (layer === 'Fertility') return fertility
  if (layer === 'Relief') return gas ? [[0, 0x66788d, 'No solid surface']] : relief
  if (layer === 'Temperature') {
    // Earthlike worlds share a freezing point key. Very hot and cold worlds need
    // a local scale so their equator-to-pole variation remains visible.
    const rounded = Math.round(env.temperature / 5) * 5
    const center = gas ? rounded : rounded - Math.min(20, Math.max(-15, rounded))
    const step = gas ? 6 : 20
    return [0x453484, 0x319be3, 0xcdfff5, 0xffcf62, 0xd53144].map((color, i) => {
      const t = center + (i - 2) * step
      return [t, color, (i === 0 ? '≤' : i === 4 ? '≥' : '') + t + '°C'] as const
    })
  }
  if (gas)
    return [
      [0, belt, 'Belts'],
      [1, clouds, 'Clouds'],
    ]
  const [low, high] = rock[env.climate]
  const key: [number, number, string][] = []
  if (env.water > 0) {
    if (env.climate === 'Gaia') key.push([0, 0x074b85, 'Ocean'], [0, 0x2bfad6, 'Reef'])
    else if (env.climate === 'Tomb') key.push([0, 0x646a38, 'Contaminated sea'])
    else if (env.climate === 'Toxic') key.push([0, 0x85cc6b, 'Brine'])
    else key.push([0, sea, 'Ocean'], [0, shelf, 'Shelf'])
  }
  if (env.water < 100) {
    if (env.climate === 'Machine')
      key.push([0, low, 'Panels'], [0, 0x37f9ff, 'Power bus'], [0, 0xffb34c, 'Reactor'])
    else if (env.climate === 'Ecumenopolis')
      key.push([0, low, 'Industry'], [0, 0x925668, 'Arcology'], [0, 0xffc460, 'Rail'], [0, 0xfff7dc, 'Spire'])
    else if (env.climate === 'Tomb')
      key.push([0, low, 'Cinders'], [0, high, 'Ash'], [0, 0x30252c, 'Blast zone'], [0, 0xb4cb3b, 'Fallout'])
    else {
      key.push([0, low, 'Lowland'], [0, high, 'Upland'])
      if (env.water && env.pressure) key.push([0, stream, 'River'])
      if (env.water && env.pressure && env.pressure < 300 && env.climate !== 'Toxic')
        key.push([0, env.climate === 'Gaia' ? 0x088154 : woods, 'Vegetation'])
    }
  }
  if (env.water > 0) key.push([0, ice, 'Ice'])
  return key
}

export function legend(layer: Layer, env: Environment) {
  return scale(layer, env).map(([, rgb, label]) => ({
    color: '#' + rgb.toString(16).padStart(6, '0'),
    label,
  }))
}

function unit(t: number) {
  return Math.max(0, Math.min(1, t))
}

// Packed RGB avoids temporary channel arrays in the pixel loop.
function mix(a: number, b: number, t: number) {
  if (t <= 0) return a
  if (t >= 1) return b
  const u = 1 - t
  return (
    (Math.round((a >> 16) * u + (b >> 16) * t) << 16) |
    (Math.round(((a >> 8) & 255) * u + ((b >> 8) & 255) * t) << 8) |
    Math.round((a & 255) * u + (b & 255) * t)
  )
}

function sample(stops: Scale, value: number) {
  for (let n = 1; n < stops.length; n++) {
    const [hi, b] = stops[n]!
    if (value <= hi) {
      const [lo, a] = stops[n - 1]!
      return mix(a, b, (value - lo) / (hi - lo))
    }
  }
  return stops[stops.length - 1]![1]
}

function ground(c: Region, env: Environment, grain: number) {
  const h = c.height
  if (c.ice) {
    if (env.climate === 'Tomb') return mix(0x766764, 0xd3ccc2, -c.temperature / 42 + grain * 0.12)
    if (c.ocean) return mix(0x88c6e6, ice, -c.temperature / 34)
    return mix(0xb1d8ef, 0xf8ffff, 0.35 + h / 4900 - c.temperature / 85)
  }
  if (c.ocean) {
    if (env.climate === 'Gaia')
      return h > -650 ? mix(0x93ffde, 0x12d9c5, -h / 650) : mix(0x038caa, 0x052d75, (-h - 650) / 2800)
    if (env.climate === 'Tomb') return mix(0xb79745, 0x242a32, -h / 2100)
    const water = h < -1000 ? mix(sea, 0x061638, (-h - 1000) / 4000) : mix(shelf, sea, -h / 1000)
    return env.climate === 'Toxic' ? mix(water, 0xafcd38, 0.68 + h / 6000) : water
  }
  const [low, high] = rock[env.climate]
  if (env.climate === 'Machine' || env.climate === 'Ecumenopolis') {
    const color = districts[c.biome]!
    if (luminous(c)) return color
    const lights = env.climate === 'Machine' ? 0x8edee8 : 0xffdaa0
    return mix(color, lights, (grain + 1) * 0.09 + (grain > 0.73 ? 0.47 : 0))
  }
  if (env.climate === 'Tomb') {
    const impact = districts[c.biome]
    if (impact) return impact
    return c.biome === 'Ruined city'
      ? mix(0x342730, 0xb67141, 0.5 + grain * 0.5)
      : mix(low, high, h / 3200 + grain * 0.23)
  }
  if (env.climate === 'Gaia') {
    const forest = mix(0xaef056, 0x007d54, (c.rain - 35) / 100)
    const ground = mix(0xdcc576, 0x958ca0, h / 4000)
    return mix(mix(ground, forest, c.fertility / 58), 0x68ffff, c.river)
  }
  let color = mix(low, high, h / 3100 + grain * 0.09)
  if (env.climate === 'Volcanic') {
    // Trace luminous cracks along hot basin rims.
    const glow = unit((c.temperature - 45) / 90) * unit(1 - Math.abs(h - 560 + grain * 90) / 190)
    color = mix(color, mix(0xff4710, 0xffdb63, glow * glow), 1.6 * glow)
  } else if (env.climate === 'Crystal') {
    color = mix(color, 0xabffff, (h - 2700) / 1300 + grain * 0.18)
  } else if (env.climate === 'Toxic') {
    color = mix(color, 0xc1d444, c.rain / 170)
  }
  const canopy = mix(0x97b85c, woods, (c.rain - 30) / 115)
  const cover = unit(c.fertility / 56) * unit((3800 - h) / 1900)
  color = mix(color, canopy, cover)
  return mix(color, stream, 0.88 * c.river)
}

export function texture(map: SurfaceMap, layer: Layer): Uint8ClampedArray {
  const { cells, width, height, env } = map
  const data = new Uint8ClampedArray(width * height * 4)
  const stops = scale(layer, env)
  const gas = env.climate === 'Gas giant'
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!
    let rgb: number,
      light = 1
    if (layer === 'Temperature') rgb = sample(stops, c.temperature)
    else if (layer === 'Rainfall') rgb = sample(stops, c.rain)
    else if (layer === 'Fertility') rgb = sample(stops, c.fertility)
    else {
      const hash = Math.imul(i ^ env.seed, 0x6c8e9cf5)
      const grain = (Math.imul(hash ^ (hash >>> 16), 0x27d4eb2d) >>> 16) / 32768 - 1
      if (layer === 'Relief') rgb = sample(stops, c.height)
      else if (gas) {
        // Follow the simulated atmospheric currents, including the moving vortex.
        const heat = c.temperature - env.temperature
        const tone = 0.54 - heat / 16 + 0.08 * Math.sin(heat * 1.6)
        rgb = mix(mix(belt, 0xe09962, tone * 2), clouds, tone * 2 - 1)
        light += grain * 0.04
      } else rgb = ground(c, env, grain)
      if (!gas) {
        const x = i % width,
          y = (i - x) / width
        // Northwest cartographic lighting, with wrapped slopes at the date line.
        const dx =
          cells[i + (x + 1 < width ? 1 : 1 - width)]!.height - cells[i + (x ? -1 : width - 1)]!.height
        const dy = cells[y + 1 < height ? i + width : i]!.height - cells[y ? i - width : i]!.height
        const slope = (dx + dy) * (width / 384)
        const strength =
          layer === 'Relief'
            ? 0.21
            : c.ocean
              ? 0.08
              : env.climate === 'Machine' || env.climate === 'Ecumenopolis'
                ? 0.15
                : 0.43
        light += (strength * slope) / (900 + Math.abs(slope)) + grain * (c.ocean ? 0.015 : 0.045)
      }
    }
    data[4 * i] = (rgb >> 16) * light
    data[4 * i + 1] = ((rgb >> 8) & 255) * light
    data[4 * i + 2] = (rgb & 255) * light
    data[4 * i + 3] = 255
  }
  return data
}
