import { drumSignalFields } from '@waterfallsim/studio/scene/break-score'
import { grainSignalFields, grainSource } from '@waterfallsim/studio/scene/grain-score'
import { isMacro, macroKeys, type MacroKey, type MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { macros, routedMacros } from '@waterfallsim/studio/scene/macros'
import type { Lane } from '@waterfallsim/studio/scene/px24'
import { slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { mixTimed } from '@waterfallsim/studio/scene/signal-mix'
import { scoreSource } from '@waterfallsim/studio/scene/scene-signals'
import { modulationClocks as internal } from '@waterfallsim/studio/scene/setting-options'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

// A mapping back into its score reads the written pattern. Ordinary
// followers hear the played accents and grain windows.
const scoreInputs = new Set<Parameter>([...grainSignalFields, ...drumSignalFields])

// The scores share the audio clock. Neither can supply a new tempo to
// itself in the same sample. A one-way connection between their other
// controls can follow the played score, including an upstream arm.
const grain = 1, drums = 2
const grainControls = new Set<Parameter>(grainSignalFields)
const family = (key: Parameter) => key === 'audioTempo' ? grain | drums
  : grainControls.has(key) ? grain : scoreInputs.has(key) ? drums : 0
export function listensTo(base: Settings, key: Parameter) {
  const lane = base.chainLanes[key]
  if (!lane || !((base.routes[key] ?? 0) & 16) || base.routeAmounts[key]?.[16] === 0 || !scoreSource(lane)) return 0
  return grainSource(lane) ? grain : drums
}
const crossing = (from: number, into: number) => into && !(from & into) ? from : 0

interface MasterRoute {
  key: MacroKey
  targets: MacroTarget[]
}

function masters() {
  return { keys: [] as MacroKey[], routes: [] as MasterRoute[] }
}

export type MasterGroup = ReturnType<typeof masters>

// Ordinary LFO-only scenes share these empty groups. Only a plan with
// routed macros or connected arms gets writable groups of its own.
const noMasters = masters()
const noLinks = new Set<Parameter>()

interface Arms {
  inputLane: Lane | undefined
  writtenInput: boolean
  writtenDriver: boolean
  input: Parameter[]
  score: Parameter[]
  figure: MacroTarget[]
  controls: MacroTarget[]
}

// A cycle in either score reads the written controls as before. With
// exactly one upstream score, defer its followers until that score has
// settled. Keep the order master → arm → direct route on a shared target.
function sequenceScores(base: Settings, upstream: number, early: MasterGroup,
  score: Parameter[], arms: Arms | undefined, clocks: MasterGroup) {
  const afterArms = !!arms?.figure.some(t => family(t.key) & upstream)
  const late = masters()
  const pending = new Set<Parameter>()
  for (const route of early.routes) {
    const { key, targets } = route
    if (listensTo(base, key) !== upstream || clocks.keys.includes(key) ||
      targets.some(t => family(t.key) & upstream || (afterArms && t.key === base.octopus.source))) continue
    late.keys.push(key)
    late.routes.push(route)
    for (const t of targets) pending.add(t.key)
  }
  if (late.keys.length) {
    early.keys = early.keys.filter(key => !late.keys.includes(key))
    early.routes = early.routes.filter(route => !late.keys.includes(route.key))
  }
  const written: Parameter[] = [], played: Parameter[] = [], armReads: Parameter[] = []
  const take = (keys: Parameter[], reads: Parameter[], deferChildren = true) => {
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i]
      if (key === undefined) continue
      if (crossing(listensTo(base, key), family(key)) === upstream) reads.push(key)
      else if (deferChildren && pending.has(key)) written.push(key)
      else continue
      keys.splice(i, 1)
    }
  }
  take(score, played)
  let figure: MacroTarget[] = []
  if (arms) {
    // Only an arm downstream of a deferred fader needs to wait for it.
    if (afterArms && pending.size) {
      figure = arms.figure.filter(t => pending.has(t.key))
      arms.figure = arms.figure.filter(t => !pending.has(t.key))
    }
    take(arms.score, afterArms ? played : armReads, afterArms)
  }
  return { afterArms, late, written, played, figure, armReads }
}

