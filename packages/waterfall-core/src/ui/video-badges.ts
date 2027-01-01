import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, svg } from 'lit'

// Three print treatments for the case badge, monitor enamel and digital card.
// Bent parallel tracks spell a W and spill over the edge of the escutcheon.
export const caseBadge = html`<svg viewBox="0 0 228 54" role="img" aria-label="Waterfall Co. ${appTitles.videorack}">
  <g fill="none" stroke-width="4.1" transform="translate(1 1)">
    <path stroke="#ff7642" d="M2 2h12q5 0 5 6v22q0 9-7 9t-7-9v-9"/>
    <path stroke="#ffcb56" d="M2 9h5q5 0 5 6v17M26 2v28q0 16-14 16h-9"/>
    <path stroke="#90decf" d="M33 3v28q0 20-18 20H3M40 3v31q0 15-10 17"/>
    <path stroke="#75aafa" d="M47 3v30q0 12-5 18"/>
  </g>
  <text x="59" y="13" font-family="monospace" font-weight="bold" font-size="12" letter-spacing="3.5" fill="#ffcc73">WATERFALL CO.</text>
  <g transform="translate(59 20) skewX(-10)" fill="none" stroke-width="5" stroke-linejoin="round" stroke="#fff2d9">
    <path d="M3 1l7 25h3l7-25M26 9v18m0-27v5M45 0v25H34V11h11M66 25H53V10h12v7H53M73 10h12v15H73z"/>
    <path stroke="#f9834b" d="M94 28V3h14v11H94m9 0 7 13m19-16h-12v14h12V9m18 2h-11v14h11m7-25v27m11-18-10 9 10 9"/>
  </g></svg>`

export const enamel = html`<svg viewBox="0 0 132 24" aria-label="Waterfall Co." role="img">
  <g stroke="currentColor" fill="none" stroke-width="1.8">
    <ellipse cx="15" cy="12" rx="14" ry="10"/>
    <path d="M3 12q3 5 7 0t6 0 6 0 5 0M4 16q3 5 7 0t6 0 6 0M10 12V6h4v5m4 2V6h4v6"/>
  </g>
  <text x="33" y="17" font-family="Georgia,serif" font-size="16" font-weight="bold" font-style="italic" fill="currentColor">Waterfall Co.</text>
</svg>`

export const digitalBadge = html`<svg viewBox="0 0 152 21" role="img" aria-label="Waterfall Co.">
  <path fill="#65dbf9" d="M1 2h4l4 10 3-8h4l3 8 4-10h5l-7 17h-4l-3-8-3 8H7z"/>
  <path stroke="#ff704e" stroke-width="3" d="M0 8h10m5 0h12M7 15h6m6 0h10"/>
  <text x="33" y="15" font-family="monospace" font-weight="900" font-size="14" letter-spacing=".6" fill="#e7effa">WATERFALL CO.</text>
</svg>`

// Individual silkscreens. Keep the paths legible even on the narrowest rail.
const legends = [
  'M1 13h10V4h6v9h10V4h6v9h10V4h6v9h10V4h6v9h10V4h6v9h8',
  'M5 15q8-22 16 0t16 0 16 0 16 0 16 0M5 5q8 22 16 0t16 0 16 0 16 0 16 0',
  'M0 10h14l9-8 9 8-9 8-9-8m18 0 12-8 12 8-12 8-12-8m24 0 9-8 9 8-9 8-9-8h34',
  'M0 12l11-5 5 8 4-13 6 16 6-16 7 16 6-16 7 16 6-16 6 16 5-16 5 13 5-8 11 5',
  'M1 11h88M7 4v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13m6-13v13',
  'M0 10h28c26-24 26 24 0 0s26 24 34 0-24 0 0 0h28M24 10a21 9 0 1 0 42 0 21 9 0 1 0-42 0',
]
export const silk = (i: number) => svg`<svg viewBox="0 0 90 20" aria-hidden="true">
  <path d=${legends[i]} stroke="currentColor" fill="none" stroke-width="1.45"/>
</svg>`
