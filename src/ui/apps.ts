import { appInfo } from './app-info'
import { pathfinderApp } from './pathfinder-app'
import { bindingsApp } from './bindings-app'
import type { InstrumentSpec } from './instrument-catalog'
import type { AppDefinition } from './app-definition'
import { waterApps } from './water-apps'
import { toolApps } from './tools-apps'
import { sceneApps } from './scene-apps'
import { imageApps } from './image-apps'
import { videoApps } from './video-apps'
import { rhythmApps } from './rhythm-apps'
import { instrumentApps } from './instruments-apps'
import { voiceApps } from './voice-apps'
import { systemApps } from './system-apps'
import { soundscapeApps } from './soundscape-apps'
import { soundApps } from './sound-apps'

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
