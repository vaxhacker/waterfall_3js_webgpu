import { iceBlocked, iceCone } from '../sim/ice-cone'
import { designerUniforms } from '../sim/designer'
import { slideIdles, slideLeads } from '../sim/rock-slide'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { designerIdle, designerKeys, type DesignerDial } from './designer-programs'
import type { Field } from './fields'
import { foamAppKeys, foamIdle } from './foam-settings'
import { frondzIdle, frondzKeys } from './frondz-settings'
import { hushIdle } from './hush-settings'
import { instrumentEntry } from './instrument-catalog'
import { oldGrowthIdle } from './old-growth-settings'
import { opiumIdle } from './opium-settings'
import { echoIdle } from './pan-ford-console'
import { peltIdle } from './pelt-settings'
import { settingEntry } from './setting-entry'
import { tinselIdle } from './tinsel-settings'

type Reason = (key: Field, s: Settings) => string | undefined
/** For a window that only asks about its own settings. */
const of = <K extends Field>(keys: readonly K[], reason: (key: K, s: Settings) => string | undefined): Reason => {
  const own: ReadonlySet<string> = new Set(keys), owns = (key: Field): key is K => own.has(key)
  return (key, s) => owns(key) ? reason(key, s) : undefined
}
/** A setting that is its own way in is not quite idle, and the hint says it all. */
const entry = (find: typeof settingEntry): Reason => (key, s) => {
  const { focus, hint } = find(key, s)
  return hint && (focus === key ? hint : none(hint))
}
const none = (why: string | undefined) => why && `No effect yet. ${why}`
const ice = Object.keys(iceCone.defaults) as (keyof typeof iceCone.defaults)[]
const falls = designerKeys.filter((key): key is DesignerDial => key !== 'waterfallShape' && key !== 'lipPlan')

/** These say enough only beside the dial. */
const farFromDial: Readonly<Record<string, string>> = {
  'Depth 0%': 'Pulse 0%', Even: 'Even edges', 'Free fall': 'The water falls free of the rock', '1 step': 'There is only one step', '1 ribbon': 'There is only one ribbon',
}

/** What each window says beside a control that rests. The words stay there. */
const reasons: readonly Reason[] = [
  (key, s) => slideIdles(key, s) ? slideLeads : undefined,
  entry(settingEntry),
  entry(instrumentEntry),
  ...[
    of(foamAppKeys, (key, s) => foamIdle(s, key)),
    of(falls, (key, s) => {
      const [, , , , bands, gap] = designerUniforms(s)
      const why = designerIdle(key, s, bands, gap)
      return farFromDial[why] ?? why
    }),
    of(ice, (_, s) => iceBlocked(s)),
    of(frondzKeys, frondzIdle),
    echoIdle, hushIdle, oldGrowthIdle, opiumIdle, peltIdle, tinselIdle,
  ].map((reason): Reason => (key, s) => none(reason(key, s))),
]
const first = (key: Field, s: Settings) => {
  for (const reason of reasons) {
    const why = reason(key, s)
    if (why) return why
  }
}

/** Why changing settings does nothing in this scene, for places without their
 * controls. What an LFO or the sound moves can come up from zero, so it counts
 * as raised. */
export function idleIn(s: Settings): (key: Field) => string | undefined {
  const down = (Object.keys(s.routes) as Parameter[]).filter((key) => s.routes[key] && !s[key])
  const raised = down.length ? { ...s, ...Object.fromEntries(down.map((key) => [key, controls[key][2]])) } : s
  return (key) => {
    const why = first(key, s)
    return why && (raised === s || first(key, raised)) ? why : undefined
  }
}
