import type { Wallpaper } from '@waterfallsim/studio/scene/macro-look'
import { linear, type Colour, type Finish } from '@waterfallsim/studio/ui/hardware/light'
import type { Part } from '@waterfallsim/studio/ui/hardware/lathe'

/** What is printed or set into the panel around a knob. */
export type Scale = 'lights' | 'ticks' | 'groove'

export interface Knob {
  readonly part: Part
  readonly scale: Scale
  /** The line on the cap that shows the value: where it starts and ends, and its width. */
  readonly pointer: readonly [from: number, to: number, wide: number]
}

/** The side of the square every knob is drawn in, with its scale and shadow. */
export const side = 76

const rubber: Finish = { body: linear('#2b2c2e'), gloss: [0.1, 0.1, 0.103], rough: 0.24 }
const cut: Finish = { body: linear('#1d1e20'), gloss: [0.5, 0.5, 0.51], rough: 0.12 }
const satin: Finish = { body: linear('#1c1d1e'), gloss: [0.06, 0.06, 0.062], rough: 0.22 }
const smoked: Finish = { body: linear('#090a0b'), gloss: [0.03, 0.03, 0.032], rough: 0.2 }
const paint: Finish = { body: linear('#2b2d2f'), gloss: [0.05, 0.05, 0.05], rough: 0.4 }
const spun: Finish = { body: [0, 0, 0], gloss: [0.92, 0.905, 0.875], rough: 0.1 }
const polished: Finish = { body: [0, 0, 0], gloss: [0.95, 0.935, 0.9], rough: 0.08 }
const milled: Finish = { body: linear('#3a3732'), gloss: [0.34, 0.33, 0.31], rough: 0.26 }
const lacquer: Finish = { body: [0.003, 0.003, 0.0034], gloss: [0.05, 0.05, 0.053], rough: 0.05 }
const chrome: Finish = { body: [0, 0, 0], gloss: [0.93, 0.94, 0.95], rough: 0.08 }
const gap: Finish = { body: [0.002, 0.002, 0.002], gloss: [0.01, 0.01, 0.01], rough: 0.5 }

export const knobs = {
  'Light ring': {
    scale: 'lights',
    pointer: [6.5, 16.6, 2.4],
    part: {
      steps: [[18.4, 9], [22.6, 5]],
      rings: [
        { to: 12, slope: 0.26, finish: rubber }, { to: 14.8, slope: 0.02, finish: rubber },
        { to: 16.7, slope: -0.5, finish: rubber }, { to: 17.7, slope: -0.95, finish: cut, edge: true },
        { to: 18.4, slope: -4.5, finish: rubber, edge: true },
        { to: 19.2, finish: gap, edge: true }, { to: 21.5, slope: -0.2, finish: satin, edge: true },
        { to: 22.6, slope: -2.2, finish: satin }, { to: 26.2 },
        { to: 26.9, slope: -1.2, finish: paint, edge: true }, { to: 33.5, slope: 0, finish: smoked, edge: true },
        { to: 34.4, slope: 1.4, finish: paint, edge: true },
      ],
    },
  },
  'Machined knob': {
    scale: 'ticks',
    pointer: [8, 18, 2.2],
    part: {
      steps: [[18.6, 8], [25, 5]],
      rings: [
        { to: 16.4, slope: 0, finish: spun, spun: true }, { to: 18.4, slope: -0.8, finish: polished, edge: true },
        { to: 19.3, finish: gap, edge: true }, { to: 24, slope: -0.62, finish: milled, edge: true, ribs: [60, 0.9] },
        { to: 25, slope: -1.4, finish: polished, edge: true },
      ],
    },
  },
  'Gloss knob': {
    scale: 'groove',
    pointer: [7, 18.4, 2.4],
    part: {
      steps: [[20, 9], [24, 4]],
      rings: [
        { to: 15.5, slope: -0.42, finish: lacquer }, { to: 19.4, slope: -1.6, finish: lacquer },
        { to: 20.2, slope: -0.2, finish: gap, edge: true }, { to: 21.7, slope: 0.45, finish: chrome, edge: true },
        { to: 23, slope: -0.8, finish: chrome }, { to: 24, slope: -3, finish: satin, edge: true },
      ],
    },
  },
} as const satisfies Record<string, Knob>
export type KnobName = keyof typeof knobs

/** The colours a wallpaper gives to the knobs that stand on it. */
interface Coat {
  /** The cap you hold. */
  readonly cap?: string
  /** The foot around it. */
  readonly foot?: string
  /** The dark glass over the lamps. */
  readonly glass?: string
  /** What bare metal does to white light. */
  readonly metal?: Colour
}
const coats: Partial<Record<Wallpaper, Coat>> = {
  Tropical: { cap: '#e01f63', metal: [1, 0.86, 0.62] },
  Ice: { cap: '#e6f1f6', foot: '#9fc4d6', glass: '#062a44', metal: [0.86, 0.95, 1] },
  Lava: { cap: '#191211', foot: '#140d0c', glass: '#0d0504', metal: [0.62, 0.56, 0.54] },
  Ruins: { cap: '#5a3a1c', foot: '#3b2411', metal: [0.98, 0.7, 0.36] },
}
const roles = new Map<Finish, keyof Coat>([
  [rubber, 'cap'], [lacquer, 'cap'], [satin, 'foot'], [paint, 'foot'], [milled, 'foot'], [smoked, 'glass'],
  [spun, 'metal'], [polished, 'metal'], [chrome, 'metal'],
])
function coated(finish: Finish, coat: Coat): Finish {
  const role = roles.get(finish)
  if (role === 'metal') {
    const { metal } = coat, { gloss: [r, g, b] } = finish
    return metal ? { ...finish, gloss: [r * metal[0], g * metal[1], b * metal[2]] } : finish
  }
  const hex = role && coat[role]
  return hex ? { ...finish, body: linear(hex) } : finish
}

/** A knob as it is made for one wallpaper. */
export function partFor(kind: KnobName, wall: Wallpaper | undefined): Part {
  const { part } = knobs[kind] as Knob, coat = wall && coats[wall]
  return coat ? { ...part, rings: part.rings.map(ring => ring.finish ? { ...ring, finish: coated(ring.finish, coat) } : ring) } : part
}
