/**
 * What the shaders get for each field of globals.ts, a function for every
 * block, in the same order and under the same name. A field takes four numbers
 * with `set`, or a list of its own length with `copy`. Many parts of the
 * simulation hand over the numbers of a whole block, which go into `all`.
 *
 * The blocks after the last one here are still written in renderer.ts.
 *
 * This runs for every frame. Make no lists here, and read the settings instead
 * of keeping anything.
 */
import { lipDraft } from '../sim/channel'
import { fallTime } from '../sim/dynamics'
import { focalLength, focusDistance, riverVelocity } from '../sim/environment'
import { backwater } from '../sim/headworks'
import { PIT } from '../sim/hearth'
import { lensExposure } from '../sim/lens'
import { jetReach } from '../sim/nappe'
import {
  beds,
  boltTypes,
  demos,
  distortions,
  filters,
  liquids,
  models,
  planetTypes,
  regions,
  skies,
  spaces,
  stocks,
  textureIds,
  weatherTypes,
} from '../sim/settings'
import { filmCoefficients } from '../sim/thermal'
import { keysOf } from '../sim/typed'
import { surfaceWater } from '../sim/weather-input'
import type { Writers } from './globals-packing'

const rad = Math.PI / 180
const liquidNames = keysOf(liquids)

export const writers: Partial<Writers> = {
  view({ s, sim, camera, dt, light, sun }, to) {
    const { x, y, z } = camera.camera.position
    to.vp.copy(camera.vp.elements)
    to.inv.copy(camera.inverse.elements)
    to.light.copy(light.elements)
    to.eye.set(x, y, z, sim.time + dt)
    to.sun.set(sun.x, sun.y, sun.z, lensExposure(s))
  },
  water({ s, discharge }, to) {
    const [r, g, b] = liquids[s.liquid].tint
    to.fluid.set(discharge, Math.log10(1 + s.viscosity), s.tension, s.ior)
    to.waves.set(s.ripple / 100, s.travel, s.normal / 100, s.reflection / 100)
    to.tint.set(r, g, b, s.absorption)
  },
  scene({ s }, to) {
    to.scene.set(
      beds.indexOf(s.bed),
      skies.indexOf(s.sky),
      spaces.indexOf(s.space),
      liquidNames.indexOf(s.liquid),
    )
    to.optics.set(s.vibrance / 100, s.bloom / 100, s.shafts / 100, s.mist / 100)
    to.physics.set(s.gravity, s.wind, fallTime(s), s.warp)
  },
  picture(frame, to) {
    const { s, q, waveCells, meshSize, fullWidth, fullHeight, filmWet } = frame
    const { sunScreen, dx, dy, scaleX, scaleY } = frame
    // Behind the camera the sun is far outside the picture.
    const sunX = sunScreen.z > 1 ? 9 : (sunScreen.x * 0.5 + 0.5 - dx) / scaleX
    const sunY = (0.5 - sunScreen.y * 0.5 - dy) / scaleY
    to.detail.set(waveCells, meshSize, 0, +s.shadows)
    to.fx.set(s.wetness / 100, s.foam / 100, s.spray / 100, +s.trace)
    to.post.set(+s.aa, +s.ao, models.indexOf(s.model), q)
    to.screen.set(fullWidth, fullHeight, sunX, sunY)
    to.style.set(
      textureIds.indexOf(s.look),
      (s.grain / 100) * filmWet,
      s.textureScale,
      regions.indexOf(s.region),
    )
  },
  falls({ s, discharge, orbit }, to) {
    to.cascade.set(s.fluidity, s.lip, jetReach(s, discharge), s.breakup)
    to.timing.set(s.attack, s.hold, s.decay, s.pulse / 100)
    to.droplet.set(s.beads, s.stretch, s.variance / 100, orbit?.sunlight ?? s.sunlight)
  },
  weather({ s, sim }, to) {
    const surface = surfaceWater(s, sim.airMotion.moisture)
    to.ice.set(s.freeze / 100, s.icicles, s.frost / 100, s.translucency / 100)
    to.storm.set(weatherTypes.indexOf(s.weather), s.rain / 100, s.slant, s.fallSpeed)
    to.weather.set(s.flakes, s.fluff / 100, surface, s.leafFall / 100)
  },
  plants({ s }, to) {
    to.forest.set(s.shrubs / 100, s.grass / 100, s.hemp / 100, s.sway)
    to.grove.set(s.hempHeight, s.hempLeaf, s.autumn / 100, +s.foliage)
    to.math.set(s.waveK, s.phase, s.harmonic, s.chaos)
  },
  fire({ s, sim, dt }, to) {
    const { tip, velocity, heat, steamAt, steam } = sim.hearth
    const burning = s.fire ? sim.quench.burn : 0
    to.fire.set(s.fire ? sim.quench.burn * s.firePower : 0, s.flame, s.warmth, s.flicker / 100)
    to.smoke.set(s.embers / 100, s.smoke / 100, s.steam / 100, burning)
    to.stick.set(tip.x + dt * velocity.x, tip.y + dt * velocity.y, tip.z + dt * velocity.z, heat)
    to.steam.set(steamAt.x, steamAt.y, steamAt.z, steam)
  },
  lens({ s, sim, camera, extended }, to) {
    const { state } = sim.hearth
    const subject = s.followFocus ? camera.targetDistance : undefined
    to.lens.set(focusDistance(s, sim.time, subject), s.aperture / 100, +s.bars, +s.inverted)
    to.pit.set(PIT.x, PIT.y, PIT.z, +(s.fire || state !== 'Ready'))
    to.flags.set(+(state === 'Floating'), s.roll, +extended, s.highlights)
  },
  wind({ s }, to) {
    to.breeze.set(s.breeze, (s.bearing * Math.PI) / 180, s.gust, s.gustPeriod)
    to.flex.set(s.flutter, s.windScale, s.fernFlex, s.grassFlex)
    to.leaves.set(s.hempFlex, s.leafSpeed, s.twirl, s.swirl)
  },
  distortion({ s }, to) {
    const filter = s.philterBypass ? 0 : filters.indexOf(s.filter)
    to.cycle.set(s.pi / Math.PI, s.folds, s.rate, s.amplitude)
    to.pattern.set(distortions.indexOf(s.pattern), s.frequency, s.mistDrift, s.eddies)
    to.filterFx.set(filter, s.filterMix, s.pixel, s.bokeh)
  },
  pool({ s }, to) {
    to.pool.set(s.basin, (s.basin - 24) / 2, s.depth, s.foreground)
    to.surface.set(s.shoreFoam, s.clearWater, s.swell, s.glass)
    to.river.set(s.current, s.caustics, s.magmaHeat, s.crust)
  },
  birds({ s, camera }, to) {
    const { x, y, z } = camera.target
    to.aim.set(x, y, z, s.sugar)
    to.flock.set(s.birds, s.flight, s.altitude, s.wingbeat)
    to.birds.set(s.spacing, s.flockWidth, s.macawSize, s.plumage)
    to.spray.set(s.birdGlow, s.wake, s.crown, s.skipMist)
  },
  rings({ s, sim }, to) {
    to.fractal.set(s.detailGain, s.detailScale, s.detailDrift, s.detailLayers)
    to.rings.copy(sim.rings)
  },
  planets({ s, sim, orbit }, to) {
    const { planet, moon } = orbit ?? {}
    to.planet.set(
      (planet?.radius ?? s.planet) * rad,
      (planet?.azimuth ?? s.longitude + sim.time * s.orbitSpeed) * rad,
      (planet?.altitude ?? s.latitude) * rad,
      planetTypes.indexOf(s.planetType),
    )
    to.moon.set(
      (moon?.radius ?? s.moon) * rad,
      (moon?.azimuth ?? s.moonX + sim.time * s.moonSpeed) * rad,
      (moon?.altitude ?? s.moonY) * rad,
      planetTypes.indexOf(s.moonType),
    )
    to.orbit.set(s.rotation * rad * sim.time, s.rings, s.ringTilt * rad, s.planetPhase * rad)
    to.celestial.set(s.moonPhase * rad, s.stars, s.craters, s.mineral)
  },
  lightning({ s, lightning }, to) {
    to.air.set(s.clay, s.vapor, s.ventCount, s.haze)
    to.bolt.set(boltTypes.indexOf(s.boltType), s.branches, s.boltWidth, s.boltReach)
    to.arcs.set(lightning.x, s.chainLinks, s.boltColor, lightning.id)
    to.flash.set(lightning.power, lightning.age, s.flashDuration, s.sheetGlow)
  },
  film({ s, mix, filmWet, printContrast, halation, stockAmount }, to) {
    to.film.set(filmWet ? stocks.indexOf(s.stock) : 0, s.iso, s.grainSize, s.grainColor)
    to.emulsion.set(s.filmRate, printContrast, halation, stockAmount)
    to.damage.set(s.bashBypass ? 0 : s.glitch, s.tear, s.split, s.blockLoss)
    to.signal.set(s.scramble, s.glitchSeed, s.dither, mix?.progress ?? 0)
    to.game.set(s.rasterLines, s.vertexSnap, s.gilding, s.veil)
  },
  canopy({ s }, to) {
    to.canopy.set(s.leafSize, s.leafCurl, s.leafSpread, s.leafGold)
    to.leaf.set(s.leafDepth, s.leafLift, s.leafClusters, 0)
  },
  boiling({ s, sim, heat }, to) {
    const { cohesion, diffusivity } = filmCoefficients(s)
    to.thermal.set(heat.heat, heat.rise, cohesion, diffusivity)
    to.vents.copy(sim.ventData)
  },
  exotics({ s }, to) {
    to.wild.set(s.palms, s.palmHeight, s.palmLean, s.strata)
    to.alien.set(s.fungi, s.fungusSize, s.alienHue * rad, s.bioGlow)
  },
  inflow({ s }, to) {
    to.inlet.set(s.riverWidth, s.riverDepth, riverVelocity(s), s.meander)
    to.channel.set(s.riverEnabled ? s.riverLength : 0, s.rapids, lipDraft(s), backwater(s))
  },
  demo({ s }, to) {
    to.demo.set(s.demoBypass ? 0 : demos.indexOf(s.demo), s.demoMix, s.demoRate, s.demoScale)
    to.globe.set(s.demoFolds, s.earthClouds, s.earthLongitude * rad, s.earthTilt * rad)
  },
  iris({ s, birdLevel }, to) {
    to.lensKit.set(s.fStop, s.blades, s.irisAngle * rad, birdLevel)
    to.iris.set(s.roundIris, s.stretchLens, s.tiltFocus, focalLength(s))
    to.frost.set(s.iceRidge, s.iceVeins, s.iceDrip, s.sensor)
  },
  flames({ s }, to) {
    to.combustion.set(s.flameRadius, s.flameSpeed, s.fireCurl, s.fireDensity)
    to.plume.set(s.sparkSpeed, s.sparkDrag, s.smokeLift, s.coalGlow)
  },
}
