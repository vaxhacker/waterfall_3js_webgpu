import type { Tool } from '@waterfallsim/studio/scene/settings'
import { iconPath, type Icon } from '@waterfallsim/studio/ui/icons'

/** Chrome stops drawing larger pointers near the edge of the window. */
const size = 32
/** Where the tool acts, in the middle of the small ring. */
const aim = 6

const made = new Map<string, string>()

/** A mouse pointer from a toolbar icon: a ring at the exact spot, with the
 * icon beside it. A dark outline keeps it readable over white water. */
export function iconPointer(name: Icon, pressed = false) {
  const key = name + pressed
  const known = made.get(key)
  if (known) return known
  const color = pressed ? '#ffd27a' : '#fff'
  const shapes = `<circle cx="${aim}" cy="${aim}" r="${pressed ? 2.5 : 3.5}"/>` +
    `<path transform="translate(10 10) scale(.88)" d="${iconPath(name)}"/>`
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"` +
    ` fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<g stroke="#031419" stroke-width="4.5">${shapes}</g><g stroke="${color}" stroke-width="1.75">${shapes}</g></svg>`
  const pointer = `url("data:image/svg+xml,${encodeURIComponent(art)}") ${aim} ${aim}, crosshair`
  made.set(key, pointer)
  return pointer
}

/** What the scene's canvas shows for a tool, at rest and while pressed.
 * Orbit keeps the hand everyone knows from maps. */
export function toolPointer(tool: Tool, stick = false) {
  if (tool === 'Orbit') return { '--pointer': 'var(--cursor-grab, grab)', '--pointer-down': 'var(--cursor-grabbing, grabbing)' }
  const name = tool === 'Drop' && stick ? 'Stick' : tool
  return { '--pointer': iconPointer(name), '--pointer-down': iconPointer(name, true) }
}
