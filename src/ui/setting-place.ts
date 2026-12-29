import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { instrumentFor, type InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
import { pathFor, pathWindow } from '@waterfallsim/studio/ui/paths'
import { fallbackApps } from '@waterfallsim/studio/ui/setting-locations'
import { heldInExplorer, takenOver } from '@waterfallsim/studio/ui/setting-entry'

/** The window a setting has a control in, by the name on that window. */
export interface SettingPlace {
  /** The end of its open event, such as open-mixer. */
  readonly window: 'apps' | 'color' | 'input' | 'macros' | 'mixer' | 'mix' | 'explorer'
  readonly name: string
  /** Its app, if it is one. */
  readonly app?: AppId
}

/** The app with a control for a setting. The owner comes first. Without one,
 * another app can still show the control, as Pour does with the nozzle. None
 * is the way in while a switch in Explorer keeps the setting idle. */
export function appFor(key: Field, scene?: Settings): InstrumentId | undefined {
  if (scene && heldInExplorer(key, scene)) return
  return instrumentFor(key, scene) ?? fallbackApps.get(key)
}

/** Where a jump to this setting goes. Explorer has the ones without a window
 * of their own. */
export function settingPlace(key: Field, scene?: Settings): SettingPlace {
  const path = pathFor(key)
  const window = pathWindow(path)
  if (window === 'color' || window === 'mixer' || window === 'input')
    return { window, name: appTitles[window], app: window }
  if (window === 'macros') return { window, name: 'Scene macros' }
  if (path.startsWith('A/B')) return { window: 'mix', name: 'A/B mix' }
  const app = (scene && takenOver(key, scene)) ?? appFor(key, scene)
  if (app) return { window: 'apps', name: appTitles[app], app }
  return { window: 'explorer', name: 'Explorer' }
}

export type InstrumentJump = InstrumentId | { app: InstrumentId; field: Field }

/** The one way to go to a setting. Its window opens in front with the control
 * in focus and a ring around it. */
export function jumpTo(from: Element, key: Field, app?: InstrumentId) {
  // An assignment belongs to the routing editor even when a different
  // app owns the parameter itself.
  if (app) return emit<InstrumentJump>(from, 'open-instrument', { app, field: key })
  emit(from, `open-${settingPlace(key).window}`, key)
}
