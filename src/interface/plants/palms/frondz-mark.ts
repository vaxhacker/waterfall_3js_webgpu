import { svg } from 'lit'

/** The strokes of F, R, O, N, D and Z. */
const letters = [
  'M3.7 31V3.7H20M3.7 16.6H17.5', 'M29.7 31V3.7H39a6.6 6.6 0 0 1 0 13.2H29.7M38.5 16.9 47.6 32',
  'M65.7 3.7a11.3 11.8 0 1 0 .01 0Z', 'M86.7 32V4.5L103.3 26.5V-1', 'M116.7 3.7h4a11.3 11.8 0 0 1 0 23.6h-4Z',
  'M135.5 3.7h13.3L137.5 27.3H153',
].join('')
/** They are cut like a palm leaf: one rib through the whole name, with leaflets on both sides. */
const leaflets = Array.from({ length: 27 }, (_, i) => `M${(i * 7.4 - 14).toFixed(1)} 15.5l13-17m-13 17 13 17`).join('')
export const frondzMark = svg`<svg viewBox="0 0 153 31" aria-hidden="true">
  <mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="153" height="31">
    <path d=${letters} fill="none" stroke="#fff" stroke-width="7.4"/>
    <path d=${leaflets} stroke="#000"/><path d="M-2 15.5H155" stroke="#000" stroke-width="1.3"/>
  </mask><path d="M0 0H153V31H0Z" fill="currentColor" mask="url(#cut)"/></svg>`
