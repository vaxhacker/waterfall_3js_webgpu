/**
 * The settings of the poppies on the banks, and what follows from them alone.
 * Where each stem stands is in renderer/plants/poppies/poppy-bed.ts.
 */
import { plantsSway } from '../../air/airjet'
import { defineDials } from '../../settings/dials'
import { settingGroup } from '../../settings/setting-group'
import type { Settings } from '../../settings/settings'

export const poppyKinds = [
  'Lilac', 'Scarlet fringe', 'Corn poppy', 'Iceland poppy', 'Himalayan blue', 'Oriental poppy', 'Peony form', 'Danish flag',
] as const

export type PoppyKind = (typeof poppyKinds)[number]

/** Where the life of a poppy turns, in the units of Bloom stage. The shader
 * folds, opens and dries its parts around the same numbers. */
export const poppyLife = { opens: 24, falls: 58, bare: 68, dry: 92 } as const

/** The stage of one stem. `ahead` runs from -1 to 1 through a mixed bank. */
export function stemStage(s: { poppyStage: number; poppyAges: number }, ahead: number) {
  return Math.min(100, Math.max(2, s.poppyStage + 0.85 * s.poppyAges * ahead))
}

/** Poppies start at zero, so every scene keeps its present banks until they are raised. */
export const poppies = defineDials({
  poppies: [0, 'Poppies', 0, 100, 1, '%',
    'Plant poppies along both banks. Stems come up in a fixed order, so raising this never moves the ones already there.'],
  poppyShare: [0, 'Second share', 0, 100, 1, '%',
    'Set how many of the stems are the second kind of poppy.'],
  poppySide: [0, 'Left to right', -1, 1, .01, '',
    'Move the poppies toward the left or the right bank. At zero both banks have the same number.'],
  poppyHeight: [1, 'Stem height', .5, 1.6, .01, '×',
    'Grow shorter or taller stems.'],
  poppySize: [1, 'Flower size', .5, 2, .01, '×',
    'Grow smaller or larger flowers and pods.'],
  poppyStage: [50, 'Bloom stage', 0, 100, 1, '%',
    'Move through the life of a poppy: nodding bud, open flower, falling petals, green pod, then dry pod.'],
  poppyAges: [20, 'Mixed ages', 0, 100, 1, '%',
    'Let some stems run ahead of the others. At zero they all bloom together.'],
  poppyCrumple: [.7, 'Petal crumple', 0, 1, .01, '×',
    'Fold the petals like the tissue they come out of the bud as.'],
  poppyFringe: [1, 'Petal fringe', 0, 1.5, .01, '×',
    'Cut the petal edges of fringed kinds deeper. Other kinds keep smooth petals.'],
  poppyGlow: [1, 'Backlight', 0, 2, .01, '×',
    'Let the sun shine through thin petals. Strongest with the sun behind the flower.'],
  poppySatin: [1, 'Petal satin', 0, 2, .01, '×',
    'Set the soft sheen along the petals.'],
  poppyWax: [1, 'Pod wax', 0, 1.5, .01, '×',
    'Set the pale blue-grey bloom on green pods. At zero the pods are plain green.'],
  poppyDew: [0, 'Water drops', 0, 1, .01, '×',
    'Bead water on pods and leaves, most of all near the falls.'],
  poppyCuts: [0, 'Cut marks', 0, 6, 1, '',
    'Mark the pods with fine upright lines and beads of white sap. Only opium poppies show them.'],
  poppyCutShare: [50, 'Marked pods', 0, 100, 1, '%',
    'Set how many of the pods carry cut marks.'],
  poppyBeads: [.3, 'Bead age', 0, 1, .01, '×',
    'Darken the beads from fresh white to dry brown.'],
  poppySway: [1, 'Stem sway', 0, 3, .01, '×',
    'Bend the stems in the wind.'],
  poppyNod: [0, 'Nodding', 0, 1, .01, '×',
    'Let the flowers nod slowly, as if falling asleep.'],
})
export const poppySettings = settingGroup({
  lock: 'Plants',
  dials: poppies,
  choices: {
    poppyKind: ['Lilac', 'Kind of poppy', poppyKinds, 'Choose the poppy that grows on the banks.'],
    poppyOther: ['Corn poppy', 'Second poppy', poppyKinds, 'Choose the poppy mixed in by Second share. At 0% none of it grows.'],
  },
  words: 'opium poppy flower blossom papaver seed pod capsule meconopsis bank plants',
})
/** Which poppies grow. At a share of zero the second kind stays out. */
export const poppyChoices = poppySettings.starts

/** Whether their shadows move over the ground. */
export const poppiesMove = (s: Settings) => s.poppies > 0 && (plantsSway(s) || s.poppyNod > 0)
