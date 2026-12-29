import { svg } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'

const coord = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)}`

/** All blades share one profile. Each outer seam is the next blade's leading
 * edge. Match the post pass's polar interpolation between a straight polygon
 * and a circular pupil, including when the blade count is only three. */
function bladePath(count: number, round: number, opening: number) {
  const half = Math.PI / count
  const radius = 100 * opening
  const twist = 0.44 + (1 - opening) * 0.72
  const control = (angle: number) => coord(78 + 24 * opening, angle + twist * 0.33)
  const rim = (angle: number) => coord(122, angle + twist)
  const start = coord(radius, -half)
  const edge = [`M${start}`]
  for (let i = 1; i <= 12; i++) {
    const a = half * (i / 6 - 1)
    // A straight side sits at distance R cos(π/N) from the center. A ray at angle
    // a to its normal hits when r cos(a) equals that distance. Rounding blends
    // radii, so a half-rounded triangle has r = 0.75R at mid-side and about 67% of
    // the area of the full circle.
    const r = radius * (round + (1 - round) * Math.cos(half) / Math.cos(a))
    edge.push(`L${coord(r, a)}`)
  }
  const seam = `Q${control(half)} ${rim(half)}`
  return {
    body: `${edge.join('')}${seam}A122 122 0 0 0 ${rim(-half)}Q${control(-half)} ${start}Z`,
    highlight: `M${coord(radius, half)}${seam}`,
  }
}

export function apertureFace(mm: number, stop: number, count: number, round: number, angle: number, opening: number) {
  const blade = bladePath(count, round, opening)
  const label = `${mm.toFixed(1)} mm · ƒ/${Number(stop.toFixed(2))} · ${count} blades`
  return svg`<svg viewBox="-160 -160 320 320" role="img" aria-label="Aperture · ${label}">
    <defs>
      <radialGradient id="pupil" cx="43%" cy="57%">
        <stop stop-color="#020608"/><stop offset=".73" stop-color="#081416"/>
        <stop offset=".93" stop-color="#112023"/><stop offset="1" stop-color="#020504"/>
      </radialGradient>
      <linearGradient id="steel" x1="0" y1=".15" x2=".79" y2="1">
        <stop stop-color="#46484a"/><stop offset=".12" stop-color="#faf8e5"/>
        <stop offset=".25" stop-color="#9b998f"/><stop offset=".39" stop-color="#2c2b29"/>
        <stop offset=".62" stop-color="#5d625e"/><stop offset=".81" stop-color="#d8d4c9"/>
        <stop offset=".93" stop-color="#7c7e77"/><stop offset="1" stop-color="#262625"/>
      </linearGradient>
      <linearGradient id="blade" x1=".05" y1=".12" x2=".72" y2=".97">
        <stop stop-color="#8d9797"/><stop offset=".25" stop-color="#596468"/>
        <stop offset=".62" stop-color="#3a4042"/><stop offset="1" stop-color="#191f21"/>
      </linearGradient>
      <linearGradient id="nameplate" x2=".65" y2=".97">
        <stop stop-color="#363837"/><stop offset=".45" stop-color="#1c1d1d"/><stop offset=".77" stop-color="#0f1111"/>
        <stop offset="1" stop-color="#2c2e2d"/>
      </linearGradient>
      <radialGradient id="coating">
        <stop offset=".24" stop-color="#021b18" stop-opacity="0"/>
        <stop offset=".69" stop-color="#024b60" stop-opacity=".12"/>
        <stop offset=".85" stop-color="#1b2938" stop-opacity=".62"/>
        <stop offset=".94" stop-color="#12222e" stop-opacity=".84"/>
        <stop offset="1" stop-color="#040807"/>
      </radialGradient>
      <radialGradient id="glint" cx="28%" cy="15%" r=".92">
        <stop stop-color="#78ead9" stop-opacity=".41"/>
        <stop offset=".21" stop-color="#87c5f1" stop-opacity=".16"/>
        <stop offset=".51" stop-color="#c59ff4" stop-opacity=".015"/>
        <stop offset=".88" stop-color="#ab6e23" stop-opacity=".21"/>
        <stop offset="1" stop-color="#090b0b" stop-opacity=".3"/>
      </radialGradient>
      <clipPath id="clear"><circle r="101"/></clipPath>
      <path id="upper-engraving" d="M-121 0a121 121 0 1 1 242 0"/>
      <path id="lower-engraving" d="M-133 0a133 133 0 1 0 266 0"/>
    </defs>
    <circle r="157" fill="#080909" stroke="#070808" stroke-width="2"/>
    <circle r="153" stroke="url(#steel)" stroke-width="5" fill="#0c0d0d"/>
    <circle r="147" fill="none" stroke="#555655" stroke-width="7" stroke-dasharray="2.1 2.55"/>
    <circle r="143" stroke="url(#steel)" stroke-width="1.7" fill="#131616"/>
    <circle r="139" stroke="#52524d" fill="url(#nameplate)"/>
    <circle r="137" stroke="#050504" fill="none"/>
    <circle r="116" stroke="url(#steel)" stroke-width="1.1" fill="#0e0f10"/>
    <g fill="#f5f2e3" text-anchor="middle" style="font:600 14px Arial,sans-serif;letter-spacing:1.6px">
      <text><textPath href="#upper-engraving" startOffset="50%">${brand.name.toUpperCase()}   LENS    ${Number(mm.toFixed(1))}mm   1:${Number(stop.toFixed(2))}</textPath></text>
      <text><textPath href="#lower-engraving" startOffset="50%"><tspan fill="#ff7954">${count} BLADES</tspan>   •   Ø ${(mm / stop).toFixed(1)} mm</textPath></text>
    </g>
    <circle cx="-127" r="4.4" fill="#e8452c" stroke="#100909"/>
    <circle cx="127" r="2.6" fill="#efe4cc"/>
    <circle r="111" stroke="#373d3c" fill="#030401"/>
    <circle r="108" stroke="#393c38" fill="none"/>
    <circle r="105" stroke="#6d7369" fill="none"/>
    <g clip-path="url(#clear)">
      <circle r="101" fill="url(#pupil)"/>
      <g class="blades" transform="rotate(${angle})">
        ${Array.from({ length: count }, (_, i) => svg`<g transform="rotate(${i * 360 / count})">
          <path class="leaf" d=${blade.body} fill="url(#blade)" stroke="#121a1c" stroke-width="1.45"/>
          <path d=${blade.highlight} fill="none" stroke="#cde5de" stroke-opacity=".34" transform="translate(0 -1.4)"/>
        </g>`)}
      </g>
      <circle r="101" fill="url(#coating)"/>
      <circle r="101" fill="url(#glint)"/>
      <path d="M-87 -22C-74 -88 0 -112 59 -70Q-4 -93 -87 -22" fill="#89ecd1" opacity=".26"/>
      <path d="M-73 -47Q-56 -74 -23 -80L-12 -60Q-33 -58 -51 -40Z" fill="#c0f3ec" opacity=".21"/>
      <path d="M-47 -73Q-22 -87 -3 -84L-5 -76Q-25 -75 -43 -65Z" fill="#f3fcff" opacity=".43"/>
      <path d="M24 80Q55 75 79 41Q63 79 22 87Z" fill="#ffc271" opacity=".46"/>
      <circle cx="33" cy="35" r="11" fill="#28c4ae" opacity=".11"/>
      <circle cx="48" cy="52" r="5" fill="#ffc382" opacity=".26"/>
      <path d="M-99 -1A99 99 0 0 1 48 -87" stroke="#6cbeb6" stroke-width="2.3" opacity=".54" fill="none"/>
    </g>
    <g fill="#181a18" stroke-width="1.1" stroke="url(#steel)">
      ${[33, 147].map(a => svg`<g transform="rotate(${a}) translate(128 0)">
        <circle r="4.4"/><path d="M-3 1L3 -1" stroke="#020303" stroke-width="2.5"/>
      </g>`)}
    </g>
  </svg>`
}
