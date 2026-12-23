import { pitchName } from '../sim/note'
import { lowString } from '../sim/pan-ford-score'
import { lowestHz } from '../sim/pan-ford-takes'
import { controls, type Parameter, type Settings } from '../sim/settings'

/** A value as an instrument prints it: in the setting's own precision, with
 * its unit. A root reads as a note. */
export function reading(key: Parameter, s: Settings) {
  if (key === 'audioPanFordRoot') return pitchName(lowestHz * 2 ** (lowString(s.audioRoot, s.audioPanFordRoot) / 12))
  const [, , , step, unit] = controls[key], digits = String(step).split('.')[1]?.length ?? 0
  const text = s[key].toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
  const one = s[key] === 1 && /[a-z]{3,}s$/.test(unit) ? unit.slice(0, -1) : unit
  return text + (one && one !== '%' && one !== '×' ? ' ' : '') + one
}
