import { airjetUniforms } from '../../sim/airjet'
import { galleryData } from '../../sim/ballast'
import { streaksKept } from '../../sim/calm-streaks'
import { checkerUniforms } from '../../sim/checker'
import { drawingUniforms } from '../../sim/drawing'
import type { Body } from '../../sim/dynamics'
import { effluentUniforms } from '../../sim/effluent'
import { evergreenUniforms } from '../../sim/evergreen'
import { fireUniforms } from '../../sim/fire'
import { foundryUniforms } from '../../sim/foundry'
import { growthUniforms } from '../../sim/growth'
import { idleUniforms } from '../../sim/idle'
import { illuminationUniforms } from '../../sim/illumination'
import { industrialUniforms } from '../../sim/industrial'
import { liminalUniforms } from '../../sim/liminal'
import { machinesUniforms } from '../../sim/machines'
import { maskUniforms } from '../../sim/mask'
import { nappeUniforms } from '../../sim/nappe'
import { orbitUniforms } from '../../sim/orbits'
import { planetariumUniforms } from '../../sim/planetarium'
import { printmakingUniforms } from '../../sim/printmaking'
import { stationUniforms } from '../../sim/station'
import { sunsUniforms } from '../../sim/suns'
import { syrupUniforms } from '../../sim/syrup'
import type { Terrain } from '../../sim/terrain'
import { webWorldUniforms } from '../../sim/vr-world'
import { waterLightUniforms } from '../../sim/water-light'
import { waterfrontUniforms } from '../../sim/waterfront'
import { sheetUniforms } from '../../sim/whitewater'
import { fangUniforms } from '../mask-bones'
import type { CoatPlant } from '../moss-coat'
import type { FrameScene } from './scene'
import type { FrameWriter } from './writer'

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
  const { s, sim, camera, clock, orbit, dt, exposureStep } = scene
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
  u.block('stationLight', stationUniforms(s, sim.roofAge + exposureStep, sim.roofShift))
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
