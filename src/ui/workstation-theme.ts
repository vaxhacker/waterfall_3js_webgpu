import type { Desktop, Workstation } from '@waterfallsim/studio/scene/desktops'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// The launcher uses the desktop's palette even inside its own shadow root.
// NeWS shares the one-bit waterfall with the early monochrome desktops.
const tiles = {
  cde:      ['#a7b6dc', '#ffe69b', '#656798', '#252845', '#87d3e7', '#415c94'],
  openlook: ['#89cff1', '#ffcd52', '#577f9c', '#182942', '#83e7fb', '#225d9c'],
  mwm:      ['#83c1bf', '#ffdb7b', '#347a81', '#082733', '#9aece7', '#176570'],
  nextstep: ['#c4c4c4', '#ffcf43', '#767676', '#0a0a0a', '#82c4db', '#31566a'],
  irix:     ['#cdb7eb', '#ffd157', '#835993', '#29183b', '#84f0fa', '#643c97'],
} satisfies Record<Exclude<Workstation, 'news'>, string[]>

function tilePalette(name: Workstation) {
  if (name === 'news') return {}
  const [sky, sun, ridge, cliff, water, lake] = tiles[name]
  return { 'tile-sky': sky, 'tile-sun': sun, 'tile-ridge': ridge, 'tile-cliff': cliff,
    'tile-water': water, 'tile-lake': lake }
}

const outline = 'inset 0 0 0 1px #121119'
const raisedEdge = (width: number, hi: string, low: string) =>
  width ? `inset ${width}px ${width}px 0 ${hi}, inset -${width}px -${width}px 0 ${low}` : outline

/** Only window furniture changes. Values, commands and instrument controls
 * continue to belong to the same Lit components in every desktop. */
export function workstationStyle(s: Settings, d: Desktop) {
  const c = d.chrome
  if (c !== 'cde' && c !== 'openlook' && c !== 'news' && c !== 'mwm' && c !== 'nextstep' && c !== 'irix') return {}
  const cde = c === 'cde', motif = c === 'mwm', next = c === 'nextstep'
  const mono = c === 'news', sun = c === 'openlook', iris = c === 'irix'
  const depth = s.desktopRelief
  const hi = cde ? '#e6e6f2' : '#fff'
  const low = cde ? '#56566d' : next || mono ? '#000' : '#52525b'
  const raised = raisedEdge(depth, hi, low), recessed = raisedEdge(depth, low, hi)
  const paper = 'var(--desk-paper)'
  const button = next ? '#b8b8b8' : sun ? '#e1e1e1' : paper
  const fill = iris ? 'linear-gradient(#eae7f5, #bebad1)' : `linear-gradient(${button},${button})`
  const stroke = '0 0 0 1px #181822'
  const bevel = mono ? `${stroke},${depth}px ${depth}px 0 #000`
    : sun || next ? `${stroke},${raised}` : raised
  const frame = cde || motif || iris
    ? `${raised},0 0 0 3px ${paper},0 0 0 4px ${low},4px 5px 0 3px #0006`
    : `${stroke},${raised},3px 4px 0 #0007`
  const original = s.accentHue === d.glass[1]
  const active = original && (mono || next) ? '#000'
    : original && cde ? '#282d60'
    : original && motif ? '#0e444c'
    : original && sun ? '#124c78'
    : original && iris ? '#552878' : `hsl(${s.accentHue} 94% 18%)`

  return {
    ...tilePalette(c),
    'desk-workstation': 'yes',
    'desk-head-fill': next ? 'inset 0 1px #555' : mono ? 'inset 0 -2px #000' : raised,
    'desk-button': bevel,
    'desk-button-surface': fill,
    'desk-control': fill,
    'desk-field': mono ? outline : recessed,
    'desk-motion': recessed,
    'desk-rim': frame,
    'desk-bevel': bevel,
    'desk-round': sun ? 'calc(15px + var(--radius))' : 'var(--radius)',
    'desk-pick': active,
    'desk-color': active,
    'desk-list': active,
    'desk-text': active,
    'desk-field-bg': cde || motif ? paper : '#fff',
    'desk-select': cde || motif ? paper : '#fff',
    'desk-track': next || cde || motif ? '12px' : sun ? '5px' : '8px',
    'desk-thumb': mono ? '10px' : sun ? '14px' : '19px',
  }
}
