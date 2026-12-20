import { svg } from 'lit'

const symbols = {
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  star: 'M12 2 15 8.4 22 9.3 16.9 14.2 18.2 21 12 17.7 5.8 21 7.1 14.2 2 9.3 9 8.4Z',
  similar: 'M14.5 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM21.5 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
  link: 'M11 6 13 4a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-7 0M13 18l-2 2a5 5 0 0 1-7-7l3-3a5 5 0 0 1 7 0',
  swap: 'M3 8h18l-4-4M21 16H3l4 4',
  showcase: 'M9 3 7 9 1 11l6 2 2 6 2-6 6-2-6-2-2-6ZM18 2v5m-2.5-2.5h5M19 14v7m-3.5-3.5h7',
  replay: 'M3 11a9 9 0 1 1 3 7M3 5v6h6M10 8l6 4-6 4z',
  meter: 'M3 17a9.5 9.5 0 1 1 18 0M5 14H3M7 9 5 7M12 7V4M19 14h2M12 16l6-8M14 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  video: 'M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M16 10l6-4v12l-6-4M6 9h3',
  probe: 'M4 15l10-10 5 5L9 20H4zM12 4l8 8M15 6l3-3a2 2 0 0 1 3 3l-3 3M3 21l2-2',
  gallery: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  pin: 'M14 3l7 7M15 4l-7 5-3 1 9 9 1-3 5-7M9.5 14.5 3 21',
  slideshow: 'M3 4h18v14H3zM9 8l6 3-6 3zM12 19v3M8 22h8',
  Stick: 'M3 20l8-9 1-7 2 1v4l6-6 2 2L5 22zM10 13l-5-1',
  shuffle: 'M3 5h2q3 0 7 7t7 7h2m-4-4 4 4-4 4M3 19h2q2 0 5-4m4-6q2-4 5-4h2m-4-4 4 4-4 4',
  json: 'M9 3H7Q5 3 5 6v3q0 3-3 3 3 0 3 3v3q0 3 2 3h2M15 3h2q2 0 2 3v3q0 3 3 3-3 0-3 3v3q0 3-2 3h-2',
  flip: 'M3 12h18M5 9l7-6 7 6H5zm0 6h14l-7 6z',

  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  scene: 'M2 19l7-13 5 9 3-5 5 9H2ZM15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  copy: 'M8 8h12v13H8zM16 5V3H4v13h1',
  copyImage: 'M7 3h14v14H7zM17 20H3V7M7 14l5-5 4 4 2-2 3 3M16.7 6.5a.7.7 0 1 0 1.4 0 .7.7 0 1 0-1.4 0',
  repeat: 'M17 2l4 4-4 4M21 6H7a4 4 0 0 0-4 4v2M7 22l-4-4 4-4M3 18h14a4 4 0 0 0 4-4v-2',
  camera: 'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  expand: 'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
  collapse: 'M3 9h6V4M15 4v5h6M21 15h-6v5M9 20v-5H3',
  eye: 'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  hide: 'M3 3l18 18M9.5 5.8Q17 4 22 12q-1.2 2.3-3 3.8M6 7Q3.5 9 2 12q6 10 15 5M10 10a3 3 0 0 0 4 4',
  keys: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.2m3.8 0h.2m3.6 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.6 0h.2m3.8 0h.2M9 15h6',
  sliders:
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  reset: 'M3 4v6h6M3.5 9a9 9 0 1 1 1 9',
  close: 'M6 6l12 12M18 6 6 18',
  droplet: 'M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM8.5 14a3.5 3.5 0 0 0 3 3.5',
  Orbit:
    'M2 11c0-5 20-5 20 1 0 4-10 5-16 3.5M2 11l3-3M2 11l3 2M9 18C7 12 8 2 12 2c4 0 5 13 3 18M9 18l-2-1m2 1 1-2M13 20a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  Pour: 'M3 11l9-9 7 7-9 9a2 2 0 0 1-3 0l-4-4a2 2 0 0 1 0-3ZM3 11h13M4 3l7 7M20 13c-1 2-2.5 3.4-2.5 5a2.5 2.5 0 1 0 5 0c0-1.6-1.5-3-2.5-5Z',
  Splash: 'M3 19q9 2 18 0M7 16 3 9l6 3 3-7 3 7 6-3-4 7M5 5l1 1m12 0 1-1m-7-3v.4',
  Skip: 'M2 10Q6 2 10 13q4-7 7 1M3 17q3 2 6 0t6 0 6 0M17 13q1-3 5-2 0 3-5 3Z',
  Drop: 'M12 2l8 4-8 4-8-4 8-4Zm-8 4v7l8 4 8-4V6m-8 4v7M2 20q2-2 5 0t5 0 5 0 5 0',
  step: 'M5 5v14l10-7L5 5Zm14 0v14',
  play: 'M7 4v16l13-8Z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  check: 'M4 12l5 5L20 6',
  math: 'M3 12h3q3-13 6 0t6 0h3',
  focus: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 1v5m0 12v5M1 12h5m12 0h5',
  atom: 'M4 18C-2 12 17 0 20 6S7 23 4 18ZM4 6c5-6 21 8 16 12S0 11 4 6ZM11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
}
export type Icon = keyof typeof symbols

export function icon(name: Icon, size = 20) {
  return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill=${name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width=${name === 'pause' ? 3.7 : 1.75} stroke-linecap="round" stroke-linejoin="round"><path d=${symbols[name]}/></svg>`
}
export const logo = svg`<svg width="44" height="44" aria-hidden="true" viewBox="0 0 48 48" fill="none">
 <circle cx="31" cy="12" r="6.8" fill="#fddaa2"/>
 <path fill="#abcac0" d="M2 20 11 6 19 15 24 9 33 21 41 14 47 31 34 28 16 28Z" opacity=".55"/>
 <path fill="#142f35" d="M1 16H24L33 21 30 36 41 40H8L6 33 14 29 13 24 4 22Z"/>
 <path fill="#b3dbd1" d="M1 15 Q8 17 17 15 C31 13 22 33 39 38 L19 39 C25 26 24 18 16 18 L2 18Z"/>
 <path fill="#fffdf4" d="M6 15 Q13 15 20 14 C30 14 24 32 36 36 25 36 29 15 19 16 11 18 8 16 6 15Z"/>
 <path stroke="#f4fff7" stroke-width="1.3" stroke-linecap="round" d="M20 18C27 21 18 33 23 35 M5 38 Q17 35 22 37 T44 37 M12 41H33 M18 44H26"/>
 <g fill="#def3ed"><circle cx="17" cy="32" r="1"/><circle cx="39" cy="34" r="1"/><circle cx="32" cy="27" r=".8"/></g></svg>`
