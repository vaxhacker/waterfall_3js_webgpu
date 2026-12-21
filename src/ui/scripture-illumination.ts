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

export const initial = html`<svg viewBox="-28 -28 56 56" width="50" height="50" aria-hidden="true">
  <rect x="-26.5" y="-26.5" width="53" height="53" rx="1" fill="#0b1010" stroke="#d79956"/>
  <path fill="#472014" stroke="#b67338" d=${sun}/>
  <path fill="#e5aa64" d="M-24-24h11l-11 11ZM24-24H13l11 11ZM-24 24h11l-11-11ZM24 24H13l11-11Z"/>
  <circle r="19.5" fill="#102a23" stroke="#f4cb7f" stroke-width=".85"/>
  <path stroke="#c98b4e" stroke-width=".5" d=${ticks(36, 16, 18, 3)}/>
  <path fill="#ffdb8b" d="M10-14L9-5C5-15-8-14-7-8C-6-3 11-4 11 5C11 15 2 18-8 13L-11 15V5C-6 16 7 15 6 9C5 2-11 4-11-6C-11-13-5-17 7-13Z"/>
</svg>`

/** A prism, a watching eye, and a waterfall flowing from its lower edge. */
export const seal = html`<svg class="seal" viewBox="-83 -30 166 60" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width=".8">
    <path d="M-83 0H-17M17 0H83M-71-3H-30M30-3H71M-71 3H-30M30 3H71"/>
    <path d="M-52 0l6-6 6 6-6 6ZM52 0l-6-6-6 6 6 6Z" fill="#121c19"/>
    <path d=${solar} stroke-width="1.15"/>
    <circle r="20" stroke-width=".6"/>
    <circle r="15" stroke-width=".6"/>
    <path d="M-17 9L0-20 17 9ZM-11 0Q0-11 11 0Q0 11-11 0Z" fill="#151915"/>
    <circle r="4" fill="currentColor"/>
    <circle r="2" fill="#141910"/>
    <path d="M-5 8v13l-3 3M-2.5 8v17M0 8v21M2.5 8v17M5 8v13l3 3"/>
  </g>
  <path fill="currentColor" d="M-77-4l2 3 3 1-3 1-2 3-2-3-3-1 3-1ZM77-4l2 3 3 1-3 1-2 3-2-3-3-1 3-1Z"/>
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
    <text y="11" class="digit">${String(value).padStart(2, '0')}</text>
    <path d="M-25 26H25L29 32 25 38H-25L-29 32Z" fill="#23190d" stroke="#bb8a46"/>
    <text y="35.5" class="legend">${label.toUpperCase()}</text>
  </svg>`
}

export const press = svg`<path d="M0 5V0H9 M301 0H310V5 M310 103V108H301 M9 108H0V103" stroke="#dda662" stroke-width="1.5"/>`
