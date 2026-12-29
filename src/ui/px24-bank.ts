import { initialPattern } from '@waterfallsim/studio/scene/px24'
import { loadProgram, matchesProgram, px24Presets } from '@waterfallsim/studio/scene/px24-presets'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { PresetPainter } from '@waterfallsim/studio/ui/preset-strip'
import type { Recipe } from '@waterfallsim/studio/ui/recipes'

const starter = initialPattern()
// A personal pattern, like a factory program, leaves transport and mutes alone.
export function recallPattern(settings: Settings, patch: Partial<Settings>) {
  if (!settings.px24 && !patch.px24) return { px24: null }
  return { px24: loadProgram(settings.px24 ?? starter, patch.px24 ?? starter) }
}

export const bank = px24Presets.map<Recipe>(program => ({
  name: program.name, description: program.description,
  resolve: s => ({ px24: loadProgram(s.px24 ?? starter, program) }),
  patch: { px24: { ...starter, division: program.division, swing: program.swing, lanes: program.lanes } },
  matches: s => matchesProgram(s.px24 ?? starter, program),
}))

/** Two miniature step profiles, with unused steps left dark. */
export const printPattern: PresetPainter = (canvas, patch) => {
  const ctx = canvas.getContext('2d')
  if (!ctx || !patch.px24) return
  const { width, height } = canvas
  ctx.fillStyle = '#242326'
  ctx.fillRect(0, 0, width, height)
  const band = (height - 8) / patch.px24.lanes.length
  for (const [i, lane] of patch.px24.lanes.entries()) {
    ctx.fillStyle = lane.key.startsWith('audio') ? '#ffc369' : '#8be5db'
    const pitch = (width - 12) / lane.values.length
    for (let j = 0; j < lane.length; j++) {
      const h = 3 + (band - 6) * lane.values[j]! / 100
      ctx.fillRect(6 + j * pitch, 3 + (i + 1) * band - h, pitch - 1, h)
    }
  }
}
