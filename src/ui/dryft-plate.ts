import { html, svg } from 'lit'

// Drawn letters, so the plate looks the same without a Didone installed.
const letters = [
  [0, 'M0 0H17C29 0 35 8 35 20S29 40 17 40H0V38H4V2H0ZM11 2V38H16C23 38 27 32 27 20S23 2 16 2Z'],
  [43, 'M0 0H18C27 0 32 4 32 11C32 17 28 20 22 21L32 36Q33 38 37 38V40H27L15 21H11V38H15V40H0V38H4V2H0ZM11 2V19H16C21 19 24 16 24 11S21 2 16 2Z'],
  [83, 'M0 0H15V2H11L21 20L30 2H26V0H38V2H34L23 23V38H27V40H12V38H16V23L4 2H0Z'],
  [128, 'M0 0H29V10H27Q26 2 19 2H11V18H15Q19 18 20 13H22V26H20Q19 20 15 20H11V38H16V40H0V38H4V2H0Z'],
  [164, 'M0 0H34V10H32Q31 2 25 2H21V38H26V40H8V38H13V2H9Q3 2 2 10H0Z'],
] as const

/** The maker's plate, cut into brass. */
export const dryftPlate = html`<h1 aria-label="DRYFT, Etherite atmospheric engine"><svg viewBox="0 0 268 66" aria-hidden="true">
  <defs>
    <linearGradient id="brass" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#fff0c4"/><stop offset=".22" stop-color="#d8ab63"/>
      <stop offset=".5" stop-color="#a97a3c"/><stop offset=".74" stop-color="#d2a35b"/><stop offset="1" stop-color="#7b5427"/></linearGradient>
  </defs>
  <path d="M12 1H256q0 11 11 11V54q-11 0-11 11H12q0-11-11-11V12q11 0 11-11Z" fill="url(#brass)" stroke="#1d1008"/>
  <path d="M17 5H251q2 8 11 10V51q-9 2-11 10H17q-2-8-11-10V15q9-2 11-10Z" fill="none" stroke="#5d3c18" stroke-width=".9"/>
  ${letters.map(([x, d]) => svg`<svg x=${35 + x} y="8" width="40" height="42" overflow="visible" viewBox="0 0 44 46.2">
    <path d=${d} fill="#ffeebd" transform="translate(.7 1.2)"/><path d=${d} fill="#241207" fill-rule="evenodd"/></svg>`)}
  <text x="134" y="57.5">ETHERITE ATMOSPHERIC ENGINE</text>
  ${[[10, 33], [258, 33]].map(([x, y]) => svg`<svg x=${(x ?? 0) - 4} y=${(y ?? 0) - 4} width="8" height="8" viewBox="-4 -4 8 8">
    <circle r="3.1" fill="#8b6230" stroke="#2a180a" stroke-width=".7"/><path d="M-2 1.2 2-1.2" stroke="#1d1008" stroke-width="1"/></svg>`)}
</svg></h1>`
