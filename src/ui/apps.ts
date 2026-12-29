import { appInfo } from '@waterfallsim/studio/ui/app-info'
import { pathfinderApp } from '@waterfallsim/studio/ui/pathfinder-app'
import { bindingsApp } from '@waterfallsim/studio/ui/bindings-app'
import type { InstrumentSpec } from '@waterfallsim/studio/ui/instrument-catalog'
import type { AppDefinition } from '@waterfallsim/studio/ui/app-definition'
import { waterApps } from '@waterfallsim/studio/ui/water-apps'
import { toolApps } from '@waterfallsim/studio/ui/tools-apps'
import { sceneApps } from '@waterfallsim/studio/ui/scene-apps'
import { imageApps } from '@waterfallsim/studio/ui/image-apps'
import { videoApps } from '@waterfallsim/studio/ui/video-apps'
import { rhythmApps } from '@waterfallsim/studio/ui/rhythm-apps'
import { instrumentApps } from '@waterfallsim/studio/ui/instruments-apps'
import { voiceApps } from '@waterfallsim/studio/ui/voice-apps'
import { systemApps } from '@waterfallsim/studio/ui/system-apps'
import { soundscapeApps } from '@waterfallsim/studio/ui/soundscape-apps'
import { soundApps } from '@waterfallsim/studio/ui/sound-apps'

// Registration determines setting ownership, independently of the Apps menu.
export const definedApps = [
  ...waterApps,
  ...toolApps,
  ...sceneApps,
  ...imageApps,
  ...videoApps,
  pathfinderApp,
  ...rhythmApps,
  ...instrumentApps,
  ...voiceApps,
  ...systemApps,
  bindingsApp,
  ...soundscapeApps,
  ...soundApps,
] as const

export type DefinedApp = (typeof definedApps)[number]['id']
const each = <T>(part: (app: AppDefinition) => T) =>
  Object.fromEntries(definedApps.map((app) => [app.id, part(app)])) as Record<DefinedApp, T>

export const definitions = each((app) => app)
export const definitionOf = (id: string): AppDefinition | undefined =>
  Object.hasOwn(definitions, id) ? definitions[id as DefinedApp] : undefined
export const definedSpecs = each(
  ({ title, group, keys, bus, voice, monitor, opaque, console }): InstrumentSpec => ({
    title,
    group,
    keys,
    ...(bus && { bus }),
    ...(voice && { voice }),
    ...(monitor && { monitor }),
    ...(opaque && { opaque }),
    ...(console && { console }),
  }),
)

// These five windows use the shell directly. They still participate in the
// same search, menu and field guide as instruments.
const shell = ['color', 'mixer', 'input', 'timeline', 'widget'] as const
const windows = shell.map(id => ({ id, ...appInfo(id) }))
export const launcherApps = [...definedApps, ...windows]

export const under = (heading: string) =>
  launcherApps.filter(app => app.heading === heading).map(app => app.id)
