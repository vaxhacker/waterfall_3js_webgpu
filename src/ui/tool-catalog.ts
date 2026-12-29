import tools from './config/tools.json'
import type { Tool } from '@waterfallsim/studio/scene/settings'

/** Shared paths keep the app row, title bar and dock on the same artwork. */
export const toolGlyphs = {
  Orbit: tools.orbit.glyph,
  Pour: tools.pour.glyph,
  Splash: tools.splash.glyph,
  Skip: tools.skip.glyph,
  Drop: tools.drop.glyph,
  loupe: tools.loupe.glyph,
  step: tools.speed.glyph,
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

export const toolAppIds = ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed'] as const
export type ToolApp = (typeof toolAppIds)[number]
export const isToolApp = (id: string): id is ToolApp => toolAppIds.some(tool => tool === id)
