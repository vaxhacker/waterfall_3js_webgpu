import { svg } from 'lit'

// Reuse engraved detail between readings. One path per ink keeps the moving
// diagram small even with a full curtain of falling water and 120 ray marks.
const plot = (count: number, path: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => path(i)).join('')
const round = Math.round
const needles = plot(120, i => {
  const a = i * Math.PI / 60
  const point = (r: number) => round(r * Math.cos(a)) + ' ' + round(r * Math.sin(a))
  return 'M' + point(41) + 'L' + point(i % 5 === 0 ? 65 : 43 + round(11 * (1 + Math.sin(i * 1.67)) / 2))
})
const rays = plot(34, i => {
  const a = i * Math.PI / 17
  const point = (r: number, angle: number) => round(r * Math.cos(angle)) + ' ' + round(r * Math.sin(angle))
  return 'M' + point(36, a) + 'L' + point(160, a) + 'L' + point(160, a + .04 + Math.abs(Math.sin(i * 17)) * .035) + 'Z'
})
const flares = plot(19, i => {
  const a = i * Math.PI * 2 / 19
  const point = (r: number, angle: number) => round(r * Math.cos(angle)) + ' ' + round(r * Math.sin(angle))
  const reach = 44 + 5 * Math.sin(i * 8)
  return 'M' + point(32, a) + 'Q' + point(reach, a) + ' ' + point(32, a + .27)
})
const lines = plot(20, i => {
  const y = 3 * i - 28
  const x = 19 * Math.sin(i * 17)
  return `M${round(x - 8)} ${y}q7 3 18 -3`
})
const stars = plot(53, i => `M${round(173 + 170 * Math.sin(6.92 * i))} ${round(88 + 83 * Math.sin(i * 2.41))}h.2`)
const wavelets = plot(42, i => {
  const x = round(182 + (50 + i) * Math.sin(i * 19.29)), y = 313 + i % 25
  return `M${x} ${y}l${4 + i % 15} 1`
})
const streams = plot(76, i => {
  const u = (i - 37.5) / 38
  const x = round(180 + 108 * Math.sin(u * 1.34))
  const y = round(222 + 35 * u * u + 1.4 * Math.sin(i * 1.4))
  const x1 = round(180 + (x - 180) * .90 + 2 * Math.cos(i))
  return `M${x} ${y}Q${x1} ${y + 4} ${x1} ${round(311 - 14 * u * u)}`
})
const mainFalls = plot(34, i => {
  const x = 92 + ((i * 91) % 176)
  const y = round(223 + (x - 180) ** 2 / 402)
  return `M${x} ${y}q${round((180 - x) * .1)} 6 ${round((180 - x) * .1)} ${27 + i % 9 * 5}`
})
const firs = plot(29, i => {
  const x = Math.round(i * 3.3), y = 164 + round(.8 * x + 6 * Math.cos(i * 2.2))
  const h = 6 + round(16 * Math.abs(Math.sin(i * 12)))
  return `M${x} ${y - h}l-4 ${h}h8Z`
})

export const plate = svg`<defs>
  <linearGradient id="air" x2="0" y2="1">
    <stop stop-color="var(--zenith)"/><stop offset=".6" stop-color="var(--sky)"/>
    <stop offset="1" stop-color="var(--low)"/>
  </linearGradient>
  <linearGradient id="rim" x2="0" y2="1">
    <stop stop-color="#ffe993"/><stop offset=".74" stop-color="#fffbbe"/><stop offset="1" stop-color="#ff9c24"/>
  </linearGradient>
  <radialGradient id="plasma" cx=".64" cy=".36" r=".69">
    <stop stop-color="#fffed0"/><stop offset=".55" stop-color="var(--disc)"/>
    <stop offset=".85" stop-color="var(--edge)"/><stop offset="1" stop-color="#fff4a5"/>
  </radialGradient>
  <radialGradient id="radiance"><stop stop-color="var(--disc)"/>
    <stop offset=".36" stop-color="var(--disc)" stop-opacity=".67"/>
    <stop offset="1" stop-color="var(--edge)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="flame">
    <stop stop-color="#fff"/><stop offset=".1" stop-color="#fff7c9"/>
    <stop offset=".45" stop-color="var(--disc)" stop-opacity=".74"/>
    <stop offset="1" stop-color="var(--edge)" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="curtain" x2="0" y2="1">
    <stop stop-color="var(--low)"/><stop offset=".35" stop-color="#fffdde"/>
    <stop offset=".84" stop-color="#88ced0"/><stop offset="1" stop-color="#338797"/>
  </linearGradient>
  <linearGradient id="pool" x2="0" y2="1">
    <stop stop-color="#8ccbc8"/><stop offset=".48" stop-color="#327581"/><stop offset="1" stop-color="#122e3a"/>
  </linearGradient>
  <linearGradient id="ridge" x2="0" y2="1">
    <stop stop-color="var(--ridge)"/><stop offset="1" stop-color="#123749"/>
  </linearGradient>
  <radialGradient id="vignette">
    <stop offset=".6" stop-color="#141322" stop-opacity="0"/><stop offset="1" stop-color="#120f20" stop-opacity=".59"/>
  </radialGradient>
  <radialGradient id="mist"><stop stop-color="#f1fff8"/><stop offset="1" stop-color="#bbe7e3" stop-opacity="0"/></radialGradient>
  <radialGradient id="beams"><stop stop-color="var(--disc)"/><stop offset="1" stop-color="var(--disc)" stop-opacity="0"/></radialGradient>
  <path id="rain" d=${streams}/>
  <path id="firs" d=${firs}/>
  <clipPath id="disc"><circle r="34"/></clipPath>
</defs>`
export const starfield = svg`<path d=${stars} stroke="#f3f9ff" stroke-width="1.6" stroke-linecap="round"/>`
export const shafts = svg`<path d=${rays} fill="url(#beams)"/>`
export const corona = svg`<path d=${needles} stroke="var(--disc)" stroke-width=".8"/>
  <path d=${flares} stroke="var(--edge)" stroke-width="1.1" fill="none"/>`
