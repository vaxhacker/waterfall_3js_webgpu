import type { Matrix4, Vector3 } from 'three'
import { altarUniforms } from '@waterfallsim/studio/scene/altar'
import { glassUniforms, lensExposure } from '@waterfallsim/studio/scene/lens'
import { slabUniforms } from '@waterfallsim/studio/scene/monolith'
import { moonlightUniforms } from '@waterfallsim/studio/scene/moonlight'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import {
  beds,
  liquids,
  models,
  regions,
  skies,
  spaces,
  textureIds,
} from '@waterfallsim/studio/scene/settings'
import { underwaterUniforms } from '@waterfallsim/studio/scene/underwater'
import { liquidTint } from '@waterfallsim/studio/scene/water-stain'
import { lavaFireUniforms } from '@waterfallsim/studio/graphics/lava-fire'
import type { WaterSample } from '@waterfallsim/studio/graphics/light-grid'
import { canopyRays } from '@waterfallsim/studio/graphics/redwoods/air'
import { videoUniforms } from '@waterfallsim/studio/graphics/video-memory'
import type { FrameTile } from '@waterfallsim/studio/graphics/frame/cameras'
import type { FrameScene } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface View {
  light: Matrix4
  sun: Vector3
  sunScreen: Vector3
  redwoods: boolean
  photoreal: boolean
  cover: number
  gridSize: number
  meshSize: number
  rays: number
  quality: number
  filmWet: number
  daylight: number
}

export function writeView(u: FrameWriter, scene: FrameScene, tile: FrameTile, options: View) {
  const { s, camera, inked } = scene
  const { discharge, flight } = scene.timing
  const { dx, dy, scaleX, scaleY, fullWidth, fullHeight } = tile
  const {
    light,
    sun,
    sunScreen,
    redwoods,
    photoreal,
    cover,
    gridSize,
    meshSize,
    rays,
    quality,
    filmWet,
    daylight,
  } = options
  u.block('vp', camera.vp.elements)
  u.block('inv', camera.inverse.elements)
  u.block('light', light.elements)
  u.vector('eye', camera.camera.position, camera.pictureTime)
  u.vector('sun', sun, lensExposure(s))
  u.row('fluid', discharge, Math.log10(1 + s.viscosity), s.tension, s.ior)
  u.row('waves', s.ripple / 100, s.travel, s.normal / 100, s.reflection / 100)
  u.row('tint', ...liquidTint(inked, s.liquid), s.absorption)
  u.row(
    'scene',
    beds.indexOf(s.bed),
    skies.indexOf(s.sky),
    spaces.indexOf(s.space),
    Object.keys(liquids).indexOf(s.liquid),
  )
  // The shaft pass sees only geometry depth. Cloudy sky above an
  // opening in the trees no longer counts as an unobstructed sun.
  u.row(
    'optics',
    s.vibrance / 100,
    s.bloom / 100,
    (s.shafts / 100) * (redwoods ? canopyRays(s, photoreal) : 1) * (1 - cover) ** 2,
    s.mist / 100,
  )
  u.row('physics', s.gravity, s.wind, flight, s.warp)
  u.row('detail', gridSize, meshSize, 0, +s.shadows)
  u.row('fx', s.wetness / 100, s.foam / 100, s.spray / 100, rays)
  u.row('post', +s.aa, +s.ao, models.indexOf(s.model), quality)
  u.row(
    'screen',
    fullWidth,
    fullHeight,
    sunScreen.z > 1 ? 9 : (sunScreen.x * 0.5 + 0.5 - dx) / scaleX,
    (0.5 - sunScreen.y * 0.5 - dy) / scaleY,
  )
  u.row(
    'style',
    textureIds.indexOf(s.look),
    (s.grain / 100) * filmWet,
    s.textureScale,
    regions.indexOf(s.region),
  )
  u.row('cascade', s.fluidity, s.lip, jetReach(s, discharge), s.breakup)
  u.row('timing', s.attack, s.hold, s.decay, s.pulse / 100)
  u.row('droplet', s.beads, s.stretch, s.variance / 100, daylight)
}

