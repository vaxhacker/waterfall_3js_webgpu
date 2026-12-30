import { once } from '@waterfallsim/studio/scene/once'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { mixerPath } from '@waterfallsim/studio/ui/mixer-address'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { instrumentFor } from '@waterfallsim/studio/ui/instrument-catalog'
import { sendFor } from '@waterfallsim/studio/scene/zone-effects'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { appLocation } from '@waterfallsim/studio/ui/setting-paths'
import { otherLocations, settingLocations } from '@waterfallsim/studio/ui/setting-locations'

const index = once(() => {
  const locations = new Map<string, string>()
  for (const [path, keys] of Object.entries(settingLocations)) {
    for (const key of keys.split(' ')) locations.set(key, path)
  }
  return locations
})
export const generatedPath = (key: string) => index().get(key)

// Give controls with several homes a single memorable route. Describe
// prerequisites for controls available only with a particular material.
const primary: Partial<Record<Field, string>> = {
  sun: 'World › Sky & sunlight',
  elevation: 'World › Sky & sunlight',
  sugar: 'Fluid › Kool-Aid',
  warp: 'World › Vortex',
}
/** A folder of the scene in Explorer has a control for it. An app can own it as well. */
export const inExplorer = (key: Field) => /^(Fluid|World|Motion|Render)\b/.test(generatedPath(key) ?? '')
export function pathFor(key: Field, scene?: Settings) {
  const app = instrumentFor(key, scene)
  if (app) return appLocation(app)
  const effect = sendFor(key)
  if (effect === 'reveal') return 'A/B › Second scene'
  if (effect) return generatedPath(effect) ?? 'Render'
  const audio = mixerPath(key)
  if (audio) return audio
  return primary[key] ?? generatedPath(key)?.replace('Color › Zones', 'Color › Materials') ?? 'Explorer'
}

const windows = ['Input', 'Mixer', 'Color', 'Macros', 'Apps']
/** The window a path leads to, as the end of its open event: open-mixer. */
export function pathWindow(path: string) {
  const [panel = ''] = path.split(' › ')
  return windows.includes(panel) ? panel.toLowerCase() as 'input' | 'mixer' | 'color' | 'macros' | 'apps' : undefined
}
/** The app a setting belongs to, as its window names itself. */
export function appPath(path: string) {
  const id = pathWindow(path)
  if (id === 'color') return appLocation(id) + path.slice(id.length)
  if (id === 'input' || id === 'mixer') return appTitles[id] + path.slice(id.length)
  return path
}

/** A linked river shares these with the falls, which always use them. */
export const sharedWater: readonly Field[] = ['turbulence', 'chop', 'foam']

// Linking the river swaps four upstream controls. A search must never
// change the scene to make a control available.
export function inspectorPath(key: Field, linked: boolean, river = true) {
  const home = pathFor(key)
  if (home !== 'Fluid › Upstream river' && home !== appLocation('river')) return home
  if (linked && ['riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'].includes(key))
    return `${home} › Turn off Link to waterfall`
  if (!linked && key === 'riverSpeed') return `${home} › Turn on Link to waterfall`
  if (!(linked && river) && sharedWater.includes(key)) return otherLocations[key]?.[0] ?? home
  return home
}

// A folder such as Spray & droplets may hold only settings that live elsewhere.
const sections = new Set([...Object.keys(settingLocations), ...Object.values(otherLocations).flat()])

// Only the four places with folders use the second path segment as the name
// of one. A prerequisite such as “Fluid › Kool-Aid” is just a hint.
export function inspectorGroup(path: string) {
  const [tab, group] = path.split(' › ')
  if (!group || !sections.has(path)) return
  if (tab === 'Fluid' || tab === 'World' || tab === 'Motion' || tab === 'Render')
    return { tab, group } as const
}

// Search all visible homes but keep one stable breadcrumb for pins and results.
export function searchPaths(key: Field) {
  if (instrumentFor(key)) return [pathFor(key)]
  const first = sendFor(key) ? undefined : generatedPath(key)?.replace('Color › Zones', 'Color › Materials')
  const home = pathFor(key)
  // Some apps include an existing lamp or scene setting for context.
  // Searching by app name lists only the controls it actually owns.
  const others = (otherLocations[key] ?? []).filter(path => !path.startsWith('Apps › '))
  if (!others.length && first === home) return [home]
  return [...new Set([home, first ?? home, ...others])]
}
