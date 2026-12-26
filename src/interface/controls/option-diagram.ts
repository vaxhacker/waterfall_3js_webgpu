import { html, nothing } from 'lit'
import type { RackEffect } from '../../simulation/sound/mixer/effect-chains'
import type { SweepPattern } from '../../simulation/scenes/crossfader/sweep'

const drawings = {
  EQ: 'M3 14H12C20 14 18 4 24 4S28 14 35 14S39 21 45 21S49 14 57 14H61',
  Glue: 'M5 22 28 11 58 5M28 11V22M19 22H36',
  Tape: 'M22 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM58 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM14 12h.2M50 12h.2M14 20l9 3h18l9-3M28 18h8',
  BLKH0LE: 'M43 13a11 11 0 1 1-22 0 11 11 0 1 1 22 0 M20 9C-20 14 13 21 45 16S61 8 44 8 M38 13a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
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
