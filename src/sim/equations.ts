import { lunarBeams } from '@waterfallsim/studio/scene/illumination'
import { precipitationSpeed } from '@waterfallsim/studio/scene/weather-input'
import { orreryAt } from '@waterfallsim/studio/scene/orrery'
import { readWorks } from '@waterfallsim/studio/scene/headworks'
import { gateRegime, worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { riverSupply } from '@waterfallsim/studio/scene/inflow'
import { floodActive, floodLevel, floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import { companionAt, parhelionAzimuth } from '@waterfallsim/studio/scene/suns'
import { effectiveCurve, grayResponse, highlightChroma } from '@waterfallsim/studio/scene/print-curve'
import { dripPlaces } from '@waterfallsim/studio/scene/drips'
import { capillaryHz, sphereOptics } from '@waterfallsim/studio/scene/suspended'
import { capillarySurface } from '@waterfallsim/studio/scene/tension'
import { branchBudget, branchDrying, branchMist, rainSoak } from '@waterfallsim/studio/scene/branches'
import { growthAt } from '@waterfallsim/studio/scene/growth'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { sheetGrid } from '@waterfallsim/studio/scene/whitewater'
import { patternSide } from '@waterfallsim/studio/scene/wet-patterns'
import { extensionLoss, reproduction, workingDistance } from '@waterfallsim/studio/scene/close-focus'
import { sprayAngle, sprayDispersion, conductorFresnel, fringeSpacing } from '@waterfallsim/studio/scene/water-light'
import { fanField } from '@waterfallsim/studio/scene/airjet'
import { syrupDrag, syrupDraw, syrupShare } from '@waterfallsim/studio/scene/syrup'
import { swellLength, swellSum, swellTerms, transmission } from '@waterfallsim/studio/scene/math-figures'
import { airLoad, filmPhase, saturation, waterFilm } from '@waterfallsim/studio/scene/decompression'
import { blendFractions, blendVolume, contactFactor, fraction, hasMixture, shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { activeFilter, activeProfile, angleOfView, lensExposure } from '@waterfallsim/studio/scene/lens'
import { whirlField } from '@waterfallsim/studio/scene/whirlpool'
import { grainRestitution } from '@waterfallsim/studio/scene/sand'
import type { PatternShifts } from '@waterfallsim/studio/scene/pace-clocks'
import { pourRate } from '@waterfallsim/studio/scene/pour'
import { skipLift, skipTurn, skipSpin, stoneProfiles } from '@waterfallsim/studio/scene/stone'
import { fixtures, orbitalIrradiance } from '@waterfallsim/studio/scene/lighting'
import { dyeDiffusion } from '@waterfallsim/studio/scene/dye-flow'
import { lipDraft, stationVelocity } from '@waterfallsim/studio/scene/channel'
import { airTime, askedTime, jetReach, jetSection, slopeSpeed, tallTime } from '@waterfallsim/studio/scene/nappe'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import {
  riverVelocity,
  riverFlow,
  focalLength,
  focusDistance,
  fireDynamics,
  gustAtOrigin,
} from '@waterfallsim/studio/scene/environment'
import { coalKelvin, fireBend, fireChroma, fireRadius, sparkAt } from '@waterfallsim/studio/scene/fire'
import { detail, type Settings } from '@waterfallsim/studio/scene/settings'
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
} from '@waterfallsim/studio/scene/dynamics'
import { flash, boiling, bubbleNumbers, quenchEnergy } from '@waterfallsim/studio/scene/thermal'
import { drumLanes, drumSignal } from '@waterfallsim/studio/scene/break-score'
import { grainRate, grainSignal, grainSource, liveDuration } from '@waterfallsim/studio/scene/grain-score'
import { channels, frequency, oscillator, lfoEnvelope } from '@waterfallsim/studio/scene/modulation'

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

// A cross-section through world z=0 of the GPU swell components.
// Dynamic wave-grid displacement and local impacts are additional terms.
export const swellAt = (x: number, t: number, s: Settings, apart?: readonly number[]) => swellSum(swellTerms(s, t, x, 0, apart))

export function equations(
  s: Settings,
  t: number,
  particles = 0,
  skips = 0,
  signalTime = t,
  audioTick?: number,
  targetDistance?: number,
  swell?: readonly number[],
  paces?: PatternShifts,
) {
  const data = Object.fromEntries(topics.map((topic) => [topic, [] as Reading[]])) as Record<Topic, Reading[]>
  const section =
    (topic: Topic) =>
    (label: string, formula: string, value: number, unit = '') =>
      data[topic].push({ label, formula, value, unit })
  const grid = [128, 256, 512][detail.indexOf(s.quality)]!
  // These are the values for one WaveGrid dispatch at the selected quality. The solver
  // uploads C², while the panel shows C. The damping and capillary readings below
  // mirror the coefficients packed in gpu/solver.ts before local edge losses.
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
  const edge = capillarySurface(s)
  waves('Capillary length', 'ℓ = √(σ / ρg)', edge.length * 1000, 'mm')
  waves('Wall rise', 'h = 2ℓ sin((90° − θ) / 2)', edge.rise * 1000, 'mm')
  waves('Capillary wavelength', 'λ = 2πℓ', 2 * Math.PI * edge.length * 1000, 'mm')
  waves('Capillary wave speed', 'c = √(2gℓ)', edge.speed, 'm/s')
  if (s.pi) waves('Wavelength before distortion', 'λ = 2π² / (k π′)', swellLength(s, s.waveK), 'm')
  waves(
    'Primary frequency',
    'ω = .74 √(gk) · travel · F · π′/π',
    (0.74 * Math.sqrt(s.gravity * s.waveK) * s.travel * s.fluidity * s.pi) / Math.PI,
    'rad/s',
  )
  waves('Analytic swell at origin', 'η = Σ Aᵢ sin(θᵢ)', swellAt(0, t, s, swell) * 100, 'cm')
  const gated = worksRunning(s)
  if (floodActive(s)) {
    if (gated) {
      const w = readWorks(s)
      waves('Basin level', 'h = Vᵦ / Aᵦ', w.level, 'm')
      waves('Basin outlet', 'Qₒ = bₒ √g · (⅔[h−zₒ]₊)³ᐟ²', w.outlet, 'm³/s')
      waves('Overbank loss', 'Qₓ = [Vᵦ − 1.4Aᵦ]₊ / Δt', w.overflow, 'm³/s')
    } else {
      waves('Flood crest', 'H = b + (1.4 − b)P/100', floodLimit(s), 'm')
      waves('Flood height', 'h = b + (H − b) · x²(3 − 2x)', floodLevel(s, t), 'm')
    }
    waves('Exposed drying', 'λ = ln 2 / t½', Math.LN2 / s.floodDry, '1/s')
    waves('Pocket half-life', 't½ · (1 + 8r)', s.floodDry * (1 + 0.08 * s.floodPocket), 's')
  }
  waves('Wake speed', '√(.64g)', Math.sqrt(0.64 * s.gravity), 'm/s')
  const whirl = whirlField(s)
  waves('Orbital speed', 'uθ(R) = U', whirl.speed, 'm/s')
  waves('Inward current', '−uᵣ(R) = A', whirl.draw, 'm/s')
  waves('Funnel at centre', 'D = min(.88h, eU²k/2g)', whirl.depth, 'm')
  waves('Funnel at core rim', 'Δh(R) = −D / e', -whirl.depth / Math.E, 'm')
  waves('Foam retained per step', 'B = exp(−Δt / τᶠ)', 100 * Math.exp(-dt / s.foamLife), '%')
  waves('Foam liquid retained', 'L′ / L = exp(−Δt / τᵈ)', 100 * Math.exp(-dt / s.foamDrain), '%')
  waves('Liquid half-life', 't½ = τᵈ ln 2', s.foamDrain * Math.LN2, 's')
  waves('Fresh foam at unit impact', 'R = 1 − exp(−kΔt)', 100 * (1 - Math.exp(-s.foamRenew * dt)), '%')
  // Reference sizes use the nominal pitch with no sorting, per-cell
  // variance or strain. Nearby walls clip a fully drained bubble.
  const freeDiameter = 2 * (0.089 + 0.389 * 0.64 ** 2) * s.foamCell
  const film = bubbleNumbers(s, freeDiameter / 2000, Math.abs(s.current))
  waves('Bubble pressure', 'Δp = 2σ/R', film.pressure, 'Pa')
  waves('Gravity against tension', 'Bo = ρgR²/σ', film.bond, '')
  waves('Current against tension', 'We = ρv²R/σ', film.weber, '')
  waves('Viscous damping', 'Oh = μ/√(ρσR)', film.ohnesorge, '')
  waves('Free diameter after drainage', 'd∞ = 2R₀ G', freeDiameter * s.foamGrowth, 'mm')
  waves('Wall in fresh foam', 'w₀ = .087 d T', 0.087 * s.foamCell * s.foamThickness, 'mm')
  waves('Wall after drainage', 'w∞ = .028 d T', 0.028 * s.foamCell * s.foamThickness, 'mm')
  waves('Microbubble pitch', 'm = d / 3.41', s.foamCell / 3.41, 'mm')
  waves(
    'Fine detail cutoff',
    'p = .58 m min(1,E)',
    ((0.58 * s.foamCell) / 3.41) * Math.min(1, s.foamStretch),
    'mm/px',
  )
  waves('Drift scale', 'U = u (1−ice) / D', (s.foamDrift * thaw) / syrupDrag(s), 'm/s')
  waves('Foam cell travel at U', 'C = U Δt / Δx', (s.foamDrift * thaw * dt) / (syrupDrag(s) * dx), 'cells')
  const falls = section('Waterfall')
  // τ shapes the falls as drawn. Water that suggests a greater height takes t.
  // Water that runs down rock takes t too, and has nothing of a free fall.
  const rock = slides(s), slow = rock || tallTime(s) > 1
  falls('Signed transport', slow ? 'v = d H / t' : 'v = d H / τ', (s.fallDirection * LIP) / airTime(s), 'm/s')
  falls('Flow smoothing', 'α = 1 − exp(−Δt/τ)', s.fallSmoothing ? -Math.expm1(-STEP / s.fallSmoothing) : 1)
  falls('Triangles per sheet', 'N = 2 M²', 2 * sheetGrid(s) ** 2)
  falls('Reference lip', 'H', LIP, 'm')
  const [strength, , , , ribbons, gap] = designerUniforms(s)
  falls('Ribbon count', 'N', ribbons)
  falls('Gap before variation', 'g = S g₀', 100 * strength * gap, '%')
  if (gap * strength > 0) {
    const half = Math.max(0, 0.39 * gap * strength - 0.025)
    falls(
      'Nominal dry width',
      '2(h + g sin(2πh)/2π)',
      200 * (half + (strength * gap * Math.sin(2 * Math.PI * half)) / (2 * Math.PI)),
      '% of pitch',
    )
    falls('Notch phase', 'φ = 2π θ / 360', (s.fallNotch * Math.PI) / 180, 'rad')
  }
  const issued = jetSection(s, 0)
  const foot = jetSection(s, 1)
  falls('Flow per metre', 'q = Q / B', issued.unitFlow, 'm²/s')
  falls('Critical speed', 'vᶜ = ∛(gq)', Math.cbrt(s.gravity * issued.unitFlow), 'm/s')
  if (rock) falls('Speed at the pool', 'v dv/dl = g sin θ − f v³ / q', slopeSpeed(s), 'm/s')
  else {
    falls('Throw', 'L = v₀ τ', issued.distance, 'm')
    falls('Lip core', 'b₀ = q / v₀', 1000 * issued.depth, 'mm')
    falls('Impact speed', 'v = √(L² + 4H²) / τ', foot.speed, 'm/s')
    falls('Impact core', 'b = q / v', 1000 * foot.depth, 'mm')
    falls('Estimated air', 'α = 2ξ / (b + 2ξ)', 100 * foot.voidFraction, '%')
  }
  falls('Sheet Reynolds', 'Re = ρq / μ', foot.reynolds)
  if (!rock) falls('Sheet Weber', 'We = ρvq / σ', foot.weber)
  if (hasMixture(s)) {
    const doses = s.mixDoseC || s.mixDoseD
    falls(doses ? 'Base B fraction' : 'B fraction', 'w = 2ᵇ x / (1 − x + 2ᵇ x)', 100 * fraction(s), '%')
    if (doses) {
      const weights = blendFractions(s)
      falls('Blend volume', 'V = 100 + C + D', blendVolume(s), 'mL')
      for (const [i, weight] of weights.entries())
        falls('ABCD'[i] + ' share', 'φᵢ = Vᵢ / V', weight * 100, '%')
      falls('Contact factor', 'I = min(1, 4Σ φᵢφⱼ), unlike pairs', contactFactor(s, weights))
    }
    falls('Mix density', doses ? 'ρ = Σφᵢρᵢ' : 'ρ = (1−w)ρA + wρB', s.density, 'kg/m³')
    falls('Mix viscosity', doses ? 'log₂ μ = Σφᵢ log₂ μᵢ + dI' : s.liquid === s.liquidB ? 'μA¹⁻ʷ μBʷ' : 'μA¹⁻ʷ μBʷ 2⁴ʷ⁽¹⁻ʷ⁾ᵈ', s.viscosity, 'mPa·s')
    falls('Mixed IOR', 'n = √((1 + 2R) / (1 − R))', s.ior)
    falls('Surface tension', doses ? 'σ = Σφᵢσᵢ (1 + kI)' : s.liquid === s.liquidB ? 'σ = σ̄' : 'σ̄ (1 + 4kw(1−w))', s.tension, 'mN/m')
  }
  if (shareOf(s, 'Sand') > 0) falls('Grain restitution', 'ε = .53b(1 − .92m)', grainRestitution(s))
  falls('Gravity', 'g', s.gravity, 'm/s²')
  falls('Viscosity factor', 'V = 1 + .12 log₁₀(1+μ)', 1 + 0.12 * viscosity)
  const drag = syrupDrag(s)
  if (syrupShare(s)) {
    const reach =
      jetReach(s) * (1 - 0.48 * Math.sqrt(s.freeze / 100)) * (1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5))
    falls('Syrup drag', 'D = 1 + c √(μ / 8500) eᵏ', drag, '×')
    if (!rock) falls('Thread radius at landing', 'R / R₀ = 1 + p (√(v₀ / v) − 1)', 100 * syrupDraw(s, reach), '%')
    falls('Landing turns', slow ? 'f = d N / t' : 'f = d N / τ', (s.syrupCoils * s.fallDirection) / airTime(s), 'Hz')
    if (shareOf(s, 'Maple syrup')) falls('Maple transmission', 'T₅₆₀ at 10 mm', s.syrupTransmission, '%')
  }
  if (!rock) falls('Flight time', drag > 1 ? 'τ = √(2H/g) VD / F' : 'τ = √(2H/g) V / F', fallTime(s), 's')
  if (slow) {
    const held = airTime(s) > askedTime(s), taller = s.realPace > 0 && s.realHeight !== LIP
    const formula = held ? 't = least time without flicker' : !rock ? 't = τ (h / H)^(p / 2)' : taller ? 't = (h / H)^(p / 2) ∫ dl / v' : 't = ∫ dl / v'
    falls(rock ? 'Time down the rock' : held ? 'Calm fall time' : 'True fall time', formula, airTime(s), 's')
  }
  if (!rock) {
    falls('Vertical speed at impact', '2H / τ', (2 * LIP) / fallTime(s), 'm/s')
    const returnSpeed = Math.min(
      Math.sqrt(6.8 * s.gravity),
      ((0.39 * 2 * LIP) / fallTime(s)) * s.toeLift * Math.sqrt(Math.sqrt(riverFlow(s) / 10.5)),
    )
    falls('Peak return velocity', 'u = min(√(6.8g), .39v L q¼)', returnSpeed, 'm/s')
    falls('Spray apex above pool', 'y = u² / 2g', (returnSpeed * returnSpeed) / (2 * s.gravity), 'm')
    falls('Return flight', 'τᵣ = 2u / g', (2 * returnSpeed) / s.gravity, 's')
  }
  falls('Pulse period', 'P = attack + hold + decay', s.attack + s.hold + s.decay, 's')
  falls('Envelope', 'E = 1 − d (1 − smoothstep(u))', pulse)
  falls(
    gated ? 'Reservoir supply' : 'Feed to lip',
    s.riverEnabled && s.riverLinked
      ? drag > 1
        ? 'Qᵤ = min(24, Q₀ W h v / (3.15 D))'
        : 'Qᵤ = min(24, Q₀ W D v / 3.15)'
      : 'Qᵤ = Q₀',
    riverSupply(s),
    'm³/s',
  )
  if (gated) {
    const w = readWorks(s)
    const mode = gateRegime(w.head, w.gate, s.worksCd)
    falls('Reservoir head', 'H = Vᵣ / Aᵣ', w.head, 'm')
    falls('Gate position', 'a′ = a + clamp(Δa, ±uΔt)', w.gate, 'm')
    if (s.worksDivider) {
      falls('To falls', 'f = a / 2.20', w.gate / 2.2 * 100, '%')
      falls('Divider discharge', 'Qₛ = f min(24, Cᴅ b √g · (⅔H)³ᐟ²)', w.sluice, 'm³/s')
    } else falls('Sluice discharge', mode === 'Free crest' ? 'Qₛ = b √g · (⅔H)³ᐟ²'
      : mode === 'Transition' ? 'Qₛ ≈ smooth min(Qfree, Qgate)' : 'Qₛ = Cᴅ ba √(2gH)', w.sluice, 'm³/s')
    falls('Spillway', 'Qw = bₛ √g · (⅔[H−z]₊)³ᐟ²', w.spill, 'm³/s')
    falls('Feed to lip', 'Q = Qₛ + Qw ≤ 24', w.release, 'm³/s')
    falls(s.worksDivider ? 'Diverted + excess' : 'Emergency bypass',
      s.worksDivider ? 'Qᵦ = (1−f)Qₘ + Qₑ' : 'Qᵦ = [Vᵣ − 2.2Aᵣ]₊ / Δt', w.bypass, 'm³/s')
    falls('In flight', 'V𝒻 = ΣVⱼ', w.airborne, 'm³')
    falls('Bulk arrival', 'Qₐ = Qfast + F₁₅', w.arrival, 'm³/s')
    falls('Balance error', 'ε = V₀ + ∫(Qᵢ − Qₒ)dt − ΣV', w.residual * 1e6, 'mL')
  }
  falls(
    'Channel velocity',
    !s.riverEnabled ? 'v = 0' : s.riverLinked ? 'v = thaw · Qᵤ / WD' : 'v = thaw · vᵣ',
    riverVelocity(s),
    'm/s',
  )
  if (s.riverEnabled) {
    const release = stationVelocity(s, 0, 0)
    falls('Sill draft', s.riverLinked ? 'h₀ = limit(q / v₀)' : 'h₀ = 0.10', lipDraft(s), 'm')
    falls('Sill current', s.riverLinked ? 'v₀ = Q · thaw · direction / (B h₀)' : 'v₀ = vᵣ · thaw', release.vz, 'm/s')
    if (s.riverLinked) {
      const bend = stationVelocity(s, s.riverLength * .33, 0)
      falls('Along the bend', 'u = √(vx² + vz²)', Math.hypot(bend.vx, bend.vz), 'm/s')
    }
  }
  if (s.dyeEnabled && s.riverEnabled) {
    const d = (s.riverLength * s.dyeStation) / 100
    falls('Dye source upstream', 'd = L p / 100', d, 'm')
    falls('Lead-in steps', 'N = ceil(24 t₀)', Math.ceil(24 * s.dyeLead))
    falls('Dye diffusivity', 'D = .018 (mix / 100)²', dyeDiffusion(s), 'm²/s')
    falls('Dye decay rate', 'k = ln(2) / t½', Math.LN2 / s.dyeDecay, '/s')
    if (riverVelocity(s) > 0 && s.fallDirection > 0) {
      falls(
        'Dye travel, straight river',
        slow ? 'T = d / v + t / direction' : 'T = d / v + τ / direction',
        d / riverVelocity(s) + airTime(s) / s.fallDirection,
        's',
      )
    }
  }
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
  const orbit = s.orreryEnabled ? orreryAt(s,t) : undefined
  const lights = section('Lighting')
  const bounce = orbit?.moon.bounce ?? orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight)
  lights(
    'Lunar contribution',
    orbit ? 'P · sin²(r) · phase · visibility' : 'P · sin²(r) · (1+cos φ cos δ)/2',
    bounce,
  )
  if (s.moonShafts) lights('Moon beam gain', '3 × gain × min(1, √(bounce × phase))',
    lunarBeams(s, bounce, orbit?.moon.altitude ?? s.moonY, orbit?.moon.phase))
  lights(
    'Planet contribution',
    orbit ? 'P · sin²(r) · phase · visibility' : 'P · sin²(r) · (1+cos φ cos δ)/2',
    orbit?.planet.bounce ?? orbitalIrradiance(s.planet, s.planetPhase, s.planetLight, s.worldSunHeight),
  )
  lights('Forward phase gain', '(1 + g) / (1 − g)²', (1 + s.lampScatter) / (1 - s.lampScatter) ** 2)
  if ((!s.hallBypass && s.hallBays) || s.keyBallast + s.fillBallast + s.rimBallast > 0) {
    lights('Restart frequency', 'f = 1 / T', 1 / s.tubeFaultTime, 'Hz')
    lights('Dark interval', 'D = T · fraction', s.tubeFaultTime * s.tubeOut, 's')
    lights(
      'Warm-up',
      'min(τ, T · (0.91 − fraction))',
      Math.min(s.tubeFade, s.tubeFaultTime * (0.91 - s.tubeOut)),
      's',
    )
    lights('Phase shift per bay', 'θ = 360° · delay', 360 * s.tubeDelay, '°')
  }
  lights('Beam reach', 'dₘₐₓ', s.lampReach, 'm')
  lights('Lens ghost count', 'N', s.flareCount)
  lights('Starburst step', '360° / n', 360 / s.flareSpikes, '°')
  lights('Star fill', 'star gain · brightness', s.starlight * s.stars)
  for (const id of fixtures) {
    const distance = Math.hypot(s[`${id}X`], s[`${id}Y`], s[`${id}Z`])
    lights(`${id} distance from origin`, 'd = √(x²+y²+z²)', distance, 'm')
    if (s[`${id}Power`] > 0) {
      lights(`${id} temperature`, 'T', s[`${id}Kelvin`], 'K')
      lights(`${id} green gain`, '2⁽ᴱⱽ⁾', 2 ** s[`${id}Tint`])
    }
    lights(`${id} gain before cone`, 'P / (d²+r²)', s[`${id}Power`] / (distance ** 2 + s[`${id}Radius`] ** 2))
  }
  const optics = section('Optics')
  const plate = (source: string, altitude: number) => {
    const az = parhelionAzimuth(altitude, s.haloRadius)
    if (s.sundogs && az !== undefined)
      optics(source + ' sundog offset', 'Δaz = 2 asin(n′/2) − 60°', az, '°')
  }
  if ((orbit?.sunlight ?? s.sunlight) && (orbit || s.elevation >= 0))
    plate('Sun', orbit?.star.altitude ?? s.elevation)
  for (const id of ['B', 'C'] as const) {
    if (!s[`sun${id}Power`]) continue
    const source = companionAt(s, id, orbit)
    const name = id === 'B' ? 'Second sun' : 'Third sun'
    lights(name + ' bearing', 'atan2(x, −z)', source.azimuth, '°')
    lights(name + ' altitude', 'asin(y)', source.altitude, '°')
    lights(name + ' visible', 'horizon × (1 − eclipse)', source.daylight * 100, '%')
    if (source.daylight && s[`sun${id}Spill`]) plate(name, source.altitude)
  }
  if (s.paletteIndexed > 0 && s.paletteAmount > 0) {
    const last = Math.round(s.paletteSteps) - 1
    for (const id of ['A', 'B', 'C'] as const) {
      const width =
        1 +
        Math.abs(
          Math.round((s[`paletteStart${id}`] * last) / 100) - Math.round((s[`paletteEnd${id}`] * last) / 100),
        )
      if (width <= 1) continue
      const rate = s[`paletteSpeed${id}`] * (s.paletteSync ? s.tempo / 60 : 1)
      const pendulum = s[`paletteFold${id}`]
      optics(
        'Ink ' + id,
        pendulum ? '2 (N−1) |f|' : 'N f',
        pendulum ? 2 * (width - 1) * Math.abs(rate) : width * rate,
        'inks/s',
      )
    }
  }
  const metal = shareOf(s, 'Liquid metal')
  if (metal > 0) {
    const reflectance = (cos: number) => 100 * conductorFresnel(cos, s.ior, s.metalK)
    optics('Silver at normal incidence', '((n−1)² + κ²) / ((n+1)² + κ²)', reflectance(1), '%')
    optics('Silver at 60°', '(Rₛ + Rₚ) / 2', reflectance(0.5), '%')
    const k = 24 / Math.sqrt(s.metalSpread)
    const omega = Math.sqrt(s.gravity * k + (0.001 * s.tension * k ** 3) / 13534)
    optics('Metal wake spacing', '2π / k', (200 * Math.PI) / k, 'cm')
    optics('Metal wave speed', '√(gk + σk³/ρ) / k', omega / k, 'm/s')
  }
  if ((shareOf(s, 'Water') || shareOf(s, 'Methane')) && s.bowGain) {
    for (const [index, shift] of sprayDispersion(s).entries()) {
      const primary = sprayAngle(s, shift, 1)
      const secondary = sprayAngle(s, shift, 2)
      const band = 'RGB'[index]
      if (primary)
        optics(
          `${band} bow`,
          s.bowRadius === 1 ? 'θ₁ = 4r − 2i' : 'θ₁ = scale (4r − 2i)',
          (primary * 180) / Math.PI,
          '°',
        )
      if (secondary && s.bowEcho)
        optics(
          `${band} second bow`,
          s.bowRadius === 1 && s.bowGap === 0 ? 'θ₂ = π + 2i − 6r' : 'θ₂ = scale (π + 2i − 6r) + offset',
          (secondary * 180) / Math.PI,
          '°',
        )
    }
    if (s.bowVeil && s.bowIridescence)
      optics('Fringe spacing', 'Δθ ≈ 0.64° (0.5 mm / D)²ᐟ³', fringeSpacing(s), '°')
  }
  if (metal < 1) {
    const path = s.fallThickness / Math.cos(Math.asin(Math.SQRT1_2 / s.ior))
    optics('Sheet path at 45°', 'd = h / cos(asin(sin θ / n))', path * 1000, 'mm')
    const f0 = fresnel(s.ior)
    optics('Normal reflectance', 'F₀ = ((n−1)/(n+1))²', 100 * f0, '%')
    optics('Schlick at 60°', 'F₀ + (1−F₀) (1−cos θ)⁵', 100 * (f0 + (1 - f0) * 0.5 ** 5), '%')
    optics(
      'Air to liquid at 45°',
      'θ₂ = asin(sin θ₁ / n)',
      (180 / Math.PI) * Math.asin(Math.SQRT1_2 / s.ior),
      '°',
    )
    for (const [i, share] of transmission(s, 1).entries())
      optics('RGB'[i] + ' transmission at 1 m', 'T = exp(−σ d / clarity)', share * 100, '%')
  }
  const body = section('Objects'),
    rho = solidDensity[s.ball === 'Stick' ? 'Wood' : s.ball],
    volume = (4 / 3) * Math.PI * s.radius ** 3
  body('Interactive particles', 'N', particles)
  body('Stone skips', 'n', skips)
  if (s.ball !== 'Stick') body('Ball mass', 'm = 4πr³ρ / 3', volume * rho, 'kg')
  if (s.ball !== 'Stick')
    body('Drop time in vacuum', '√(2h/g)', Math.sqrt((2 * s.dropHeight) / s.gravity), 's')
  body(
    'Submerged acceleration',
    'g (Bρfluid / ρball − 1)',
    s.gravity * ((s.buoyancy * s.density) / rho - 1),
    'm/s²',
  )
  body('Drag rate underwater', '4 + log₁₀(1+μ) / F', 4 + viscosity / s.fluidity, '/s')
  body('Stone lift factor', s.skipShape, stoneProfiles[s.skipShape].lift, '×')
  body(
    'Skip threshold at launch',
    'lift · v (.28 + .006 spin) √(ρ / 997)',
    skipLift(s, s.force, s.density),
    'm/s',
  )
  body('Spin', 'ω = ±2π · spin', skipSpin(s), 'rad/s')
  body('Turn at launch speed', '18° · English · r|ω| / (v + r|ω|)', skipTurn(s, s.skipRadius, s.force), '°')
  body('Unit closing speed impulse', 'J / mᵣ = 1 + e', 1 + s.bounce, 'm/s')
  const heat = section('Heat & ice'),
    bath = boiling(s)
  const fire = section('Combustion')
  const { speed: updraft, launch, apex, dragTime, peak, smoke } = fireDynamics(s)
  const age = t % (1.64 * apex)
  const spark = sparkAt(s, launch, age)
  const core = 1 + s.coreBoost / 100
  const radius = fireRadius(s)
  const blueFront = Math.max(0, (s.blueBase - 1) / 5)
  const soot = 1 - 0.91 * blueFront ** 2 * (3 - 2 * blueFront)
  fire('Plume velocity', 'u = speed · √(gH)', updraft, 'm/s')
  fire('Turnover frequency', 'u / H', updraft / s.flame, 'Hz')
  fire('Local crosswind', 'w = wind + draft', s.wind + s.fireDraft, 'm/s')
  fire('Tip bend', '.72H tanh(.85w / max(.45,u))', fireBend(s), 'm')
  fire('Turn per metre', 'θ / H', s.flameTwist / s.flame, '°/m')
  fire('Eddy width', 'r · scale / 2.45', (s.flameRadius * s.fireEddy) / 2.45, 'm')
  fire(
    'Primary flicker',
    '4.21 · rate · u / (2πH)',
    (4.21 * s.flickerRate * updraft) / (2 * Math.PI * s.flame),
    'Hz',
  )
  fire('Spark velocity', 'v₀ = launch · √(2gH)', launch, 'm/s')
  fire('Time to apex', 't = ln(1 + k v₀ / g) / k', apex, 's')
  fire('Drag integral', 'D = (1 − exp(−kt)) / k', dragTime, 's')
  fire('Spark apex', 'y = (v₀ + g/k)D − gt/k', peak, 'm')
  fire('Sample spark age', 'a = time mod (1.64 t)', age, 's')
  fire('Height above launch', '(v₀ + g/k) D(a) − ga/k', spark.height, 'm')
  fire('Spark wind drift', 'w · (a − D(a))', spark.drift, 'm')
  fire('Spark temperature', '293 + (1.3T − 293) · 2^(−a / half-life)', spark.kelvin, 'K')
  fire('Launch streak limit', 'min(650, v₀ · exposure)', Math.min(650, launch * s.sparkTrail), 'mm')
  fire('Smoke velocity', '.42 lift · √(gH)', smoke, 'm/s')
  fire('Smoke spread at 1 m', '1 m · tan(half-angle)', Math.tan((s.smokeAngle * Math.PI) / 180), 'm')
  fire('Core transmission over r', 'exp(−(1.30 + 1.58) · density)', Math.exp(-2.88 * s.fireDensity))
  fire('Mean coal temperature', 'Tᶜ = T · coal heat', coalKelvin(s), 'K')
  fire('Core temperature', 'T₀ = T · (1 + gain)', s.warmth * core, 'K')
  fire('Core at full height', 'T₀ − T · cooling', s.warmth * (core - s.tipCooling / 100), 'K')
  fire('Glowing soot fraction', 'S = 1 − .91 smoothstep(1,6,blue)', soot)
  fire(
    'Core soot emission',
    'S · glow · (.45 + 1.95 (T₀/T)⁴)',
    soot * s.flameGlow * (0.45 + 1.95 * core ** 4),
    '×',
  )
  const [, green, blue] = fireChroma(s.warmth)
  fire('Green to red', '2.30544 exp(−4024.55/T)', green)
  fire('Blue to red', '6.28788 exp(−9837.79/T)', blue)
  fire('Light source radius', 'R = softness · (.25 + .76 r)', radius, 'm')
  fire(
    'Bed light at 1 m',
    '6.5 · power · share / (1 + R²)',
    (6.5 * s.firePower * s.bedLight) / (100 * (1 + radius ** 2)),
    '×',
  )
  const { fuel, enthalpy, buoyancy, rise } = quenchEnergy(s)
  fire('Log radius scale', '√(fuel load)', Math.sqrt(s.fuelLoad), '×')
  fire('Bed heat reserve', 'Q = 1220 · load · √(H/1.5) · (Tᶜ/1120) / cooling', fuel, 'kJ')
  fire('Heat per kg', 'q = 2257 + 4.18 max(0,Tᵦ−Tʷ) + 334 ice', enthalpy, 'kJ/kg')
  fire('Water to quench', 'm = Q / q', fuel / enthalpy, 'kg')
  fire('Drying rate', 'k = ln(2) / drying half-life', Math.LN2 / s.fireDrying, '/s')
  fire('Moisture after 1 s', '100 exp(−k · 1 s)', 100 * 2 ** (-1 / s.fireDrying), '%')
  optics(
    'Focal length',
    activeProfile(s) !== 'Original' ? 'f = ' + s.lensProfile : s.lensMm > 0 ? 'f = lens setting' : 'f = sensor / (2 tan(FOV / 2))',
    focalLength(s),
    'mm',
  )
  if (s.orbCount > 0) {
    const lens = sphereOptics(s)
    optics('Tether stiffness per mass', 'k / m = (2πf)²', (2 * Math.PI * s.orbTether) ** 2, 's⁻²')
    optics('Tether damping per mass', 'c / m = 4πfζ', 4 * Math.PI * s.orbTether * s.orbSettle, 's⁻¹')
    optics('Captured volume decay', 'λ = ln(2) / t½', Math.LN2 / s.orbDrain, 's⁻¹')
    if (s.orbRibbons < s.orbCount) optics('Resting sphere volume', 'V = 4πR³ / 3', (4 * Math.PI * s.orbRadius ** 3) / 3, 'm³')
    if (s.orbRibbons > 0) {
      const halfWidth = s.orbBandWidth * s.orbRadius
      const major = s.orbRadius - halfWidth
      const halfDepth = halfWidth * s.orbBandDepth
      optics('Resting ribbon volume', 'V = 2π² (R − a) a b', 2 * Math.PI ** 2 * major * halfWidth * halfDepth, 'm³')
      optics('Twist in one circuit', 'Δφ = π · half turns', Math.PI * Math.round(s.orbHalfTurns), 'rad')
    }
    if (s.orbDrip > 0) {
      optics('Drop interval per site', 'Δt = sites / rate', dripPlaces(s)/s.orbDrip, 's')
      optics('Nominal drip supply', 'Q = rate · 4πr³ / 3', s.orbDrip * 4000 * Math.PI * s.orbDripRadius**3 / 3, 'L/s')
    }
    optics('Capillary frequency', 'ν₂ = √(8σ / ρR³) / 2π', capillaryHz(s), 'Hz')
    optics(
      'Sphere rotation',
      'φ = φ₀ + 360νt',
      (((s.orbPhase + 360 * s.orbOrbit * t) % 360) + 360) % 360,
      '°',
    )
    if (lens.mirror < 1) {
      optics('Clear surface return', 'F₀ = ((n−1)/(n+1))²', lens.normal * 100, '%')
      optics('Path across diameter', 'T = exp(−2αR)', Math.exp(-2 * lens.absorption * s.orbRadius) * 100, '%')
    }
  }
  optics('Vertical view', '2 atan(h / 2f)', angleOfView(s), '°')
  optics('Entrance pupil', 'f / N', focalLength(s) / s.fStop, 'mm')
  if (s.macroRatio) {
    const mm = focalLength(s)
    const ratio = reproduction(s, mm)
    optics('Magnification', 'm = f / (u − f)', ratio, '×')
    optics('Working distance', 'u = f(1 + 1/m)', workingDistance(s, mm) * 1000, 'mm')
    optics('Lens extension', 'e = f m', mm * ratio, 'mm')
    optics('Effective aperture', 'N′ = N(1 + m)', s.fStop * (1 + ratio))
    optics('Extension loss', 'ΔEV = 2 log₂(1 + m)', extensionLoss(s, mm), 'EV')
  }
  if (s.followFocus && targetDistance !== undefined) {
    optics('Follow waterfall', '|eye − target|', focusDistance(s, t, targetDistance), 'm')
  } else if (s.macroRatio) {
    optics('Focus rail', 'u + Δ + A sin(2πνt)', focusDistance(s, t) * 1000, 'mm')
  } else {
    optics('Focus pull', 'D + A sin(2πνt)', focusDistance(s, t), 'm')
  }
  heat('Air pressure', 'P', s.gasPressure, 'Pa')
  heat('Air drag factor', 'ρ / ρ₀ ≈ P / P₀', airLoad(s), '×')
  if (waterFilm(s)>0) {
    const skin = filmPhase(s, fallTime(s))
    heat('Saturation at the lip', 'pₛ(T) = 611.21 exp((18.678−T/234.5) T/(257.14+T))', saturation(s.jetTemp), 'Pa')
    heat('Initial evaporation', 'J = α max(0,pₛ−P)/√(2πRᵥTₖ)', skin.initialFlux, 'kg/m²/s')
    heat('Skin temperature at impact', 'T = T₀ + (Lᵥ/cₚ) ln(m/m₀) until 0 °C', skin.temperature,'°C')
    heat('Skin vapour', 'Δm / m₀ = ∫ J dt / (ρh)',100*skin.vapour,'%')
    heat('Skin ice', 'mᵢ L𝒻 = Δmᵥ Lᵥ at 0 °C',100*skin.ice,'%')
    heat('Skin liquid', '1 − mᵢ/m₀ − mᵥ/m₀',100*skin.liquid,'%')
    if (skin.onset !== null) heat('Freeze onset below lip', 'h = H(t₀ / τ)²', LIP*(skin.onset/fallTime(s))**2,'m')
  }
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
    precipitationSpeed(s),
    'm/s',
  )
  weather('Strike position', 'x₀ + spread · sin(21.8 i)', strike.x, 'm')
  weather('Flash power', 'I exp(−3 age / duration)', strike.power)
  weather('Next cycle', 'period − age', s.boltRate - strike.age, 's')
  if (s.patternMix > 0) {
    const side = patternSide(detail.indexOf(s.quality), false)
    weather('Wet pattern grid', 'N', side, 'cells')
    weather('Pattern tile width', 'N · Δx', (side * s.patternScale) / 100, 'm')
    weather('Growth target', 'r / Δt', s.patternRate / STEP, 'steps/s')
    weather('Diffusion ratio', 'D(A) / D(B)', s.patternDiffuse / s.patternSpread)
    weather('Base activator loss', 'F + k', s.patternFeed + s.patternKill)
  }
  const wind = section('Wind & leaves')
  wind('Fan outlet', 'V₀ = v (1 − A sin²(πft))', fanField(s, t).speed, 'm/s')
  wind(
    'Air radius halfway',
    'r = r₀ + L tan(α)/2',
    s.fanRadius + 0.5 * s.fanLength * Math.tan((s.fanSpread * Math.PI) / 180),
    'm',
  )
  wind(
    'Fog travel in still air',
    'x(t) = v (1 − e⁻⁰·⁶¹ᵗ) / .61',
    (-s.fogJetSpeed * Math.expm1(-0.61 * s.fogJetLife)) / 0.61,
    'm',
  )
  wind('Cycle factor', 'κ = π′ / π', s.pi / Math.PI)
  wind('Breeze clock', 'τ = t · breeze · κ', (t * s.breeze * s.pi) / Math.PI + (paces?.sway ?? 0), 's')
  wind('Gust at origin', '1 + G sin(2π τ / P)', gustAtOrigin(s, t, paces?.gusts))
  wind(
    'Leaf descent scale',
    '.87 · speed · fall · √(g / 9.81)',
    0.87 * s.leafSpeed * s.fallSpeed * Math.sqrt(s.gravity / 9.81),
    'm/s',
  )
  wind('Leaf spin', 'ω = 2 · spin', 2 * s.twirl, 'rad/s')
  if (s.foliage && s.branchCover) {
    if (s.growSeconds)
      wind('Head start', 'u = t / duration + start / 100', t / s.growSeconds + s.growStart / 100, '×')
    wind('Growth progress', 'age × growth(t)', 100 * growthAt(s, t), '%')
    wind('Branching site limit', 'N', branchBudget(s), 'sites')
    wind('Spray reaching the bank', 'min(1, flow × spray / 820) × thawed fraction', 100 * branchMist(s), '%')
    wind('Air drying', '9% × wind fraction + 7% × warmth', 100 * branchDrying(s, t, paces?.gusts), '%')
    wind('Rain contribution', 'response × min(1, liquid strikes / 96)', 100 * rainSoak(s), '%')
    wind('Dry side shoots', 'forks × (1 − thirst)', 100 * s.branchForks * (1 - s.branchThirst), '%')
  }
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
  space('Pattern phase', '2π′ · rate · t', 2 * s.pi * s.rate * t + 2 * Math.PI * (paces?.bends ?? 0), 'rad')
  space('Julia constant |c|', 'zₙ₊₁ = zₙ² + c', Math.hypot(s.juliaX, s.juliaY))
  space('Parameter plane', 'c = (1−m)c₀ + m·p', s.orbitPlane)
  space('Orbit fold', 'f = mix(z, |z|, a)', s.orbitFold)
  space('Cubic weight', 'z′ = (1−w)f² + wf³ + c', s.orbitCubic)
  space('Fractal zoom', 'Z = zoom · 2ᵏ', s.juliaZoom * 2 ** s.orbitZoom, '×')
  space('Julia budget', '12 + 6 · octaves + extra', 12 + 6 * s.detailLayers + s.orbitBudget)
  space('Fractal weight', 'Σ .54 · .49ⁱ', (0.54 * (1 - 0.49 ** s.detailLayers)) / 0.51)
  if (orbit) {
    space('Orrery day', 'd₀ + t · rate', orbit.day, 'd')
    space('Sun azimuth', 'atan2(x, −z)', orbit.star.azimuth, '°')
    space('Sun elevation', 'asin(y)', orbit.star.altitude, '°')
    space('Solar eclipse', '100 · covered area / solar area', 100 * orbit.hidden, '%')
    space('Moon azimuth', 'atan2(x, −z)', orbit.moon.azimuth, '°')
    space('Planet azimuth', 'atan2(x, −z)', orbit.planet.azimuth, '°')
    space('Moon phase', '50 · (1 − m · s)', 100 * orbit.moon.phase, '%')
    space('Lunar anomaly', 'E − e sin(E) = M', orbit.moonOrbit.E, 'rad')
    space('Pool tide', 'A · (P₂(mᵧ) / ρ³ + 0.46 P₂(sᵧ)) / 1.46', orbit.tide, 'm')
  } else {
    space('Planet azimuth', 'α₀ + t ω', s.longitude + t * s.orbitSpeed, '°')
    space('Moon azimuth', 'α₀ + t ω', s.moonX + t * s.moonSpeed, '°')
  }
  space('Planet spin', 't · spin', t * s.rotation, '°')
  const lens = section('Lens & film')
  const toneMix = effectiveCurve(s)
  const curve = {
    toneMix,
    toneSlope: s.toneSlope,
    toneGrey: s.toneGrey,
    toneToe: s.toneToe,
    toneFloor: s.toneFloor,
    toneWhite: s.toneWhite,
    toneBleach: s.toneBleach,
    toneShoulder: s.toneShoulder,
  }
  lens('Curve blend', 'mix · grade · (1 − bypass)', toneMix, '%')
  lens('Gray output at 0 EV', '(1 − mix) S + mix T · 18% gray', 100 * grayResponse(curve, 0), '%')
  lens('Gray output at +3 EV', '(1 − mix) S + mix T · 8× gray', 100 * grayResponse(curve, 3), '%')
  lens('Curve color at +5 EV', '2^(−bleach · max(0, 5 − start)²)', 100 * highlightChroma(s, 5), '%')
  const glassLoss = activeFilter(s) === 'Circular polarizer' ? ' − 1.5 · strength' : ''
  lens('Lens exposure', 'EV − ND + link log₂(125t (2.8/N)²)' + glassLoss, lensExposure(s), 'EV')
  lens('Exposure gain', '2ᴱⱽ · ISO / 100', (2 ** lensExposure(s) * s.iso) / 100, '×')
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
    (s.look === 'Film' ? '.42' : '.36') + ' · grain · √(ISO/100) · (1 − bypass)',
    s.filmBypass ? 0 : (s.look === 'Film' ? 0.42 : 0.36) * (s.grain / 100) * (s.filmWet / 100) * Math.sqrt(s.iso / 100),
  )
  lens(
    'Blur radius at 2 m',
    '.017 iris min(1, |2−focus| / 2)',
    0.017 * s.aperture * Math.min(1, Math.abs(2 - s.focus) / 2),
    '% frame',
  )
  lens('Glitch sample', 'floor(t · Hz) + seed', Math.floor(t * s.scramble) + s.glitchSeed)
  const lfo = section('Modulation')
  if (s.audioBeat || Object.values(s.chainLanes).some((id) => drumLanes.some((part) => part.id === id))) {
    const tick = audioTick ?? (signalTime * s.audioTempo) / 15
    lfo('Two bars', 'T = 480 / BPM', 480 / s.audioTempo, 's')
    for (const { id, name } of drumLanes)
      lfo(name + ' accent', 'max aᵢ (1−Δtᵢ / τ)²', 100 * drumSignal(s, tick, id), '%')
  }
  if (s.audioGrainLive || s.audioGrainBurst || Object.values(s.chainLanes).some(grainSource)) {
    const tick = audioTick ?? (signalTime * s.audioTempo) / 15
    lfo('Grain speed', 'r = 2^(transpose / 12)', grainRate(s), '×')
    if (s.audioGrainLive) lfo('Live window', 'min(length, history / r)', liveDuration(s), 'ms')
    lfo('Burst interval', '15 · steps / BPM', (15 * Math.round(s.audioGrainStride)) / s.audioTempo, 's')
    lfo('Grain burst', 'max(velocity · window)', 100 * grainSignal(s, tick, 22), '%')
    lfo('Grain pitch', '(interval + 12) / 24', 100 * grainSignal(s, tick, 23), '%')
  }
  lfo('Time scale', 'Δtₛᵢₘ / Δtₚₗₐᵧ', s.timeScale, '×')
  for (const id of channels) {
    lfo('Envelope ' + id, 'ADSR(t) · 100', lfoEnvelope(s, id, signalTime) * 100, '%')
    lfo('LFO ' + id, s[`sync${id}`] ? 'tempo / (60 · beats)' : 'rate', frequency(s, id), 'Hz')
    lfo(
      'Range offset ' + id,
      s[`shape${id}`] + `(f t + φ / 360${s[`fm${id}`] ? ' + FM' : ''}) · depth`,
      oscillator(s, id, signalTime) * s[`depth${id}`],
      '%',
    )
  }
  return data
}
