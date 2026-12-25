/**
 * Which app has the dials of which tool, and which apps are tools at all.
 */
import type { Tool } from '../../../simulation/settings/settings'
import type { instrumentApps } from '../apps'
import { instruments, isInstrument } from '../instrument-catalog'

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

/** The apps under Tools: one for each tool, the loupe and the time scale. */
export type ToolApp = Extract<(typeof instrumentApps)[number], { group: 'Tools' }>['id']
export const isToolApp = (id: string): id is ToolApp => isInstrument(id) && instruments[id].group === 'Tools'
