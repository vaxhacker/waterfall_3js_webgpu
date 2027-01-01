import { svg } from 'lit'
import type { Level } from '@waterfallsim/studio/scene/event-log'

// Drawn on a grid of 16 with hard edges, like the icons of the time.
const faces: Record<Level, unknown> = {
  Error: svg`<path fill="#800000" d="M5 1h7l4 4v7l-4 4H5l-4-4V5z"/><path fill="red" stroke="#fff" d="M4.7.5h6.6l4.2 4.2v6.6l-4.2 4.2H4.7L.5 11.3V4.7z"/>
    <path fill="none" stroke="#fff" stroke-width="2" d="M5 5l6 6M11 5l-6 6" shape-rendering="auto"/>`,
  Warning: svg`<path fill="#ff0" stroke="#000" stroke-linejoin="round" d="M8 1.2 15.2 14.5H.8z" shape-rendering="auto"/><path d="M7 5h2v5H7zM7 11h2v2H7z"/>`,
  Information: svg`<circle cx="8" cy="8" r="7.3" fill="#fff" stroke="#808080" shape-rendering="auto"/><path fill="#00f" d="M7 3h2v2H7zM6 6h3v5h1v2H6v-2h1V8H6z"/>`,
}
/** The stop sign, warning sign and blue i of Windows NT. */
export const eventMark = (level: Level) =>
  svg`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges">${faces[level]}</svg>`
