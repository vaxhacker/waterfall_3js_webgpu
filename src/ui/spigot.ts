import { svg } from 'lit'

// The elbow turns a straight reflection through 90 degrees. The last
// highlight on the barrel becomes the left highlight on the outlet.
const brass = svg`
  <stop stop-color="#341f0d"/><stop offset=".06" stop-color="#cb843f"/>
  <stop offset=".16" stop-color="#ffdc98"/><stop offset=".22" stop-color="#fff7d2"/>
  <stop offset=".26" stop-color="#edbe6f"/><stop offset=".44" stop-color="#be7226"/>
  <stop offset=".49" stop-color="#a46121"/><stop offset=".51" stop-color="#684016"/>
  <stop offset=".7" stop-color="#3f200c"/><stop offset=".89" stop-color="#b36726"/>
  <stop offset=".94" stop-color="#ffda8c"/><stop offset="1" stop-color="#321507"/>`
const chrome = svg`
  <stop stop-color="#212830"/><stop offset=".08" stop-color="#757f88"/>
  <stop offset=".23" stop-color="#f9ffff"/><stop offset=".32" stop-color="#a9b2b9"/>
  <stop offset=".48" stop-color="#f2f6fa"/><stop offset=".51" stop-color="#292f35"/>
  <stop offset=".64" stop-color="#10171c"/><stop offset=".9" stop-color="#afb6b9"/>
  <stop offset=".95" stop-color="#faffff"/><stop offset="1" stop-color="#4d585f"/>`
const metal = svg`<defs>
  <linearGradient id="brass" x2="0" y2="1">${brass}</linearGradient>
  <linearGradient id="bend" x1="1" x2="0">${brass}</linearGradient>
  <radialGradient id="elbow" cx="0" cy="1" r="1">
    <stop stop-color="#241306"/><stop offset=".25" stop-color="#341906"/>
    <stop offset=".32" stop-color="#ffe2a0"/><stop offset=".36" stop-color="#bc7528"/>
    <stop offset=".5" stop-color="#41200b"/><stop offset=".64" stop-color="#784319"/>
    <stop offset=".67" stop-color="#b57735"/><stop offset=".83" stop-color="#fff7c8"/>
    <stop offset=".88" stop-color="#ffd588"/><stop offset="1" stop-color="#4a2b0f"/>
  </radialGradient>
  <linearGradient id="chrome" x2="0" y2="1">${chrome}</linearGradient>
  <linearGradient id="steel">${chrome}</linearGradient>
  <linearGradient id="bore" x2="0" y2="1">
    <stop stop-color="#01050a"/><stop offset=".56" stop-color="#07131b"/>
    <stop offset=".84" stop-color="#233945"/><stop offset="1" stop-color="#6193a4"/>
  </linearGradient>
  <radialGradient id="paint" cx=".38" cy=".23" r=".78">
    <stop stop-color="#ffac79"/><stop offset=".22" stop-color="#fc3920"/>
    <stop offset=".68" stop-color="#b71208"/><stop offset=".9" stop-color="#800700"/><stop offset="1" stop-color="#410501"/>
  </radialGradient>
  <linearGradient id="rim" x1="0" y1="0" x2=".3" y2="1">
    <stop stop-color="#ffdbb9"/><stop offset=".2" stop-color="#ff6440"/>
    <stop offset=".42" stop-color="#7d0600"/><stop offset=".7" stop-color="#480400"/>
    <stop offset="1" stop-color="#fc5834"/>
  </linearGradient>
  <radialGradient id="water" cx=".42" cy=".36" r=".65">
    <stop stop-color="#58defb"/><stop offset=".38" stop-color="#198ac9"/>
    <stop offset=".74" stop-color="#043b75"/><stop offset=".9" stop-color="#58eeff"/>
    <stop offset="1" stop-color="#fbffff"/>
  </radialGradient>
</defs>`

const tap = svg`<g stroke="#241609" stroke-width="1.5">
  <path fill="url(#brass)" d="M-2 78H361V152H-2Z"/>
  <rect x="316" y="70" width="27" height="90" rx="4" fill="url(#chrome)"/>
  <rect x="304" y="69" width="10" height="92" rx="4" fill="url(#brass)"/>
  <rect x="1" y="55" width="23" height="118" rx="5" fill="url(#chrome)"/>
  <path d="M24 63H57L76 79V153L57 166H24Z" fill="url(#brass)"/>
  <path d="M24 63H57L76 79V89L56 85H24Z" fill="#fff3bc" opacity=".55"/>
  <rect x="75" y="72" width="12" height="86" rx="2" fill="url(#chrome)"/>
  <rect x="350" y="77" width="8" height="76" rx="2" fill="url(#brass)"/>
</g>`

// Two edges plus a bevel behind the red casting keep the spokes open.
const casting = svg`<g fill="none" stroke-linecap="round">
  ${[0, 60, 120].map(angle => svg`<path d="M0 -78V78" transform="rotate(${angle})" />`)}
  <circle r="80"/>
</g>`

