/** Field Recorder microphone illustrations. One 44 by 84 view box per capsule. */
import { svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'

/** Colors and grilles that the drawings share. Put them once in each shadow root. */
export const micInks = svg`<defs>
  <linearGradient id="chrome"><stop offset="0" stop-color="#5d6468"/><stop offset=".18" stop-color="#e9eef0"/><stop offset=".42" stop-color="#a9b1b5"/><stop offset=".6" stop-color="#f7fafb"/><stop offset=".82" stop-color="#8a9296"/><stop offset="1" stop-color="#3e4447"/></linearGradient>
  <linearGradient id="black"><stop offset="0" stop-color="#101112"/><stop offset=".25" stop-color="#686c70"/><stop offset=".5" stop-color="#2b2e30"/><stop offset="1" stop-color="#0a0b0b"/></linearGradient>
  <linearGradient id="nickel"><stop offset="0" stop-color="#6f675a"/><stop offset=".22" stop-color="#eae2d1"/><stop offset=".5" stop-color="#b3a996"/><stop offset=".8" stop-color="#efe7d7"/><stop offset="1" stop-color="#544d42"/></linearGradient>
  <linearGradient id="skin"><stop offset="0" stop-color="#74787a"/><stop offset=".35" stop-color="#d9dcdd"/><stop offset="1" stop-color="#686c6e"/></linearGradient>
  <linearGradient id="orange"><stop offset="0" stop-color="#7e2f08"/><stop offset=".3" stop-color="#ff9a52"/><stop offset=".6" stop-color="#e4631b"/><stop offset="1" stop-color="#6d2806"/></linearGradient>
  <radialGradient id="ball" cx=".35" cy=".3"><stop offset="0" stop-color="#989ea2"/><stop offset=".5" stop-color="#43484b"/><stop offset="1" stop-color="#101213"/></radialGradient>
  <radialGradient id="bowl" cx=".4" cy=".35"><stop offset="0" stop-color="#eef6f7" stop-opacity=".95"/><stop offset=".7" stop-color="#a3b7ba" stop-opacity=".85"/><stop offset="1" stop-color="#5e7074" stop-opacity=".95"/></radialGradient>
  <pattern id="mesh" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H2.4M0 0V2.4" stroke="#0009" stroke-width=".7"/></pattern>
  <pattern id="holes" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.3" r=".75" fill="#000a"/></pattern>
</defs>`

const pole = svg`<path d="M22 84V70" stroke="#2b2e30" stroke-width="2.4"/>`
const lines = (count: number, from: number, step: number, draw: (at: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(from + i * step)).join('')

const drawings = [
  svg`<circle cx="22" cy="42" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 4" opacity=".6"/>`,
  // Old dynamic
  svg`${pole}<path d="M14 62h16l-3 9H17z" fill="url(#chrome)" stroke="#222b"/><rect x="7" y="10" width="30" height="53" rx="14" fill="url(#chrome)" stroke="#222"/>
    <path d=${lines(6, 12, 4, x => `M${x} 16v41`)} stroke="#0009" stroke-width="1.2"/>
    <path d="M7.5 32h29v8h-29z" fill="url(#chrome)" stroke="#2229" stroke-width=".7"/><path d="M20 11h4v51h-4z" fill="url(#chrome)" stroke="#2228" stroke-width=".5"/>`,
  // Ribbon
  svg`${pole}<path d="M11 66h22v4H11z" fill="url(#black)"/><path d="M8 26 14 9h16l6 17v27l-6 13H14L8 53z" fill="url(#nickel)" stroke="#3a342b"/>
    <path d="M11 27 16 13h12l5 14v7H11zM11 45h22v7l-5 10H16l-5-10z" fill="#4a443a"/><path d="M11 27 16 13h12l5 14v7H11zM11 45h22v7l-5 10H16l-5-10z" fill="url(#holes)"/>
    <rect x="18" y="37" width="8" height="5" rx="1" fill="#8c2218"/>`,
  // Tube
  svg`${pole}<rect x="11" y="33" width="22" height="38" rx="3" fill="url(#nickel)" stroke="#3a342b"/><path d="M11 10q11-9 22 0v24H11z" fill="#8c8f90"/>
    <path d="M11 10q11-9 22 0v24H11z" fill="url(#mesh)" stroke="#3a3d3e"/><path d="M22 5v29M10.5 21h23" stroke="#d9dddf" stroke-width="1.6"/>
    <rect x="10" y="32" width="24" height="4" fill="url(#chrome)" stroke="#2226" stroke-width=".5"/><circle cx="22" cy="46" r="3" fill="#b02418"/><path d="M11 63h22" stroke="#0005"/>`,
  // Modern studio
  svg`${pole}<rect x="15" y="25" width="14" height="46" rx="2.5" fill="url(#chrome)" stroke="#2c3032"/><path d="M15 27V12q7-6 14 0v15z" fill="#6a7174"/>
    <path d="M15 27V12q7-6 14 0v15z" fill="url(#mesh)" stroke="#2c3032"/><path d="M15 27h14M15 31h14M15 34h14" stroke="#0007"/><path d="M18 53h8" stroke="#0006" stroke-width="2"/>`,
  // Quiet omni
  svg`<path d="M22 84V34" stroke="#2b2e30" stroke-width="2"/><rect x="17.4" y="16" width="9.2" height="36" rx="1.6" fill="url(#black)" stroke="#000"/>
    <path d="M17 17q0-11 5-13 5 2 5 13z" fill="url(#chrome)" stroke="#2c3032" stroke-width=".7"/><path d="M17.4 22h9.2M17.4 24.5h9.2" stroke="#d6dadb" stroke-width=".8"/>`,
  // Shotgun
  svg`<path d="M22 84V58" stroke="#2b2e30" stroke-width="2.4"/><rect x="17" y="1" width="10" height="64" rx="1.8" fill="url(#black)" stroke="#000"/>
    <path d=${lines(13, 5, 3.1, y => `M18.5 ${y.toFixed(1)}h2.5M23 ${y.toFixed(1)}h2.5`)} stroke="#000" stroke-width="1.6"/><path d="M17 47.5h10M17 60h10" stroke="#c7ccce"/>`,
  // Pocket stereo
  svg`<g fill="url(#chrome)" stroke="#222"><rect x="19" y="4" width="6.4" height="22" rx="2" transform="rotate(45 22 18)"/><rect x="19" y="4" width="6.4" height="22" rx="2" transform="rotate(-45 22 18)"/></g>
    <g fill="url(#mesh)"><rect x="19" y="4" width="6.4" height="9" rx="2" transform="rotate(45 22 18)"/><rect x="19" y="4" width="6.4" height="9" rx="2" transform="rotate(-45 22 18)"/></g>
    <rect x="10" y="26" width="24" height="54" rx="4" fill="url(#black)" stroke="#000"/><rect x="13.5" y="33" width="17" height="14" rx="1.5" fill="#cfe2c8"/>
    <path d="M15.5 38h9M15.5 42h13" stroke="#28402a" stroke-width="1.6"/><circle cx="22" cy="58" r="5" fill="#c3281b" stroke="#000"/><path d="M15 70h3M20.5 70h3M26 70h3" stroke="#9aa0a3" stroke-width="2"/>`,
  // Dummy head
  svg`<path d="M22 84v-8" stroke="#2b2e30" stroke-width="2.4"/><path d="M8 76q0-11 14-11t14 11z" fill="url(#skin)" stroke="#4b4f51" stroke-width=".7"/><path d="M16 52h12v15H16z" fill="url(#skin)"/>
    <path d="M8.5 28q-4-3-3.5 3 .5 8 5 9zM35.5 28q4-3 3.5 3-.5 8-5 9z" fill="#a4a8aa" stroke="#4b4f51"/>
    <path d="M8 27Q8 5 22 5t14 22q0 15-5 24-4 7-9 7t-9-7Q8 42 8 27z" fill="url(#skin)" stroke="#4b4f51"/><path d="M13 27q3.5-2.5 7 0M24 27q3.5-2.5 7 0M22 28q-1 8-3 10 3 2 6 0M18 46q4 2 8 0" stroke="#4b4f51" fill="none"/>`,
  // 360 ball
  svg`<path d="M22 84V44" stroke="#2b2e30" stroke-width="3"/><circle cx="22" cy="26" r="19" fill="url(#ball)" stroke="#000"/>
    <g fill="#0b0c0c" stroke="#b4babd">${repeat(
      [
        [22, 10],
        [10.5, 17],
        [33.5, 17],
        [22, 25],
        [8.5, 31],
        [35.5, 31],
        [16, 39],
        [28, 39],
      ] as const,
      ([x, y]) => svg`<circle cx=${x} cy=${y} r="3.2"/>`,
    )}</g>`,
  // Hydrophone
  svg`<path d="M22 0q-3 10 1 18t-1 16" stroke="#16181a" stroke-width="2.4" fill="none"/><path d="M18 30h8v8h-8z" fill="url(#chrome)" stroke="#222"/>
    <path d="M15 40q0-3 7-3t7 3v26q0 9-7 9t-7-9z" fill="url(#orange)" stroke="#5b2105"/><path d="M15 47h14M15 51h14" stroke="#0005" stroke-width="1.4"/>`,
  // Contact mic
  svg`<path d="M22 0q8 12 1 20t0 20" stroke="#a02418" stroke-width="2.2" fill="none"/><circle cx="22" cy="54" r="17" fill="#d8b45c" stroke="#7d6320"/>
    <circle cx="22" cy="54" r="11" fill="#eef0ec" stroke="#a9aca6"/><circle cx="22" cy="45.5" r="2" fill="#b0b5b5"/><circle cx="31" cy="60" r="2" fill="#8a6d24"/>`,
  // Dish
  svg`<path d="M22 84V50" stroke="#2b2e30" stroke-width="3"/><ellipse cx="22" cy="28" rx="20" ry="26" fill="url(#bowl)" stroke="#4c5d60"/><ellipse cx="22" cy="28" rx="12" ry="16" fill="none" stroke="#fff8"/>
    <path d="M22 28 9 42M22 28l14 13M22 28V8" stroke="#4c5d60"/><rect x="18.5" y="21" width="7" height="13" rx="2" fill="url(#black)"/>`,
]
const faces = [0, 2, 3, 1, 5, 4, 6, 5, 7, 9, 10, 11, 8, 12]
export function micDrawing(kind: number) {
  const id = Math.round(kind)
  if (id === 4)
    return svg`${pole}<rect x="15" y="5" width="14" height="68" rx="4" fill="url(#nickel)" stroke="#27231e"/>
    <rect x="15" y="6" width="14" height="16" rx="3" fill="url(#mesh)"/><path d="M15 24h14M16 62h12" stroke="#57402e" stroke-width="2"/>
    <circle cx="22" cy="39" r="2.3" fill="#3b6275"/>`
  return drawings[faces[id] ?? 0] ?? drawings[0]!
}
