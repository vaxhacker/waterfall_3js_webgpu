import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { bindWorks, type Headworks } from '@waterfallsim/studio/scene/headworks'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { flowFor, riverSupply } from '@waterfallsim/studio/scene/inflow'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { hasMacroRoute } from '@waterfallsim/studio/scene/macros'
import { copySettings } from '@waterfallsim/studio/scene/frames'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

const within = (key: 'flow' | 'riverVelocity', value: number) =>
  Math.min(controls[key][2], Math.max(controls[key][1], value))

/** Whether automation on this setting could show in what the gate lets through. */
function steers(s: Settings, key: Parameter) {
  if (isMacro(key) || key.startsWith('works')) return true
  const [, min, max] = controls[key]
  return [min, max].some(value => {
    const other = { ...s, [key]: value }
    return riverSupply(other) !== riverSupply(s) || riverFlow(other) !== riverFlow(s)
  })
}

/** What switching the link moves besides the switch. */
export const linkMoves = ['flow', 'riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'] as const satisfies readonly Parameter[]

/** Unlinking hands the river's present motion to its own settings, so neither
 * the falls nor the channel jumps. Linking keeps the falls as well. A linked
 * river multiplies the flow setting, so that is divided out first. Reads the
 * authored scene, never a sampled LFO value. Anything set in the same edit
 * wins. Only a person's edit comes through here. Loading a saved unlinked
 * scene leaves its values alone. */
export function unlinkRiver(s: Settings, patch: Partial<Settings>, works?: Headworks): Partial<Settings> {
  if (!s.riverEnabled || patch.riverLinked === undefined || patch.riverLinked === s.riverLinked) return patch
  if (patch.riverLinked) {
    const next = { ...s, ...patch }, flow = flowFor(next, s.flow)
    // Rounding puts the slider back exactly. Without any feed no flow will do.
    return next.riverEnabled && Number.isFinite(flow) ? { flow: within('flow', Number(flow.toPrecision(12))), ...patch } : patch
  }
  // The working gate knows its actual release. Automation of the water could
  // leave a passing LFO value in it, so use the authored gate then.
  const steady = works && worksRunning(s) &&
    !(Object.keys(s.routes) as Parameter[]).some(key => steers(s, key)) &&
    !hasMacroRoute(s, key => steers(s, key)) ? bindWorks(copySettings(s), works) : s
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
