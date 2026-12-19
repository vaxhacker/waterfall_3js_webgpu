import { pourRate } from './pour'
import { fixtures, orbitalIrradiance } from './lighting'
import { riverVelocity, riverFlow, focalLength, focusDistance, fireDynamics } from './environment'
import { detail, liquids, type Settings } from './settings'
import {
  dropletRadius,
  STEP,
  fallTime,
  envelope,
  fresnel,
  waveSpeed,
  solverSteps,
  solidDensity,
  LIP,
} from './dynamics'
import { flash, boiling, quenchEnergy } from './thermal'
import { channels, frequency, oscillator, lfoEnvelope } from './modulation'

export const topics = [
  'Waves',
  'Waterfall',
  'Optics',
  'Lighting',
  'Objects',
  'Heat & ice',
  'Combustion',
  'Weather',
  'Wind & leaves',
  'Flock',
  'Space',
  'Lens & film',
  'Modulation',
] as const
export type Topic = (typeof topics)[number]
export interface Reading {
  label: string
  formula: string
  value: number
  unit: string
}

// A cross-section through world z=0 of all four GPU swell components.
// Dynamic wave-grid displacement and local impacts are additional terms.
export function swellAt(x: number, t: number, s: Settings) {
  const component = (k: number, rate: number, dx: number, dz: number) => {
    const psi = dz * x * 1.8 + t * 0.72
    const phase =
      k * x * dx -
      t * s.travel * s.fluidity * rate * Math.sqrt(s.gravity * k) +
      s.phase +
      s.chaos * Math.sin(psi)
    return Math.sin((s.pi / Math.PI) * phase)
  }
  return (
    ((((0.043 * component(s.waveK, 0.74, 0.48, 0.88) +
      0.022 * component(3.65, 0.95, -0.87, 0.49) +
      0.018 * s.harmonic * component(s.waveK * 2, 1.04, 0.48, 0.88) +
      0.012 * component(7.8, 0.78, -0.36, 0.93)) *
      s.ripple) /
      100) *
      s.swell) /
    (1 + Math.log10(1 + s.viscosity) * 0.61)
  )
}

