export const liquids = {
  Water: {
    tint: [0.025, 0.34, 0.31],
    viscosity: 1,
    tension: 72,
    ior: 1.333,
    density: 997,
    absorption: 0.62,
  },
  Honey: {
    tint: [1.0, 0.31, 0.016],
    viscosity: 8500,
    tension: 61,
    ior: 1.49,
    density: 1420,
    absorption: 1.8,
  },
  'Liquid metal': {
    tint: [0.64, 0.72, 0.83],
    viscosity: 1.5,
    tension: 485,
    ior: 1.65,
    density: 13540,
    absorption: 4,
  },
  Oil: { tint: [0.28, 0.39, 0.035], viscosity: 110, tension: 32, ior: 1.47, density: 910, absorption: 1.2 },
  Plasma: {
    tint: [0.06, 0.44, 1.0],
    viscosity: 15,
    tension: 145,
    ior: 1.56,
    density: 1850,
    absorption: 2.5,
  },
  Magma: {
    tint: [1.0, 0.075, 0.006],
    viscosity: 18000,
    tension: 350,
    ior: 1.52,
    density: 2650,
    absorption: 4,
  },
} as const
export type Liquid = keyof typeof liquids
export const beds = ['Mossy basalt', 'Glacial ice', 'Sandstone', 'Obsidian', 'Chrome'] as const
export const spaces = ['Gorge', 'Orbit', 'Klein bottle', 'Vortex'] as const
export const tools = ['Orbit', 'Pour', 'Splash', 'Skip', 'Float'] as const
export type Tool = (typeof tools)[number]
export const skies = ['Sunlight', 'Sunset', 'Moonlight', 'Nebula'] as const
export const sizes = ['Auto', '1080p', '4K', '8K', '16K'] as const
export const detail = ['Low', 'High', 'Ultra'] as const
export const models = ['Physical', 'Normals', 'Wave height', 'Depth'] as const

export const controls = {
  flow: ['Flow rate', 0, 24, 0.1, 'm³/s'],
  viscosity: ['Viscosity', 0.1, 20000, 0.1, 'mPa·s'],
  tension: ['Surface tension', 1, 500, 1, 'mN/m'],
  ripple: ['Ripple strength', 0, 200, 1, '%'],
  travel: ['Wave travel', 0.25, 2, 0.05, '×'],
  vibrance: ['Vibrance', 0, 200, 1, '%'],
  foam: ['Foam', 0, 200, 1, '%'],
  spray: ['Spray', 0, 200, 1, '%'],
  ior: ['Refraction index', 1, 2.5, 0.001, ''],
  density: ['Density', 100, 15000, 1, 'kg/m³'],
  absorption: ['Absorption', 0, 4, 0.01, '/m'],
  gravity: ['Gravity', 0.5, 25, 0.01, 'm/s²'],
  wind: ['Crosswind', -4, 4, 0.1, 'm/s'],
  wetness: ['Wetness', 0, 100, 1, '%'],
  sun: ['Sun azimuth', -90, 90, 1, '°'],
  elevation: ['Sun elevation', 4, 80, 1, '°'],
  mist: ['Mist density', 0, 200, 1, '%'],
  exposure: ['Exposure', -2, 2, 0.05, 'EV'],
  bloom: ['Bloom', 0, 200, 1, '%'],
  shafts: ['Light shafts', 0, 200, 1, '%'],
  reflection: ['Reflections', 0, 150, 1, '%'],
  normal: ['Micro normals', 0, 200, 1, '%'],
  force: ['Throw speed', 2, 24, 0.1, 'm/s'],
  spin: ['Stone spin', 0, 60, 1, 'rev/s'],
  buoyancy: ['Buoyancy', 0.1, 3, 0.05, '×'],
  warp: ['Space curvature', 0, 2, 0.01, ''],
  fov: ['Field of view', 25, 95, 1, '°'],
  discharge: ['Pour rate', 0.1, 3, 0.1, '×'],
} as const
export type Parameter = keyof typeof controls
export type Settings = Record<Parameter, number> & {
  liquid: Liquid
  bed: (typeof beds)[number]
  space: (typeof spaces)[number]
  sky: (typeof skies)[number]
  size: (typeof sizes)[number]
  quality: (typeof detail)[number]
  model: (typeof models)[number]
  aa: boolean
  ao: boolean
  trace: boolean
  shadows: boolean
  foliage: boolean
}
export function withLiquid(liquid: Liquid) {
  const { viscosity, tension, ior, density, absorption } = liquids[liquid]
  return { liquid, viscosity, tension, ior, density, absorption }
}

