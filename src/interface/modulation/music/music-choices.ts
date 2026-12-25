import { MusicAudition, musicResponses } from '../../../simulation/modulation/music/music-motion'
import { musicLooks, type MusicLook } from '../../../simulation/modulation/music/music-looks'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { addChainRoutes, chainPresets, sceneSuggestions, splitFalls, suggestedRoutes, waterfallMotion, waterfallSound, type Suggestions } from '../../../simulation/modulation/sidechain/sidechain-presets'
import { signalCheck } from '../../../simulation/modulation/music/visualizer'
import { routeKeys } from '../sidechain/input-routing'

export const scopes = ['Detector only', 'Targets only', 'Detector and targets', 'Include picture'] as const
export type Scope = (typeof scopes)[number]
export type Response = Suggestions & {
  name: string; group: string; scope: Scope; description: string; detector?: MusicLook; music?: boolean
}
export const detectors: Response[] = chainPresets.map(r => ({
  ...r, name: r === signalCheck ? 'Quiet sound response' : r.name,
  group: 'Detector presets', scope: r === signalCheck ? 'Detector and targets' : 'Detector only', detector: r,
}))
export const responses: Response[] = [
  ...detectors,
  ...[...musicResponses, ...musicLooks].map((r: MusicLook): Response => ({
    ...r, group: r.picture ? 'Music and picture' : 'Music', detector: r, music: true,
    scope: r.picture ? 'Include picture' : 'Detector and targets',
  })),
  ...[
    { ...waterfallMotion, title: 'Waterfall motion' },
    { ...waterfallSound, title: 'Waterfall sound' },
    { ...splitFalls, title: 'Split the falls' },
    ...sceneSuggestions,
  ].map((r): Response => ({
    ...r, name: r.title, group: 'Water and scene', scope: 'Targets only',
    description: r.title.startsWith('Waterfall') || r.title === 'Split the falls'
      ? 'Use Water as the source for the waterfall pickup. Audio uses the same slots as music bands.'
      : 'Independent scene signals. Enable playback in Mixer to hear the sound. A Synth trigger can play a new note.',
  })),
]
export const groups = [...new Set(responses.map(r => r.group))]

export class ResponseState {
  audition = new MusicAudition()
  selected: Response | undefined
  scope: Scope = 'Detector only'
  choose(name: string) {
    this.selected = responses.find(r => r.name === name)
    this.scope = this.selected?.scope ?? 'Detector only'
  }
}

/** Preset selection is only a proposal. Recalculate against the current
 * authored settings on Apply, preserving hand edits made in other windows. */
export function resolve(s: Settings, response: Response, state: ResponseState) {
  const scope = state.scope
  const audition = state.audition.fork()
  const detector = response.detector
  const patch: Partial<Settings> = {}
  const music = response.music && detector && scope !== 'Detector only'
  if (music && detector) {
    // Headroom depends on the depth that will actually be in force.
    // A targets-only edit cannot release the preceding look's picture.
    const { picture, ...rest } = detector
    const program = scope === 'Include picture' ? detector : scope === 'Targets only'
      ? { ...rest, patch: { ...rest.patch, chainDepth: s.chainDepth } } : rest
    const { routes, routeAmounts, routeRanges, chainLanes, ...values } = audition.apply(s, program)
    Object.assign(patch, { routes, routeAmounts, routeRanges, chainLanes })
    if (scope === 'Include picture') Object.assign(patch, values)
    else if (scope !== 'Targets only') Object.assign(patch, program.patch)
  } else {
    if (detector && scope !== 'Targets only') Object.assign(patch, detector.patch)
    if (scope !== 'Detector only') {
      const routeRanges = { ...s.routeRanges }
      for (const { key } of suggestedRoutes(s, response)) {
        if (!routeRanges[key]?.[16]) continue
        const ranges = { ...routeRanges[key] }
        delete ranges[16]
        if (Object.keys(ranges).length) routeRanges[key] = ranges
        else delete routeRanges[key]
      }
      Object.assign(patch, addChainRoutes(s, response), { routeRanges })
    }
  }
  const changed = (Object.keys(patch) as Parameter[]).filter(key => Object.hasOwn(controls, key) && patch[key] !== s[key])
  const all = { ...s, ...patch }
  const routes = routeKeys(all).filter(key => !((s.routes[key] ?? 0) & 16) ||
    s.routeAmounts[key]?.[16] !== all.routeAmounts[key]?.[16] || s.chainLanes[key] !== all.chainLanes[key])
  const removed = routeKeys(s).filter(key => !((all.routes[key] ?? 0) & 16))
  const kept = (Object.keys(response.suggestions) as Parameter[]).filter(key => !routes.includes(key) && ((s.routes[key] ?? 0) & 16))
  return { patch, all, changed, routes, removed, kept, audition, music }
}
