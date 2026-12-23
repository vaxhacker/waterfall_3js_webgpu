import { svg, html } from 'lit'

/** Line glyphs for a dark console, drawn on a 28 unit square around zero. */
const glyphs = {
  eye: svg`<path d="M-11 0Q0-14 11 0 0 14-11 0Z"/><circle r="3.4"/>`,
  hidden: svg`<path d="M-11-3Q0 9 11-3M-8 0-11 4M0 3V7M8 0 11 4"/>`,
  light: svg`<circle r="7"/><path d="M-2-11V11M3-9 5-11M7-6 10-8M9 0H12M7 6 10 8M3 9 5 11M-2-6Q-9 0-2 6Z"/>`,
  back: svg`<path d="M-3-7-10 0-3 7M-9 0H10"/>`,
  pin: svg`<path d="M-8 9-3 3M-6-1 2 7 3 3 8-2 9-3 4-8 3-7-2-2Z"/>`,
  orbit: svg`<ellipse rx="13" ry="5.3" transform="rotate(-33)"/><circle r="7"/><circle cx="-8.5" cy="7.6" r="2" fill="currentColor"/>`,
  horizon: svg`<path d="M-12 6H12M-8 10H8M-7 3A7 7 0 0 1 7 3M0-12V-8M8-5 11-8M-8-5-11-8M-12 1H-10M10 1H12"/>`,
  clock: svg`<circle r="10.5"/><path d="M0-6V0L4.5 3M0 8V9M-8 0H-9M8 0H9M0-9V-8"/>`,
  sliders: svg`<path d="M-11-6H-5M0-6H10M-11 2H4M9 2H10M-11 10H-8M-3 10H10"/><circle cx="-2.5" cy="-6" r="2.5"/><circle cx="6.5" cy="2" r="2.5"/><circle cx="-5.5" cy="10" r="2.5"/>`,
  layers: svg`<path d="M-11-5 0-10 11-5 0 0ZM-11 0 0 5 11 0M-11 5 0 10 11 5"/>`,
  world: svg`<circle r="9"/><path d="M-9 0H9M0-9V9M0-9Q8 0 0 9M0-9Q-8 0 0 9"/>`,
  play: svg`<path d="M-5-8 8 0-5 8Z" fill="currentColor"/>`,
  reverse: svg`<path d="M5-8-8 0 5 8Z" fill="currentColor"/>`,
  pause: svg`<path d="M-4-7V7M4-7V7" stroke-width="3.5"/>`,
  down: svg`<path d="M-5-2 0 3 5-2" stroke-width="1.6"/>`,
  up: svg`<path d="M-5 2 0-3 5 2" stroke-width="1.6"/>`,
  next: svg`<path d="M-2-5 3 0-2 5" stroke-width="1.6"/>`,
  previous: svg`<path d="M2-5-3 0 2 5" stroke-width="1.6"/>`,
}
export type Glyph = keyof typeof glyphs
/** Sized in ems, so it follows the text beside it. */
export const glyph = (name: Glyph, size = 1.7) => html`<svg class="glyph" viewBox="-14 -14 28 28" aria-hidden="true"
  style=${`width:${size}em;height:${size}em`} fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`
