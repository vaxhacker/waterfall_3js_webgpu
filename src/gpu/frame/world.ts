import { airjetUniforms } from '@waterfallsim/studio/scene/airjet'
import { galleryData } from '@waterfallsim/studio/scene/ballast'
import { streaksKept } from '@waterfallsim/studio/scene/calm-streaks'
import { checkerUniforms } from '@waterfallsim/studio/scene/checker'
import { drawingUniforms } from '@waterfallsim/studio/scene/drawing'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import { effluentUniforms } from '@waterfallsim/studio/scene/effluent'
import { evergreenUniforms } from '@waterfallsim/studio/scene/evergreen'
import { fireUniforms } from '@waterfallsim/studio/scene/fire'
import { foundryUniforms } from '@waterfallsim/studio/scene/foundry'
import { growthUniforms } from '@waterfallsim/studio/scene/growth'
import { idleUniforms } from '@waterfallsim/studio/scene/idle'
import { illuminationUniforms } from '@waterfallsim/studio/scene/illumination'
import { industrialUniforms } from '@waterfallsim/studio/scene/industrial'
import { liminalUniforms } from '@waterfallsim/studio/scene/liminal'
import { machinesUniforms } from '@waterfallsim/studio/scene/machines'
import { maskUniforms } from '@waterfallsim/studio/scene/mask'
import { nappeUniforms } from '@waterfallsim/studio/scene/nappe'
import { orbitUniforms } from '@waterfallsim/studio/scene/orbits'
import { planetariumUniforms } from '@waterfallsim/studio/scene/planetarium'
import { printmakingUniforms } from '@waterfallsim/studio/scene/printmaking'
import { stationUniforms } from '@waterfallsim/studio/scene/station'
import { sunsUniforms } from '@waterfallsim/studio/scene/suns'
import { syrupUniforms } from '@waterfallsim/studio/scene/syrup'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { webWorldUniforms } from '@waterfallsim/studio/scene/vr-world'
import { waterLightUniforms } from '@waterfallsim/studio/scene/water-light'
import { waterfrontUniforms } from '@waterfallsim/studio/scene/waterfront'
import { sheetUniforms } from '@waterfallsim/studio/scene/whitewater'
import { fangUniforms } from '@waterfallsim/studio/graphics/mask-bones'
import type { CoatPlant } from '@waterfallsim/studio/graphics/moss-coat'
import type { FrameScene } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface World {
  coated: readonly CoatPlant[]
  cover: number | undefined
  shoots: Float32Array
  forgeData: ArrayLike<number>
  terrain: Terrain
  miniature: boolean
  rays: number
  checker: Body | undefined
  travel: Float64Array
  cityService: readonly number[]
}

export function writeWorld(u: FrameWriter, scene: FrameScene, options: World) {
  const { s, sim, camera, clock, orbit, dt } = scene
  const { coated, cover, shoots, forgeData, terrain, miniature, rays, checker, travel, cityService } = options
  u.block(
    'season',
    growthUniforms(s, sim.time, { moss: coated.includes('moss'), lichen: coated.includes('lichen') }, cover),
  )
  u.block('shoots', shoots)
  u.block('beams', illuminationUniforms(s))
  u.block('fireBed', fireUniforms(s))
  u.block('wheelHub', waterfrontUniforms(s))
  u.block('forgeGear', forgeData)
  u.block('stationLight', stationUniforms(s, sim.roofAge + dt, sim.roofShift))
  u.block('cityPlan', foundryUniforms(s, sim.drumFires.heat))
  u.block('steamJets', sim.drumFires.uniforms())
  u.block('sludge', effluentUniforms(clock.effluent.tick(camera.pictureTime, s)))
  u.block('hall', liminalUniforms(s))
  u.block('tubeBody', galleryData(s, clock, camera.reducedMotion))
  u.block('machinePlan', machinesUniforms(s))
  u.block('stars', sunsUniforms(s, orbit))
  u.block('mono', printmakingUniforms(s))
  u.block('carving', maskUniforms(s))
  u.block('fangTips', fangUniforms(s, terrain))
  u.block('cel', drawingUniforms(s))
  u.block('syrup', syrupUniforms(s))
  u.block(
    'brinkLight',
    sheetUniforms(s, miniature || !rays, clock.keepStreaks(streaksKept(camera.camera, s), sim.paused)),
  )
  u.block('fir', evergreenUniforms(s))
  u.block('fanSource', airjetUniforms(s, sim.time))
  u.block('orbitMap', orbitUniforms(s))
  u.block(
    'checkBall',
    checkerUniforms(s, checker, dt, checker ? sim.poolLevel(s, checker.p.x, checker.p.z) : 0),
  )
  u.block('millStock', industrialUniforms(s))
  u.block('webShrine', webWorldUniforms(s, clock.sailTurns))
  u.block('stormTravel', travel)
  u.block('hyper', idleUniforms(s))
  u.block('worldLight', planetariumUniforms(s))
  u.block('jetSection', nappeUniforms(s))
  u.block('skyPort', cityService)
  u.block('scatterBody', waterLightUniforms(s, orbit?.star))
}
