import { html, svg } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'

// Short scale markings shared by the knobs and the optional response view.
export const freqLabel = (x: number) => (x < 1000 ? String(x) : x / 1000 + 'k')

// A stamped brass plate and the same three drops in the glass of the scope.
export const nameplate = html`<div class="nameplate" aria-hidden="true">
  <svg viewBox="0 0 52 38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
    <path d="M3 5H26Q34 5 34 14V25M7 10H23Q29 10 29 16V26M11 15H21Q24 15 24 20V25
      M39 9V24M44 4V21M4 30q5-4 10 0t10 0 10 0 10 0M11 35q5-4 10 0t10 0 10 0"/>
  </svg>${brand.company}
</div>`

// Draw inside the filter plot so the scenery and the grid share one scale.
// There are no moving pixels in the landscape. Only the amber trace measures gain.
export const falls = svg`<g aria-hidden="true" class="falls">
  <path d="M36 72 90 59 115 63 169 32 197 46 224 27 264 51 295 53 311 63 462 58 535 22
    564 32 586 24 656 66 714 54 763 73V123H36Z" opacity=".31"/>
  <path d="M45 78 123 54 153 68 223 46 281 71 309 75V39L369 27 411 31 458 18 531 28
    538 44 597 49 608 69 694 48 757 65V123H45Z" opacity=".4"/>
  <path d="M282 39h60c14 0 16 4 15 19-1 30-7 48 9 60h-91c21-29 11-41 22-67 4-9 1-10-15-12
    M381 76h68q18 0 16 10c-3 14 8 14 18 32H362q15-9 17-23t2-19
    M509 39h34c-10 6-9 19-7 35s-3 36 11 44h-64c18-22 19-48 18-62q-1-15 8-17"/>
  <path fill="#05121a" d="M303 39q13 8 2 32t-8 43q0-33 13-52t-7-23M325 40q9 19-3 42t-7 31q-10-9 1-32t9-41
    M340 42q13 8 0 48l1 18q-7-11-1-32t0-34M397 79q13 8-5 31l-3 6q25-26 8-37
    M428 79q-9 9 1 34-17-21-1-34M521 41q-13 31-4 64-19-19 4-64"/>
  ${[70, 96, 136, 195, 227, 251, 268, 369, 389, 489, 557, 581, 603, 653, 687, 715].map((x, i) =>
    svg`<path transform="translate(${x} ${i > 6 && i < 11 ? 82 : 98}) scale(${0.6 + (i % 3) * .28})"
      d="M0-58 9-33 4-35 15-15 7-17 21 0H-20L-8-17 -15-15 -4-35 -9-33Z"/>`)}
  <path d="M77 119q77-19 167-1 21-16 45-7t45 0 32 1 32 1 52 0 47 0 44-4 48 4 130 4l-25 5H91Z"/>
  <path fill="none" d="M191 129h110m8 0h61m12 0h155m6 0h39m-331 4h66m16 0h110m30 0h46"/>
</g>`
