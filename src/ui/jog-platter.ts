import { svg } from 'lit'

// Keep the reflections and index light in the fixed chassis. Only the
// spindle, the cut-outs and the label turn with the audio transport.
const steel = svg`<defs>
  <linearGradient id="metal" x1="0" y1=".16" x2=".9" y2=".88">
    <stop stop-color="#8a8478"/><stop offset=".18" stop-color="#ebe8d9"/><stop offset=".29" stop-color="#b7b5aa"/>
    <stop offset=".5" stop-color="#f8f4e6"/><stop offset=".68" stop-color="#c4bfb2"/><stop offset=".83" stop-color="#8b897e"/>
    <stop offset="1" stop-color="#f6f3e9"/>
  </linearGradient>
  <radialGradient id="pin" cx=".29" cy=".21" r=".85">
    <stop stop-color="white"/><stop offset=".52" stop-color="#aca99b"/><stop offset=".8" stop-color="#625d53"/><stop offset="1" stop-color="#d2cdb9"/>
  </radialGradient>
  <radialGradient id="rubber">
    <stop stop-color="#343733"/><stop offset=".84" stop-color="#242522"/>
    <stop offset=".91" stop-color="#57594e"/><stop offset=".94" stop-color="#151614"/><stop offset="1" stop-color="#080907"/>
  </radialGradient>
  <linearGradient id="glint" x1=".75" y1="0" x2=".25" y2="1">
    <stop stop-color="#181a1f" stop-opacity="0"/><stop offset=".32" stop-color="#ccd5da" stop-opacity=".04"/>
    <stop offset=".45" stop-color="#e8eeff" stop-opacity=".26"/><stop offset=".55" stop-color="#f1f9ff" stop-opacity=".02"/>
    <stop offset=".68" stop-color="#bed1df" stop-opacity=".19"/><stop offset=".9" stop-color="#171818" stop-opacity="0"/>
  </linearGradient>
  <mask id="cuts" maskUnits="userSpaceOnUse" x="-110" y="-110" width="220" height="220">
    <circle r="99" fill="white"/>
    ${[0,120,240].map(a => svg`<path transform="rotate(${a})" fill="black"
      d="M-60 -61Q0 -109 60 -61Q69 -53 61 -46L32 -27Q28 -24 20 -28Q0 -40 -20 -28Q-28 -24 -32 -27L-61 -46Q-69 -53 -60 -61Z"/>`)}
  </mask>
</defs>`

const rim = svg`<circle r="109" fill="url(#rubber)" stroke="#0a0909" stroke-width="3"/>
  <circle r="104" fill="none" stroke="#e3ddca" stroke-opacity=".68" stroke-dasharray="1 4.445" stroke-width="4"/>
  <circle r="101" fill="none" stroke="#110f0e" stroke-width="3"/>`

const spindle = svg`<circle r="7" fill="#0e0f0c" stroke="#eee7ce" stroke-width=".6"/>
  <circle r="4.7" fill="url(#pin)" stroke="#070605"/>`

const index = svg`<path d="M-6 -115H6L0 -106Z" fill="#ff8038" stroke="#2b160a"/>`

export const reelFace = svg`<svg viewBox="-116 -116 232 232" aria-hidden="true">
  ${steel}${rim}
  <circle r="97" fill="#211a13"/><circle r="83" fill="#74411f" stroke="#c37c3c"/>
  ${Array.from({length:21}, (_, i) => svg`<circle r=${39 + 2 * i} fill="none" stroke="#100d09" stroke-opacity=".59"/>`)}
  <g class="rotor">
    <g mask="url(#cuts)">
      <circle r="99" fill="url(#metal)"/>
      ${[98,94,91,37,30,28].map(r => svg`<circle r=${r} fill="none" stroke="#423e37" stroke-opacity=".6"/>`)}
      <path d="M-5 38H5L9 96H-9Z" fill="#cf4f1d"/>
      ${[0,120,240].map(a => svg`<g transform="rotate(${a})">
        <path d="M-1 -99H1V-92H-1Z" fill="#463e36"/>
        <circle cy="-25" r="3.2" fill="#1c1d19" stroke="#fff" stroke-opacity=".72"/>
        <path d="M-1.4 -23L1.4 -27" stroke="#777064"/>
      </g>`)}
      <g fill="#2b2c27" font-family="Arial,sans-serif" font-size="9" font-weight="bold" text-anchor="middle">
        <text transform="rotate(60)" y="-68" letter-spacing="1.2">W F</text>
        <text transform="rotate(-60)" y="-68">120</text>
      </g>
    </g>
    <circle r="20" fill="url(#rubber)"/><circle r="14" fill="url(#metal)"/>${spindle}
  </g>
  ${index}
</svg>`

export const recordFace = svg`<svg viewBox="-116 -116 232 232" aria-hidden="true">
  ${steel}${rim}
  <circle r="99" fill="#0b0b10" stroke="#858499"/>
  ${Array.from({length:46}, (_, i) => svg`<circle r=${40 + i * 1.25} fill="none" stroke="#555362"
    stroke-width=${i % 12 === 0 ? 1.25 : .48} stroke-opacity=${i % 12 === 0 ? .66 : .45}/>`)}
  <circle r="98" fill="url(#glint)"/>
  <g class="rotor">
    <path d="M-1 -98H1L2 -81H-2Z" fill="#ffe3a1"/>
    <circle r="37" fill="#e36a30" stroke="#ffb363" stroke-width=".8"/>
    <path d="M-36 0A36 36 0 0 0 36 0L18 -12 6 3 -6 -5 -24 7Z" fill="#882c19"/>
    <circle r="31" stroke="#ffdd9a" stroke-width=".7" fill="none"/>
    <g font-family="Arial,sans-serif" text-anchor="middle" fill="#fff2cd" font-weight="bold">
      <text y="-13" font-size="9" letter-spacing="1">FALLS</text>
      <text y="20" font-size="7" letter-spacing=".5">33 ⅓</text>
    </g>
    ${spindle}
  </g>
  ${index}
</svg>`
