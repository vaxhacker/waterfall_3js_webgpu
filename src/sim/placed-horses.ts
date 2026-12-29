import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

// Append only. The low five bits of each saved direction select a horse and pose.
export const coats = ['Bay', 'Black', 'Palomino', 'Grey', 'Chestnut'] as const
export const stances = ['Standing', 'Grazing'] as const
export const horseLimit = 6
export interface PlacedHorse {
  x: number
  z: number
  heading: number
  coat: typeof coats[number]
  stance: typeof stances[number]
}

const cm = (m: number) => Math.max(1, Math.min(4095, Math.round(m * 100) + 2048))
export function writeHorses(slots: readonly (PlacedHorse | null)[]) {
  if (slots.length > horseLimit) throw Error('Too many horses')
  const rows = slots.map(h => {
    if (!h) return 'AAAAAA'
    const turn = Math.round(h.heading * 128 / 360) & 127
    return writeLetters(cm(h.x)) + writeLetters(cm(h.z)) +
      writeLetters(turn << 5 | coats.indexOf(h.coat) << 2 | stances.indexOf(h.stance))
  })
  while (rows.at(-1) === 'AAAAAA') rows.pop()
  return rows.length ? '1' + rows.join('') : ''
}

export function readHorses(text: unknown): (PlacedHorse | null)[] {
  if (typeof text !== 'string' || text.length > 1 + horseLimit * 6) throw Error('Invalid horses')
  const slots = Array.from({ length: horseLimit }, (_, slot) => {
    const at = slot * 6 + 1
    const x = readLetters(text, at), z = readLetters(text, at + 2), bits = readLetters(text, at + 4)
    const coat = coats[bits >> 2 & 7], stance = stances[bits & 3]
    return x && z && coat && stance ? {
      x: (x - 2048) / 100, z: (z - 2048) / 100, heading: (bits >> 5) * 360 / 128, coat, stance,
    } : null
  })
  if (writeHorses(slots) !== text) throw Error('Invalid horses')
  return slots
}

export const horseSettings = settingGroup({
  lock: 'Wildlife',
  texts: {
    horses: ['', 'Place up to six horses on the banks in Hey Dude! Choose a coat, pose and direction for each.', readHorses],
  },
  words: 'horse horses ranch hey dude grazing herd equine',
})
