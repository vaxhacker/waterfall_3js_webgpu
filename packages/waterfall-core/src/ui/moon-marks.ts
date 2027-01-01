import { html, svg } from 'lit'

/** Line drawings for the keys, 36 by 24. */
const glyphs = {
  light: svg`<circle cx="18" cy="12" r="6"/><path d="M18 1v2m0 18v2M7 12h2m18 0h2M10 4l2 2m12 12 2 2m0-16-2 2m-12 12-2 2"/>`,
  beams: svg`<circle cx="18" cy="3" r="1.6" fill="currentColor"/><path d="M14 7 6 17m10-9-4 12m6-12v13m2-13 4 12M22 7l8 10M10 22h16"/>`,
  width: svg`<path d="M5 18 18 3l13 15M10 14l-5 4 6 1m14 0 6-1-5-4M6 18q12 6 24 0M18 7v3m0 4v2"/>`,
  softness: svg`<path stroke-width="2.5" d="M15 4v16m4-16v16"/><path d="M11 5v14m12-14v14M7 7v10m20-10v10"/><path stroke-dasharray="1 3" d="M3 8v9M31 8v9"/>`,
  reach: svg`<path d="M7 3h22M7 21h22M18 6v12m-4-4 4 4 4-4M11 6 7 15M25 6l4 9"/>`,
  shade: svg`<path d="M6 20 17 3M19 3l11 17M11 13h14M14 13l-2 7m10-7 2 7" /><path stroke-width="3" d="M13 13h10"/>`,
  glint: svg`<path d="M5 12h26M10 16h16M14 20h8M17 2l1.5 3.5L22 7l-3.5 1.5L17 12l-1.5-3.5L12 7l3.5-1.5Z"/>`,
  bow: svg`<path d="M3 19a15 15 0 0 1 30 0M7 19a11 11 0 0 1 22 0M11 19a7 7 0 0 1 14 0"/>`,
  mist: svg`<path stroke-width="2.8" d="M5 11h.1M11 13h.1M17 10h.1M21 15h.1M26 9h.1M32 12h.1M9 18h.1M14 19h.1M26 20h.1M30 17h.1M11 5h.1M22 5h.1"/>`,
  tone: svg`<circle cx="18" cy="12" r="9"/><path d="M18 3a9 9 0 0 0 0 18Z" fill="currentColor"/>`,
  glow: svg`<circle cx="18" cy="12" r="5" fill="currentColor"/><circle cx="18" cy="12" r="10" stroke-dasharray="1 3"/>`,
  ring: svg`<circle cx="18" cy="12" r="5"/><circle cx="18" cy="12" r="10"/>`,
  source: svg`<path d="M11 19 25 5M12 5h13v13"/>`,
  pin: svg`<path d="m20 2 8 8m-1-1-6 5v4L12 9h4l5-6m-5 11-7 7"/>`,
  wave: svg`<path d="M4 12c4-24 10 24 14 0s10 24 14 0"/>`,
  spray: svg`<path d="M4 20h28M18 16C15 10 9 6 5 9m13 7c3-6 9-10 13-7M18 16V7M11 4h1m12-1h1M6 14h1m21-1h1"/>`,
  pool: svg`<path d="M3 7q4-4 8 0t8 0t8 0l5 2M3 13q4-4 8 0t8 0t8 0l5 2M3 19q4-4 8 0t8 0t8 0l5 2"/>`,
}
export type Glyph = keyof typeof glyphs
export const glyph = (name: Glyph) => html`<svg class="symbol" viewBox="0 0 36 24" aria-hidden="true">${glyphs[name]}</svg>`

/** The badge: a moon over water, with the sun behind it. */
export const moonEmblem = html`<svg class="emblem" viewBox="0 0 60 60" aria-hidden="true">
  <circle cx="30" cy="30" r="28"/>
  <path d="M38 7a21 21 0 1 0 14 26A18.4 18.4 0 0 1 38 7Z" fill="#e0dfd5"/>
  <path d="M14 34h33M17 38h29M22 42h16" stroke="#182321" stroke-width="2.1"/>
  <circle cx="42" cy="19" r="7" fill="#fb7130"/>
</svg>`

/** Drawn letters, so the name looks the same with any font. */
export const moonLogo = html`<svg class="logo" viewBox="0 0 274 28" aria-hidden="true">
  <g transform="translate(5 2) skewX(-10)">
  <path d="M0 24V1h23c6 0 8 3 8 8v15h-7V9q0-2.7-3-2.7h-2V24h-7V6.3H7V24Z"/>
  ${[0, 30].map(x => svg`<path transform=${`translate(${x})`} fill-rule="evenodd" d="M44 .4h8q9.5 0 9.5 8.6v7q0 8.5-9.5 8.5h-8q-9.5 0-9.5-8.5V9Q34.5.4 44 .4ZM45.7 6q-4 0-4 4v5q0 4 4 4h4.6q4 0 4-4v-5q0-4-4-4Z"/>`)}
  <path d="M95 24V1h9l9.9 13.6V1h7v23h-8.5L102 10v14Z"/>
  <path fill-rule="evenodd" d="M125 1h17q8 0 8 6.2 0 3.6-3 5 4 1.2 4 5.2 0 6.6-8.3 6.6H125ZM132 6v4h8.2q2.7 0 2.7-2t-2.7-2Zm0 8.7V19h9q2.8 0 2.8-2.1t-2.8-2.2Z"/>
  <path d="M155 1h23v5.5h-16v3.4h14.7V15H162v3.5h16V24h-23Zm24 23L190 1h9.2L210 24h-7.7l-1.7-4h-12.3l-1.8 4Zm11.5-9.1h8L194.6 6Zm21.5 9.1V1h9l5.8 11.9L232.6 1h9v23H235V10l-6 11h-4.5L218.6 10v14Z" fill-rule="evenodd"/>
  <path d="M245 1h24v5.3l-14 12h14V24h-24v-5.4l14.2-12H245Z"/>
  </g>
  </svg>`