/** Resolve one scene's control dependencies once for a sample or a
 * control-grid advance. The plan holds assignments and keys only.
 * A visit, a pulse or a hand never becomes a cached reading. */
export function routesFor(base: Settings, keys: readonly Parameter[]) {
  const { source, targets } = base.octopus
  const routed = keys.some(isMacro) ? routedMacros(base) : undefined
  const linked = routed || targets.length ? new Set<Parameter>() : noLinks
  const feedback: Parameter[] = [], score: Parameter[] = [], direct: Parameter[] = []
  // A lip cut into rock ignores modulation. Leave its arms out of the
  // graph too, so their own routes and score followers run independently.
  const arms: Arms | undefined = targets.length && !slideHolds(source, base) ? {
    inputLane: base.px24?.on ? base.px24.lanes.find(lane => !lane.muted && lane.key === source) : undefined,
    input: [], score: [], figure: [], controls: [], writtenInput: false, writtenDriver: false,
  } : undefined
  if (arms) for (const target of targets) {
    linked.add(target.key)
    if (scoreInputs.has(target.key)) arms.figure.push(target)
    else arms.controls.push(target)
  }
  const clocks = routed ? masters() : noMasters, early = routed ? masters() : noMasters
  const driver = routed && arms ? masters() : noMasters, followers = routed ? masters() : noMasters
  let timed = mixTimed(base.octopus.mix) || !!(base.px24?.on && base.px24.sync), timedClock = false, upstream = 0, feedsInput = 0
  for (const key of keys) {
    const lane = listensTo(base, key)
    const follows = !!lane
    if (lane && arms && key === source) feedsInput |= lane
    timed ||= follows
    if (routed && isMacro(key)) {
      // A saved route can outlive an optional fader on another A/B deck.
      const fields = routed[macroKeys.indexOf(key)]?.targets ?? []
      for (const field of fields) linked.add(field.key)
      const clock = fields.filter(t => internal.has(t.key))
      if (clock.length) {
        timedClock ||= follows
        clocks.keys.push(key)
        clocks.routes.push({ key, targets: clock })
      }
      if (lane && !clock.length) for (const target of fields) {
        upstream |= crossing(lane, family(target.key))
        if (arms && target.key === source) feedsInput |= lane
      }
      const group = !follows || clock.length || fields.some(t => scoreInputs.has(t.key)) ? early
        : arms && fields.some(t => t.key === source) ? driver : followers
      group.keys.push(key)
      group.routes.push({ key, targets: fields.filter(t => !internal.has(t.key)) })
    } else if (internal.has(key)) {
      timedClock ||= follows
      feedback.push(key)
    } else if (scoreInputs.has(key)) {
      if (lane) upstream |= crossing(lane, family(key))
      const group = arms?.figure.some(t => t.key === key) ? arms.score : score
      group.push(key)
    } else if (arms && key === source) arms.input.push(key)
    else direct.push(key)
  }
  // An idle or LFO-driven score dial cannot close a loop just by
  // belonging to the other score. A score must feed the dial itself.
  if (upstream && arms && feedsInput) {
    // Only the return path must read the written score. The input
    // and the one macro driving it can listen to different lanes.
    const back = arms.figure.reduce((mask, t) => mask | family(t.key), 0) & upstream
    const reverse = (back & grain ? drums : 0) | (back & drums ? grain : 0)
    const returns = (key: Parameter) => !!(listensTo(base, key) & reverse)
    arms.writtenInput = arms.input.some(returns)
    arms.writtenDriver = driver.keys.some(returns)
    upstream |= (feedsInput | family(source)) & reverse
  }
  const cross = upstream && upstream !== (grain | drums) ? sequenceScores(base, upstream, early, score, arms, clocks) : undefined
  return { timed, timedClock, feedback, clocks, early, driver, followers, score, direct, linked: linked as ReadonlySet<Parameter>, arms, cross }
}

export function feedsBack(base: Settings, key: string) {
  if (internal.has(key)) return true
  return isMacro(key) && !!macros(base)[macroKeys.indexOf(key)]?.targets.some((t) => internal.has(t.key))
}

export type RoutePlan = ReturnType<typeof routesFor>
