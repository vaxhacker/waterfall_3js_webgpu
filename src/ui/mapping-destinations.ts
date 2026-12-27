import { assignable } from '../sim/destinations'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { isPictureLane, pictureTarget } from '../sim/scene-signals'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { readPins } from './catalog'
import { display, signalName, targetLabel } from './input-routing'
import { pathFor } from './paths'
import type { RouteChoice } from './route-picker'
import { inactiveSetting } from './setting-availability'
import { settingEntry } from './setting-entry'
import { findSettings, known } from './setting-finder'
import { settingTags } from './setting-tags'
import type { Request } from '../sim/input-source'

export function unavailable(s: Settings, key: Parameter, lane?: number) {
  if (!assignable(key)) return key === 'rackWire' || key === 'rackVoice' ? 'Preset' : 'Rebuilds terrain'
  if (slideHolds(key,s) || slideIdles(key,s)) return 'Held by rock'
  if (lane !== undefined && isPictureLane(lane) && !pictureTarget(key)) return 'No picture input'
  const missing = inactiveSetting(s,key)
  if (missing) return missing === 'insert' ? 'Effect absent' : 'Empty macro'
  return settingEntry(key,s).hint
}

const recent: Parameter[] = []
const numeric = (key: string): key is Parameter => Object.hasOwn(controls,key)

/** Only build a directory when the menu opens. Search shares Explorer's
 * ranking, aliases, scene-specific macro names and personal tags. */
export function destinations(s: Settings, lane: number, mode: Request | undefined, select: (key: Parameter) => boolean) {
  return destinationList(s, {
    blocked: key => unavailable(s, key, lane),
    source: key => (s.routes[key] ?? 0) & 16 ? signalName(s.chainLanes[key] ?? 0, mode) : undefined,
    select,
  })
}

export interface DestinationList {
  blocked: (key: Parameter) => string | undefined
  source: (key: Parameter) => string | undefined
  select: (key: Parameter) => boolean
  quick?: readonly Parameter[]
}

export function destinationList(s: Settings, { blocked, source, select, quick }: DestinationList) {
  const reasons = new Map<Parameter,string | undefined>()
  const reason = (key: Parameter) => {
    if (!reasons.has(key)) reasons.set(key,blocked(key))
    return reasons.get(key)
  }
  const entries = new Map<Parameter,RouteChoice>()
  const choice = (key: Parameter) => {
    let item = entries.get(key)
    if (!item) {
      const connection = source(key)
      item = {
        label:targetLabel(s,key), path:pathFor(key,s).replace(/^Apps › /,''), connected: !!connection,
        value:connection ?? display(key,s[key]),
        blocked:reason(key),
        choose:() => {
          if (select(key)) recent.splice(0,recent.length,...[...new Set([key,...recent])].slice(0,5))
        },
      }
      entries.set(key,item)
    }
    return item
  }
  function browse(keys: Parameter[], depth = 0): RouteChoice[] {
    const folders = new Map<string,Parameter[]>()
    const singles: RouteChoice[] = []
    for (const key of keys) {
      const segment = pathFor(key,s).split(' › ')[depth]
      if (!segment) singles.push(choice(key))
      else {
        if (!folders.has(segment)) folders.set(segment,[])
        folders.get(segment)!.push(key)
      }
    }
    const sorted = (a: RouteChoice,b: RouteChoice) => a.label.localeCompare(b.label)
    return [...Array.from(folders,([label,children]) => ({
      label, value:children.length.toLocaleString(),
      folder:() => browse(children,depth+1),
    })).sort(sorted), ...singles.sort(sorted)]
  }
  const keys = (Object.keys(controls) as Parameter[]).filter(known)
  const favorites = readPins().filter(numeric)
  const total = (all: boolean) => all ? keys.length : keys.filter(key => !reason(key)).length
  const choices = (query: string, all: boolean) => {
    const allowed = (key: Parameter) => all || !reason(key)
    if (query) {
      const found = findSettings(query,s,settingTags()).filter(numeric)
      const matches = found.filter(allowed)
      return (matches.length ? matches : found).map(choice)
    }
    const groups: RouteChoice[] = []
    const add = (group: string, fields: readonly Parameter[]) => {
      for (const key of fields.filter(allowed).slice(0,5)) groups.push({...choice(key),group})
    }
    add('Favorites',favorites)
    add('Recent',recent.filter(key => !favorites.includes(key)))
    if (!groups.length) add('Quick picks',quick ?? ['spray','mist','flow','bloom','audioSynthTone'])
    const directory = browse(keys.filter(allowed))
    if (directory[0]) directory[0].group = 'Browse by section'
    return [...groups,...directory]
  }
  return { choices, total }
}
