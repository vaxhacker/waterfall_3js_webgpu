import type { Settings } from './settings'

export const reefGroups = {
  anemones: ['Green sea anemone', 'Starburst anemone'],
  seaSlugs: ['Opalescent nudibranch', 'Spanish shawl', 'Giant nudibranch'],
  seaStars: ['Ochre sea stars', 'Purple ochre sea star', 'Bat star', 'Bat star and urchins'],
  urchins: ['Purple sea urchins'],
  crabs: ['Purple shore crab', 'Hermit crab', 'Blueband hermit crab'],
  octopus: ['California two-spot octopus'],
  shrimp: ['Stout coastal shrimp'],
  sculpins: ['Woolly sculpin', 'Tidepool sculpin'],
  shellfish: ['Lined chiton', 'Owl limpet', 'Black turban snail', 'Gooseneck barnacle', 'Gooseneck barnacles'],
} as const
export type ReefKey = keyof typeof reefGroups
export const reefKeys = Object.keys(reefGroups) as ReefKey[]
export const reefNames = Object.values(reefGroups).flat()
export const reefActive = (s: Settings) => reefKeys.some(key => s[key] >= .5)
export const bareReef = {
  anemones: 0, seaSlugs: 0, seaStars: 0, urchins: 0, crabs: 0, octopus: 0, shrimp: 0, sculpins: 0, shellfish: 0,
}
export const reefDefaults = { ...bareReef, reefTempo: 1, reefZ: 4.65, plankton: 0 }
export const reefControls = {
  anemones: ['Anemones', 0, 2, 1, ''],
  seaSlugs: ['Nudibranchs', 0, 3, 1, ''],
  seaStars: ['Sea star colonies', 0, 4, 1, ''],
  urchins: ['Urchin colony', 0, 1, 1, ''],
  crabs: ['Crabs', 0, 3, 1, ''],
  octopus: ['Octopus', 0, 1, 1, ''],
  shrimp: ['Shrimp', 0, 1, 1, ''],
  sculpins: ['Sculpins', 0, 2, 1, ''],
  shellfish: ['Shell colonies', 0, 5, 1, ''],
  reefTempo: ['Reef motion', 0, 3, .01, '×'],
  reefZ: ['Reef position', 2.5, 6, .05, 'm'],
  plankton: ['Plankton', 0, 100, 1, '%'],
} as const
export const reefAdvice = {
  anemones: 'Green and starburst anemones fold their crowns when animals pass.',
  seaSlugs: 'Add an opalescent nudibranch, a Spanish shawl and a giant nudibranch.',
  seaStars: 'Add ochre and bat stars, including a colony shared with urchins.',
  urchins: 'Set a group of purple urchins grazing on the reef.',
  crabs: 'The shore crab and two hermits retreat into cover when the octopus approaches.',
  octopus: 'The two-spot octopus reaches out to hunt and changes color as it moves.',
  shrimp: 'A striped coastal shrimp grazes among the rocks and darts away from the octopus.',
  sculpins: 'Woolly and tidepool sculpins rest on their fins between short swims.',
  shellfish: 'Add a chiton, limpet, turban snail and two groups of gooseneck barnacles.',
  reefTempo: 'Set the speed of the reef animals, kelp and suspended particles. Zero holds them still.',
  reefZ: 'Move automatic sites toward the bank. Placed sites stay put. Deep or narrow pools may hide part of it.',
  plankton: 'Suspend drifting plankton and small rising bubbles above the reef.',
}

// Local metres from the centre of the reef. The octopus and its prey
// share a ledge, with lower outcrops breaking up the foreground.
export type Site = [x: number, height: number, z: number, width: number]
export const sites: Record<typeof reefNames[number], Site> = {
  'Green sea anemone': [-.72, -.54, .02, .54],
  'Starburst anemone': [1.31, -.62, -.08, .46],
  'Opalescent nudibranch': [-.48, -.68, .52, .34],
  'Spanish shawl': [.12, -.79, .85, .36],
  'Giant nudibranch': [1.61, -.78, .54, .33],
  'Ochre sea stars': [-1.25, -.68, .56, .73],
  'Purple ochre sea star': [.95, -.69, .62, .51],
  'Bat star': [-1.74, -.44, -.54, .46],
  'Bat star and urchins': [.64, -.44, -.85, .62],
  'Purple sea urchins': [-1.38, -.52, -.12, .55],
  'Purple shore crab': [.76, -.6, -.05, .42],
  'Hermit crab': [-.87, -.44, -.83, .37],
  'Blueband hermit crab': [-1.9, -.66, .18, .35],
  'California two-spot octopus': [0, -.61, -.14, .81],
  'Stout coastal shrimp': [.39, -.62, .33, .37],
  'Woolly sculpin': [-.52, -.43, -1.24, .42],
  'Tidepool sculpin': [1.32, -.54, -.95, .38],
  'Lined chiton': [-.81, -.71, .92, .26],
  'Owl limpet': [1.83, -.55, -.32, .25],
  'Black turban snail': [-.19, -.47, -.88, .28],
  'Gooseneck barnacle': [.59, -.81, 1.01, .23],
  'Gooseneck barnacles': [-1.73, -.81, .88, .32],
}
