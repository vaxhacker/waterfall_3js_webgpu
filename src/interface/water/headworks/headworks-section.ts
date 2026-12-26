import { html, nothing, svg } from 'lit'
import type { WorksReadout } from '../../../simulation/water/headworks/headworks'
import { basinLimit, maxDischarge, reservoirLimit } from '../../../simulation/water/headworks/headworks-design'
import type { Settings } from '../../../simulation/settings/settings'
import { stations } from '../../../simulation/water/falls/transit-tube'

const width = 560, height = 224
const gateX = 210, sill = 126, pool = 200, units = 44, rise = 38
const lift = (opening: number) => sill - opening * units
// The transparent native vertical range and the illustrated target use one
// coordinate system, including after a resize or a desktop zoom.
export const liftTrack = `left:${100 * (gateX + 30) / width}%;top:${100 * lift(reservoirLimit) / height}%;height:${100 * units * reservoirLimit / height}%`

const definitions = svg`<defs>
  <linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="#eef9ff"/><stop offset=".56" stop-color="#cae8f6"/><stop offset="1" stop-color="#a7cbdc"/>
  </linearGradient>
  <linearGradient id="water" x2="0" y2="1">
    <stop stop-color="#009ad2"/><stop offset=".4" stop-color="#0072b7"/><stop offset="1" stop-color="#003f76"/>
  </linearGradient>
  <linearGradient id="curtain" x2=".24" y2="1">
    <stop stop-color="#b7f6ff"/><stop offset=".25" stop-color="#16b8e4"/><stop offset=".68" stop-color="#087cbd"/><stop offset="1" stop-color="#b9f4ff"/>
  </linearGradient>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse">
    <path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#9cb4c4" stroke-width="1"/>
  </pattern>
  <pattern id="gate" width="24" height="10" patternUnits="userSpaceOnUse">
    <path fill="#143d60" d="M0 0h24v10H0z"/><path fill="#3b6380" d="M0 1h24v6H0z"/>
    <path d="M0 1H24" stroke="#82a0b4"/>
  </pattern>
  <pattern id="stripes" width="10" height="10" patternUnits="userSpaceOnUse">
    <path fill="#ff7900" d="M0 0h10v10H0z"/><path d="M-4 10L6 0M6 10L16 0" stroke="#092a47" stroke-width="4"/>
  </pattern>
  <g id="turbine" fill="#86b4cb">
    <path d="M-1 0H1L2 60H-2Z"/>
    <path d="M0 0L-4 -10L0 -40L1 -8ZM0 0L11 2L35 20L8 5ZM0 0L-7 8L-35 20L-6 2Z"/>
    <circle r="3"/>
  </g>
  <g id="arrow" fill="none" stroke="#fff" stroke-width="2">
    <path d="M0 0H28L22-5M28 0L22 5"/>
  </g>
</defs>`

const landscape = svg`<g>
  <rect width="560" height="224" fill="url(#sky)"/>
  <path d="M0 38H560M0 82H560M0 126H560M0 162H560M0 200H560" stroke="#5792b2" opacity=".32" stroke-dasharray="2 4"/>
  <path d="M0 76H93Q134 64 162 77H269L341 115L439 112L482 105L560 109V224H0Z" fill="#afcfdc"/>
  <g fill="#fff" opacity=".95">
    <path d="M44 33h101c-12-7-27-6-31-6a22 22 0 0 0-38 0c-18-1-26 3-32 6Z"/>
    <path d="M263 58h139c-16-8-37-7-48-6a28 24 0 0 0-44-1c-17-1-39 3-47 7Z"/>
    <path d="M411 34h73c-5-4-15-4-22-5a13 11 0 0 0-23 0l-18 2Z"/>
  </g>
  <use href="#turbine" transform="translate(496 58) scale(.94)"/>
  <use href="#turbine" transform="translate(441 78) scale(.62)"/>
  <use href="#turbine" transform="translate(405 87) scale(.48)"/>
  <path d="M374 44q6 0 9 4q1-5 7-7M348 30q4 0 7 3q1-4 5-5M363 27q4 0 6 2q1-3 5-4" fill="none" stroke="#39688b" stroke-width="1.3"/>
  <path d="M253 112Q324 112 355 118H449L472 107H560V224H247Z" fill="#78a9bc"/>
  <path d="M254 127H352L381 140H464L501 121H560V224H254Z" fill="#54839c"/>
  <path d="M376 139H463L501 120H560M466 136L500 119" fill="none" stroke="#d0e5ec" stroke-width="2"/>
  <path d="M0 126H266L290 224H0Z" fill="#d5e2e9"/>
  <path d="M0 126H266L290 224H0Z" fill="url(#hatch)"/>
  <path d="M0 126H266L290 224H274L244 145H0Z" fill="#547085"/>
  <path d="M0 127H265L288 224" fill="none" stroke="#062e53" stroke-width="4"/>
  <path d="M171 127H265L270 141H171Z" fill="#819dae"/>
  <path d="M0 138H244M267 156L281 211" fill="none" stroke="#bdcfda"/>
</g>`

