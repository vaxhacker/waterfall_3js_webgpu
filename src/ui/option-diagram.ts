import { html, nothing } from 'lit'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { SweepPattern } from '@waterfallsim/studio/scene/sweep'
import { shipOutline } from '@waterfallsim/studio/ui/space-display'

const drawings = {
  ROT0R: 'M29 13a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM55 13a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 17l8-8m18 0 8 8',
  TURBULENCE: 'M2 14L25 10L29 2H34L38 10L62 14L62 17L37 15L34 23H29L26 15L2 17Z',
  Spectrum: 'M5 20V16M12 20V9M19 20V13M26 20V6M33 20V3M40 20V13M47 20V7M54 20V18',
  Trails: 'M2 4C23 4 39 21 61 21M2 21C23 21 39 4 61 4',
  Peak: 'M2 22L22 4H62M4 4H15',
  Dotted: 'M5 23V3M18 23V8M31 23V13M44 23V16M57 23V19',
  Drive: 'M2 20H14C28 20 30 4 44 4H62',
  EQ: 'M3 14H12C20 14 18 4 24 4S28 14 35 14S39 21 45 21S49 14 57 14H61',
  Glue: 'M5 22 28 11 58 5M28 11V22M19 22H36',
  Tape: 'M22 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM58 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM14 12h.2M50 12h.2M14 20l9 3h18l9-3M28 18h8',
  BLKH0LE: 'M43 13a11 11 0 1 1-22 0 11 11 0 1 1 22 0 M20 9C-20 14 13 21 45 16S61 8 44 8 M38 13a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
  Comb: 'M4 21V4H9V21H15V4H20V21H26V4H31V21H37V4H42V21H48V4H53V21H59',
  SPACEDUB: shipOutline + ' M24 12C-9 16-1 25 20 20M40 10C68 4 68 14 43 17M32 10V12M32 22V24',
  FUMAR0LE: 'M3 23C17 22 20 17 25 13H39C44 17 47 22 61 23M28 9C24 6 31 5 27 2M36 9C32 6 39 5 35 2',
  AUDIOWARMER: 'M8 17C8 12 56 12 56 17S8 22 8 17ZM22 9C18 6 25 5 21 1M32 9C28 6 35 5 31 1M42 9C38 6 45 5 41 1',
  RIPTIDE: 'M3 14H10L17 4H27L34 22H44L51 12H61M11 4H5M24 22H18M55 4H49',
  UNDERTOW: 'M2 20H12L18 6H27L33 18H42L47 9H62M16 2V24M32 2V24M48 2V24',
  MISTBANK: 'M4 22V4M11 22V10M19 22V6M24 22V9M28 22V5M32 22V8M36 22V7M40 22V12M44 22V9M48 22V15M52 22V13M56 22V17M60 22V19',
  Gate: 'M3 15H8M13 15H18M23 15H28M33 15H38M43 15H48M53 15H61M4 23H20V5H40V23H60',
  Reverb: 'M3 23H61M6 23V3M12 23V14M17 23V6M21 23V11M25 23V8M29 23V13M33 23V10M37 23V14M41 23V13M45 23V18M49 23V16M53 23V20M57 23V19',
  Converter: 'M2 20H10V14H18V8H26V4H34V8H42V14H50V20H61',
  'Ping-pong': 'M4 5V21M60 5V21M10 9H54M48 4L54 9 48 14M54 17H10M16 12L10 17 16 22',
  Pendulum: 'M4 13C11 13 13 4 32 4S54 13 60 13C54 13 51 22 32 22S11 13 4 13M37 1L42 5 36 8M27 18L22 21 27 25',
  Restart: 'M5 4V21M59 4V21M10 10H53M47 5L53 10 47 15M53 17Q50 22 39 22H21Q13 22 10 17M9 22L10 17 16 18',
  Reverse: 'M5 4V21M59 4V21M54 10H11M17 5L11 10 17 15M11 17Q14 22 25 22H43Q51 22 54 17M55 22L54 17 48 18',
  'Double back': 'M4 4V22M60 4V22M9 19L37 4V14H25V22L54 6M46 5L54 6 51 13',
  Once: 'M6 5V21M58 5V21M12 13H52M45 7L52 13 45 19',
} satisfies Record<RackEffect | SweepPattern | 'Once', string>

const nativeArtwork = typeof CSS !== 'undefined' && CSS.supports('appearance: base-select') &&
  CSS.supports('selector(select::picker(select))')

/** Self-contained artwork. Text-only native pickers keep their original accessible names. */
export function optionDiagram(name: keyof typeof drawings, insideOption=false) {
  if (insideOption && !nativeArtwork) return nothing
  return html`<svg class="option-diagram" aria-hidden="true" viewBox="0 0 64 26" width="54" height="22" fill="none">
    <path d=${drawings[name]} stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>`
}
