/**
 * Deer that somebody placed: up to nine, saved as one short text. Also the one
 * description of all deer settings.
 */
import { deer as deerDials, deerKinds, type DeerKind } from '@waterfallsim/studio/scene/deer'
import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const deerRoles = ['male', 'female', 'fawn'] as const
export type DeerRole = (typeof deerRoles)[number]
/** Saved scenes hold a place in this list, so only ever add to its end. */
export const deerStances = ['Standing', 'Grazing', 'Drinking', 'Lying down', 'Walking'] as const
export type DeerStance = (typeof deerStances)[number]
/** What people call the three. */
export const roleNames: Record<DeerKind, Record<DeerRole, string>> = {
  'White-tailed deer': { male: 'Buck', female: 'Doe', fawn: 'Fawn' },
  'Red deer': { male: 'Stag', female: 'Hind', fawn: 'Calf' },
  'Fallow deer': { male: 'Buck', female: 'Doe', fawn: 'Fawn' },
}

/** One deer where somebody put it. Every number is rounded to what a saved
 * scene can hold: a centimeter, and 128 directions. */
export interface PlacedDeer {
  /** Meters: to the right of the middle, and toward the viewer. */
  x: number
  z: number
  /** Degrees. 0 faces the viewer, 90 faces right. */
  heading: number
  role: DeerRole
  stance: DeerStance
}
/** One entry for each deer. A gap keeps the others as they are, because the
 * place in the list gives a deer its own size, shade and habits. */
export type PlacedHerd = readonly (PlacedDeer | null)[]
export const deerLimit = 9
/** How far from the middle a deer can be put, in meters. */
export const deerRange = 20.47

const zero = 2048, letters = 6
const cm = (meters: number) => Math.min(4095, Math.max(1, Math.round(100 * meters) + zero))
/** '1', then six letters a deer: two for x, two for z, and two with 7 bits of
 * direction, 2 of role and 3 of stance. A gap is all A. */
export function writeDeer(herd: PlacedHerd) {
  if (herd.length > deerLimit) throw Error('Too many deer')
  const slots = herd.map((deer) => {
    if (!deer) return 'A'.repeat(letters)
    const turn = Math.round(deer.heading / 360 * 128) & 127
    return writeLetters(cm(deer.x)) + writeLetters(cm(deer.z)) +
      writeLetters(turn << 5 | deerRoles.indexOf(deer.role) << 3 | deerStances.indexOf(deer.stance))
  })
  while (slots.length && /^A+$/.test(slots.at(-1)!)) slots.pop()
  return slots.length ? '1' + slots.join('') : ''
}

/** Refuses anything this app would not have written. */
export function readDeer(text: unknown): (PlacedDeer | null)[] {
  if (typeof text !== 'string') throw Error('Invalid deer')
  const herd = Array.from({ length: deerLimit }, (_, i): PlacedDeer | null => {
    const [x, z, rest] = [1, 3, 5].map((at) => readLetters(text, letters * i + at)) as [number, number, number]
    const role = deerRoles[rest >> 3 & 3], stance = deerStances[rest & 7]
    return x && z && role && stance ? { x: (x - zero) / 100, z: (z - zero) / 100, heading: (rest >> 5) * 360 / 128, role, stance } : null
  })
  if (writeDeer(herd) !== text) throw Error('Invalid deer')
  return herd
}

const deer = (role: DeerRole, stance: DeerStance, x: number, z: number, heading: number): PlacedDeer => ({ role, stance, x, z, heading })
/** Ready arrangements. Each deer moves to the nearest ground that carries it. */
export const deerGroups = {
  'A buck at the water': [deer('male', 'Standing', 3.1, 2.6, -62)],
  'Doe and fawn on the bank': [deer('female', 'Grazing', -4.3, 3.2, 70), deer('fawn', 'Standing', -3.4, 3.9, 118)],
  'A small herd in the mist': [
    deer('male', 'Standing', 5.6, -.6, -48), deer('female', 'Grazing', 4.4, .5, -96), deer('female', 'Walking', 6.9, .9, -70), deer('fawn', 'Standing', 5.4, 1.4, 24),
    deer('female', 'Lying down', 7.2, 2.3, -30),
  ],
} satisfies Record<string, PlacedHerd>

export const deerSettings = settingGroup({
  lock: 'Wildlife',
  texts: {
    deer: ['', 'Up to nine deer. Each has its own spot, direction and pose, and always stands on firm ground or in shallow water.', readDeer],
  },
  dials: deerDials,
  choices: {
    deerKind: ['White-tailed deer', 'Kind of deer', deerKinds,
      'Choose white-tailed deer, red deer with their heavy stags, or spotted fallow deer.'],
  },
  words: 'deer animal wildlife white-tail whitetail red deer fallow stag buck doe hind fawn antlers',
})
export const deerChoices = deerSettings.starts
