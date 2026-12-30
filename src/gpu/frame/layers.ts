import { metalUniforms } from '@waterfallsim/studio/scene/calm-metal'
import { pulsePlaces } from '@waterfallsim/studio/scene/cascade'
import { macroAmount } from '@waterfallsim/studio/scene/close-focus'
import { dividerUniforms } from '@waterfallsim/studio/scene/designer'
import { inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { inkUniforms } from '@waterfallsim/studio/scene/paint-cycle'
import { printUniforms } from '@waterfallsim/studio/scene/print-curve'
import type { RockImpact } from '@waterfallsim/studio/scene/rock-impact'
import { patternUniforms } from '@waterfallsim/studio/scene/wet-patterns'
import { type Reveal, revealUniforms } from '@waterfallsim/studio/scene/zone-effects'
import {
  type GradeKey,
  type GradePreview,
  type GradeSettings,
  gradeKeys,
  gradeUniforms,
} from '@waterfallsim/studio/scene/zones'
import { dyeUniforms } from '@waterfallsim/studio/graphics/dye-atlas'
import type { FrameScene } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface Layers {
  sphereCasts: Float32Array
  patternSide: number
  inspecting: GradePreview | undefined
  reveal: Reveal | undefined
  sends: Float32Array
  hasDye: boolean
  impact: RockImpact
}

interface Grade {
  inputs: GradeSettings[GradeKey][]
  block: number[]
  watch: GradeKey
  last: GradeSettings[GradeKey]
}

// Keep one grade per camera writer. Live frames can inherit settings or
// change in place, so compare their values and never retain a whole scene.
const grades = new WeakMap<FrameWriter, Grade>()

function frameGrade(u: FrameWriter, s: GradeSettings, preview?: GradePreview) {
  if (preview) return gradeUniforms(s, preview)
  const grade = grades.get(u)
  if (!grade) {
    const block = gradeUniforms(s)
    grades.set(u, { inputs: gradeKeys.map(key => s[key]), block, watch: 'gradeMix', last: s.gradeMix })
    return block
  }
  // During a drag or modulation, skip the scan while the most recently
  // changed control is moving. Recheck all inputs before reusing a block.
  if (!Object.is(grade.last, s[grade.watch])) {
    grade.last = s[grade.watch]
    return gradeUniforms(s)
  }
  let changed = false
  let i = 0
  for (const key of gradeKeys) {
    const value = s[key]
    if (!Object.is(grade.inputs[i], value)) {
      grade.inputs[i] = value
      grade.watch = key
      grade.last = value
      changed = true
    }
    i++
  }
  if (changed) grade.block = gradeUniforms(s)
  return grade.block
}

export function writeLayers(u: FrameWriter, scene: FrameScene, options: Layers) {
  const { s, sim, camera, clock } = scene
  const { transit, fallPace, metal, layers } = scene.timing
  const { shifts, places, pool } = layers
  const { sphereCasts, patternSide, inspecting, reveal, sends, hasDye, impact } = options
  // The picture clock completes the last two components of metalBlocks.
  u.block('metalClock', metalUniforms(transit[1], fallPace[0], metal), inBlocks(camera.pictureTime))
  u.block('layerShifts', shifts)
  u.block('patterns', places)
  u.block('poolPlaces', pool)
  u.block('swellTurns', sim.swell.turns(s, camera.pictureTime))
  u.block('moteShifts', sim.motes.uniforms(s, camera.pictureTime))
  u.block('paceShifts', Object.values(sim.paces.apart(s, camera.pictureTime)))
  u.block('pulsePlaces', pulsePlaces(s, transit[0]))
  u.row('closeFocus', macroAmount(s), s.macroStack / 2000, s.macroVignette, 0)
  u.block('sphereCast', sphereCasts)
  u.row('syrupCells', s.syrupBubble * 0.001, s.syrupScatter, s.syrupPearls, s.syrupLens)
  u.block('wetPattern', patternUniforms(s, patternSide))
  u.block('gradeMaster', frameGrade(u, s, inspecting))
  u.block('printCurve', printUniforms(s, inspecting || s.gradeBypass ? 0 : s.gradeMix / 100))
  u.block('inkScreen', inkUniforms(s, clock.inkTurns))
  u.block('reveal', revealUniforms(s, reveal))
  u.block('coverage', sends)
  u.block('dye', dyeUniforms(s, sim.dye, hasDye))
  u.block('fallNotches', dividerUniforms(s))
  u.block('rockLand', impact.land)
  u.block('rockTrace', impact.trace)
}