const handwheel = svg`<g>
  <g transform="translate(1 6)" stroke="#280603" stroke-width="25">${casting}</g>
  <g stroke="url(#rim)" stroke-width="24">${casting}</g>
  <g stroke="#b91609" stroke-width="19">${casting}</g>
  <g transform="translate(-1 -3)" stroke="#f43720" stroke-width="11">${casting}</g>
  <g transform="translate(-2 -6)" stroke="#ffb087" stroke-width="2.5" opacity=".67">${casting}</g>
  <circle r="30" fill="url(#paint)" stroke="url(#rim)" stroke-width="3"/>
  <path d="M-21 -1L-10 -19H10L21 -1L10 17H-10Z" fill="url(#chrome)" stroke="#410f08" stroke-width="2"/>
  <circle r="12.5" cy="-1" fill="url(#steel)" stroke="#404242" stroke-width="1.5"/>
  <path d="M-8 2L8 -4" stroke="#101519" stroke-width="4"/>
  <circle cy="-81" r="7" fill="#441300"/>
  <circle cy="-82" r="5" fill="#fff9cb"/>
</g>`

const face = svg`<g transform="translate(182 125)">
  <circle r="115" fill="#0d1319" stroke="url(#chrome)" stroke-width="4"/>
  <circle r="108" fill="none" stroke="#586065" stroke-width="7" stroke-dasharray="2 5.54"/>
  ${Array.from({ length: 11 }, (_, i) => svg`<path d="M0 -103V-113" stroke="#eff1ea" stroke-width="3"
    transform="rotate(${i * 27 - 135})"/>`)}
  <circle r="98" fill="#132432" stroke="#020609" stroke-width="4"/>
  <circle r="71" fill="url(#brass)" stroke="#1e1108" stroke-width="7"/>
  <circle r="58" fill="url(#chrome)" stroke="#251708" stroke-width="2"/>
  <circle r="45" fill="#202528" stroke="#b0b3ab" stroke-width="2"/>
  <circle r="38" fill="url(#brass)" stroke="#090c0f" stroke-width="4"/>
</g>`

// Looking up at the outlet, the near edge of every ring bows upward.
// Project each circular section at the same angle, including the thread crests.
const axis = 438, mouth = 181, pool = 243
const depth = .16
function sleeve(r: number, top: number, bottom: number, finish: 'bend' | 'steel') {
  const arc = `A${r} ${r * depth} 0 0`
  return svg`<path fill=${`url(#${finish})`} d=${`M${-r} ${top} ${arc} 1 ${r} ${top}
    V${bottom} ${arc} 0 ${-r} ${bottom}Z`}/>`
}

const outlet = svg`<g stroke="#241609" stroke-width="1.2">
  <path fill="url(#elbow)" stroke="none" d="M360 78A115 80 0 0 1 475 158H401A41 6 0 0 0 360 152Z"/>
  <g transform="translate(${axis} 0)">
    ${sleeve(44, 155, 163, 'bend')}
    <ellipse cy="163" rx="44" ry=${44 * depth} fill="#58351c"/>
    ${sleeve(40, 163, mouth, 'steel')}
    ${[165, 170].map(y => sleeve(41.5, y, y + 3.5, 'steel'))}
    <ellipse cy=${mouth} rx="40" ry=${40 * depth} fill="url(#steel)" stroke="#10181e" stroke-width=".8"/>
    <ellipse cy=${mouth} rx="31" ry=${31 * depth} fill="url(#bore)" stroke="#0a1219" stroke-width=".7"/>
  </g>
</g>`

const bead = svg`<path d="M-4 0 C-4 12 -19 22 -19 36 A19 19 0 1 0 19 36 C19 22 4 12 4 0 Q0 -6 -4 0Z"
  fill="url(#water)" stroke="#95fbff" stroke-width="1.3"/>
  <ellipse cx="-8" cy="29" rx="4.6" ry="9" transform="rotate(31 -8 29)" fill="white" opacity=".91"/>
  <circle cx="10" cy="40" r="3.5" fill="#c5ffff"/>
  <path d="M-11 45Q-3 56 11 46" stroke="#a5ffff" fill="none" stroke-width="2"/>`

export function spigot(rate: number, impact: number, fall: number) {
  // Shorten the neck on the same curve as the fall so the drop never rises
  // during release. Its lower edge reaches the ripple at the end of the fall.
  const travel = fall * fall
  const hanging = 1 - impact * .84
  const released = hanging * .46
  const size = hanging + (released - hanging) * travel
  const tip = mouth + (pool - mouth - 55 * released) * travel
  return svg`<svg viewBox="0 0 600 270" aria-hidden="true" class="plumbing">
    ${metal}
    <g class="fixture">${tap}${outlet}${face}
      <g transform="translate(182 125) rotate(${rate * .9 - 135})">${handwheel}</g>
    </g>
    <g class="ripples" fill="none" stroke="#70d9ff">
      <ellipse cx=${axis} cy=${pool} rx="40" ry="5" opacity=".45"/>
      <ellipse cx=${axis} cy=${pool} rx=${88 - impact * 70} ry=${12 - impact * 9} stroke-width="2" opacity=${.2 + .8 * impact}/>
    </g>
    <g class="bead" transform="translate(${axis} ${tip}) scale(${size})">${bead}</g>
  </svg>`
}
