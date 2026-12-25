import { svg } from 'lit'

/** The name as one squeeze of striped toothpaste for each stroke. */
const letters = [
  'M20 9A12 14.500 0 1 0 20.010 9Z', 'M44 38V9H52.500A8.700 8.700 0 0 1 52.500 26.400H44', 'M86 9H71V38H86M71 23.500H83.500', 'M99 38V9L117 38V9',
  'M146 9 153 38 161 16 169 38 176 9', 'M190 9V38', 'M204 9V38H209A14.500 14.500 0 0 0 209 9Z', 'M252 9H237V38H252M237 23.500H249.500',
].map((d) => svg`<path d=${d}/>`)
const tufts = Array.from({ length: 13 }, (_, i) => `M${10 + i * 19.500} 43V55h15V43Z`).join('')
export const openWideMark = svg`<svg viewBox="0 0 262 68" aria-hidden="true">
  <path class="tufts" d=${tufts}/><path class="stem" d="M-20 60H252"/><path class="sheen" d="M-20 57.500H250"/>
  <g class="shade" transform="translate(1 2.500)">${letters}</g><g class="paste">${letters}</g><g class="stripe">${letters}</g>
  <g class="gleam" transform="translate(-2.200 -2.400)">${letters}</g></svg>`
