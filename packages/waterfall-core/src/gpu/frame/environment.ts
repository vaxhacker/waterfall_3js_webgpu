import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { fixtureData } from '@waterfallsim/studio/scene/ballast'
import { lapShare } from '@waterfallsim/studio/scene/boil-away'
import { lipDraft } from '@waterfallsim/studio/scene/channel'
import {
  focalLength,
  focusDistance,
  riverSurface,
  riverVelocity,
} from '@waterfallsim/studio/scene/environment'
import type { HardFloor } from '@waterfallsim/studio/scene/hard-floor'
import { backwater } from '@waterfallsim/studio/scene/headworks'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { orbitalIrradiance } from '@waterfallsim/studio/scene/lighting'
import {
  boltTypes,
  demos,
  distortions,
  filters,
  horizons,
  planetTypes,
  stocks,
  weatherTypes,
} from '@waterfallsim/studio/scene/settings'
import { slideBlow } from '@waterfallsim/studio/scene/slide-flow'
import type { boiling, filmCoefficients, flash } from '@waterfallsim/studio/scene/thermal'
import { surfaceWater } from '@waterfallsim/studio/scene/weather-input'
import { canopyDusk } from '@waterfallsim/studio/graphics/redwoods/air'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import { type FrameScene, radians } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface Weather {
  displayFormat: GPUTextureFormat
  boil: boolean
  floor: HardFloor | undefined
}

export function writeWeather(u: FrameWriter, scene: FrameScene, options: Weather) {
  const { s, sim, camera, dt } = scene
  const { discharge } = scene.timing
  const { displayFormat, boil, floor } = options
  u.row('ice', s.freeze / 100, s.icicles, s.frost / 100, s.translucency / 100)
  u.row('storm', weatherTypes.indexOf(s.weather), s.rain / 100, s.slant, s.fallSpeed)
  u.row('weather', s.flakes, s.fluff / 100, surfaceWater(s, sim.airMotion.moisture), s.leafFall / 100)
  u.row('forest', s.shrubs / 100, s.grass / 100, s.hemp / 100, s.sway)
  u.row('grove', s.hempHeight, s.hempLeaf, s.autumn / 100, +s.foliage)
  u.row('math', s.waveK, s.phase, s.harmonic, s.chaos)
  u.row('fire', s.fire ? sim.quench.burn * s.firePower : 0, s.flame, s.warmth, s.flicker / 100)
  u.row('smoke', s.embers / 100, s.smoke / 100, s.steam / 100, s.fire ? sim.quench.burn : 0)
  u.row(
    'stick',
    sim.hearth.tip.x + dt * sim.hearth.velocity.x,
    sim.hearth.tip.y + dt * sim.hearth.velocity.y,
    sim.hearth.tip.z + dt * sim.hearth.velocity.z,
    sim.hearth.heat,
  )
  u.vector('steam', sim.hearth.steamAt, sim.hearth.steam)
  u.row(
    'lens',
    focusDistance(s, sim.time, s.followFocus ? camera.targetDistance : undefined),
    s.aperture / 100,
    +s.bars,
    +s.inverted,
  )
  u.vector('pit', PIT, +(s.fire || sim.hearth.state !== 'Ready'))
  u.row('flags', +(sim.hearth.state === 'Floating'), s.roll, +(displayFormat === FLOAT), s.highlights)
  u.row('breeze', s.breeze, (s.bearing * Math.PI) / 180, s.gust, s.gustPeriod)
  u.row('flex', s.flutter, s.windScale, s.fernFlex, s.grassFlex)
  u.row('leaves', s.hempFlex, s.leafSpeed, s.twirl, s.swirl)
  u.row('cycle', s.pi / Math.PI, s.folds, s.rate, s.amplitude)
  u.row('pattern', distortions.indexOf(s.pattern), s.frequency, s.mistDrift, s.eddies)
  u.row('filterFx', s.philterBypass ? 0 : filters.indexOf(s.filter), s.filterMix, s.pixel, s.bokeh)
  u.row('pool', s.basin, (s.basin - 24) / 2, s.depth, s.foreground)
  u.row(
    'surface',
    s.shoreFoam * (boil ? lapShare(s, discharge, riverVelocity(s)) : 1),
    floor?.clarity(s.clearWater, s.diveSediment) ?? s.clearWater,
    s.swell,
    s.glass,
  )
  u.row('river', s.current, s.caustics, s.magmaHeat, s.crust)
  u.vector('aim', camera.target, s.sugar)
  u.row('flock', s.birds, s.flight, s.altitude, s.wingbeat)
  u.row('birds', s.spacing, s.flockWidth, s.macawSize, s.plumage)
  u.row('spray', s.birdGlow, s.wake, s.crown, s.skipMist)
  u.row('fractal', s.detailGain, s.detailScale, s.detailDrift, s.detailLayers)
  u.block('rings', sim.rings)
}

interface Sky {
  lightning: ReturnType<typeof flash>
  filmWet: number
  halation: number
  mixProgress: number
  heat: ReturnType<typeof boiling>
  capillarity: ReturnType<typeof filmCoefficients>
}

