import { appTitles, type AppTitleId } from '@waterfallsim/studio/app/app-titles'
import type { InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'

export const appLocation = (id: AppTitleId) => `Apps › ${appTitles[id]}`

/** A borrowed control can have several locations. Keep the first app's ID for
 * jumps, even when an Explorer folder precedes it in the list. */
export function additionalLocations(fields: Record<string, (string | { app: InstrumentId })[]>) {
  const otherLocations: Record<string, string[]> = {}
  const fallbackApps = new Map<string, InstrumentId>()
  for (const [key, locations] of Object.entries(fields)) {
    otherLocations[key] = locations.map(location => {
      if (typeof location === 'string') return location
      if (!fallbackApps.has(key)) fallbackApps.set(key, location.app)
      return appLocation(location.app)
    })
  }
  return { otherLocations, fallbackApps }
}
