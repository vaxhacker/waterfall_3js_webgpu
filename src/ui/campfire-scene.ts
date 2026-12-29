import { svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { Color } from 'three'
import { colorHex } from '@waterfallsim/studio/scene/color'
import { fireDynamics } from '@waterfallsim/studio/scene/environment'
import { coalKelvin, fireBend, fireChroma, sparkAt } from '@waterfallsim/studio/scene/fire'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { quenchEnergy } from '@waterfallsim/studio/scene/thermal'
import { caveRoof, dusk, ledge } from '@waterfallsim/studio/ui/campfire-print'

// Printed in its own ink over the landscape, the movable layer uses the
// simulation's bend, temperatures and ballistic arcs at a representative
// full burn. There is no clock or second fire simulation in this editor.
function inks(s: Settings) {
  const tint = new Color(colorHex(s, 'Fire'))
  const amount = s.tintFireAmount / 100
  const blue = Math.max(0, (s.blueBase - 1) / 5)
  const ink = (kelvin: number, cool: string, gain = 1) => `#${new Color(...fireChroma(kelvin))
    .multiplyScalar(gain).lerp(new Color(cool), blue).lerp(tint, amount).getHexString()}`
  return {
    coal: ink(coalKelvin(s), '#6b95ff', s.coalGlow),
    tip: ink(s.warmth * (1 - s.tipCooling / 100), '#5295ff', .8),
    flame: ink(s.warmth, '#42ccff', 1.1),
    core: ink(s.warmth * (1 + s.coreBoost / 100), '#bbf7ff', 1.55),
    light: ink(s.warmth * 2, '#d8faff', 1.4),
  }
}

const stones = svg`
  <ellipse rx="118" ry="19" cy="5" fill="#2c2022"/>
  <path d="M-112 6L-104 -3L-96 -5L-82 -5L-69 7L-50 9L-44 2L-29 4L-24 9L8 14L19 7L29 8L44 4L52 8L72 6L79 -5L94 -9L110 0L112 11L97 14L83 12L77 18L63 20L49 16L28 22L12 20L2 25L-29 22L-38 19L-57 21L-68 16L-86 15L-91 12L-104 14Z" fill="#251d25"/>
  <path d="M-111 4L-100 -6L-86 -8L-74 1L-80 8L-107 10ZM-89 9L-74 2L-62 3L-55 10L-81 13ZM-66 15L-53 6L-43 5L-36 12L-46 16ZM-34 15L-24 10L-3 10L2 19L-19 22ZM9 17L18 9L37 10L40 16L23 20ZM43 14L50 5L68 4L76 13L57 17ZM77 7L88 -8L101 -6L110 6L94 10Z" fill="#534547"/>
  <path d="M-103 -4L-84 -7L-74 1L-96 3ZM-80 4L-68 1L-60 5L-72 7ZM-55 7L-41 4L-36 11ZM-30 13L-23 9L-5 10L-11 14ZM12 14L17 9L33 10L23 13ZM44 12L51 5L65 5L60 9ZM80 1L88 -8L99 -7L92 0Z" fill="url(#rim)"/>
`

const logs = svg`
  <path d="M-74 -21L64 -4L60 12L-74 -4ZM69 -19L-58 -3L-58 14L74 -2Z" fill="#26191d" stroke="#221721" stroke-width="4" stroke-linejoin="round"/>
  <path d="M-74 -20L25 -8L-24 -9L-34 -14L-63 -12ZM73 -19L46 -9L25 -10L1 0L-12 -1L-34 6L-53 1L-8 -9L5 -7L18 -12Z" fill="url(#rim)"/>
  <path d="M-60 -10L-27 -7M-34 9L-7 4M10 2L23 -3M38 6L52 6M45 -5L67 -6" stroke="#7b4030" stroke-width="2"/>
  ${[-1,1].map(side => svg`<g transform=${`scale(${side} 1)`}>
    <ellipse cx="57" cy="6" rx="10" ry="11" fill="#a34a2a" stroke="#311922" stroke-width="2"/>
    <path d="M50 2L55 -3L62 -1L65 6L60 11L58 8L60 3L56 1L52 6Z" fill="url(#rim)"/>
    <ellipse cx="73" cy="-12" rx="8" ry="10" fill="#7a3627" stroke="#251e24" stroke-width="2"/>
    <path d="M67 -17L72 -21L78 -19L80 -13L77 -10L73 -15L68 -12Z" fill="url(#rim)"/>
  </g>`)}
`

function plume(s: Settings, steam: boolean) {
  const { rise } = quenchEnergy(s)
  const x = 120 * Math.tanh((s.wind + s.fireDraft) * (steam ? s.steamDrift : 1) / 4)
  const height = steam ? 30 + 42 * rise + 10 * s.steamLife : 121 + 30 * fireDynamics(s).smoke
  const width = steam ? .25 + .54 * s.steamSize + .45 * s.steamSpread : .55 + s.smokeAngle / 22
  const opacity = steam ? s.steam / 100 * 2 ** (-.25 / s.steamFade) : s.smoke / 160
  const curl = steam ? s.steamCurl * 10 : s.fireCurl * 11
  return svg`<g class=${steam ? 'steam' : 'smoke'} opacity=${opacity}
    transform=${`matrix(${width} 0 ${-x / 164} ${height / 164} 0 0)`}>
    <path d=${`M-28 0Q-48-18-20-39Q${curl}-63-27-74C-73-91-57-124-29-125Q-18-164 41-156Q70-143 45-121Q80-105 47-80Q7-71 27-51Q67-16 30-1Z`}
      fill=${steam ? '#bcdad6' : '#b49485'} opacity=".55"/>
    <path d="M-19-1Q-41-21-9-45Q9-65-27-80C-67-94-30-135 11-118Q-4-112-3-96Q27-89 16-66Q7-55 22-40Q52-12 4-4Z"
      fill=${steam ? '#e5f7de' : '#fbd7aa'} opacity=${steam ? .34 + s.steamScatter / 5 : .55}/>
    <path d="M-4-1Q-29-20-4-37Q29-60 32-79Q46-60 9-32Q-1-21 12-18Q7-19 1-14Z" fill="#fff4d6" opacity=".63"/>
  </g>`
}

function sparks(s: Settings, width: number) {
  const { launch, apex } = fireDynamics(s)
  const paths = ['', '', '']
  for (let i = 0; i < Math.ceil(s.embers / 3); i++) {
    const age = apex * (.22 + (i * .38197) % 1)
    const speed = launch * (.8 + (i * .611) % .78)
    const { height, drift, kelvin } = sparkAt(s, speed, age)
    const tail = sparkAt(s, speed, Math.max(0, age - s.sparkTrail / 1000))
    const x = width * Math.sin(i * 2.4) * (.55 + .02 * i)
    const scale = 65
    const band = kelvin < 950 ? 0 : kelvin < 1550 ? 1 : 2
    paths[band] += `M${Math.round(x + drift * scale)} ${-Math.round(height * scale)}l${Math.round((tail.drift - drift) * scale)} ${1 + Math.round((height - tail.height) * scale)}`
  }
  return svg`<g stroke-width=${s.sparkSize * .47} stroke-linecap="round" fill="none">
    <path d=${paths[0]} stroke="url(#rim)"/>
    <path d=${paths[1]} stroke="#ff9744"/>
    <path d=${paths[2]} stroke="#ffefa1"/>
  </g>`
}

function flame(s: Settings, ink: ReturnType<typeof inks>) {
  const h = 62 + (s.flame - .3) * 54
  const w = 20 + s.flameRadius * 70
  const x = fireBend(s) * h / s.flame
  const side = s.flameSplit * 14
  const twist = s.flameTwist / 18
  const tip = 20 / s.flameTaper
  return svg`
    <g class="flames" transform=${`matrix(${w / 52} 0 ${-x / 140} ${h / 140} 0 0)`}
      opacity=${Math.min(1, .35 + s.fireDensity * .38 + s.flameGlow * .27)}>
      <ellipse cx="0" cy="-64" rx=${88 * s.flameEdge} ry="114" fill="url(#glow)" opacity=${.7 * s.flameGlow}/>
      <g transform=${`translate(${-side})`}>
        <path d="M6 0Q-46 0-45-34Q-45-51-57-66Q-42-62-38-53Q-49-82-24-107Q-30-80-8-67L9-46Z" fill=${ink.tip}/>
        <path d="M-8-4Q-44-19-37-44Q-22-28-27-54Q-33-65-31-74Q-22-56-2-57Z" fill=${ink.flame}/>
      </g>
      <path d="M-5-3Q41-5 46-37Q49-66 58-69Q44-72 36-55Q34-84 23-95Q24-72 6-68Z"
        transform=${`translate(${side})`} fill="url(#fire)"/>
      <path d=${`M-4-1C-51-6-32-49-39-73Q-22-59-20-46C-31-103 ${tip+twist}-110 0-140Q${28+twist}-126 ${tip}-90Q23-102 29-103C24-80 47-84 34-45Q42-66 55-67Q46-55 48-39Q46 2-4-1Z`}
        fill="url(#fire)"/>
      <path d=${`M-5-3Q-55-14-40-59Q-29-33-23-39Q${-34 - s.fireCurl * 5}-78 0-104Q-7-79 10-63Q24-56 25-82Q47-55 30-41L49-52Q41-36 43-30Q30 3-5-3`}
        fill=${ink.core}/>
      <path d="M-6-6Q-27-11-25-37L-18-27Q-23-62 2-76Q-4-62 9-48Q20-39 18-27L31-44Q32-4-6-6Z" fill=${ink.light}/>
      <path d="M-35-1Q-48-11-41-25L-22-10Q-15-28 0-33L10-13L24-27L26-10L41-20Q34 3 12 2Z"
        transform=${`scale(1 ${.36 + .36 * s.blueBase})`} fill="#68d8ff" opacity=${s.blueBase / 7}/>
    </g>
    ${sparks(s, w)}`
}

export function campScene(s: Settings, out: boolean) {
  const ink = inks(s)
  const fuel = Math.sqrt(s.fuelLoad)
  const cave = s.shelter === 'Deep cave' || (s.shelter === 'Landscape' && s.region === 'Cavern')
  return svg`<svg viewBox="-165 8 970 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${guard([], () => dusk)}
    ${cave || s.shelter === 'Rock shelter' ? ledge : null}
    ${cave ? caveRoof : null}
    <defs>
      <linearGradient id="fire" x2="0" y2="1">
        <stop stop-color=${ink.tip}/><stop offset=".48" stop-color=${ink.flame}/>
        <stop offset="1" stop-color=${ink.core}/>
      </linearGradient>
      <linearGradient id="rim" x2=".2" y2="1">
        <stop stop-color=${out ? '#827265' : ink.core}/>
        <stop offset="1" stop-color=${out ? '#544944' : ink.coal}/>
      </linearGradient>
      <radialGradient id="glow">
        <stop stop-color=${ink.flame} stop-opacity=".88"/>
        <stop offset=".49" stop-color=${ink.tip} stop-opacity=".57"/>
        <stop offset="1" stop-color=${ink.tip} stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g transform="translate(320 245)">
      <ellipse cy="-24" rx=${190 + 43 * s.fireSoftness} ry=${118 - .55 * s.bedLight}
        fill="url(#glow)" opacity=${out ? 0 : Math.min(1, s.firePower / 2.7)}/>
      <ellipse rx="109" ry="21" fill="#341f22"/>
      <ellipse rx="88" ry="16" fill="url(#rim)"/>
      ${plume(s, out)}
      ${out ? null : flame(s, ink)}
      ${stones}
      <g transform=${`scale(${.64 + .36 * fuel} ${fuel})`}>${logs}</g>
    </g>
    <rect x="-165" width="970" height="296" fill="url(#dots)"/>
  </svg>`
}
