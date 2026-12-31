import { html, svg, type TemplateResult } from 'lit'

const line = (d: string) =>
  svg`<path d=${d} fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
const solid = (d: string) =>
  svg`<path d=${d} fill="currentColor" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`

/** Drawn by hand on a 24 by 24 grid, with one round pen. */
const marks = {
  play: solid('M8.6 5.2v13.6L19.4 12z'),
  pause: solid('M7 5.6h2.4v12.8H7zM14.6 5.6H17v12.8h-2.4z'),
  rewind: svg`${line('M5.4 5.8v12.4')}${solid('M18.6 6.4v11.2L10 12z')}`,
  stop: solid('M7 7h10v10H7z'),
  loop: line('M20.6 11.6A5.15 5.15 0 0 1 15.5 17.3H8.4a5.15 5.15 0 0 1 0-10.3h7.8M13 3.7 16.4 7 13 10.3'),
  export: line('M4.8 14.6v2.9a2 2 0 0 0 2 2h10.4a2 2 0 0 0 2-2v-2.9M12 14.4V4.6M8.1 8.3 12 4.4l3.9 3.9'),
  metronome: line('M9.2 4.4h4.6l3.6 15.2H5.6zM11.5 15.2 18.6 5M6.7 15.2h9.6'),
  tap: line(
    'M10.6 15.6V9.2a1.5 1.5 0 0 1 3 0v4.4l3.3.8a1.8 1.8 0 0 1 1.4 2.1l-.7 4h-6l-3.3-3.9a1.4 1.4 0 0 1 2.3-1.8zM5.6 8.8a6.6 6.6 0 0 1 13 0',
  ),
  more: svg`${line('M4.6 7.4h6.6M17.2 7.4h2.2M4.6 16.6h2.2M12.8 16.6h6.6')}${solid('M14.2 5.6a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM9.8 14.8a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z')}`,
  speaker: svg`${solid('M4.4 10v4h2.9l4 3.6V6.4l-4 3.6z')}${line('M15.2 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8')}`,
}
export type Mark = keyof typeof marks

export function mark(name: Mark, slot = '', size = 24): TemplateResult {
  return html`<svg slot=${slot} viewBox="0 0 24 24" width=${size} height=${size} aria-hidden="true">${marks[name]}</svg>`
}
