import { svg } from 'lit'

const paths = {
  plus: 'M5 12h14 M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  home: 'M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6',
  full: 'M4 9V4h5M4 15v5h5M20 9V4h-5M20 15v5h-5',
  exit: 'M9 4v5H4M9 20v-5H4M15 4v5h5M15 20v-5h5',
  trace: 'M12 2v5m0 10v5M2 12h5m10 0h5 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  script: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  display: 'M3 7h10m4 0h4M3 17h4m4 0h10 M17 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  undo: 'M8 5l-5 5 5 5M3 10h11q7 0 7 8',
  redo: 'M16 5l5 5-5 5m5-5H10q-7 0-7 8',
  play: 'M7 4v16l12-8Z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  wave: 'M2 12Q7 0 12 12T22 12',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  dots: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
  calc: 'M4 4h16v16H4zM8 8h8M8 12h.1M12 12h.1M16 12h.1M8 16h.1M12 16h.1M16 16h.1',
}
export type Icon = keyof typeof paths
export function icon(id: Icon) {
  return svg`<svg viewBox="0 0 24 24" fill=${id === 'play' || id === 'pause' ? 'currentColor' : 'none'}
    stroke="currentColor" stroke-width=${id === 'dots' ? 3.5 : 1.85} stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true"><path d=${paths[id]} /></svg>`
}