export function writeSky(u: FrameWriter, scene: FrameScene, options: Sky) {
  const { s, sim, orbit } = scene
  const { lightning, filmWet, halation, mixProgress, heat, capillarity } = options
  const printContrast = filmWet === 1 ? s.contrast : 1 + (s.contrast - 1) * filmWet
  const stockAmount = filmWet === 1 ? s.filmMix : (s.filmMix * s.contrast * filmWet) / printContrast
  u.row(
    'planet',
    (orbit?.planet.radius ?? s.planet) * radians,
    (orbit?.planet.azimuth ?? s.longitude + sim.time * s.orbitSpeed) * radians,
    (orbit?.planet.altitude ?? s.latitude) * radians,
    planetTypes.indexOf(s.planetType),
  )
  u.row(
    'moon',
    (orbit?.moon.radius ?? s.moon) * radians,
    (orbit?.moon.azimuth ?? s.moonX + sim.time * s.moonSpeed) * radians,
    (orbit?.moon.altitude ?? s.moonY) * radians,
    planetTypes.indexOf(s.moonType),
  )
  u.row('orbit', s.rotation * radians * sim.time, s.rings, s.ringTilt * radians, s.planetPhase * radians)
  u.row('celestial', s.moonPhase * radians, s.stars, s.craters, s.mineral)
  u.row('air', s.clay, s.vapor, s.ventCount, s.haze)
  u.row('bolt', boltTypes.indexOf(s.boltType), s.branches, s.boltWidth, s.boltReach)
  u.row('arcs', lightning.x, s.chainLinks, s.boltColor, lightning.id)
  u.row('flash', lightning.power, lightning.age, s.flashDuration, s.sheetGlow)
  u.row('film', filmWet ? stocks.indexOf(s.stock) : 0, s.iso, s.grainSize, s.grainColor)
  u.row('emulsion', s.filmRate, printContrast, halation, stockAmount)
  u.row('damage', s.bashBypass ? 0 : s.glitch, s.tear, s.split, s.blockLoss)
  u.row('signal', s.scramble, s.glitchSeed, s.dither, mixProgress)
  u.row('game', s.rasterLines, s.vertexSnap, s.gilding, s.veil)
  u.row('canopy', s.leafSize, s.leafCurl, s.leafSpread, s.leafGold)
  u.row('leaf', s.leafDepth, s.leafLift, s.leafClusters, 0)
  u.row('thermal', heat.heat, heat.rise, capillarity.cohesion, capillarity.diffusivity)
  u.block('vents', sim.ventData)
}

interface Landscape {
  shortRun: number
  birdLevel: number
  redwoods: boolean
  moonBounce: number
  moonBeam: number
  palms: Float32Array
  trees: Float32Array
}

export function writeLandscape(u: FrameWriter, scene: FrameScene, options: Landscape) {
  const { s, sim, camera, clock, orbit, dt } = scene
  const { shortRun, birdLevel, redwoods, moonBounce, moonBeam, palms, trees } = options
  u.row('wild', s.palms, s.palmHeight, s.palmLean, s.strata)
  u.row('alien', s.fungi, s.fungusSize, s.alienHue * radians, s.bioGlow)
  u.row('inlet', s.riverWidth, s.riverDepth, riverVelocity(s), s.meander)
  u.row(
    'channel',
    hasGorge(s) ? 0 : s.riverEnabled ? s.riverLength : -shortRun,
    s.rapids,
    lipDraft(s),
    backwater(s),
  )
  u.row('demo', s.demoBypass ? 0 : demos.indexOf(s.demo), s.demoMix, s.demoRate, s.demoScale)
  u.row('globe', s.demoFolds, s.earthClouds, s.earthLongitude * radians, s.earthTilt * radians)
  u.row('lensKit', s.fStop, s.blades, s.irisAngle * radians, birdLevel)
  u.row('iris', s.roundIris, s.stretchLens, s.tiltFocus, focalLength(s))
  u.row('frost', s.iceRidge, s.iceVeins, s.iceDrip, s.sensor)
  u.row('combustion', s.flameRadius, s.flameSpeed, s.fireCurl, s.fireDensity)
  u.row('plume', s.sparkSpeed, s.sparkDrag, s.smokeLift, s.coalGlow)
  u.row(
    'horizon',
    horizons.indexOf(s.backdrop),
    radians * (s.skyYaw + s.skyDrift * sim.time),
    s.skyRise,
    s.skyPower,
  )
  u.row('hydraulic', s.turbulence, s.plunge * slideBlow(s), s.chop, s.foamLife)
  u.row('resin', s.filmNm, s.oilShine, s.necking, s.resinBubbles)
  u.row('drops', s.dropMin * 0.001, s.dropMax * 0.001, s.dropBias, s.windows)
  u.row('paint', s.ink, s.hatching, s.inkLevels, s.blockSize)
  u.row(
    'ambient',
    s.ambient * (redwoods ? canopyDusk(s) : 1),
    s.shadowFloor,
    orbit ? (orbit.star.radius * radians) / 0.015 : s.sunRadius,
    s.starlight * s.stars,
  )
  u.row(
    'bounce',
    moonBounce,
    orbit?.planet.bounce ?? orbitalIrradiance(s.planet, s.planetPhase, s.planetLight, s.worldSunHeight),
    moonBeam,
    s.sunRelief / 100,
  )
  u.block('lamps', fixtureData(s, clock, camera.reducedMotion))
  u.row('nocturne', s.batSpeed, s.batSize, s.sigil, +s.altar)
  u.row('upstream', ...riverSurface(s), sim.riverTravel + dt * riverVelocity(s))
  // Pines take the places after the last palm.
  u.block('roots', palms, trees)
}
