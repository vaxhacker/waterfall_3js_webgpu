import type { Tool } from '../sim/settings'

export const toolIds = {
  Orbit: 'orbit',
  Pour: 'pour',
  Splash: 'splash',
  Skip: 'skip',
  Drop: 'drop',
} as const satisfies Record<Tool, string>

// Keep the inverse lookup local to the launcher. Inspecting a preview or
// revealing a setting from search should never arm a canvas interaction.
const pointerTools = new Map<string, Tool>(
  (Object.keys(toolIds) as Tool[]).map(tool => [toolIds[tool], tool]),
)
export const toolForApp = (id: ToolApp) => pointerTools.get(id)

export const toolApps = {
  orbit: { title: 'Orbit', group: 'Tools', keys: [] },
  pour: { title: 'Pour', group: 'Tools', keys: [] },
  splash: { title: 'Splash', group: 'Tools', keys: [] },
  skip: { title: 'Skip', group: 'Tools', keys: [] },
  drop: { title: 'Drop', group: 'Tools', keys: [] },
  loupe: { title: 'Loupe', group: 'Tools', keys: [] },
  speed: { title: 'Time scale', group: 'Tools', keys: [] },
} as const

export type ToolApp = keyof typeof toolApps
export const toolAppIds = Object.keys(toolApps) as ToolApp[]
export const isToolApp = (id: string): id is ToolApp => Object.hasOwn(toolApps, id)
