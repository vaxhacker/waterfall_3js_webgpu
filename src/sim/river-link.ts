import { riverFlow } from './discharge'
import { bindWorks, type Headworks } from './headworks'
import { worksRunning } from './headworks-design'
import { riverSupply } from './inflow'
import { controls, copySettings, type Settings } from './settings'

const within = (key: 'flow' | 'riverVelocity', value: number) =>
  Math.min(controls[key][2], Math.max(controls[key][1], value))

/** Unlinking hands the river's present motion to its own settings, so neither
 * the falls nor the channel jumps. Reads the authored scene, never a sampled
 * LFO value. Anything set in the same edit wins. Only a person's edit comes
 * through here. Loading a saved unlinked scene leaves its values alone. */
export function unlinkRiver(s: Settings, patch: Partial<Settings>, works?: Headworks): Partial<Settings> {
  if (patch.riverLinked !== false || !s.riverLinked || !s.riverEnabled) return patch
  // The working gate knows its actual release. With automation running that
  // release could carry a passing LFO value, so use the authored gate then.
  const steady = works && worksRunning(s) && !Object.keys(s.routes).length ? bindWorks(copySettings(s), works) : s
  return {
    // The gate stays downstream and meters this same supply.
    flow: within('flow', riverSupply(s)),
    // Ice slows both kinds of river alike, so leave the thaw out of the
    // stored speed. An independent river cannot run backwards. It stands still.
    riverVelocity: within('riverVelocity', riverFlow(steady) / (s.riverWidth * s.riverDepth) * s.fallDirection),
    riverTurbulence: s.turbulence,
    riverChop: s.chop,
    riverFoam: s.foam,
    ...patch,
  }
}
