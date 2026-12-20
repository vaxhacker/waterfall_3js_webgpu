import { html, svg } from 'lit'

// An etched channel letter stays on the barrel when the pair scales down.
function capsule(side: 'R' | 'L', transform: string) {
  return svg`<g transform=${transform} stroke="#060709" stroke-width="1.2">
    <rect x="61" y="-24" width="167" height="48" rx="7" fill="url(#barrel)"/>
    <rect x="171" y="-27" width="42" height="54" rx="5" fill="url(#boot)"/>
    <path d="M178-26v52M185-26v52M192-26v52M199-26v52M206-26v52" opacity=".72" stroke-width="3"/>
    <rect x="151" y="-25" width="6" height="50" rx="1" fill="url(#boot)"/>
    <path d="M159-22v44" stroke="#fff8"/>
    <rect x="81" y="-31" width="65" height="62" rx="4" fill="url(#barrel)"/>
    <rect x="91" y="-31" width="6" height="62" fill="url(#stripe)" stroke="none"/>
    <path d="M101-30v60M138-30v60M142-30v60" stroke="#101719"/>
    <text x="119" y="6" text-anchor="middle" font-family="system-ui" font-size="18"
      font-weight="700" stroke="none" fill="#e8e5d5">${side}</text>
    <rect x="3" y="-35" width="84" height="70" rx="14" fill="url(#nickel)"/>
    <rect x="5" y="-33" width="80" height="66" rx="12" fill="url(#mesh)" stroke="none"/>
    <path d="M4-4h83v8H4Z" fill="url(#lip)" stroke-width=".6"/>
    <rect x="12" y="-36" width="7" height="72" rx="2" fill="url(#nickel)"/>
    <rect x="75" y="-36" width="12" height="72" rx="3" fill="url(#nickel)"/>
    <path d="M78-34v68" stroke="#09101188"/>
  </g>`
}

export const capsules = html`<svg viewBox="0 0 204 330" aria-hidden="true">
  <defs>
    <linearGradient id="nickel" x1="0" x2="0" y2="1">
      <stop stop-color="#767878"/><stop offset=".09" stop-color="#c4c8c4"/>
      <stop offset=".23" stop-color="#fffff3"/><stop offset=".44" stop-color="#ceccc4"/>
      <stop offset=".62" stop-color="#7d7b75"/><stop offset=".89" stop-color="#383b3a"/>
      <stop offset=".96" stop-color="#8c8d85"/><stop offset="1" stop-color="#34363a"/>
    </linearGradient>
    <linearGradient id="barrel" x1="0" x2="0" y2="1">
      <stop stop-color="#15181a"/><stop offset=".12" stop-color="#51565a"/>
      <stop offset=".21" stop-color="#787d7e"/><stop offset=".32" stop-color="#484e51"/>
      <stop offset=".64" stop-color="#23282b"/><stop offset=".85" stop-color="#090b0d"/>
      <stop offset=".96" stop-color="#383b3b"/><stop offset="1" stop-color="#151718"/>
    </linearGradient>
    <linearGradient id="stripe" x1="0" x2="0" y2="1">
      <stop stop-color="#ba5026"/><stop offset=".21" stop-color="#ffc579"/>
      <stop offset=".54" stop-color="#f57935"/><stop offset=".85" stop-color="#892c10"/>
      <stop offset="1" stop-color="#dc5424"/>
    </linearGradient>
    <linearGradient id="boot" x1="0" x2="0" y2="1">
      <stop stop-color="#111414"/><stop offset=".23" stop-color="#42484c"/>
      <stop offset=".52" stop-color="#181b1d"/><stop offset="1" stop-color="#08090a"/>
    </linearGradient>
    <linearGradient id="lip" x1="0" x2="0" y2="1">
      <stop stop-color="#fffff1"/><stop offset=".42" stop-color="#a8a8a1"/>
      <stop offset="1" stop-color="#414546"/>
    </linearGradient>
    <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse">
      <path d="M0 0L5 5M0 5L5 0" stroke="#080b0f" stroke-width="2.8" stroke-dasharray="2.7 .8"/>
      <path d="M0 1L5 6M0 6L5 1" stroke="#fcf7dc66" stroke-width=".55"/>
    </pattern>
    <g id="joint">
      <circle r="27" fill="url(#barrel)" stroke="#060709" stroke-width="3"/>
      <circle r="19" fill="url(#nickel)"/>
      <circle r="16" fill="url(#boot)" stroke="#020206"/>
      <path d="M-7-4L0-8 7-4V4L0 8-7 4Z" stroke="#939592" stroke-width="1.4" fill="#090b0c"/>
    </g>
  </defs>
  <rect x="146" y="54" width="78" height="222" rx="23" fill="url(#barrel)" stroke="#07090c" stroke-width="3"/>
  <path d="M160 70v190M169 70v190M178 70v190M187 70v190" stroke="#0009" stroke-width="4"/>
  ${capsule('R', 'translate(27 50) rotate(48)')}
  ${capsule('L', 'translate(27 280) rotate(-48)')}
  <use href="#joint" x="175" y="115"/>
  <use href="#joint" x="175" y="215"/>
</svg>`
