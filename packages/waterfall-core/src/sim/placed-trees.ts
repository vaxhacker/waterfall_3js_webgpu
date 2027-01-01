/**
 * Christmas trees that somebody placed: up to seven, saved as one short text.
 * Also the one description of all Christmas tree settings.
 */
import {
  xmas,
  xmasGarlands,
  xmasKinds,
  xmasLightColors,
  xmasLightShows,
  xmasThemes,
  xmasToppers,
} from '@waterfallsim/studio/scene/christmas'
import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

/** One Christmas tree where somebody put it. Every number is rounded to what a
 * saved scene can hold: a centimeter, 32 heights and 128 directions. */
export interface PlacedTree {
  /** Meters: to the right of the middle, and toward the viewer. */
  x: number
  z: number
  /** Meters from the ground to the tip, without the topper. */
  height: number
  /** Degrees around its own trunk. */
  turn: number
}
/** One entry for each tree. A gap keeps the others as they are, because the
 * place in the list gives a tree its own boughs and decorations. */
export type PlacedTrees = readonly (PlacedTree | null)[]
export const treeLimit = 7
/** How far from the middle a tree can be put, in meters. */
export const treeRange = 20.47
export const treeHeights = [1.2, 9] as const

const zero = 2048, letters = 6, steps = 31
const [least, most] = treeHeights
const cm = (meters: number) => Math.min(4095, Math.max(1, Math.round(100 * meters) + zero))
const heightAt = (step: number) => Math.round(100 * least * (most / least) ** (step / steps)) / 100
const stepOf = (height: number) => Math.min(steps, Math.max(0, Math.round(steps * Math.log(height / least) / Math.log(most / least))))
/** The nearest height that a saved scene can hold. */
export const treeHeight = (height: number) => heightAt(stepOf(height))

/** '1', then six letters a tree: two for x, two for z, and two with 5 bits of
 * height and 7 of direction. A gap is all A. */
export function writeTrees(trees: PlacedTrees) {
  if (trees.length > treeLimit) throw Error('Too many trees')
  const slots = trees.map((tree) => {
    if (!tree) return 'A'.repeat(letters)
    const turn = Math.round(tree.turn / 360 * 128) & 127
    return writeLetters(cm(tree.x)) + writeLetters(cm(tree.z)) + writeLetters(stepOf(tree.height) << 7 | turn)
  })
  while (slots.length && /^A+$/.test(slots.at(-1)!)) slots.pop()
  return slots.length ? '1' + slots.join('') : ''
}

/** Refuses anything this app would not have written. */
export function readTrees(text: unknown): (PlacedTree | null)[] {
  if (typeof text !== 'string') throw Error('Invalid trees')
  const trees = Array.from({ length: treeLimit }, (_, i): PlacedTree | null => {
    const [x, z, rest] = [1, 3, 5].map((at) => readLetters(text, letters * i + at)) as [number, number, number]
    return x && z ? { x: (x - zero) / 100, z: (z - zero) / 100, height: heightAt(rest >> 7), turn: (rest & 127) * 360 / 128 } : null
  })
  if (writeTrees(trees) !== text) throw Error('Invalid trees')
  return trees
}

export const xmasSettings = settingGroup({
  lock: 'Wildlife',
  texts: {
    xmasTrees: ['', 'Up to seven Christmas trees. Each has its own spot, height and direction, and always stands on firm ground.', readTrees],
  },
  dials: xmas,
  choices: {
    xmasKind: ['Nordmann fir', 'Kind of Christmas tree', xmasKinds,
      'Choose the tree: a full Nordmann fir, a drooping Norway spruce, a silvery blue spruce or a slender fir.'],
    xmasLightColor: ['Warm white', 'Color of the tree lights', xmasLightColors, 'Choose the color of the tree lights.'],
    xmasLightShow: ['Twinkle', 'Movement of the tree lights', xmasLightShows,
      'Keep the tree lights steady, or let them twinkle, breathe or run along the string.'],
    xmasTheme: ['Red and gold', 'Colors of the decorations', xmasThemes,
      'Choose the colors of the baubles, the garland and the presents together.'],
    xmasTopper: ['Star', 'Tree topper', xmasToppers, 'Choose what sits at the top of the tree.'],
    xmasGarland: ['Beads', 'Garland', xmasGarlands, 'Choose what is led around the tree: tinsel, beads or a ribbon.'],
  },
  words: 'christmas tree xmas holiday noel yule fir spruce decorations ornaments baubles fairy lights tinsel garland star angel presents gifts',
})
export const xmasChoices = xmasSettings.starts
