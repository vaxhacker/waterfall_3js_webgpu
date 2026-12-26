/**
 * What the shaders get for each field of globals.ts, a function for every
 * block, in the same order and under the same name. A field takes four numbers
 * with `set`, or a list of its own length with `copy`. Many parts of the
 * simulation hand over the numbers of a whole block, which go into `all`.
 *
 * This runs for every frame. Make no lists here, and read the settings instead
 * of keeping anything.
 */
import { airjetUniforms } from '../../simulation/air/airjet'
import { altarUniforms } from '../../simulation/buildings/altar/altar'
import { fixtureData, galleryData } from '../../simulation/light/beams/ballast'
import { streaksKept } from '../../simulation/water/pool/calm-streaks'
import { lapShare } from '../../simulation/water/boiling/boil-away'
import { shroomUniforms } from '../../simulation/plants/mushrooms/shroom-traits'
import { capillaryUniforms } from '../../simulation/water/tension/tension'
import { lipDraft, lipRun } from '../../simulation/water/river/channel'
import { checkerUniforms } from '../../simulation/objects/checker'
import { macroAmount } from '../../simulation/camera/close-focus'
import { colorUniforms } from '../../simulation/picture/color/color'
import { flightUniforms } from '../../simulation/water/decompression'
import { dividerUniforms } from '../../simulation/water/designer/designer'
import { drawingUniforms } from '../../simulation/picture/drawing'
import { shapeUniforms } from '../../simulation/water/droplets/drop-profile'
import { fallTime } from '../../simulation/core/dynamics'
import { effluentUniforms } from '../../simulation/water/outfall/effluent'
import {
  focalLength,
  focusDistance,
  riverSurface,
  riverVelocity,
} from '../../simulation/core/environment'
import { evergreenUniforms } from '../../simulation/plants/evergreen'
import { fireUniforms } from '../../simulation/fire/fire'
import { floodActive, floodLevel, shoreBand } from '../../simulation/water/flood/flood-memory'
import { foundryUniforms } from '../../simulation/buildings/foundry/foundry'
import { growthUniforms } from '../../simulation/plants/growth'
import { backwater } from '../../simulation/water/headworks/headworks'
import { PIT } from '../../simulation/fire/hearth'
import { idleUniforms } from '../../simulation/picture/idle'
import { illuminationUniforms } from '../../simulation/light/illumination'
import { industrialUniforms } from '../../simulation/buildings/machines/industrial'
import { glassUniforms, lensExposure } from '../../simulation/camera/lens/lens'
import { lifeUniforms } from '../../simulation/objects/life'
import { orbitalIrradiance } from '../../simulation/light/beams/lighting'
import { liminalUniforms } from '../../simulation/buildings/halls/liminal'
import { mixtureUniforms } from '../../simulation/water/liquids/liquid-mix'
import { machinesUniforms } from '../../simulation/buildings/machines/machines'
import { maskUniforms } from '../../simulation/buildings/mask/mask'
import { moonlightUniforms } from '../../simulation/sky/moon/moonlight'
import { moteUniforms } from '../../simulation/air/motes/motes'
import { jetReach, nappeUniforms } from '../../simulation/water/falls/nappe'
import { neonUniforms } from '../../simulation/light/neon'
import { nightUniforms } from '../../simulation/sky/night-effects'
import { oilUniforms } from '../../simulation/water/liquids/oil'
import { orbitUniforms } from '../../simulation/picture/demo/orbits'
import { orreryUniforms } from '../../simulation/sky/orrery/orrery'
import { inkUniforms } from '../../simulation/picture/color/paint-cycle'
import { palaceUniforms } from '../../simulation/buildings/palace'
import { planetariumUniforms } from '../../simulation/sky/orrery/planetarium'
import { printUniforms } from '../../simulation/picture/color/print-curve'
import { printmakingUniforms } from '../../simulation/picture/printmaking'
import { resortUniforms } from '../../simulation/buildings/resort/resort'
import { rippleUniforms } from '../../simulation/water/ripples/ripples'
import { sandUniforms } from '../../simulation/land/sand'
import { saverUniforms } from '../../simulation/picture/saver/saver'
import { sceneryUniforms } from '../../simulation/land/terrain/scenery'
import {
  authoredSettings,
  beds,
  boltTypes,
  demos,
  distortions,
  filters,
  horizons,
  liquids,
  models,
  planetTypes,
  regions,
  skies,
  spaces,
  stocks,
  textureIds,
  weatherTypes,
} from '../../simulation/settings/settings'
import { skyUniforms } from '../../simulation/sky/sky'
import type { SlideFrame } from '../../simulation/tours/transitions/slides'
import { stationUniforms } from '../../simulation/buildings/station/station'
import { sunsUniforms } from '../../simulation/sky/sun/suns'
import { plainSurges } from '../../simulation/water/surges/surge-kinds'
import { syrupUniforms } from '../../simulation/water/liquids/syrup'
import { textureUniforms } from '../../simulation/picture/textures/textures'
import { filmCoefficients } from '../../simulation/fire/thermal'
import { transitionUniforms } from '../../simulation/tours/transitions/transition'
import { keysOf } from '../../simulation/core/typed'
import { veilUniforms } from '../../simulation/sky/veil'
import { webWorldUniforms } from '../../simulation/buildings/worlds/vr-world'
import { waterLightUniforms } from '../../simulation/water/water-light'
import { waterfrontUniforms } from '../../simulation/buildings/waterfront/waterfront'
import { surfaceWater } from '../../simulation/air/weather/weather-input'
import { patternUniforms } from '../../simulation/water/patterns/wet-patterns'
import { whirlUniforms } from '../../simulation/water/pool/whirlpool'
import { sheetUniforms, sprayUniforms } from '../../simulation/water/whitewater/whitewater'
import { revealUniforms } from '../../simulation/picture/zone-effects'
import { gradeUniforms } from '../../simulation/picture/zones'
import { dyeUniforms } from '../water/dye/dye-atlas'
import { noLipStones } from '../water/river/lip-rapids'
import { metalUniforms } from '../../simulation/water/liquids/calm-metal'
import { noBoil, pulsePlaces } from '../../simulation/water/falls/cascade'
import { lakeCliffUniforms } from '../../simulation/land/lake-cliff/lake-cliff'
import { inBlocks } from '../../simulation/core/long-clock'
import { slideBlow } from '../../simulation/land/rock-slide/slide-flow'
import { liquidTint, stainUniforms } from '../../simulation/land/water-stain'
import { canopyDusk, canopyRays, canopyUniforms } from '../plants/redwoods/air'
import type { Writers } from './globals-packing'
import { hempUniforms } from '../plants/growroom/hemp'
import { lavaFireUniforms } from '../water/lava/lava-fire'
import { phaseUniforms } from '../water/liquids/liquid-phases'
import { fangUniforms } from '../buildings/mask/mask-bones'

