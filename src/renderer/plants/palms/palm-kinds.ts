import type { PalmKind } from '../../../simulation/plants/palms/palms'

/** How one kind of palm is built. Lengths are in meters at a setting of 1, and
 * colors are linear. Every palm setting multiplies these, so it works on all kinds. */
interface PalmForm {
  /** Trunks that rise from one foot. */
  stems: number
  height: number
  girth: number
  /** How far the trunk bends: below zero it leans out late, above zero it sweeps up from its foot. */
  bend: number
  fronds: number
  pairs: number
  /** How many dead fronds hang under a full skirt, and how far down they reach. */
  skirt: number
  skirtLength: number
  /** Angle above level and sag of the youngest frond, then of the oldest. */
  tall: readonly [young: number, old: number]
  sag: readonly [young: number, old: number]
  frond: number
  leaflet: number
  /** Leaflet width, how far it hangs, and how many planes the leaflets stand in. */
  blade: number
  hang: number
  plume: number
  lift: readonly [young: number, old: number]
  /** The bare part of the stalk, and how thick it is. */
  bare: number
  stalk: number
  fan: boolean
  dark: Color
  light: Color
  gloss: number
  /** Yellow in the stalks. */
  gold: number
  flare: number
  bulge: number
  bark: Bark
  /** Rings in each meter. */
  rings: number
  wood: Color
  /** The green sleeve between trunk and crown. */
  sleeve: number
  fruit: Color
  bead: number
}
type Color = readonly [number, number, number]
const barks = ['ringed', 'smooth', 'stumps', 'fibre', 'cane'] as const
type Bark = (typeof barks)[number]

const coconut: PalmForm = {
  stems: 1, height: 1, girth: 1, bend: -.65, fronds: 1, pairs: 1.25, skirt: 7, skirtLength: .5,
  tall: [1.32, -.08], sag: [.2, .62], frond: 2.35, leaflet: .62, blade: 1, hang: .5, plume: .3, lift: [.5, -.25],
  bare: .13, stalk: .034, fan: false, dark: [.018, .085, .01], light: [.17, .33, .03], gloss: .9, gold: .25,
  flare: 1, bulge: 0, bark: 'ringed', rings: 11, wood: [.33, .285, .225], sleeve: 0, fruit: [.3, .2, .05], bead: .02,
}
export const palmForms: Record<PalmKind, PalmForm> = {
  Coconut: coconut,
  Royal: { ...coconut, height: 1.4, girth: 1.1, bend: 0, fronds: 1.35, pairs: 1.6, skirt: 3, skirtLength: .2,
    tall: [1.42, -.02], sag: [.26, .72], frond: 2.1, leaflet: .62, hang: .95, plume: 1.3, lift: [.4, -.05],
    bare: .1, stalk: .034, dark: [.012, .075, .012], light: [.11, .28, .03], gloss: .8, gold: 0,
    flare: .7, bulge: .42, bark: 'smooth', rings: 3.2, wood: [.5, .48, .44], sleeve: .95, fruit: [.16, .04, .035], bead: .016 },
  Fan: { ...coconut, height: 1.2, girth: .92, bend: -.2, fronds: 2, pairs: .62, skirt: 34, skirtLength: 1.7,
    tall: [1.4, -.5], sag: [.03, .16], frond: 1.02, leaflet: .92, blade: 1, hang: .4, plume: 0,
    bare: 0, stalk: .026, fan: true, dark: [.03, .095, .025], light: [.17, .3, .075], gloss: .6, gold: .15,
    flare: .9, bark: 'fibre', rings: 5, wood: [.27, .215, .165], fruit: [.03, .022, .03], bead: .012 },
  Date: { ...coconut, height: .8, girth: 1.75, bend: -.25, fronds: 2.6, pairs: 1.25, skirt: 16, skirtLength: .55,
    tall: [1.42, -.42], sag: [.1, .36], frond: 2.2, leaflet: .36, blade: .72, hang: .08, plume: 1.2, lift: [.75, .35],
    bare: .16, stalk: .032, dark: [.034, .088, .05], light: [.155, .26, .15], gloss: .5, gold: .25,
    flare: .5, bark: 'stumps', wood: [.27, .215, .16], fruit: [.42, .19, .03], bead: .02 },
  Clump: { ...coconut, stems: 5, height: .68, girth: .4, bend: .35, fronds: .7, pairs: 1.25, skirt: 1, skirtLength: .2,
    tall: [1.35, .3], sag: [.22, .75], frond: 1.6, leaflet: .5, blade: .82, hang: .3, plume: .1, lift: [.95, .5],
    bare: .2, stalk: .019, dark: [.03, .12, .012], light: [.22, .38, .035], gloss: .7, gold: .85,
    flare: .5, bark: 'cane', rings: 5.5, wood: [.25, .29, .075], sleeve: .55, fruit: [.42, .27, .04], bead: .012 },
  Jungle: { ...coconut, height: 1.75, girth: 1.3, bend: .95, fronds: 1.75, pairs: 1.8, skirt: 13, skirtLength: .85,
    tall: [1.4, -.38], sag: [.22, .7], frond: 2.35, leaflet: .62, blade: .92, hang: .75, plume: .45, lift: [.45, -.45],
    bare: .12, stalk: .04, dark: [.018, .068, .012], light: [.15, .3, .03], gloss: 1, gold: .3,
    flare: 1.5, rings: 9.5, wood: [.31, .275, .225] },
}

/** Rows of one kind in the shader's table. */
export const kindRows = 9
export const kindTable = (kinds: readonly PalmKind[]) => kinds.flatMap((kind) => {
  const k = palmForms[kind]
  return [
    ...k.tall, ...k.sag,
    k.frond, k.leaflet, k.pairs, k.skirtLength,
    ...k.dark, +k.fan,
    ...k.light, k.hang,
    k.flare, k.bulge, barks.indexOf(k.bark), k.sleeve,
    ...k.wood, k.rings,
    ...k.lift, k.stalk, k.bare,
    k.plume, k.gloss, k.blade, k.gold,
    ...k.fruit, k.bead,
  ]
})
