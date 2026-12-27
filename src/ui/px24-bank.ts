import { initialPattern } from '../sim/px24'
import { matchesProgram, px24Presets } from '../sim/px24-presets'
import type { PresetPainter, StripPreset } from './preset-strip'

const starter = initialPattern()
export const bank = px24Presets.map<StripPreset>(program => ({
  name: program.name,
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