function gauge(x: number, base: number, step: number, limit: number) {
  const span = limit * step
  const ticks = Array.from({ length: Math.round(limit * 10) + 1 }, (_, i) =>
    svg`<path d=${`M0 ${-i * step / 10}h${i % 5 ? 4 : 9}`}/>`)
  return svg`<g transform=${`translate(${x} ${base})`}>
    <rect x="-22" y=${-span - 5} width="34" height=${span + 11} fill="#fff" opacity=".91"/>
    <g stroke="#0e405f"><path d=${`M0 1V${-span}`}/>${ticks}</g>
    ${[0, 1, 2].filter(m => m < limit).map(m =>
      svg`<text x="-5" y=${-step * m + 4} text-anchor="end">${m}</text>`)}
  </g>`
}

const rulers = [gauge(30, sill, units, reservoirLimit), gauge(538, pool, rise, basinLimit)]

function reservoir(s: Settings, r: WorksReadout) {
  const head = lift(r.head)
  const crest = lift(s.worksCrest)
  return svg`<g>
    <path fill="url(#water)" d=${`M0 ${head}H210V126H0Z`}/>
    <path d=${`M0 ${head}H206`} stroke="#ff7215" stroke-width="3"/>
    ${r.head > .2 ? svg`<path d=${`M52 ${head + 4}h13m7 0h17m47 0h16m8 0h16`} stroke="#b8f9ff" stroke-width="1.5"/>` : nothing}
    ${s.worksSpill ? svg`<path d=${`M42 ${crest}H183`} stroke="#123953" stroke-dasharray="4 3" stroke-width="1.5"/>` : nothing}
    ${r.supply >= .005 && r.head > .34 ? svg`<use href="#arrow" x="84" y=${(sill + head) / 2}/>` : nothing}
    ${r.bypass > .001 ? svg`<path d="M108 28H52L59 22M52 28L59 34" fill="none" stroke="#af4000" stroke-width="3"/>` : nothing}
    ${rulers[0]}
  </g>`
}

/** Parallel weir, shown in its own section through the same reservoir.
 * A closed sluice can still feed the waterfall over this crest. */
function spillway(s: Settings, r: WorksReadout) {
  const crest = 60 - s.worksCrest * 23
  const head = 60 - r.head * 23
  return svg`<g transform="translate(8 155)">
    <path d="M0 0H227L244 60H0Z" fill="#eaf4f8" stroke="#7c9aaf"/>
    <path d=${`M0 ${head}H130V60H0Z`} fill="url(#water)"/>
    <path d=${`M0 ${head}H130`} stroke="#ff7215" stroke-width="2"/>
    <path d=${`M130 60V${s.worksSpill ? crest : 0}H156L208 60Z`} fill="#748da2" stroke="#123953" stroke-width="2"/>
    ${r.active && r.spill > .001 ? svg`<path d=${`M123 ${head}Q167 ${head} 180 ${crest + 6}T244 53V60H208L156 ${crest}H123Z`} fill="url(#curtain)"/>` : nothing}
  </g>`
}

function actuator(s: Settings, r: WorksReadout) {
  const actual = lift(r.gate), target = lift(s.worksGate)
  return svg`<g>
    <path d="M192 12H228V126H222V19H198V126H192Z" fill="#587689" stroke="#0c3657" stroke-width="2"/>
    <path d=${`M198 18H222V${actual}H198Z`} fill="url(#gate)" stroke="#092942" stroke-width="2"/>
    <rect x="184" y="11" width="52" height="9" fill="#0a3458"/>
    <rect x="197" y="3" width="26" height="9" fill="url(#stripes)" stroke="#0a3458"/>
    <path d="M165 25V8H184M174 25V8M235 8H255V25M246 25V8M165 17H184M235 17H255" stroke="#173f61" stroke-width="1.5" fill="none"/>
    <path d="M162 25H192M228 25H258" stroke="#0a3458" stroke-width="4"/>
    <path d=${`M194 ${actual}H226`} stroke="#092942" stroke-width="4"/>
    <path d=${`M194 ${actual - 1}H226`} stroke="white" stroke-width="3"/>
    <path d="M252 29V126" stroke="#effaff" stroke-width="7"/>
    <path d="M252 29V126M246 29H258M246 126H258" stroke="#0a3458" stroke-width="2"/>
    <g transform=${`translate(210 ${target})`}>
      <path d="M-49 0H20" stroke="#ff7100" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M24 -7L14 0L24 7Z" fill="#ff751c" stroke="#062948" stroke-width="1.5"/>
      <rect class="grip" x="21" y="-15" width="42" height="30" rx="3" fill="#ff751c" stroke="#062948" stroke-width="2"/>
      <path d="M36 -4L42 -10L48 -4M36 4L42 10L48 4M29 0H55" stroke="#092642" fill="none" stroke-width="2.5"/>
    </g>
  </g>`
}

