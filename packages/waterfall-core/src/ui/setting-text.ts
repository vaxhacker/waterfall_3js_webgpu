import { pitchName } from '@waterfallsim/studio/scene/note'
import { fordPitch } from '@waterfallsim/studio/scene/pan-ford-score'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

/** A value as an instrument prints it: in the setting's own precision, with
 * its unit. A root reads as a note. */
export function reading(key: Parameter, s: Settings) {
  if (key === 'audioPanFordRoot') return pitchName(fordPitch(s))
  const [, , , step, unit] = controls[key], digits = String(step).split('.')[1]?.length ?? 0
  const text = s[key].toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
  const one = s[key] === 1 && /[a-z]{3,}s$/.test(unit) ? unit.slice(0, -1) : unit
  return text + (one && one !== '%' && one !== '×' ? ' ' : '') + one
}
