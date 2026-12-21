import { html, svg } from 'lit'
import envelopes from '../sim/apollo-envelopes.json'
import { apolloReels } from '../sim/apollo-design'

export const two = (n: number) => String(n).padStart(2, '0')
export const clock = (seconds: number) => two(Math.floor(seconds / 60)) + ':' + two(Math.floor(seconds % 60))

// The overview comes from the level measurements of each delivered file.
// Keep it visible before the first download and through a signal loss.
export const traces = apolloReels.map(reel => {
  const data = envelopes[reel.file as keyof typeof envelopes]
  return [...data].map((sample,i) => {
    const level = 1 + Math.round(35 * (Math.max(0, parseInt(sample, 36) - 6) / 29) ** 1.35)
    return 'M' + (i * 2 + 1) + ' ' + (38 - level) + 'v' + (level * 2)
  }).join('')
})

const segments = [
  'M2 1h13l-2 2H4Z', 'M16 2v12l-2-1V4Z', 'M16 16v12l-2-2V17Z',
  'M2 29h13l-2-2H4Z', 'M1 16v12l2-2V17Z', 'M1 2v12l2-1V4Z', 'M2 15l2-1h9l2 1-2 1H4Z',
]
const digits = [63,6,91,79,102,109,125,7,127,111]
export const readout = html`<svg class="digits" viewBox="0 0 90 30" aria-hidden="true">
  ${[0,21,51,72].map(x => svg`<g transform=${'translate(' + x + ' 0)'}>
    ${segments.map(path => svg`<path d=${path}/>`)}
  </g>`)}
  <path d="M43 8h3v3h-3zM43 19h3v3h-3z" fill="currentColor"/>
</svg>`
export function setClock(groups: SVGGElement[], seconds: number) {
  const text = clock(seconds).replace(':', '')
  groups.forEach((group,i) => {
    if (group.dataset.digit === text[i]) return
    group.dataset.digit = text[i]!
    const mask = digits[Number(text[i])]!
    for (let j = 0; j < 7; ++j) group.children[j]!.classList.toggle('lit', !!(mask & (1 << j)))
  })
}

const stars = Array.from({length: 81}, (_,i) => svg`
  <circle cx=${(i * 127 + i * i * 7) % 251} cy=${(i * 79 + i * i * 37) % 157}
    r=${i % 9 ? .49 : .94} opacity=${.34 + (i % 4) * .17}/>`)
const phases: Record<number, string> = {
  2: 'Outbound', 3: 'Lunar approach', 5: 'Lunar orbit', 7: 'Earth return',
}
const ship = svg`<g stroke="#e7f9ec" stroke-linejoin="round" stroke-width=".9">
  <path d="M-24-3l-12-4v14l12-4M-21-9h22l16 9L1 9h-22Z" fill="#476568"/>
  <path d="M-21-9H1l16 9H-21Z" fill="#b3d5cc"/>
  <path d="M-20-4H1v7h-21Z" fill="#38575b"/>
  <path d="M-18-9v18M-14-9v18M-6-9v18M0-9v18M3-7v14M16-1h3v2h-3M-21-7h-3V7h3M-18 9l-4 5" fill="none"/>
  <path d="M-11-2h3m-3 2h3m-3 2h3M7-3v2h3" stroke="#142c30"/>
  <g fill="#658386"><circle cx="-24" cy="14" r="2.5"/><circle cx="-19" cy="15" r="2.5"/></g>
</g>`
const lander = svg`<g fill="#416763" stroke="#e4f5df" stroke-linejoin="round" stroke-width="1">
  <path d="M-10 2V-7l5-5h10l5 5v9M-10 2h20v6h-20ZM-5 8l-2 4h14L5 8"/>
  <path d="M-8-7l4-3v4h-4ZM8-7l-4-3v4h4Z" fill="#122f31"/>
  <path d="M-8 3l-9 12M8 3l9 12M-9 8l-6 4M9 8l6 4M-20 15h6m28 0h6M-2 3v12h4V3M-6-12l-4-5M8-9v-9"/>
  <circle cx="-11" cy="-17" r="3"/>
</g>`

