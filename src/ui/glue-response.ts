import { glueCell } from '@waterfallsim/studio/scene/glue-cell'
import { glue, type GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import { glueAttack, glueModels, glueRelease, glueVoice } from '@waterfallsim/studio/scene/glue-models'

/**
 * A repeatable, silent test for the rack. Hit the detector with a 160 ms
 * pulse 12 dB above threshold, then give it 440 ms to release. Use the
 * actual gain computer so a change to its knee or memory shows up here.
 * The time axis runs left to right, attenuation runs down from zero.
 *
 * The synthetic pulse is relative to Threshold, with no low cut or audio
 * waveform. Color and makeup cannot move this trace. A fixed 12 dB scale
 * makes two models comparable even if one barely moves the needle.
 */
export function glueResponse(patch: Pick<GlueDesign, 'audioGlueModel'> & Partial<GlueDesign>) {
  // The menu and the live panel share one reference level. Only the knobs
  // under comparison need to be supplied by either caller.
  const s = { ...glue.defaults, ...patch }
  const rate = 12000
  const cell = glueCell(rate, glueAttack, glueRelease)
  cell.reset(glueVoice(s.audioGlueModel, s.audioGlueMachine), 0)
  cell.configure(s)
  const pulse = 10 ** ((s.audioGlueThreshold + 12) / 20)
  // Each horizontal unit spans 10 ms. Sample the leading edge more often
  // so a 300 µs FET attack doesn't masquerade as a ten millisecond ramp.
  let path = 'M5 6H8'
  let peak = 0
  for (let i = 1; i <= 7200; i++) {
    cell.detect(i <= 1920 ? pulse : 0, true, s.audioGlueRange)
    peak = Math.max(peak, cell.reduction)
    if (i % 60 === 0 || (i <= 60 && i % 3 === 0))
      path += 'L' + (8 + i / 120) + ' ' + (6 + 2 * cell.reduction).toFixed(2)
  }
  return { path, peak }
}

// All menu entries hear the same pulse. Bypass the normal 4 dB limit in
// the thumbnails so the viewer can compare their full natural responses.
// The diagram cache lives in the picker and never retains a scene or node.
export function glueDiagrams() {
  return glueModels.map((_, audioGlueModel) => [
    glueResponse({ audioGlueModel, audioGlueRange: 12, audioGlueRatio: 4 }).path,
    'M5 32H8V6H24V32H68',
  ] as const)
}
