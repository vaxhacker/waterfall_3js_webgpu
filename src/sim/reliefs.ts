import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { excavated } from '@waterfallsim/studio/scene/liminal'
import { machineExcavated } from '@waterfallsim/studio/scene/machines'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const reliefs = defineDials({
  museumRelief: [
    0,
    'Museum reliefs',
    0,
    100,
    1,
    '%',
    'Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them.',
  ],
  museumPatina: [
    22,
    'Relief patina',
    0,
    100,
    1,
    '%',
    'Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens.',
  ],
  museumRake: [
    28,
    'Raking light',
    0,
    100,
    1,
    '%',
    'Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone.',
  ],
})

// One local photograph per fitting. The order supplies both the stream
// indices and the three-bit layer number packed into each fitted vertex.
export const reliefSources = {
  brow: ['DP-20489-001.jpg', 'Maya · Uxmal fragment · 77.8'],
  lintel: ['DP104826.jpg', 'Chakalte’ · Maya temple lintel · 1979.206.1047'],
  column: ['DP-22128-001.jpg', 'Maya · Carved column · 1978.412.88'],
  ship: ['DT256967.jpg', 'Egypt · Ship under sail · 22.1.13'],
  cornice: ['DP-14287-136.jpg', 'Rome · Marble cornice · 06.970a'],
} as const
export type Relief = keyof typeof reliefSources
export const reliefOrder = Object.keys(reliefSources) as Relief[]

// The cornice is one of five fragments in its photograph. Upload the
// central half of that plate at twice the density in each dimension.
export function reliefZoom(layer: number) {
  return reliefOrder[layer] === 'cornice' ? 2 : 1
}

export function reliefMask(s: Settings) {
  if (!s.museumRelief) return 0
  let bits = 0
  if (s.courtWalls) bits |= 1 << reliefOrder.indexOf('brow')
  if (s.rainTemple) bits |= 1 << reliefOrder.indexOf('lintel')
  if (s.stoneGateway) bits |= 1 << reliefOrder.indexOf('column')
  // In a cut bank the terrain builder removes the underlying colonnade.
  if (!s.cityBasin && !s.citySluice && !s.resortEnabled && !excavated(s) && !machineExcavated(s)) {
    if (s.region === 'Pyramids') bits |= 1 << reliefOrder.indexOf('ship')
    if (s.region === 'Ancient ruins') bits |= 1 << reliefOrder.indexOf('cornice')
  }
  return bits
}

export function reliefCredit(s: Settings) {
  const mask = reliefMask(s)
  if (!mask) return ''
  const titles = reliefOrder.filter((_, i) => mask & (1 << i)).map((name) => reliefSources[name][1])
  return `The Met · CC0 · ${titles.join(' / ')}`
}