// Schematic illustrations, deliberately independent of any agency insignia.
// One geometry per flight phase. The little track dot identifies the reel.
export function flightPlate(index: number) {
  const { day } = apolloReels[index]!
  const moon = day === 3 || day === 5
  const orbit = day === 5
  const home = day === 7
  const label = phases[day]!
  return html`<div class="plate" role="img" aria-label=${'Flight day ' + day + ' · ' + label}>
    <svg viewBox="0 0 248 162" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="limb" cx=".2" cy=".86" r=".8">
          <stop stop-color="#102826"/><stop offset=".88" stop-color="#25524d"/>
          <stop offset="1" stop-color="#6da99c"/>
        </radialGradient>
        <clipPath id="disc"><circle cx="41" cy="134" r="83"/></clipPath>
        <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0V3" stroke="#c3ffda" stroke-width="1.6"/>
        </pattern>
      </defs>
      <g fill="#d6fdf2">${stars}</g>
      <g fill="none" stroke="#b9f6d9" stroke-width=".5" opacity=".65">
        <path d="M9 80h10m-5-5v10m216-5h10m-5-5v10M124 6v10m-5-5h10m-5 134v10m-5-5h10"/>
        <path stroke-dasharray="1 5" d="M8 80H240M124 5V157"/>
      </g>
      <g transform=${home ? 'translate(248 0) scale(-1 1)' : ''}>
        <g fill="none" stroke="#7ebfae" stroke-width=".8">
          <circle cx="41" cy="134" r="90" stroke-dasharray="1 3"/>
          <circle cx="41" cy="134" r="107" opacity=".32"/>
          <circle cx="41" cy="134" r="83" fill="url(#limb)" stroke="#caffdf" stroke-width="1.4"/>
          <g clip-path="url(#disc)">
            ${moon ? svg`<g fill="#264744" stroke="#8aafa1">
              ${Array.from({ length: 27 },(_,i) => svg`
                <ellipse cx=${(i * 41 + 8) % 128} cy=${(i * 23 + 39) % 101 + 57}
                  rx=${i % 5 + 2} ry=${i % 4 + 1.4} transform="rotate(-13 41 134)"/>`)}
              <path d="M11 62l18 8 9 12-4 11-18 5 3 16-20 9M86 88l-16 4-17 15 6 13 11 3 13-14 15-8Z"/>
            </g>` : svg`<path fill="url(#hatch)" stroke="#b9e1c9"
              d="M-12 73l29-24 41-3-3 9-16 5-3 9-9 2-4 10 10 3 12-7 12 1 6 10 17 3-4 10 8 6-10 8-2 12-9-6-7-11-15-3-8 7-1 11 14 3 4 8 12 1 4 6-17 1-24-14-11-2-3-20-16-13ZM72 142l18-6 8 8 22 4 6 14H74l-7-12ZM75 53l13 8 1 11-9-1-11-9Z"/>`}
            <g stroke="#c4f9da" stroke-width=".55" opacity=".6" transform="rotate(-24 41 134)">
              ${[21,47,70].map(rx => svg`<ellipse cx="41" cy="134" rx=${rx} ry="83"/>`)}
              <path d="M-42 134H126M-34 100q75-15 150 0M-17 75q58-15 116 0M41 50v167"/>
            </g>
          </g>
        </g>
        <path d="M89 154Q241 87 203 37T37 45" fill="none" stroke="#e5a64f" stroke-width="1.3" stroke-dasharray="4 3"/>
        <circle cx=${50 + index * 9} cy=${34 - Math.sin(index / 5) * 11} r="2.2" fill="#ffd57c"/>
        <g transform=${orbit ? 'translate(158 81) rotate(31) scale(1.8)' : 'translate(178 82) rotate(-36) scale(1.4)'}>
          ${orbit ? lander : ship}
        </g>
      </g>
    </svg>
    <span class="day">DAY ${two(day)}</span><b>${label}</b>
  </div>`
}