export const defaults: Settings = {
  ...withLiquid('Water'),
  flow: 10.5,
  ripple: 82,
  travel: 1,
  vibrance: 110,
  foam: 85,
  spray: 85,
  gravity: 9.81,
  wind: 0.3,
  wetness: 85,
  sun: -19,
  elevation: 20,
  mist: 49,
  exposure: -0.25,
  bloom: 33,
  shafts: 110,
  reflection: 100,
  normal: 108,
  force: 12,
  spin: 25,
  buoyancy: 1,
  warp: 1,
  fov: 48,
  discharge: 1,
  bed: 'Mossy basalt',
  space: 'Gorge',
  sky: 'Sunlight',
  size: 'Auto',
  quality: 'High',
  model: 'Physical',
  aa: true,
  trace: true,
  ao: true,
  shadows: true,
  foliage: true,
}

export const presets: { name: string; description: string; options: Partial<Settings> }[] = [
  { name: 'Emerald Falls', description: 'Sunlit water · Mossy basalt', options: {} },
  {
    name: 'Golden Hour',
    description: 'Honey · Sandstone canyon',
    options: {
      ...withLiquid('Honey'),
      sky: 'Sunset',
      bed: 'Sandstone',
      sun: -22,
      elevation: 15,
      flow: 14,
      foam: 25,
    },
  },
  {
    name: 'Lunar Tide',
    description: 'Low gravity · Ice and starlight',
    options: {
      bed: 'Glacial ice',
      sky: 'Moonlight',
      space: 'Orbit',
      gravity: 1.62,
      flow: 7,
      wind: 1.3,
      foliage: false,
    },
  },
  {
    name: 'Mercury Loop',
    description: 'Liquid metal · Klein bottle',
    options: {
      ...withLiquid('Liquid metal'),
      bed: 'Chrome',
      space: 'Klein bottle',
      sky: 'Nebula',
      foliage: false,
      foam: 18,
      gravity: 4,
      warp: 1.45,
    },
  },
  {
    name: 'Event Horizon',
    description: 'Plasma · Twisted spacetime',
    options: {
      ...withLiquid('Plasma'),
      bed: 'Obsidian',
      space: 'Vortex',
      sky: 'Nebula',
      gravity: 6,
      bloom: 90,
      foliage: false,
      warp: 1.2,
    },
  },
  {
    name: 'Caldera',
    description: 'Molten rock · Volcanic night',
    options: {
      ...withLiquid('Magma'),
      bed: 'Obsidian',
      sky: 'Moonlight',
      foliage: false,
      foam: 15,
      flow: 16,
      bloom: 85,
      mist: 95,
    },
  },
  {
    name: 'Alien Spring',
    description: 'Oil · Floating islands',
    options: {
      ...withLiquid('Oil'),
      space: 'Orbit',
      sky: 'Nebula',
      gravity: 3.1,
      travel: 1.8,
      vibrance: 155,
    },
  },
]
export function preset(index: number, current: Settings = defaults): Settings {
  return { ...defaults, ...presets[index]?.options, size: current.size, quality: current.quality }
}

export function resolution(size: Settings['size'], width: number, height: number, limit: number) {
  const target = [0, 1920, 3840, 7680, 15360][sizes.indexOf(size)] ?? 0
  const longest = Math.max(width, height, 1)
  const scale = Math.min(target || longest, limit) / longest
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}
