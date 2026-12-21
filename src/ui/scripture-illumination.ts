import { html, svg } from 'lit'

// Stationary engraved plates. Compound paths keep hundreds of index marks
// out of the DOM and out of the audio-rate update path.
function point(i: number, count: number, radius: number) {
  const a = 2 * Math.PI * i / count
  return (radius * Math.sin(a)).toFixed(2) + ' ' + (-radius * Math.cos(a)).toFixed(2)
}

function ticks(count: number, inner: number, outer: number, major = 1) {
  return Array.from({ length: count }, (_, i) =>
    'M' + point(i, count, i % major ? inner + (outer - inner) * .52 : inner) + 'L' + point(i, count, outer),
  ).join('')
}

function star(count: number, a: number, b: number) {
  return 'M' + Array.from({ length: 2 * count }, (_, i) => point(i, 2 * count, i % 2 ? b : a)).join('L') + 'Z'
}

const engraving = ticks(120, 43, 48, 5)
const solar = ticks(48, 17, 26, 4)
const compass = star(8, 34, 19)
const sun = star(12, 24, 15)

// Mirrored woodcuts flank the type. All the ornament is static.
const leaves = 'M-21-16Q-13-14-14-21C-16-15-23-20-21-16ZM-21-13Q-17-11-20-5Q-25-7-21-13ZM-12-21Q-7-25-4-21Q-11-17-12-21ZM-22-22L-17-20-19-18Z'
export const filigree = html`<svg viewBox="-26 -26 52 52" aria-hidden="true"><rect
  x="-25" y="-25" width="50" height="50" fill="#6b1618" stroke="#3e130f" stroke-width="2"/><rect
  x="-23" y="-23" width="46" height="46" fill="none" stroke="#edbc60"/><path
  d=${sun} fill="#1a3732" stroke="#b79851" stroke-width=".7"/><g fill="#ffd887">${[0,90,180,270].map(a =>
    svg`<path d=${leaves} transform=${'rotate(' + a + ')'}/>`)}</g></svg>`

export const ribbon = html`<svg class="ribbon" viewBox="0 0 24 67" aria-hidden="true">
  <path d="M0 0H24V67L12 57 0 67Z" fill="#4f1413"/>
  <path d="M1 0H23V65L12 56 1 65Z" fill="#9a2622"/>
  <path d="M4 0V57L12 51 20 57V0M2 0V61L12 53 22 61V0" stroke="#edb361" stroke-width=".7" fill="none"/>
  <path d="M9 15H15L13.5 18V23H16L18 22V27L16 26H13.5V36L15 39H9L10.5 36V26H8L6 27V22L8 23H10.5V18Z" fill="#ffdc92"/>
  <path d="M9 45L12 42 15 45 12 48Z" fill="#f7c376"/>
</svg>`

export const initial = html`<span class="initial" aria-hidden="true">
  ${filigree}
  <svg viewBox="-26 -26 52 52">
    <circle r="18" fill="#162e25" stroke="#dba965" stroke-width=".8"/>
    <path fill="#ffdb8b" d="M10-14L9-5C5-15-8-14-7-8C-6-3 11-4 11 5C11 15 2 18-8 13L-11 15V5C-6 16 7 15 6 9C5 2-11 4-11-6C-11-13-5-17 7-13Z"/>
    <path stroke="#74501d" stroke-width=".7" d="M-9-8C-9 1 10-2 9 8" fill="none"/>
  </svg>
</span>`

// Open Bible and a radiant cross between acanthus scrolls.
const vine = svg`<g stroke="currentColor" stroke-linejoin="round" stroke-width=".9">
  <path fill="none" d="M23 15C37 11 55-13 72-3C61-1 57 13 44 11C37 10 41 3 44 6
    M49 3C37 7 28 3 31-6C34-12 43-9 41-5C40-2 36-2 36-6
    M54-3C46-4 43-10 46-13C48-15 52-13 50-11
    M50 11Q56 8 63 9T74 5M58-5Q68-10 76-4L83-4"/>
  <path fill="currentColor" stroke="none" d="M28 11Q28 4 38 5Q34 10 28 11ZM33 3Q25 2 28-11Q25-4 32-9Q27-2 33 3Z
    M55-4Q48-10 60-12Q63-12 65-15Q64-7 55-4ZM47 12Q50 13 55 17Q44 19 40 12L45 14Z
    M61 4Q67-4 79 1Q75 5 68 3L63 6ZM74-4L79-7 82-4 79-1Z"/>
</g>`
export const seal = html`<svg class="seal" viewBox="-83 -30 166 60" aria-hidden="true">
  ${vine}<g transform="scale(-1 1)">${vine}</g>
  <g fill="none" stroke="currentColor">
    <path d=${solar} stroke-width="1.1" transform="translate(0 -3)"/>
    <circle cy="-3" r="15" stroke-width=".7"/>
    <path fill="currentColor" stroke="none" d="M-3-16H3L1.5-13V-8H6L9-9V-4L6-5H1.5V9H-1.5V-5H-6L-9-4V-9L-6-8H-1.5V-13Z"/>
    <path fill="#2b1011" d="M0 12Q12 5 22 8L30 23Q12 21 4 26Q0 29-4 26Q-12 21-30 23L-22 8Q-12 5 0 12Z"/>
    <path fill="currentColor" stroke="none" d="M1 11Q10 4 19 5L26 20Q10 18 1 23ZM-1 11Q-10 4-19 5L-26 20Q-10 18-1 23Z"/>
    <path stroke="#3b2313" d="M3 12Q11 7 18 8M3 15Q11 10 19 11M3 18Q11 13 20 14M-3 12Q-11 7-18 8M-3 15Q-11 10-19 11M-3 18Q-11 13-20 14"/>
  </g>
</svg>`

export function register(label: 'Chapter' | 'Verse', value: number) {
  return html`<svg viewBox="-56 -56 112 112" class="wheel" aria-label=${label + ' ' + value} role="img">
    <circle r="53" fill="#0f100b" stroke="#7f542c" stroke-width=".8"/>
    <circle r="50.5" fill="none" stroke="#cd9651" stroke-width="2.4"/>
    <circle r="42" fill="#1e2016" stroke="#815529" stroke-width=".6"/>
    <g fill="none" stroke="#dfa155">
      <path d=${engraving} stroke-width=".94"/>
      <circle r="35"/>
      <path d=${compass} stroke-width=".7"/>
      <path d=${compass} transform="rotate(22.5)" stroke-width=".6"/>
      <circle r="29.3" stroke-width=".5"/>
    </g>
    <g transform=${'rotate(' + (value % 60) * 6 + ')'}>
      <path d="M-4-51L0-39 4-51Z" fill="#ffb754" stroke="#532b0d"/>
      <circle cy="-46" r="1.2" fill="#fff2ae"/>
    </g>
    <path d="M-28 -11H28L25 16H-25Z" fill="#090e0b" stroke="#a3773a"/>
    <path d="M-19-15H19M-13-18H13M-11 20H11" stroke="#ebb261" stroke-width=".9"/>
    <text y="11" class="digit" style=${value >= 100 ? 'font-size:21px' : ''}>${String(value).padStart(2, '0')}</text>
    <path d="M-25 26H25L29 32 25 38H-25L-29 32Z" fill="#23190d" stroke="#bb8a46"/>
    <text y="35.5" class="legend">${label.toUpperCase()}</text>
  </svg>`
}

export const press = svg`<path d="M0 5V0H9 M301 0H310V5 M310 103V108H301 M9 108H0V103" stroke="#dda662" stroke-width="1.5"/>`
