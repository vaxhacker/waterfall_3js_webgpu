import { toolGlyphs } from '@waterfallsim/studio/ui/tool-catalog'
import { html, svg } from 'lit'
import emblem from '../../public/icon.svg' with { type: 'text' }

const symbols = {
  ...toolGlyphs,
  calculator: 'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM8 6h8v3H8zM8 13h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2m3.8 0h.2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  star: 'M12 2 15 8.4 22 9.3 16.9 14.2 18.2 21 12 17.7 5.8 21 7.1 14.2 2 9.3 9 8.4Z',
  similar: 'M14.5 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM21.5 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  link: 'M11 6 13 4a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-7 0M13 18l-2 2a5 5 0 0 1-7-7l3-3a5 5 0 0 1 7 0',
  share: 'M12 15V3M8 7l4-4 4 4M7 11H4v10h16V11h-3',
  swap: 'M3 8h18l-4-4M21 16H3l4 4',
  replay: 'M3 11a9 9 0 1 1 3 7M3 5v6h6M10 8l6 4-6 4z',
  meter: 'M3 17a9.5 9.5 0 1 1 18 0M5 14H3M7 9 5 7M12 7V4M19 14h2M12 16l6-8M14 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  cassette: 'M3 4h18q2 0 2 2v12q0 2-2 2H3q-2 0-2-2V6q0-2 2-2ZM7 9h10a3 3 0 0 1 0 6H7a3 3 0 0 1 0-6ZM5 20l1-3h12l1 3',
  audioExport: 'M3 10v4m4-9v14m4-16v18m4-14v4m4-3v2m-4 7 3 3 3-3m-3-4v7',
  video: 'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M16 10l6-4v12l-6-4M6 9h3',
  probe: 'M4 15l10-10 5 5L9 20H4zM12 4l8 8M15 6l3-3a2 2 0 0 1 3 3l-3 3M3 21l2-2',
  gallery: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 5h3v3H3zM10 6.5h11M3 11h3v3H3zM10 12.5h11M3 17h3v3H3zM10 18.5h11',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  pin: 'M14 3l7 7M15 4l-7 5-3 1 9 9 1-3 5-7M9.5 14.5 3 21',
  slideshow: 'M3 4h18v14H3zM9 8l6 3-6 3zM12 19v3M8 22h8',
  Stick: 'M3 20l8-9 1-7 2 1v4l6-6 2 2L5 22zM10 13l-5-1',
  shuffle: 'M3 5h2q3 0 7 7t7 7h2m-4-4 4 4-4 4M3 19h2q2 0 5-4m4-6q2-4 5-4h2m-4-4 4 4-4 4',
  die: 'M6.5 3h11A3.5 3.5 0 0 1 21 6.5v11a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17.5v-11A3.5 3.5 0 0 1 6.5 3ZM7.5 8a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M15.5 8a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M11.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M7.5 16a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M15.5 16a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0',
  json: 'M9 3H7Q5 3 5 6v3q0 3-3 3 3 0 3 3v3q0 3 2 3h2M15 3h2q2 0 2 3v3q0 3 3 3-3 0-3 3v3q0 3-2 3h-2',
  flip: 'M3 12h18M5 9l7-6 7 6H5zm0 6h14l-7 6z',

  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  scene: 'M2 19l7-13 5 9 3-5 5 9H2ZM15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  open: 'M7 17 17 7M9 7h8v8',
  tag: 'M3 4v7l10 10 8-8L11 3H4a1 1 0 0 0-1 1ZM7.6 7.6h.02',
  folder: 'M3 5h6l2 3h10v11H3z',
  // The streams on the Explorer button.
  explorer: 'M2 6h4c4 0 4 6 8 6h4M2 12h12M2 18h4c4 0 4-6 8-6M20 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
  copy: 'M8 8h12v13H8zM16 5V3H4v13h1',
  copyImage: 'M7 3h14v14H7zM17 20H3V7M7 14l5-5 4 4 2-2 3 3M16.7 6.5a.7.7 0 1 0 1.4 0 .7.7 0 1 0-1.4 0',
  repeat: 'M17 2l4 4-4 4M21 6H7a4 4 0 0 0-4 4v2M7 22l-4-4 4-4M3 18h14a4 4 0 0 0 4-4v-2',
  end: 'M3 12h12M10 6l6 6-6 6M20 5v14',
  onward: 'M3 5h8v14H3zM14 12h7m-4-4 4 4-4 4',
  camera: 'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  expand: 'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
  collapse: 'M3 9h6V4M15 4v5h6M21 15h-6v5M9 20v-5H3',
  eye: 'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  hide: 'M3 3l18 18M9.5 5.8Q17 4 22 12q-1.2 2.3-3 3.8M6 7Q3.5 9 2 12q6 10 15 5M10 10a3 3 0 0 0 4 4',
  keys: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.2m3.8 0h.2m3.6 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.6 0h.2m3.8 0h.2M9 15h6',
  piano: 'M3 4h18v16H3zM9 20v-7m6 7v-7M7.5 4v9h3V4m3 0v9h3V4',
  sliders:
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  reset: 'M3 4v6h6M3.5 9a9 9 0 1 1 1 9',
  close: 'M6 6l12 12M18 6 6 18',
  droplet: 'M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM8.5 14a3.5 3.5 0 0 0 3 3.5',
  flame: 'M12 2c1 5 6 6.5 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5 1.5 1 2 2 2 3.5C13 8.5 13 5 12 2ZM12 20a2.5 2.5 0 0 0 2.5-2.5c0-2-1.5-2.5-2-4-1.5 1.5-3 2-3 4A2.5 2.5 0 0 0 12 20Z',
  play: 'M7 4v16l13-8Z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  check: 'M4 12l5 5L20 6',
  math: 'M3 12h3q3-13 6 0t6 0h3',
  focus: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 1v5m0 12v5M1 12h5m12 0h5',
  atom: 'M4 18C-2 12 17 0 20 6S7 23 4 18ZM4 6c5-6 21 8 16 12S0 11 4 6ZM11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  power: 'M12 2.5V12M6.8 5.7a8.8 8.8 0 1 0 10.4 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  more: 'M4.2 12a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0M11.2 12a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0M18.2 12a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0',
}
export type Icon = keyof typeof symbols

export const iconPath = (name: Icon) => symbols[name]
export function icon(name: Icon, size = 20) {
  if (name === 'cassette')
    return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24">
      <path d=${symbols.cassette} fill="#ff418d" stroke="#391127" stroke-width="1.1"/>
      <rect x="4" y="9" width="16" height="6" rx="3" fill="#271529"/>
      <g fill="#fff4cf"><circle cx="7" cy="12" r="1.8"/><circle cx="17" cy="12" r="1.8"/><path d="M4 5.5h16v2H4z"/></g>
    </svg>`
  return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill=${name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width=${name === 'pause' ? 3.7 : 1.75} stroke-linecap="round" stroke-linejoin="round"><path d=${symbols[name]}/></svg>`
}
// One vector asset across the toolbar, Help, boot screen and single-file build.
const mark = 'data:image/svg+xml,' + encodeURIComponent(emblem)
export const logo = html`<img width="44" height="44" alt="" draggable="false" src=${mark}>`
