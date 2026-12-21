import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'

// One set of electrode shapes, in the same local coordinates as the glass.
// Unlit cathodes remain visible behind the active numeral.
const wire = [
  'M25 19C8 19 8 65 25 65S42 19 25 19Z',
  'M16 28L25 19V65',
  'M13 31C14 14 37 16 37 31C37 44 13 49 13 65H37',
  'M13 20H36L21 40C40 36 43 65 24 65Q14 65 12 54',
  'M32 65V19L11 51H39',
  'M36 20H16L14 41C21 34 37 36 37 51C37 68 16 70 12 55',
  'M33 19C21 29 13 43 13 52C13 69 37 69 37 52C37 37 18 36 13 49',
  'M12 20H38Q24 41 20 65',
  'M25 40C10 35 12 19 25 19S40 35 25 40C8 46 10 65 25 65S42 46 25 40Z',
  'M17 65C29 55 37 41 37 32C37 15 13 15 13 32C13 47 32 48 37 35',
]

export const tubeParts = html`<svg aria-hidden="true" width="0" height="0" style="position:absolute">
  <defs>
    <linearGradient id="borosilicate">
      <stop stop-color="#756e62"/><stop offset=".035" stop-color="#302e2d"/>
      <stop offset=".09" stop-color="#765f50"/><stop offset=".18" stop-color="#261e1a"/>
      <stop offset=".78" stop-color="#241711"/><stop offset=".92" stop-color="#51392e"/>
      <stop offset=".97" stop-color="#231f1e"/><stop offset="1" stop-color="#857973"/>
    </linearGradient>
    <linearGradient id="brass">
      <stop stop-color="#392b22"/><stop offset=".18" stop-color="#b17945"/>
      <stop offset=".28" stop-color="#f1d395"/><stop offset=".45" stop-color="#7b563c"/>
      <stop offset=".76" stop-color="#402419"/><stop offset=".96" stop-color="#99714d"/>
      <stop offset="1" stop-color="#342016"/>
    </linearGradient>
    <radialGradient id="discharge">
      <stop stop-color="#ff5102" stop-opacity=".12"/>
      <stop offset=".62" stop-color="#fa4600" stop-opacity=".31"/>
      <stop offset="1" stop-color="#ff4400" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glint" x2="0" y2="1">
      <stop stop-color="#fffbe3" stop-opacity=".76"/>
      <stop offset=".3" stop-color="#ffe0ba" stop-opacity=".07"/>
      <stop offset="1" stop-color="#ffe0ba" stop-opacity=".22"/>
    </linearGradient>
    <pattern id="anode" width="6" height="3.46" patternUnits="userSpaceOnUse">
      <path d="M0 0h1l1 1.73h2L5 0h1M1 3.46l1-1.73M4 1.73l1 1.73"
        stroke="#1b0b00" fill="none" stroke-width=".5"/>
    </pattern>
    <g id="tube">
      <path d="M3 72V23Q3 2 25 2T47 23V72Q47 80 25 80T3 72Z"
        fill="url(#borosilicate)" stroke="#84776d" stroke-width=".6"/>
      <ellipse cx="25" cy="42" rx="24" ry="39" fill="url(#discharge)"/>
      <path d="M9 13V74M41 13V74M24 13V71M29 13V71M13 17V69M37 17V69"
        stroke="#de9b6f" stroke-opacity=".26" stroke-width=".9"/>
      <path d="M7 14Q25 12 43 14M7 70Q25 72 43 70"
        stroke="url(#brass)" stroke-width="2" fill="none"/>
      <path d=${wire.join(' ')} fill="none" stroke="#ffbc7f" stroke-opacity=".21" stroke-width=".85"/>
    </g>
    <g id="seal">
      <rect x="7" y="14" width="36" height="56" fill="url(#anode)" opacity=".57"/>
      <path d="M6 23Q7 6 23 6Q10 9 10 28V55L7 64Z" fill="url(#glint)"/>
      <path d="M41 19Q41 13 36 10Q44 13 44 27L43 68L41 69Z" fill="url(#glint)"/>
      <path d="M12 8Q19 2 32 5M5 27V54" stroke="#fff8d9" stroke-width=".9" opacity=".66" fill="none"/>
      <path d="M11 72V79M18 72V80M25 72V80M32 72V80M39 72V79" stroke="#db8b45" stroke-width="2"/>
      <rect x="3" y="77" width="44" height="7" rx="3" fill="url(#brass)" stroke="#170f0c"/>
      <path d="M4 78H46" stroke="#d1a377" opacity=".7"/>
      <rect x="1" y="82" width="48" height="4" rx="2" fill="#171716" stroke="#433732"/>
    </g>
  </defs>
</svg>`

export function nixies(value: number, unit: 'BPM' | 'Hz' | 'Swing %', legend = '') {
  const rounded = Math.round(value)
  const digits = String(rounded).padStart(unit === 'Swing %' ? 2 : 3, '0')
  const label = unit === 'BPM' ? `Audio tempo ${rounded} BPM · ${legend} per beat`
    : unit === 'Hz' ? `Root pitch ${rounded} Hz · ${legend}` : `Swing ${rounded}%`
  // Keep the mesh, hot wires and reflection layers still during unrelated edits.
  return guard([label], () => html`<div class="counter" role="img" aria-label=${label}>
    <div class="bulbs">
      ${Array.from(digits, digit => html`<svg viewBox="0 0 50 88" aria-hidden="true">
        <use href="#tube"/>
        <g stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d=${wire[+digit]} stroke="#ff2500" stroke-width="10" opacity=".15"/>
          <path d=${wire[+digit]} stroke="#ff3a00" stroke-width="6" opacity=".45"/>
          <path d=${wire[+digit]} stroke="#ff7c20" stroke-width="3.9"/>
          <path d=${wire[+digit]} stroke="#fff29a" stroke-width="2.2"/>
        </g>
        <use href="#seal"/>
      </svg>`)}
    </div>
    <div class="unit">${unit}<span>${legend}</span></div>
  </div>`)
}