interface Lens {
  reliefLayers: number
  moonGain: number
  stride: number
  bambooEdges: boolean
  leafEdges: boolean
  batch: symbol | undefined
  formsOnly: boolean
  compactReflection: boolean
}

export function writeLens(u: FrameWriter, scene: FrameScene, tile: FrameTile, options: Lens) {
  const { s, camera, clock } = scene
  const { dx, dy, scaleX, scaleY } = tile
  const { reliefLayers, moonGain, stride, bambooEdges, leafEdges, batch, formsOnly, compactReflection } =
    options
  u.row('dive', +camera.dive.active, camera.dive.surface, camera.dive.depth, camera.dive.immersion)
  u.row('diveGlass', camera.dive.wet, camera.dive.age, s.diveBubbles * 0.01, s.diveDry)
  u.row('clearJet', s.laminar / 100, s.laminarReach / 100, s.laminarRipple / 100, s.jetSpray / 100)
  u.row('valve', s.sputter / 100, s.sputterHz, s.sputterDuty / 100, s.sputterDrift / 100)
  u.row(
    'nozzle',
    Math.sqrt(s.jetRelease / 100),
    s.jetSpeed,
    (s.jetAim * Math.PI) / 180,
    (s.jetLift * Math.PI) / 180,
  )
  u.row('jetCone', Math.cos((s.jetCone * Math.PI) / 180), s.jetAspect / 100, (s.jetRim / 100) ** 2, 0)
  u.row('relic', s.relicBlue, s.relicAmber, s.relicPatina / 100, s.relicGilding / 100)
  u.row('museum', s.museumRelief / 100, s.museumPatina / 100, s.museumRake / 100, reliefLayers)
  u.block('slab', slabUniforms(s, clock.slabTurns))
  u.block('altarCut', altarUniforms(s))
  u.block('lensPlane', glassUniforms(s, camera.camera, camera.inspectingMask))
  u.row(
    'caldera',
    s.magmaFront / 100,
    s.magmaFracture / 100,
    2 ** ((50 - s.magmaPlate) / 32),
    s.magmaPulse / 100,
  )
  u.block('lavaFire', lavaFireUniforms(s))
  u.block('moonRays', moonlightUniforms(s, moonGain))
  u.row('photoUV', scaleX, scaleY, dx, dy)
  // 1 scanned leaves, -1 bamboo, 2 both.
  u.row(
    'sampling',
    1 / stride,
    camera.film?.plan.samples ?? 1,
    bambooEdges ? (leafEdges ? 2 : -1) : +leafEdges,
    batch ? 1 : formsOnly ? -2 : compactReflection ? -1 : 0,
  )
  u.row('stability', s.sprayFilter, s.foliageFilter, s.glintFilter, s.contactFilter)
}

interface Transport {
  previous: WaterSample | undefined
  survey: number
  litMist: boolean
  fog: boolean
  focused: boolean
  rayScale: number
  surface: boolean
  columns: number
  mirrorHeight: number
  light: number
  packetReady: boolean
  returnReady: boolean
  delayed: boolean
  diveSamples: number
}

export function writeTransport(u: FrameWriter, scene: FrameScene, options: Transport) {
  const { s, sim, camera } = scene
  const {
    previous,
    survey,
    litMist,
    fog,
    focused,
    rayScale,
    surface,
    columns,
    mirrorHeight,
    light,
    packetReady,
    returnReady,
    diveSamples,
  } = options
  u.block('previousWater', previous?.matrix ?? camera.vp.elements)
  u.row('paths', previous?.frame ?? 0, previous?.pitch ?? 1, survey, camera.film?.plan.bounces ?? 1)
  u.row('transport', +litMist, +!fog, +focused, rayScale)
  u.row('cinemaSurface', surface ? s.rockScan / 100 : 0, columns, mirrorHeight, light)
  u.block('videoPass', videoUniforms(s, packetReady, returnReady, sim, camera.pictureTime, options.delayed))
  u.block('subBeam', underwaterUniforms(s, diveSamples))
  u.block('subTravel', scene.timing.layers.submerged)
}