// Only the sluice passes below the blade. Spillway water joins at the lip.
function sluice(r: WorksReadout) {
  if (!r.active || r.sluice < .005) return nothing
  const top = sill - Math.min(32 * Math.sqrt(r.sluice / maxDischarge), units * r.head, units * r.gate)
  return svg`<path class="jet" d=${`M207 ${top}H266V126H207Z`} fill="url(#curtain)"/>`
}

/** Each station widens a cross-section along the arc. Once the gate closes,
 * the end of the sheet continues to move until the last station empties. */
function falling(samples: ArrayLike<number>, foot: number, reach: number, time: number) {
  const sections = Array.from(samples, (q, i) => {
    const t = i / (samples.length - 1)
    const size = q < .005 ? 0 : Math.sqrt(q / maxDischarge)
    return {
      x: 266 + reach * t * (2 - t), y: sill + (foot + 4 - sill) * t * t,
      dx: t * 31 * size, dy: (1 - t * t) * 32 * size,
    }
  })
  const strand = (side: number, stroke = false) => {
    let path = '', wet = false
    for (const { x, y, dx, dy } of sections) {
      if (stroke && !dx && !dy) {
        wet = false
        continue
      }
      path += `${wet ? 'L' : 'M'}${(x + dx * side).toFixed(1)} ${(y - dy * (.5 + side / 2)).toFixed(1)}`
      wet = true
    }
    return path
  }
  const edge = strand(1)
  const strands = Array.from({ length: 9 }, (_, i) => svg`<path d=${strand(1 - i * .22, true)}
    stroke-width=${i % 3 ? 1.2 : 2.5} opacity=${i % 3 ? .52 : .92}
    stroke-dasharray=${i % 2 ? '11 7 22 5' : 'none'}/>`)
  sections.reverse()
  return svg`<g class="sheet">
    <path d=${`${edge}L${strand(-1).slice(1)}Z`} fill="url(#curtain)"/>
    <g stroke="#e8ffff" fill="none" stroke-dashoffset=${-time * 30}>${strands}</g>
  </g>`
}

function receiving(s: Settings, r: WorksReadout, profile?: Readonly<Float32Array>) {
  const y = s.hardFloor ? pool : pool - r.level * rise
  const outlet = pool - s.worksSill * rise
  const direct = !s.worksEnabled && s.fallDirection > 0 ? r.supply : 0
  const arrival = r.active ? r.arrival : direct
  const impact = Math.sqrt(arrival / maxDischarge)
  const peak = profile ? Math.max(...profile) : direct
  const reach = 23 + 74 * Math.sqrt(peak / maxDischarge)
  return svg`<g>
    ${sluice(r)}
    ${peak >= .005 ? falling(profile ?? Array(stations).fill(direct), y, reach, r.time) : nothing}
    ${s.hardFloor ? svg`<path d="M284 200H560V224H284Z" fill="#d4e3ec"/>
      <path d="M284 200H560" stroke="#153a59" stroke-width="4"/>
      <path d="M284 217H560" stroke="#678397" stroke-width="13" stroke-dasharray="4 5"/>` :
      svg`<path d=${`M${266 + (y - sill) * .24} ${y}H560V224H290Z`} fill="url(#water)"/>
        <path d=${`M${266 + (y - sill) * .24} ${y}H560`} stroke="#ff7215" stroke-width="3"/>
        <path d=${`M490 224V${s.worksOutlet ? outlet : pool - basinLimit * rise}H505V224Z`} fill="#879eae" stroke="#123953" stroke-width="2"/>
        ${r.outlet >= .005 ? svg`<use href="#arrow" transform=${`translate(442 ${y + 13}) scale(.8)`}/>` : nothing}
        ${rulers[1]}`}
    ${arrival >= .005 ? svg`<g fill="#eefeff" transform=${`translate(${266 + reach} ${y}) scale(${.39 + .92 * impact})`}>
      <path d="M-45 0Q-45-9-32-5Q-30-16-23-9Q-22-21-10-17Q0-26 8-11Q14-16 24-8Q33-18 38-7Q51-13 55 0L93 3H-57Z"/>
      <path d="M-32-7Q-35-19-43-18M26-4Q32-27 45-21M44-7Q50-18 62-15" fill="none" stroke="#e1fcff" stroke-width="3"/>
      <circle cx="53" cy="-25" r="2.3"/><circle cx="69" cy="-13" r="2"/><circle cx="-35" cy="-22" r="2"/>
      <path d="M-28 7H41M55 7H69M6 12H28" stroke="#90edff" stroke-width="2"/>
    </g>` : nothing}
  </g>`
}

export function crossSection(s: Settings, r: WorksReadout, profile?: Readonly<Float32Array>) {
  return html`<svg viewBox="0 0 560 224" preserveAspectRatio="none" aria-hidden="true">
    ${definitions}${landscape}
    ${reservoir(s, r)}${spillway(s, r)}
    ${receiving(s, r, profile)}${actuator(s, r)}
  </svg>`
}
