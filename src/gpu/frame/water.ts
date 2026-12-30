import type { Vector3 } from 'three'
import { noBoil } from '@waterfallsim/studio/scene/cascade'
import { flightUniforms } from '@waterfallsim/studio/scene/decompression'
import { shapeUniforms } from '@waterfallsim/studio/scene/drop-profile'
import { riverVelocity } from '@waterfallsim/studio/scene/environment'
import { floodActive, floodLevel, shoreBand } from '@waterfallsim/studio/scene/flood-memory'
import type { GeometryScale } from '@waterfallsim/studio/scene/geometry-detail'
import { lakeCliffUniforms, oceanAmplitude } from '@waterfallsim/studio/scene/lake-cliff'
import { inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { neonUniforms } from '@waterfallsim/studio/scene/neon'
import { orreryUniforms } from '@waterfallsim/studio/scene/orrery'
import { palaceUniforms } from '@waterfallsim/studio/scene/palace'
import { deerLimit } from '@waterfallsim/studio/scene/placed-deer'
import { type FallsLook, realFallsUniforms } from '@waterfallsim/studio/scene/real-falls'
import { resortUniforms } from '@waterfallsim/studio/scene/resort'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import { authoredSettings } from '@waterfallsim/studio/scene/settings'
import { shroomUniforms } from '@waterfallsim/studio/scene/shroom-traits'
import { plainSurges } from '@waterfallsim/studio/scene/surge-kinds'
import { capillaryUniforms } from '@waterfallsim/studio/scene/tension'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { stainUniforms } from '@waterfallsim/studio/scene/water-stain'
import type { stormSky } from '@waterfallsim/studio/scene/weather-input'
import type { DeerHerd } from '@waterfallsim/studio/graphics/deer-herd'
import { hempUniforms } from '@waterfallsim/studio/graphics/hemp'
import { towerLight } from '@waterfallsim/studio/graphics/lighthouse'
import { type LipStones, noLipStones } from '@waterfallsim/studio/graphics/lip-rapids'
import { phaseUniforms } from '@waterfallsim/studio/graphics/liquid-phases'
import { canopyUniforms } from '@waterfallsim/studio/graphics/redwoods/air'
import type { FrameScene } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface Water {
  runoff: ArrayLike<number>
  strikes: Float32Array
  origin: Vector3 | undefined
  mirrorSheet: boolean
  habitat: Float32Array
}

export function writeWater(u: FrameWriter, scene: FrameScene, options: Water) {
  const { s, sim, orbit, camera } = scene
  const { runoff, strikes, origin, mirrorSheet, habitat } = options
  u.block('runoff', runoff)
  u.block('strikes', strikes)
  u.block('hemp', hempUniforms(s))
  u.block('dropShape', shapeUniforms(s))
  u.block('orrery', orreryUniforms(s, orbit))
  u.row(
    'sheetMirror',
    origin?.x ?? 0,
    origin?.y ?? 0,
    origin?.z ?? 0,
    mirrorSheet && origin ? s.sheetLocal : 0,
  )
  u.row('sheetFinish', s.sheetBlur, s.sheetRipple, s.sheetHaze, s.sheetLuster)
  u.row('lampWater', s.sheetBeam, s.beamFog, s.beamFocus, s.beamRibs)
  u.block('neon', neonUniforms(s))
  u.row('bash', s.bashHeight, s.bashWidth, Math.round(s.bashBits), Math.round(s.bashFlip * 255))
  u.row('syncFault', s.bashJitter, s.bashTrail, 0, 0)
  u.block('jetFlight', flightUniforms(s, scene.timing.flight))
  u.row('airLens', s.shimmerAir / 1080, s.shimmerRate, s.shimmerSize, s.shimmerLine)
  u.block('pondLife', habitat)
  u.block('palace', palaceUniforms(s))
  u.block('resort', resortUniforms(s))
  u.row('flood', floodLevel(s, camera.pictureTime), s.floodStain / 100, s.floodMoss / 100, +floodActive(s))
  u.row('shore', ...shoreBand(authoredSettings(s)), s.floodLife / 100, oceanAmplitude(s))
  u.block('highWater', sim.floodMemory.bands)
}

const noLegs = new Float32Array(4 * deerLimit)
const noTreeLamps: readonly number[] = Array<number>(56).fill(0)
const clearCanopy = [0, 0, 0, 0] as const

interface Falls {
  plume: boolean
  look: FallsLook
  deer: DeerHerd | undefined
}

export function writeFalls(u: FrameWriter, scene: FrameScene, options: Falls) {
  const { s, sim, inked, camera } = scene
  const { transit, fallPace } = scene.timing
  const { plume, look, deer } = options
  u.block('ingredientC', phaseUniforms(inked))

  const real = realFallsUniforms(s)
  // Without the new mist the earlier banks keep their full strength.
  const mist = plume ? sim.transit.mistUniforms(s) : undefined
  u.row('realLand', real[0], real[1], plume ? real[2] : 0, plume ? real[3] : 0)
  u.row('realMist', real[4], real[5], mist?.[0] ?? 0, mist?.[1] ?? 0)

  // The sheet and splash keep separate clocks. Send the high and low
  // parts separately to preserve precision over long sessions.
  const [own, ownBlocks] = inBlocks(fallPace[0])
  const [splash, splashBlocks] = inBlocks(fallPace[1])
  u.row('fallPace', own, splash, fallPace[2], fallPace[3])
  u.row('fallBlocks', inBlocks(transit[0])[1], inBlocks(transit[1])[1], ownBlocks, splashBlocks)
  u.block('realBody', real.slice(8))
  u.block('surgeForm', sim.surges.uniforms(look === 'Surge' ? plainSurges(s) : s, transit[1], transit[0]))
  u.block('waders', deer?.legsInWater(poolStage(s, camera.pictureTime)) ?? noLegs)
  u.block('lakeCliff', lakeCliffUniforms(s))
  u.block('stain', stainUniforms(inked))
}

export function writeSips(u: FrameWriter, deer: DeerHerd | undefined) {
  u.block('sips', deer?.sips ?? noLegs)
}

/** The bank and falling fog share the grid but work without water. Keep
 * their density at zero until that grid is ready for this view. */
export function writeMistfall(u: FrameWriter, { s }: FrameScene, visible: boolean) {
  const heading = (s.mistfallHeading * Math.PI) / 180
  u.row('mistfall', visible ? s.mistfall : 0, s.mistfallSpeed, s.mistfallWidth, s.mistfallSpread)
  u.row('mistfallRoute', s.mistfallSource, s.mistfallAim, s.mistfallThrow, s.mistfallDirected)
  u.row(
    'bankMist',
    visible ? s.mistfallBankLeft : 0,
    visible ? s.mistfallBankRight : 0,
    s.mistfallBankWidth,
    s.mistfallBankHeight,
  )
  u.row('bankPool', s.opening, s.bankStart, (s.stokesLight ?? 0) / 100, 0)
  // The lab roll belongs to the impact plume. The independent falling fog
  // may be hidden even when the impact plume is in view.
  const strength = s.labMist ?? 0
  const roll =
    strength > 0 && s.realPlume > 0 && s.mist > 0 && !s.hardFloor
      ? 1.3 * Math.min(1, strength) * s.realPuffs * (1 - s.freeze / 100)
      : 0
  u.row('mistfallPool', Math.sin(heading), Math.cos(heading), s.mistfallCurl, roll)
}

interface Banks {
  weatherLight: ReturnType<typeof stormSky>
  redwoods: boolean
  lamps: readonly number[] | undefined
  land: Terrain
  spacing: number
  geometry: GeometryScale
  surfaceMean: number
  boil: boolean
  lipStones: LipStones | undefined
  diffusivity: number
}

export function writeBanks(u: FrameWriter, scene: FrameScene, options: Banks) {
  const { s, sim, camera } = scene
  const { discharge, layers } = scene.timing
  const {
    weatherLight,
    redwoods,
    lamps,
    land,
    spacing,
    geometry,
    surfaceMean,
    boil,
    lipStones,
    diffusivity,
  } = options
  const texel = spacing / s.basin
  u.block('stormSky', weatherLight)
  u.block('redwoods', redwoods ? canopyUniforms(s) : clearCanopy)
  u.block('treeLamps', towerLight(s, lamps ?? noTreeLamps, land))
  u.row('bankLight', s.ambient ? s.bankLightmap / 100 : 0, spacing, 0.5 * texel, 3 * texel)
  u.row('geometry', geometry.projected, geometry.micro, geometry.cinematic?.displacement ?? 0, surfaceMean)
  u.block('weight', layers.weight)
  u.block('boil', boil ? sim.transit.boilUniforms(s, discharge) : noBoil)
  const flow = lipStones ? (s.riverEnabled ? riverVelocity(s) : s.fallDirection) : 0
  u.row('lipFlow', lipStones?.any ? s.lipRocks / 100 : 0, lipStones?.any ?? 0, flow, s.lipFoam / 100)
  u.block('lipStones', lipStones?.footprints ?? noLipStones)
  u.block('capillary', capillaryUniforms(s, sim.rings, camera.pictureTime, diffusivity))
  u.block('shroomCrown', shroomUniforms(s))
}