export function equations(s: Settings, t: number, particles = 0, skips = 0, signalTime = t) {
  const data = Object.fromEntries(topics.map((topic) => [topic, [] as Reading[]])) as Record<
    Topic,
    Reading[]
  >
  const section =
    (topic: Topic) =>
    (label: string, formula: string, value: number, unit = '') =>
      data[topic].push({ label, formula, value, unit })
  const grid = [128, 256, 512][detail.indexOf(s.quality)]!
  const dt = STEP / solverSteps(s, grid),
    dx = s.basin / grid
  const speed = waveSpeed(s),
    viscosity = Math.log10(1 + s.viscosity)
  const pulse = envelope(t, s),
    thaw = 1 - s.freeze / 100
  const waves = section('Waves')
  waves('Grid side', 'N', grid, 'cells')
  waves('Grid spacing', 'Δx = L / N', dx, 'm')
  waves('Integration step', 'Δt = 1 / (120 n)', dt * 1000, 'ms')
  waves('Travel speed', 'c = √(1.15g) · travel', speed, 'm/s')
  waves('Courant number', 'C = c Δt / Δx', (speed * dt) / dx)
  waves(
    'Damping',
    'γ = (.64 + 1.8 log₁₀(1+μ)) D / F',
    ((0.64 + 1.8 * viscosity) * s.damping) / s.fluidity,
    '/s',
  )
  waves('Capillary weight', 'σ / 12500', s.tension / 12500)
  waves('Wavelength before distortion', 'λ = 2π / k', (2 * Math.PI) / s.waveK, 'm')
  waves(
    'Primary frequency',
    'ω = .74 √(gk) · travel · F · π′/π',
    (0.74 * Math.sqrt(s.gravity * s.waveK) * s.travel * s.fluidity * s.pi) / Math.PI,
    'rad/s',
  )
  waves('Analytic swell at origin', 'η = Σ Aᵢ sin(θᵢ)', swellAt(0, t, s) * 100, 'cm')
  waves('Wake speed', '√(.64g)', Math.sqrt(0.64 * s.gravity), 'm/s')
  const falls = section('Waterfall')
  falls('Reference lip', 'H', LIP, 'm')
  falls('Gravity', 'g', s.gravity, 'm/s²')
  falls('Viscosity factor', 'V = 1 + .12 log₁₀(1+μ)', 1 + 0.12 * viscosity)
  falls('Flight time', 'τ = √(2H/g) V / F', fallTime(s), 's')
  falls('Vertical speed at impact', '2H / τ', (2 * LIP) / fallTime(s), 'm/s')
  falls('Pulse period', 'P = attack + hold + decay', s.attack + s.hold + s.decay, 's')
  falls('Envelope', 'E = 1 − d (1 − smoothstep(u))', pulse)
  falls(
    'Feed to lip',
    s.riverEnabled && s.riverLinked ? 'Qᵤ = min(24, Q₀ W D v / 3.15)' : 'Qᵤ = Q₀',
    riverFlow(s),
    'm³/s',
  )
  falls(
    'Channel velocity',
    !s.riverEnabled ? 'v = 0' : s.riverLinked ? 'v = thaw · Qᵤ / WD' : 'v = thaw · vᵣ',
    riverVelocity(s),
    'm/s',
  )
  falls('River rise', 'Δh = S L + 0.11', s.riverEnabled ? s.riverLength * s.riverGrade + 0.11 : 0, 'm')
  falls('Froude number', 'Fr = v / √(gD)', riverVelocity(s) / Math.sqrt(s.gravity * s.riverDepth))
  falls('Discharge', 'Q = Qᵤ · E · thaw', riverFlow(s) * pulse * thaw, 'm³/s')
  falls('Mass flow', 'ṁ = ρ Q', s.density * riverFlow(s) * pulse * thaw, 'kg/s')
  falls(
    'Ideal hydraulic power',
    'ρgHQ / 1000',
    (s.density * s.gravity * LIP * riverFlow(s) * pulse * thaw) / 1000,
    'kW',
  )
  falls('Median drop radius', 'r₅₀ = rₘᵢₙ + Δr · 0.5ᵏ', 1000 * dropletRadius(s, 0.5), 'mm')
  falls(
    'Mean drop radius',
    'r̅ = rₘᵢₙ + Δr / (k+1)',
    s.dropMin + (s.dropMax - s.dropMin) / (s.dropBias + 1),
    'mm',
  )
  falls('Pour budget', '560 Q (1 − A sin² πft)', pourRate(s, t), 'drops/s')
  const lights = section('Lighting')
  lights(
    'Lunar contribution',
    'P · sin²(r) · (1+cos φ)/2',
    orbitalIrradiance(s.moon, s.moonPhase, s.moonLight),
  )
  lights(
    'Planet contribution',
    'P · sin²(r) · (1+cos φ)/2',
    orbitalIrradiance(s.planet, s.planetPhase, s.planetLight),
  )
  lights('Star fill', 'star gain · brightness', s.starlight * s.stars)
  for (const id of fixtures) {
    const distance = Math.hypot(s[`${id}X`], s[`${id}Y`], s[`${id}Z`])
    lights(`${id} distance from origin`, 'd = √(x²+y²+z²)', distance, 'm')
    lights(
      `${id} gain before cone`,
      'P / (d²+r²)',
      s[`${id}Power`] / (distance ** 2 + s[`${id}Radius`] ** 2),
    )
  }
  const optics = section('Optics')
  const f0 = fresnel(s.ior)
  optics('Normal reflectance', 'F₀ = ((n−1)/(n+1))²', 100 * f0, '%')
  optics('Schlick at 60°', 'F₀ + (1−F₀) (1−cos θ)⁵', 100 * (f0 + (1 - f0) * 0.5 ** 5), '%')
  optics(
    'Air to liquid at 45°',
    'θ₂ = asin(sin θ₁ / n)',
    (180 / Math.PI) * Math.asin(Math.SQRT1_2 / s.ior),
    '°',
  )
  for (const [i, tint] of liquids[s.liquid].tint.entries()) {
    const factor =
      s.liquid === 'Kool-Aid'
        ? [0.36, 3.4, 2.38][i]! * (0.75 + s.sugar)
        : [2.05, 0.85, 0.88][i]! - 0.83 * Math.min(0.66, tint)
    optics(
      'RGB'[i] + ' transmission at 1 m',
      'T = exp(−σ d / clarity)',
      Math.exp((-s.absorption * factor) / s.clearWater) * 100,
      '%',
    )
  }
  const body = section('Objects'),
    rho = solidDensity[s.ball],
    volume = (4 / 3) * Math.PI * s.radius ** 3
  body('Interactive particles', 'N', particles)
  body('Stone skips', 'n', skips)
  body('Ball mass', 'm = 4πr³ρ / 3', volume * rho, 'kg')
  body('Drop time in vacuum', '√(2h/g)', Math.sqrt((2 * s.dropHeight) / s.gravity), 's')
  body(
    'Submerged acceleration',
    'g (Bρfluid / ρball − 1)',
    s.gravity * ((s.buoyancy * s.density) / rho - 1),
    'm/s²',
  )
  body('Drag rate underwater', '4 + log₁₀(1+μ) / F', 4 + viscosity / s.fluidity, '/s')
  body(
    'Skip threshold at launch',
    'v (.28 + .006 spin) √(ρ / 997)',
    s.force * (0.28 + 0.006 * s.spin) * Math.sqrt(s.density / 997),
    'm/s',
  )
  body('Spin', 'ω = 2π · spin', 2 * Math.PI * s.spin, 'rad/s')
  body('Unit closing speed impulse', 'J / mᵣ = 1 + e', 1 + s.bounce, 'm/s')
  const heat = section('Heat & ice'),
    bath = boiling(s)
  const fire = section('Combustion')
  const { speed: updraft, launch, apex, dragTime, peak, smoke } = fireDynamics(s)
  fire('Plume velocity', 'u = speed · √(gH)', updraft, 'm/s')
  fire('Turnover frequency', 'u / H', updraft / s.flame, 'Hz')
  fire(
    'Tip bend',
    '0.72H tanh(.85w / max(.45,u))',
    0.72 * s.flame * Math.tanh((0.85 * s.wind) / Math.max(0.45, updraft)),
    'm',
  )
  fire('Spark velocity', 'v₀ = launch · √(2gH)', launch, 'm/s')
  fire('Time to apex', 't = ln(1 + k v₀ / g) / k', apex, 's')
  fire('Drag integral', 'D = (1 − exp(−kt)) / k', dragTime, 's')
  fire('Spark apex', 'y = (v₀ + g/k)D − gt/k', peak, 'm')
  fire('Smoke velocity', '.42 lift · √(gH)', smoke, 'm/s')
  fire('Half-width transmission', 'T = exp(−density)', Math.exp(-s.fireDensity))
  fire('Mean coal temperature', '.64 T', s.warmth * 0.64, 'K')
  fire('Green to red', '2.30544 exp(−4024.55/T)', 2.30544 * Math.exp(-4024.55 / s.warmth))
  fire('Blue to red', '6.28788 exp(−9837.79/T)', 6.28788 * Math.exp(-9837.79 / s.warmth))
  fire('Light source radius', '.25 + .76 r', 0.25 + 0.76 * s.flameRadius, 'm')
  const { fuel, enthalpy, buoyancy, rise } = quenchEnergy(s)
  fire('Bed heat reserve', 'Q = 1220 √(H/1.5) · (T/1750) / cooling', fuel, 'kJ')
  fire('Heat per kg', 'q = 2257 + 4.18 max(0,Tᵦ−Tʷ) + 334 ice', enthalpy, 'kJ/kg')
  fire('Water to quench', 'm = Q / q', fuel / enthalpy, 'kg')
  fire('Drying rate', 'k = ln(2) / drying half-life', Math.LN2 / s.fireDrying, '/s')
  fire('Moisture after 1 s', '100 exp(−k · 1 s)', 100 * 2 ** (-1 / s.fireDrying), '%')
  optics('Focal length', 'f = sensor / (2 tan(FOV / 2))', focalLength(s), 'mm')
  optics('Entrance pupil', 'f / N', focalLength(s) / s.fStop, 'mm')
  optics('Focus pull', 'D + A sin(2πνt)', focusDistance(s, t), 'm')
  heat('Ice thickness', '√(h₀² − 2κ Tₐ t / ρL)', 0.2 * s.freeze, 'cm')
  heat('Thaw factor', '1 − ice / 100', thaw)
  heat('Excess temperature', 'T − Tᵦ', s.temperature - s.boilingPoint, '°C')
  heat('Active heat', 'clamp(ΔT/20) · thaw', bath.heat)
  heat('Bubble scale', 'r = r₀ (.55+.45 H) (σ/72)⁰·¹⁵', bath.radius, 'm')
  heat('Rise speed', '√(2gr) / drag', bath.rise, 'm/s')
  heat('Base vent rate', 'rate · H · v / (.45+4r)', bath.frequency, 'Hz')
  heat('Ejection speed', 'kick · v (.7+H)', bath.velocity, 'm/s')
  heat('Stick heating time constant', '1600 / (flame · warmth)', 1600 / (s.flame * s.warmth), 's')
  heat('Steam half-life', 'τ = time to half density', s.steamFade, 's')
  heat('Vapor buoyancy', 'B = max(.02,(Tᵦ−Tₐ)/(273.15+Tᵦ))', buoyancy)
  heat('Steam speed', 'u = lift · √(2gB)', rise, 'm/s')
  const life = s.steamLife
  const entrainment = Math.log1p(1.14 * life) / 1.14
  heat('Rise time integral', 'D = ln(1 + 1.14 · life) / 1.14', entrainment, 's')
  heat('Wisp rise scale', 'y = u · D', rise * entrainment, 'm')
  heat(
    'Wisp drift',
    'wind · coupling · (t − .55(1−e^(−t/.55)))',
    s.wind * s.steamDrift * (life + 0.55 * Math.expm1(-life / 0.55)),
    'm',
  )
  const weather = section('Weather'),
    strike = flash(s, t)
  weather('Gravity speed ratio', '√(g / 9.81)', Math.sqrt(s.gravity / 9.81))
  weather(
    'Precipitation speed scale',
    'v₀ · speed · √(g / 9.81)',
    (s.weather === 'Clear' ? 0 : ['Snow', 'Blizzard'].includes(s.weather) ? 1.28 : 8.7) *
      s.fallSpeed *
      Math.sqrt(s.gravity / 9.81),
    'm/s',
  )
  weather('Strike position', 'x₀ + spread · sin(21.8 i)', strike.x, 'm')
  weather('Flash power', 'I exp(−3 age / duration)', strike.power)
  weather('Next cycle', 'period − age', s.boltRate - strike.age, 's')
  const wind = section('Wind & leaves')
  wind('Cycle factor', 'κ = π′ / π', s.pi / Math.PI)
  wind('Breeze clock', 'τ = t · breeze · κ', (t * s.breeze * s.pi) / Math.PI, 's')
  wind(
    'Gust at origin',
    '1 + G sin(2π τ / P)',
    1 + s.gust * Math.sin((2 * s.pi * t * s.breeze) / s.gustPeriod),
  )
  wind(
    'Leaf descent scale',
    '.87 · speed · fall · √(g / 9.81)',
    0.87 * s.leafSpeed * s.fallSpeed * Math.sqrt(s.gravity / 9.81),
    'm/s',
  )
  wind('Leaf spin', 'ω = 2 · spin', 2 * s.twirl, 'rad/s')
  const flock = section('Flock')
  flock('Wingbeat range minimum', '2.61 · wingbeat', 2.61 * s.wingbeat, 'Hz')
  flock('Flight speed', 'v = 4 · flight', 4 * s.flight, 'm/s')
  flock('Flight loop', '24 + count · spacing', 24 + s.birds * s.spacing, 'm')
  flock(
    'Lead bird x',
    '(vt + 9.2) mod L − 11',
    ((4 * t * s.flight + 9.2) % (24 + s.birds * s.spacing)) - 11,
    'm',
  )
  const space = section('Space')
  space('Pattern phase', '2π′ · rate · t', 2 * s.pi * s.rate * t, 'rad')
  space('Julia constant |c|', 'zₙ₊₁ = zₙ² + c', Math.hypot(s.juliaX, s.juliaY))
  space('Julia budget', '12 + 6 · octaves', 12 + 6 * s.detailLayers)
  space('Fractal weight', 'Σ .54 · .49ⁱ', (0.54 * (1 - 0.49 ** s.detailLayers)) / 0.51)
  space('Planet azimuth', 'α₀ + t ω', s.longitude + t * s.orbitSpeed, '°')
  space('Moon azimuth', 'α₀ + t ω', s.moonX + t * s.moonSpeed, '°')
  space('Planet spin', 't · spin', t * s.rotation, '°')
  const lens = section('Lens & film')
  lens('Exposure gain', '2ᴱⱽ · ISO / 100', (2 ** s.exposure * s.iso) / 100, '×')
  lens(
    'Trail retention at 60 Hz',
    '2^(−1 / (60 · shutter))',
    s.shutter > 0 ? 100 * 2 ** (-1 / (60 * s.shutter)) : 0,
    '%',
  )
  lens('Local spray speed', 'clock · speed', s.bubbleRadius > 0 ? s.bubbleSpeed : 1, '×')
  lens('Light bend at 45°', 'asin(sin(π/4) / IOR)', (180 / Math.PI) * Math.asin(Math.SQRT1_2 / s.ior), '°')
  lens('Film frame', 'floor(t · fps)', Math.floor(t * s.filmRate))
  lens(
    'Grain amplitude',
    '.36 grain √(ISO/100) + film bias',
    ((0.36 * s.grain) / 100) * Math.sqrt(s.iso / 100) + (s.look === 'Film' ? 0.067 : 0),
  )
  lens(
    'Blur radius at 2 m',
    '.017 iris min(1, |2−focus| / 2)',
    0.017 * s.aperture * Math.min(1, Math.abs(2 - s.focus) / 2),
    '% frame',
  )
  lens('Glitch sample', 'floor(t · Hz) + seed', Math.floor(t * s.scramble) + s.glitchSeed)
  const lfo = section('Modulation')
  lfo('Time scale', 'Δtₛᵢₘ / Δtₚₗₐᵧ', s.timeScale, '×')
  for (const id of channels) {
    lfo('Envelope ' + id, 'ADSR(t) · 100', lfoEnvelope(s, id, signalTime) * 100, '%')
    lfo('LFO ' + id, s[`sync${id}`] ? 'tempo / (60 · beats)' : 'rate', frequency(s, id), 'Hz')
    lfo(
      'Range offset ' + id,
      s[`shape${id}`] + '(f t + φ / 360) · depth',
      oscillator(s, id, signalTime) * s[`depth${id}`],
      '%',
    )
  }
  return data
}
