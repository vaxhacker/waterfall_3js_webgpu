import { html, nothing, svg } from 'lit'
import { lensProfiles, objectives, opticalFilters, zoomProfile } from '@waterfallsim/studio/scene/lens-profiles'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

type Lens = typeof lensProfiles[number]
type Filter = typeof opticalFilters[number]

// Barrel length, body radius, front radius, pupil radius, coating reflections.
// The extra scale on the macro is its extension, the two tele grips zoom and focus.
const shapes = {
  '17 mm Ultra wide': [27, 13.5, 21, 15, '#52c4c4'],
  '24 mm Wide': [22, 14.5, 17, 10, '#80b6ee'],
  '50 mm Standard': [20, 16.5, 18, 13, '#b28bed'],
  '85 mm Portrait': [34, 16, 19, 14, '#81d5ae'],
  '100 mm Macro': [43, 13.5, 14, 8, '#ffe091'],
  [zoomProfile]: [53, 12, 15, 10, '#91bfdc'],
} as const
function barrel(id: Lens, uid: string) {
  const original = id === 'Original'
  const [length, radius, hood, pupil, color] = original
    ? [11, 17, 17, 11, '#ddd7be'] as const : shapes[id]
  const zoom = id === zoomProfile
  const macro = id === '100 mm Macro'
  const ring = (x: number, w: number, r: number, finish: string) => svg`
    <path d=${`M${x} ${-r} h${w} a${.55 * r} ${r} 0 0 1 0 ${2 * r} h${-w} a${.55 * r} ${r} 0 0 1 0 ${-2 * r}`}
      fill=${`url(#${uid}-${finish})`} stroke="#08090a" stroke-width=".8"/>`
  const grip = (x: number, w: number) => svg`
    ${ring(x, w, radius + .8, 'black')}
    ${Array.from({length: 13}, (_,i) => {
      const a = (i - 6) * .226
      const start = x - .55 * (radius + .8) * Math.cos(a)
      return svg`<path d=${`M${start} ${(radius + .8) * Math.sin(a)} h${w}`} stroke="#0b0c0d" stroke-width="1.3"/>`
    })}`
  return html`<svg viewBox="0 0 80 50" width="80" height="50" aria-hidden="true">
    <defs>
      <linearGradient id=${uid + '-black'} x2="0" y2="1">
        <stop stop-color="#121310"/><stop offset=".16" stop-color="#989996"/>
        <stop offset=".42" stop-color="#474949"/><stop offset=".7" stop-color="#181b1a"/>
        <stop offset=".94" stop-color="#060705"/><stop offset="1" stop-color="#5e625d"/>
      </linearGradient>
      <linearGradient id=${uid + '-chrome'} x2="0" y2="1">
        <stop stop-color="#777872"/><stop offset=".2" stop-color="#fffcef"/>
        <stop offset=".42" stop-color="#c1bdb2"/><stop offset=".8" stop-color="#484b45"/>
        <stop offset="1" stop-color="#ede6d8"/>
      </linearGradient>
      <radialGradient id=${uid + '-glass'} cx=".35" cy=".35" r=".69">
        <stop stop-color=${color}/><stop offset=".38" stop-color="#273c43"/>
        <stop offset=".66" stop-color="#10141b"/><stop offset=".9" stop-color=${color}/>
        <stop offset="1" stop-color="#0c0d10"/>
      </radialGradient>
    </defs>
    <ellipse cx="40" cy="43" rx=${length / 2 + 10} ry="3" fill="#000" opacity=".58"/>
    <g transform=${`translate(40 25) rotate(11) translate(${-length / 2} 0)`}>
      ${ring(0, 7, radius - 1, 'chrome')}
      ${ring(5, length - 5, radius, 'black')}
      ${original ? nothing : svg`
        ${ring(6,2,radius, 'chrome')}
        <circle cx="2" cy="-4" r="1.6" fill="#ff532d"/>
        ${zoom ? grip(11,14) : nothing}
        ${macro ? svg`${ring(13, 13, radius - .2, 'chrome')}
          <path d="M7 0h2m-1-4h4m-4 8h4m-2 4h2" stroke="#23251f" stroke-width="1"/>` : nothing}
        ${grip(zoom || macro ? length - 18 : 11, zoom || macro ? 14 : length - 14)}
        <path d=${`M${length - 10} ${-radius + 1} h4`} stroke="#f5a146" stroke-width="1.6"/>
      `}
      ${ring(length - 3, 4, hood, original ? 'chrome' : 'black')}
      <g transform=${`translate(${length + 1} 0) scale(.65 1)`}>
        <circle r=${hood} fill="#111415" stroke="#adaea5" stroke-width=".9"/>
        <circle r=${hood - 2.1} fill="none" stroke="#7c7e73" stroke-width=".75"/>
        <circle r=${pupil + .5} fill=${`url(#${uid}-glass)`}/>
        <circle r=${pupil * .58} fill="#03080c" stroke="#353b42" stroke-width="1.2"/>
        <ellipse cx=${-pupil * .33} cy=${-pupil * .55} rx="2.7" ry="1.6" fill="#fff" opacity=".84"/>
        <path d=${`M-4 ${hood - 3}h8`} stroke="#ffb466"/>
      </g>
    </g>
  </svg>`
}

const colors = {
  None: 'transparent', 'Circular polarizer': '#537e89', 'Graduated ND': '#242835',
  'Warm 81A': '#ffc995', 'Amber 85B': '#df813c', 'Blue 80A': '#6191fb',
}
function plate(id: Filter, uid: string) {
  return html`<svg viewBox="0 0 80 50" width="80" height="50" aria-hidden="true">
    <defs><linearGradient id=${uid} x2=".2" y2="1">
      <stop stop-color=${colors[id]}/><stop offset=".3" stop-color=${colors[id]}/>
      <stop offset=".85" stop-color=${id === 'Graduated ND' ? '#ddf6ff' : colors[id]}
        stop-opacity=${id === 'Graduated ND' ? '.8' : '.35'}/>
    </linearGradient></defs>
    <ellipse cx="39" cy="45" rx="20" ry="2.5" fill="#000" opacity=".58"/>
    <g transform="translate(40 24) rotate(13)">
      ${id === 'Graduated ND' ? svg`
        <rect x="-16" y="-21" width="32" height="42" rx="2" fill=${`url(#${uid})`} stroke="#e4e0d3"/>
        <path d="M-13 -18h18M-13 -15v23" stroke="#a7bccb" fill="none" opacity=".62"/>`
        : svg`<circle cx="-3" cy="1" r="20" fill="none" stroke="#101211" stroke-width="4"/>
        <circle r="20" fill=${`url(#${uid})`} stroke="#8d908c" stroke-width="3.5"/>
        <circle r="20" fill="none" stroke="#1d1f1e" stroke-width="2.25"/>
        ${id === 'None' ? nothing : svg`
          <path d="M-15 -7Q-9 -18 4 -16Q-7 -11 -12 3Z" fill="#fff" opacity=".38"/>
          <path d="M-15 5L6 -15" stroke="#fff" opacity=".38"/>
          <path d="M0 -22v4" stroke="#ffa86c" stroke-width="2"/>`}
        ${id === 'Circular polarizer' ? svg`<circle r="20" stroke="#dedfd6" stroke-dasharray=".8 2.5" stroke-width="1.4" fill="none"/>` : nothing}`}
    </g>
  </svg>`
}

// Static framing swatches share the existing cover shot and camera target.
// Only the live finder renders this deck's actual settings.
function swatch(zoom: number, tint = 'transparent') {
  return html`<i class="swatch" aria-hidden="true" style=${`--crop:${zoom}%;--plate:${tint}`}></i>`
}
export const lensMenu: FaceChoice<Lens>[] = lensProfiles.map((id, i) => {
  const lens = id === 'Original' ? undefined : objectives[id]
  return {
    id, alias: id.split(' mm ').at(-1) ?? id, label: lens ? `${id} · ƒ/${lens.stop}` : id,
    thumbnail: barrel(id, `body-${i}`), diagram: barrel(id, `barrel-${i}`),
    sample: swatch(100 * (lens?.mm ?? 28) / 17),
  }
})
export const filterMenu: FaceChoice<Filter>[] = opticalFilters.map((id, i) => ({
  id, label: id, thumbnail: plate(id, `rim-${i}`), diagram: plate(id, `plate-${i}`),
  sample: swatch(100, id === 'Graduated ND' ? 'linear-gradient(#000b,transparent 64%)'
    : id === 'None' ? 'transparent' : colors[id] + '8c'),
}))