export const sun = svg`<circle r="35" fill="url(#plasma)" stroke="url(#rim)" stroke-width="2.4"/>
  <g clip-path="url(#disc)" fill="none" stroke-linecap="round">
    <path d=${lines} stroke="var(--edge)" stroke-width="2.7" opacity=".44"/>
    <path d=${lines} stroke="#fffef1" opacity=".69" transform="rotate(177)"/>
    <path d="M-29 -5Q-22 -13 -31 -18M-18 -24Q-1 -10 17 -24M4 -12Q18 -15 28 -24M-16 14Q-4 6 6 11T27 9M-11 20Q-7 17 -3 21"
      stroke="#fff5cd" stroke-width="1.8" opacity=".72"/>
    <path d="M-26 -15A29 29 0 0 1 10 -28" stroke="#fff" stroke-width="2"/>
  </g>`
export const valley = svg`<path d="M-5 160L21 177 46 161 64 170 80 167 105 191 125 186 160 203 181 199 203 202 234 180 245 185 264 163 278 161 287 145 296 139 308 157 334 154 367 119V319H-5Z"
    fill="url(#ridge)" opacity=".61"/>
  <path d="M0 190L50 172 82 198 95 196 105 202 128 193 154 208 186 201 209 208 234 192 263 201 294 181 360 144V271H0Z" fill="url(#ridge)"/>
  <path d="M71 259Q96 218 179 222T291 253V322H71Z" fill="#317581"/>
  <g fill="none">
    <use href="#rain" stroke="url(#curtain)" stroke-width="4.7" opacity=".46"/>
    <use href="#rain" stroke="url(#curtain)" stroke-width="2.7"/>
    <path d=${mainFalls} stroke="#ffffde" stroke-width="2" opacity=".86"/>
    <use href="#rain" stroke="#fff" stroke-width="1.1" stroke-dasharray="12 7 5 8" opacity=".52"/>
    <path d="M91 241Q180 204 269 241" stroke="var(--low)" stroke-width="3"/>
  </g>
  <path d="M0 309Q85 297 135 305T230 302L360 307V356H0Z" fill="url(#pool)"/>
  <path d=${wavelets} stroke="#c1e8db" stroke-width="1.4" opacity=".63"/>
  <g fill="url(#mist)">
    <ellipse cx="174" cy="300" rx="109" ry="22"/>
    <ellipse cx="116" cy="295" rx="32" ry="16"/><ellipse cx="231" cy="290" rx="55" ry="20"/>
  </g>
  <g fill="#c7f5ea" opacity=".52">
    <ellipse cx="174" cy="305" rx="76" ry="6"/><ellipse cx="149" cy="302" rx="32" ry="6"/>
    <ellipse cx="206" cy="300" rx="26" ry="6"/>
  </g>`
export const gorge = svg`<g fill="#133745">
    <use href="#firs"/><use href="#firs" transform="translate(360 -14) scale(-1 1)"/>
    <path d="M0 155L23 178 28 172 44 189 50 202 79 214 93 230 100 239 95 269 102 305 61 335H0Z
      M360 137L340 161 319 167 309 184 287 197 276 216 266 223 261 255 249 271 252 291 237 303 264 332H360Z"/>
  </g>
  <path fill="#25606a" d="M66 216l26 14 5 14-3 32-9-33zM273 218l-8 37 16-29 13-29z"/>
  <path d="M-4 184L18 204 30 222 55 220 63 238 74 246 85 275 76 290 103 304 108 321 140 336 139 360H-4Z
    M364 184L344 202 325 207 304 223 291 246 297 269 263 288 275 301 246 316 229 326 215 353H364Z" fill="#0c2633"/>
  <path d="M19 204l9 17 15 6 11-3 2 17 18 5 10 29M298 265l-7-19 17-19 30-19" fill="none" stroke="#36777b" stroke-width="2"/>
  <path d="M69 115q7-5 14 1q2-9 11-10M85 131q4-5 11-1q2-8 9-9M54 98q5-2 9 2q2-7 9-8" fill="none" stroke="#182b37" stroke-width="1.8" stroke-linecap="round"/>`
