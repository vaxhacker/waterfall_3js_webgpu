import { type MetalTrail, metalUniforms } from '../../sim/calm-metal'
import { pulsePlaces } from '../../sim/cascade'
import { macroAmount } from '../../sim/close-focus'
import { dividerUniforms } from '../../sim/designer'
import { inBlocks } from '../../sim/long-clock'
import { inkUniforms } from '../../sim/paint-cycle'
import { printUniforms } from '../../sim/print-curve'
import type { RockImpact } from '../../sim/rock-impact'
import { patternUniforms } from '../../sim/wet-patterns'
import { type Reveal, revealUniforms } from '../../sim/zone-effects'
import { type GradePreview, gradeUniforms } from '../../sim/zones'
import { dyeUniforms } from '../dye-atlas'
import type { FrameScene } from './scene'
import type { FrameWriter } from './writer'

interface Layers {
  transit: readonly number[]
  fallPace: readonly number[]
  metal: MetalTrail
  shifts: readonly number[]
  places: readonly number[]
  pool: readonly number[]
  sphereCasts: Float32Array
  patternSide: number
  inspecting: GradePreview | undefined
  reveal: Reveal | undefined
  sends: Float32Array
  hasDye: boolean
  impact: RockImpact
}

export function writeLayers(u: FrameWriter, scene: FrameScene, options: Layers) {
  const { s, sim, camera, clock } = scene
  const {
    transit,
    fallPace,
    metal,
    shifts,
    places,
    pool,
    sphereCasts,
    patternSide,
    inspecting,
    reveal,
    sends,
    hasDye,
    impact,
  } = options
  // The picture clock completes the last two components of metalBlocks.
  u.block('metalClock', metalUniforms(transit[1]!, fallPace[0]!, metal), inBlocks(camera.pictureTime))
  u.block('layerShifts', shifts)
  u.block('patterns', places)
  u.block('poolPlaces', pool)
  u.block('swellTurns', sim.swell.turns(s, camera.pictureTime))
  u.block('moteShifts', sim.motes.uniforms(s, camera.pictureTime))
  u.block('paceShifts', Object.values(sim.paces.apart(s, camera.pictureTime)))
  u.block('pulsePlaces', pulsePlaces(s, transit[0]!))
  u.row('closeFocus', macroAmount(s), s.macroStack / 2000, s.macroVignette, 0)
  u.block('sphereCast', sphereCasts)
  u.row('syrupCells', s.syrupBubble * 0.001, s.syrupScatter, s.syrupPearls, s.syrupLens)
  u.block('wetPattern', patternUniforms(s, patternSide))
  u.block('gradeMaster', gradeUniforms(s, inspecting))
  u.block('printCurve', printUniforms(s, inspecting || s.gradeBypass ? 0 : s.gradeMix / 100))
  u.block('inkScreen', inkUniforms(s, clock.inkTurns))
  u.block('reveal', revealUniforms(s, reveal))
  u.block('coverage', sends)
  u.block('dye', dyeUniforms(s, sim.dye, hasDye))
  u.block('fallNotches', dividerUniforms(s))
  u.block('rockLand', impact.land)
  u.block('rockTrace', impact.trace)
}
