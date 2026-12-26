import type { Tool } from '../../../simulation/settings/settings'

/** Shared paths keep the app row, title bar and dock on the same artwork. */
export const toolGlyphs = {
  Orbit:
    'M2 11c0-5 20-5 20 1 0 4-10 5-16 3.5M2 11l3-3M2 11l3 2M9 18C7 12 8 2 12 2c4 0 5 13 3 18M9 18l-2-1m2 1 1-2M13 20a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  Pour: 'M3 11l9-9 7 7-9 9a2 2 0 0 1-3 0l-4-4a2 2 0 0 1 0-3ZM3 11h13M4 3l7 7M20 13c-1 2-2.5 3.4-2.5 5a2.5 2.5 0 1 0 5 0c0-1.6-1.5-3-2.5-5Z',
  Splash: 'M3 19q9 2 18 0M7 16 3 9l6 3 3-7 3 7 6-3-4 7M5 5l1 1m12 0 1-1m-7-3v.4',
  Skip: 'M2 10Q6 2 10 13q4-7 7 1M3 17q3 2 6 0t6 0 6 0M17 13q1-3 5-2 0 3-5 3Z',
  Drop: 'M12 2l8 4-8 4-8-4 8-4Zm-8 4v7l8 4 8-4V6m-8 4v7M2 20q2-2 5 0t5 0 5 0 5 0',
  loupe: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5M7 10.5h7M10.5 7v7',
  step: 'M5 5v14l10-7L5 5Zm14 0v14',
} as const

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