const rad = Math.PI / 180
const liquidNames = keysOf(liquids)

/** What the shaders call each way of changing a scene in place. */
const changes: Partial<Record<SlideFrame['mode'], number>> = {
  Bitshift: 1,
  'Ring mod': 2,
  Cut: 3,
  Fade: 4,
}

export const writers: Writers = {
  view({ s, sim, camera, dt, light, sun }, to) {
    const { x, y, z } = camera.camera.position
    to.vp.copy(camera.vp.elements)
    to.inv.copy(camera.inverse.elements)
    to.light.copy(light.elements)
    to.eye.set(x, y, z, sim.time + dt)
    to.sun.set(sun.x, sun.y, sun.z, lensExposure(s))
  },
  water({ s, inked, discharge }, to) {
    const [r, g, b] = liquidTint(inked, s.liquid)
    to.fluid.set(discharge, Math.log10(1 + s.viscosity), s.tension, s.ior)
    to.waves.set(s.ripple / 100, s.travel, s.normal / 100, s.reflection / 100)
    to.tint.set(r, g, b, s.absorption)
  },
  scene({ s, underRedwoods, foggy, weatherLight }, to) {
    const rays = underRedwoods ? canopyRays(s, foggy) : 1
    to.scene.set(
      beds.indexOf(s.bed),
      skies.indexOf(s.sky),
      spaces.indexOf(s.space),
      liquidNames.indexOf(s.liquid),
    )
    to.optics.set(
      s.vibrance / 100,
      s.bloom / 100,
      (s.shafts / 100) * rays * (1 - weatherLight[0]!) ** 2,
      s.mist / 100,
    )
    to.physics.set(s.gravity, s.wind, fallTime(s), s.warp)
  },
  picture(frame, to) {
    const { s, q, waveCells, meshSize, fullWidth, fullHeight, filmWet } = frame
    const { sunScreen, dx, dy, scaleX, scaleY } = frame
    // Behind the camera the sun is far outside the picture.
    const sunX = sunScreen.z > 1 ? 9 : (sunScreen.x * 0.5 + 0.5 - dx) / scaleX
    const sunY = (0.5 - sunScreen.y * 0.5 - dy) / scaleY
    to.detail.set(waveCells, meshSize, 0, +s.shadows)
    to.fx.set(s.wetness / 100, s.foam / 100, s.spray / 100, frame.rays)
    to.post.set(+s.aa, +s.ao, models.indexOf(s.model), q)
    to.screen.set(fullWidth, fullHeight, sunX, sunY)
    to.style.set(
      textureIds.indexOf(s.look),
      (s.grain / 100) * filmWet,
      s.textureScale,
      regions.indexOf(s.region),
    )
  },
  falls({ s, discharge, orbit, weatherLight }, to) {
    to.cascade.set(s.fluidity, s.lip, jetReach(s, discharge), s.breakup)
    to.timing.set(s.attack, s.hold, s.decay, s.pulse / 100)
    to.droplet.set(
      s.beads,
      s.stretch,
      s.variance / 100,
      (orbit?.sunlight ?? s.sunlight) * (1 - weatherLight[1]!),
    )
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
  pool({ s, boil, discharge }, to) {
    to.pool.set(s.basin, (s.basin - 24) / 2, s.depth, s.foreground)
    const foam = s.shoreFoam * (boil ? lapShare(s, discharge, riverVelocity(s)) : 1)
    to.surface.set(foam, s.clearWater, s.swell, s.glass)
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
    const planet = orbit?.planet
    const moon = orbit?.moon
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
  inflow({ s, lipStones }, to) {
    to.inlet.set(s.riverWidth, s.riverDepth, riverVelocity(s), s.meander)
    to.channel.set(
      s.riverEnabled ? s.riverLength : -(lipStones?.rockCount ? lipRun(s) : 0),
      s.rapids,
      lipDraft(s),
      backwater(s),
    )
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
  backdrop({ s, sim }, to) {
    const turn = rad * (s.skyYaw + s.skyDrift * sim.time)
    to.horizon.set(horizons.indexOf(s.backdrop), turn, s.skyRise, s.skyPower)
  },
  churn({ s }, to) {
    to.hydraulic.set(s.turbulence, s.plunge * slideBlow(s), s.chop, s.foamLife)
    to.resin.set(s.filmNm, s.oilShine, s.necking, s.resinBubbles)
    to.drops.set(s.dropMin * 0.001, s.dropMax * 0.001, s.dropBias, s.windows)
  },
  shade({ s, orbit, moonBounce, moonBeam, underRedwoods }, to) {
    const dusk = underRedwoods ? canopyDusk(s) : 1
    const sunRadius = orbit ? (orbit.star.radius * rad) / 0.015 : s.sunRadius
    const planetBounce =
      orbit?.planet.bounce ??
      orbitalIrradiance(s.planet, s.planetPhase, s.planetLight, s.worldSunHeight)
    to.paint.set(s.ink, s.hatching, s.inkLevels, s.blockSize)
    to.ambient.set(s.ambient * dusk, s.shadowFloor, sunRadius, s.starlight * s.stars)
    to.bounce.set(moonBounce, planetBounce, moonBeam, s.sunRelief / 100)
  },
  lamps: ({ s, clock, camera }, to) => to.all.copy(fixtureData(s, clock, camera.reducedMotion)),
  night({ s }, to) {
    to.nocturne.set(s.batSpeed, s.batSize, s.sigil, +s.altar)
  },
  river({ s, sim, dt, roots }, to) {
    const [turbulence, chop, foam] = riverSurface(s)
    to.upstream.set(turbulence, chop, foam, sim.riverTravel + dt * riverVelocity(s))
    to.roots.copy(roots)
  },
  finish({ s, mix, loadedMaps, fallback }, to) {
    const shape = mix?.shape
    const feather = (shape?.feather ?? 0) / 100
    const warp = (shape?.warp ?? 0) / 100
    const swirl = (shape?.swirl ?? 0) / 100
    to.materials.set(loadedMaps, feather, warp, swirl)
    to.finishDetail.set(s.relief, s.microDetail, s.penumbra, 0)
    to.masonry.set(s.courseHeight, s.ruinWear, s.monumentGold, s.terracePaint)
    to.skyGrade.set(s.skyContrast, s.skySaturation, s.skyBlur, fallback)
  },
  julia({ s }, to) {
    to.julia.set(s.juliaBypass ? 0 : s.julia, s.juliaX, s.juliaY, s.juliaZoom)
  },
  skipping({ s }, to) {
    to.skipping.set(s.skipGlow, s.skipHue / 360, s.skipCycle, s.skipBands)
  },
  streamBed({ s }, to) {
    to.streamBed.set(s.riverGrade, s.riverRiffles, s.riverShear, s.riverSilt)
  },
  palms({ s }, to) {
    to.trunk.set(s.palmGirth, s.palmTaper, s.palmCurve, s.palmBark)
    to.crown.set(s.palmFronds, s.palmReach, s.palmWidth, s.palmDroop)
    to.frond.set(s.palmSplits, s.palmRibs, s.palmSway, s.palmTempo)
    to.leafColor.set(s.palmTint * rad, s.palmDry, s.palmLight, s.palmTwist * rad)
  },
  transition({ mix, effect }, to) {
    const kind = effect ? (changes[effect.mode] ?? 0) : 0
    const progress = effect?.progress ?? (mix?.shape.prism ?? 0) / 100
    const edge =
      effect?.mode === 'Fade'
        ? effect.shape.fadeBlur * (1 - effect.visibility)
        : (mix?.shape.edgeLight ?? 0) / 100
    to.transition.set(kind, effect?.visibility ?? 1, progress, edge)
  },
  designer: ({ shape }, to) => to.all.copy(shape),
  drawnTextures: ({ s }, to) => to.all.copy(textureUniforms(s)),
  timeLens: ({ optics }, to) => to.all.copy(optics),
  tints: ({ s }, to) => to.all.copy(colorUniforms(s)),
  life: ({ s }, to) => to.all.copy(lifeUniforms(s)),
  wakes: ({ s }, to) => to.all.copy(rippleUniforms(s)),
  quench: ({ s, sim }, to) => to.all.copy(sim.quench.uniforms(s)),
  halos: ({ s }, to) => to.all.copy(skyUniforms(s)),
  oil: ({ s }, to) => to.all.copy(oilUniforms(s)),
  motes: ({ s, sim }, to) => to.all.copy(moteUniforms(s, sim)),
  saver: ({ s }, to) => to.all.copy(saverUniforms(s)),
  effects: ({ s }, to) => to.all.copy(nightUniforms(s)),
  iceBody({ s }, to) {
    to.crystal.set(s.iceGrain, s.iceFissure, s.iceScatter, s.iceGlaze)
  },
  passage: ({ mix, effect }, to) =>
    to.all.copy(transitionUniforms(mix?.shape ?? effect?.shape, effect?.mode)),
  scenery: ({ s, scannedHemp }, to) => to.all.copy(sceneryUniforms(s, scannedHemp)),
  riverWakes: ({ sim }, to) => to.all.copy(sim.riverWakes.data),
  whirlpool: ({ s }, to) => to.all.copy(whirlUniforms(s)),
  sand: ({ s }, to) => to.all.copy(sandUniforms(s)),
  mixture: ({ inked }, to) => to.all.copy(mixtureUniforms(inked)),
  transit({ transit }, to) {
    const [seconds] = inBlocks(transit[0]!)
    const [flights] = inBlocks(transit[1]!)
    to.all.copy(transit)
    // The whole blocks of the two are in fallBlocks.
    to.cascadePhase.set(seconds, flights, transit[2]!, transit[3]!)
  },
  strands: ({ s, shape }, to) => to.all.copy(sprayUniforms(s, shape)),
  skyVeils: ({ s, orbit }, to) => to.all.copy(veilUniforms(s, orbit)),
  growth({ s, sim, coated, mossCover }, to) {
    const plants = { moss: coated.includes('moss'), lichen: coated.includes('lichen') }
    to.all.copy(growthUniforms(s, sim.time, plants, mossCover))
  },
  branches: ({ shoots }, to) => to.all.copy(shoots),
  lampLight: ({ s }, to) => to.all.copy(illuminationUniforms(s)),
  fireBody: ({ s }, to) => to.all.copy(fireUniforms(s)),
  waterfront: ({ s }, to) => to.all.copy(waterfrontUniforms(s)),
  forge: ({ forge }, to) => to.all.copy(forge),
  station: ({ s, sim, dt }, to) => to.all.copy(stationUniforms(s, sim.roofAge + dt, sim.roofShift)),
  city: ({ s, sim }, to) => to.all.copy(foundryUniforms(s, sim.drumFires.heat)),
  drumFires: ({ sim }, to) => to.all.copy(sim.drumFires.uniforms()),
  effluent: ({ s, clock, camera }, to) =>
    to.all.copy(effluentUniforms(clock.effluent.tick(camera.pictureTime, s))),
  hall: ({ s }, to) => to.all.copy(liminalUniforms(s)),
  tubes: ({ s, clock, camera }, to) => to.all.copy(galleryData(s, clock, camera.reducedMotion)),
  machines: ({ s }, to) => to.all.copy(machinesUniforms(s)),
  suns: ({ s, orbit }, to) => to.all.copy(sunsUniforms(s, orbit)),
  printmaking: ({ s }, to) => to.all.copy(printmakingUniforms(s)),
  mask: ({ s }, to) => to.all.copy(maskUniforms(s)),
  fangs: ({ s, terrain }, to) => to.all.copy(fangUniforms(s, terrain)),
  drawing: ({ s }, to) => to.all.copy(drawingUniforms(s)),
  syrup: ({ s }, to) => to.all.copy(syrupUniforms(s)),
  whitewater({ s, sim, camera, clock, miniature, rays }, to) {
    const kept = clock.keepStreaks(streaksKept(camera.camera, s), sim.paused)
    to.all.copy(sheetUniforms(s, miniature || !rays, kept))
  },
  evergreens: ({ s }, to) => to.all.copy(evergreenUniforms(s)),
  airJets: ({ s, sim }, to) => to.all.copy(airjetUniforms(s, sim.time)),
  orbits: ({ s }, to) => to.all.copy(orbitUniforms(s)),
  checker({ s, sim, checker, dt }, to) {
    const surface = checker ? sim.poolLevel(s, checker.p.x, checker.p.z) : 0
    to.all.copy(checkerUniforms(s, checker, dt, surface))
  },
  industrial: ({ s }, to) => to.all.copy(industrialUniforms(s)),
  webWorlds: ({ s, clock }, to) => to.all.copy(webWorldUniforms(s, clock.sailTurns)),
  airMotion: ({ travel }, to) => to.all.copy(travel),
  idle: ({ s }, to) => to.all.copy(idleUniforms(s)),
  planetarium: ({ s }, to) => to.all.copy(planetariumUniforms(s)),
  nappe: ({ s }, to) => to.all.copy(nappeUniforms(s)),
  skyPort: ({ skyPort }, to) => to.all.copy(skyPort),
  waterLight: ({ s, orbit }, to) => to.all.copy(waterLightUniforms(s, orbit?.star)),
  layerClocks({ s, sim, camera, transit, fallPace, metal, layerShifts, patterns, poolPlaces }, to) {
    const beads = metalUniforms(transit[1]!, fallPace[0]!, metal)
    const scene = inBlocks(camera.pictureTime)
    to.metalClock.set(beads[0]!, beads[1]!, beads[2]!, beads[3]!)
    to.metalBlocks.set(beads[4]!, beads[5]!, scene[0], scene[1])
    to.layerShifts.copy(layerShifts)
    to.patterns.copy(patterns)
    to.poolPlaces.copy(poolPlaces)
    to.swellTurns.copy(sim.swell.turns(s, camera.pictureTime))
    to.moteShifts.copy(sim.motes.uniforms(s, camera.pictureTime))
    to.paceShifts.copy(Object.values(sim.paces.apart(s, camera.pictureTime)))
    to.pulsePlaces.copy(pulsePlaces(s, transit[0]!))
  },
  macro({ s }, to) {
    to.closeFocus.set(macroAmount(s), s.macroStack / 2000, s.macroVignette, 0)
  },
  spheres: ({ spheres }, to) => to.all.copy(spheres),
  syrupCells({ s }, to) {
    to.syrupCells.set(s.syrupBubble * 0.001, s.syrupScatter, s.syrupPearls, s.syrupLens)
  },
  wetPatterns: ({ s, patternSide }, to) => to.all.copy(patternUniforms(s, patternSide)),
  grade: ({ s, inspecting }, to) => to.all.copy(gradeUniforms(s, inspecting)),
  printCurve({ s, inspecting }, to) {
    const amount = inspecting || s.gradeBypass ? 0 : s.gradeMix / 100
    to.all.copy(printUniforms(s, amount))
  },
  inks: ({ s, clock }, to) => to.all.copy(inkUniforms(s, clock.inkTurns)),
  reveal: ({ s, reveal }, to) => to.all.copy(revealUniforms(s, reveal)),
  sends: ({ sends }, to) => to.all.copy(sends),
  dye: ({ s, sim, dyed }, to) => to.all.copy(dyeUniforms(s, sim.dye, dyed)),
  dividers: ({ s }, to) => to.all.copy(dividerUniforms(s)),
  impact({ runoff, impact, strikes }, to) {
    to.rockLand.copy(impact.land)
    to.rockTrace.copy(impact.trace)
    to.runoff.copy(runoff)
    to.strikes.copy(strikes)
  },
  hemp: ({ s }, to) => to.all.copy(hempUniforms(s)),
  dropShape: ({ s }, to) => to.all.copy(shapeUniforms(s)),
  orrery: ({ s, orbit }, to) => to.all.copy(orreryUniforms(s, orbit)),
  sheet({ s, capture, mirrorSheet }, to) {
    if (capture) to.sheetMirror.set(capture.x, capture.y, capture.z, mirrorSheet ? s.sheetLocal : 0)
    else to.sheetMirror.set(0, 0, 0, 0)
    to.sheetFinish.set(s.sheetBlur, s.sheetRipple, s.sheetHaze, s.sheetLuster)
    to.lampWater.set(s.sheetBeam, s.beamFog, s.beamFocus, s.beamRibs)
  },
  neon: ({ s }, to) => to.all.copy(neonUniforms(s)),
  bash({ s }, to) {
    to.bash.set(s.bashHeight, s.bashWidth, Math.round(s.bashBits), Math.round(s.bashFlip * 255))
    to.syncFault.set(s.bashJitter, s.bashTrail, 0, 0)
  },
  decompression: ({ s }, to) => to.all.copy(flightUniforms(s, fallTime(s))),
  shimmer({ s }, to) {
    to.airLens.set(s.shimmerAir / 1080, s.shimmerRate, s.shimmerSize, s.shimmerLine)
  },
  pond: ({ pond }, to) => to.all.copy(pond),
  palace: ({ s }, to) => to.all.copy(palaceUniforms(s)),
  resort: ({ s }, to) => to.all.copy(resortUniforms(s)),
  flood({ s, sim, dt }, to) {
    // An LFO moves the water. The shore grew over years of what was set.
    const [low, crest] = shoreBand(authoredSettings(s))
    const level = floodLevel(s, sim.time + dt)
    to.flood.set(level, s.floodStain / 100, s.floodMoss / 100, +floodActive(s))
    to.shore.set(low, crest, s.floodLife / 100, 0)
    to.highWater.copy(sim.floodMemory.bands)
  },
  dive({ s, camera }, to) {
    const { active, surface, depth, immersion, wet, age } = camera.dive
    to.dive.set(+(s.diveEnabled && active), surface, depth, immersion)
    to.diveGlass.set(wet, age, s.diveBubbles * 0.01, s.diveDry)
  },
  jet({ s }, to) {
    const aim = (s.jetAim * Math.PI) / 180
    const lift = (s.jetLift * Math.PI) / 180
    const cone = Math.cos((s.jetCone * Math.PI) / 180)
    const { laminar, laminarReach, laminarRipple, jetSpray } = s
    to.clearJet.set(laminar / 100, laminarReach / 100, laminarRipple / 100, jetSpray / 100)
    to.valve.set(s.sputter / 100, s.sputterHz, s.sputterDuty / 100, s.sputterDrift / 100)
    to.nozzle.set(Math.sqrt(s.jetRelease / 100), s.jetSpeed, aim, lift)
    to.jetCone.set(cone, s.jetAspect / 100, (s.jetRim / 100) ** 2, 0)
  },
  relics({ s, reliefLayers }, to) {
    const { museumRelief, museumPatina, museumRake } = s
    to.relic.set(s.relicBlue, s.relicAmber, s.relicPatina / 100, s.relicGilding / 100)
    to.museum.set(museumRelief / 100, museumPatina / 100, museumRake / 100, reliefLayers)
  },
  altar: ({ s }, to) => to.all.copy(altarUniforms(s)),
  glass: ({ s, camera }, to) => to.all.copy(glassUniforms(s, camera.camera, camera.inspectingMask)),
  lava({ s }, to) {
    const scale = 2 ** ((50 - s.magmaPlate) / 32)
    to.caldera.set(s.magmaFront / 100, s.magmaFracture / 100, scale, s.magmaPulse / 100)
    to.lavaFire.copy(lavaFireUniforms(s))
  },
  moonlight: ({ s, moonGain }, to) => to.all.copy(moonlightUniforms(s, moonGain)),
  sampling({ s, scaleX, scaleY, dx, dy, stride, samples, foliagePass, mirrorMode }, to) {
    to.photoUV.set(scaleX, scaleY, dx, dy)
    to.sampling.set(1 / stride, samples, foliagePass, mirrorMode)
    to.stability.set(s.sprayFilter, s.foliageFilter, s.glintFilter, s.contactFilter)
  },
  phases: ({ inked }, to) => to.all.copy(phaseUniforms(inked)),
  realFalls({ s, sim, transit, fallPace, misty }, to) {
    // Without the new mist the earlier banks keep their full strength.
    const veil = misty ? s.realVeil : 0
    const plume = misty ? s.realPlume : 0
    const feed = misty ? sim.transit.mistUniforms(s) : undefined
    to.realLand.set(s.realFootLine, s.realHeight, veil, plume)
    to.realMist.set(s.realPuffs, s.realGlow, feed?.[0] ?? 0, feed?.[1] ?? 0)
    // Each clock goes over in two parts, see long-clock.ts.
    const lip = inBlocks(transit[0]!)
    const flights = inBlocks(transit[1]!)
    const own = inBlocks(fallPace[0]!)
    const splash = inBlocks(fallPace[1]!)
    to.fallPace.set(own[0], splash[0], fallPace[2]!, fallPace[3]!)
    to.fallBlocks.set(lip[1], flights[1], own[1], splash[1])
    to.realBody.set(s.realLight, s.realAir, s.realShade, s.realCoarsen)
    to.realClump.set(s.realGaps, s.realClumps, s.realClumpSize, s.realSurges)
  },
  surges({ s, sim, transit, surging }, to) {
    const seconds = transit[0]!
    const cycles = transit[1]!
    to.all.copy(sim.surges.uniforms(surging ? plainSurges(s) : s, cycles, seconds))
  },
  deer: ({ waders }, to) => to.all.copy(waders),
  lakeCliff: ({ s }, to) => to.all.copy(lakeCliffUniforms(s)),
  stain: ({ inked }, to) => to.all.copy(stainUniforms(inked)),
  clouds: ({ weatherLight }, to) => to.stormSky.copy(weatherLight),
  redwoods({ s, underRedwoods }, to) {
    if (underRedwoods) to.all.copy(canopyUniforms(s))
    else to.redwoods.set(0, 0, 0, 0)
  },
  christmas: ({ treeLamps }, to) => to.all.copy(treeLamps),
  bank({ s, terrain, geometry }, to) {
    const texel = terrain.spacing / s.basin
    to.bankLight.set(s.ambient ? s.bankLightmap / 100 : 0, terrain.spacing, 0.5 * texel, 3 * texel)
    to.geometry.set(geometry.projected, geometry.micro, 0, 0)
  },
  weight: ({ weight }, to) => to.all.copy(weight),
  boilAway: ({ s, sim, boil, discharge }, to) =>
    to.all.copy(boil ? sim.transit.boilUniforms(s, discharge) : noBoil),
  lipRapids({ s, lipStones }, to) {
    to.lipFlow.set(
      lipStones?.rockCount ? s.lipRocks / 100 : 0,
      lipStones?.rockCount ?? 0,
      lipStones ? (s.riverEnabled ? riverVelocity(s) : s.fallDirection) : 0,
      s.lipFoam / 100,
    )
    to.lipStones.copy(lipStones?.footprints ?? noLipStones)
  },
  capillarity({ s, sim, dt }, to) {
    to.all.copy(capillaryUniforms(s, sim.rings, sim.time + dt, filmCoefficients(s).diffusivity))
  },
  mushrooms: ({ s }, to) => to.all.copy(shroomUniforms(s)),
  reflections({ camera, priorReflection, survey, bounces, transport, fog }, to) {
    to.previousWater.copy(priorReflection?.slice(0, 16) ?? camera.vp.elements)
    to.paths.set(priorReflection?.[16] ?? 0, priorReflection?.[17] ?? 1, survey, bounces)
    to.transport.set(+transport, +!fog, 0, 0)
  },
}
