import type { PalmKind } from '@waterfallsim/studio/scene/palms'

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
  stems: 1,
  height: 1,
  girth: 1,
  bend: -0.65,
  fronds: 1,
  pairs: 1.25,
  skirt: 7,
  skirtLength: 0.5,
  tall: [1.32, -0.08],
  sag: [0.2, 0.62],
  frond: 2.35,
  leaflet: 0.62,
  blade: 1,
  hang: 0.5,
  plume: 0.3,
  lift: [0.5, -0.25],
  bare: 0.13,
  stalk: 0.034,
  fan: false,
  dark: [0.018, 0.085, 0.01],
  light: [0.17, 0.33, 0.03],
  gloss: 0.9,
  gold: 0.25,
  flare: 1,
  bulge: 0,
  bark: 'ringed',
  rings: 11,
  wood: [0.33, 0.285, 0.225],
  sleeve: 0,
  fruit: [0.3, 0.2, 0.05],
  bead: 0.02,
}
export const palmForms: Record<PalmKind, PalmForm> = {
  Coconut: coconut,
  Royal: {
    ...coconut,
    height: 1.4,
    girth: 1.1,
    bend: 0,
    fronds: 1.35,
    pairs: 1.6,
    skirt: 3,
    skirtLength: 0.2,
    tall: [1.42, -0.02],
    sag: [0.26, 0.72],
    frond: 2.1,
    leaflet: 0.62,
    hang: 0.95,
    plume: 1.3,
    lift: [0.4, -0.05],
    bare: 0.1,
    stalk: 0.034,
    dark: [0.012, 0.075, 0.012],
    light: [0.11, 0.28, 0.03],
    gloss: 0.8,
    gold: 0,
    flare: 0.7,
    bulge: 0.42,
    bark: 'smooth',
    rings: 3.2,
    wood: [0.5, 0.48, 0.44],
    sleeve: 0.95,
    fruit: [0.16, 0.04, 0.035],
    bead: 0.016,
  },
  Fan: {
    ...coconut,
    height: 1.2,
    girth: 0.92,
    bend: -0.2,
    fronds: 2,
    pairs: 0.62,
    skirt: 34,
    skirtLength: 1.7,
    tall: [1.4, -0.5],
    sag: [0.03, 0.16],
    frond: 1.02,
    leaflet: 0.92,
    blade: 1,
    hang: 0.4,
    plume: 0,
    bare: 0,
    stalk: 0.026,
    fan: true,
    dark: [0.03, 0.095, 0.025],
    light: [0.17, 0.3, 0.075],
    gloss: 0.6,
    gold: 0.15,
    flare: 0.9,
    bark: 'fibre',
    rings: 5,
    wood: [0.27, 0.215, 0.165],
    fruit: [0.03, 0.022, 0.03],
    bead: 0.012,
  },
  Date: {
    ...coconut,
    height: 0.8,
    girth: 1.75,
    bend: -0.25,
    fronds: 2.6,
    pairs: 1.25,
    skirt: 16,
    skirtLength: 0.55,
    tall: [1.42, -0.42],
    sag: [0.1, 0.36],
    frond: 2.2,
    leaflet: 0.36,
    blade: 0.72,
    hang: 0.08,
    plume: 1.2,
    lift: [0.75, 0.35],
    bare: 0.16,
    stalk: 0.032,
    dark: [0.034, 0.088, 0.05],
    light: [0.155, 0.26, 0.15],
    gloss: 0.5,
    gold: 0.25,
    flare: 0.5,
    bark: 'stumps',
    wood: [0.27, 0.215, 0.16],
    fruit: [0.42, 0.19, 0.03],
    bead: 0.02,
  },
  Clump: {
    ...coconut,
    stems: 5,
    height: 0.68,
    girth: 0.4,
    bend: 0.35,
    fronds: 0.7,
    pairs: 1.25,
    skirt: 1,
    skirtLength: 0.2,
    tall: [1.35, 0.3],
    sag: [0.22, 0.75],
    frond: 1.6,
    leaflet: 0.5,
    blade: 0.82,
    hang: 0.3,
    plume: 0.1,
    lift: [0.95, 0.5],
    bare: 0.2,
    stalk: 0.019,
    dark: [0.03, 0.12, 0.012],
    light: [0.22, 0.38, 0.035],
    gloss: 0.7,
    gold: 0.85,
    flare: 0.5,
    bark: 'cane',
    rings: 5.5,
    wood: [0.25, 0.29, 0.075],
    sleeve: 0.55,
    fruit: [0.42, 0.27, 0.04],
    bead: 0.012,
  },
  Jungle: {
    ...coconut,
    height: 1.75,
    girth: 1.3,
    bend: 0.95,
    fronds: 1.75,
    pairs: 1.8,
    skirt: 13,
    skirtLength: 0.85,
    tall: [1.4, -0.38],
    sag: [0.22, 0.7],
    frond: 2.35,
    leaflet: 0.62,
    blade: 0.92,
    hang: 0.75,
    plume: 0.45,
    lift: [0.45, -0.45],
    bare: 0.12,
    stalk: 0.04,
    dark: [0.018, 0.068, 0.012],
    light: [0.15, 0.3, 0.03],
    gloss: 1,
    gold: 0.3,
    flare: 1.5,
    rings: 9.5,
    wood: [0.31, 0.275, 0.225],
  },
}

/** Rows of one kind in the shader's table. */
export const kindRows = 9
export const kindTable = (kinds: readonly PalmKind[]) =>
  kinds.flatMap(kind => {
    const k = palmForms[kind]
    return [
      ...k.tall,
      ...k.sag,
      k.frond,
      k.leaflet,
      k.pairs,
      k.skirtLength,
      ...k.dark,
      +k.fan,
      ...k.light,
      k.hang,
      k.flare,
      k.bulge,
      barks.indexOf(k.bark),
      k.sleeve,
      ...k.wood,
      k.rings,
      ...k.lift,
      k.stalk,
      k.bare,
      k.plume,
      k.gloss,
      k.blade,
      k.gold,
      ...k.fruit,
      k.bead,
    ]
  })
