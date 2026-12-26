import { reefActive } from '../sim/intertidal'
import { pondActive } from '../sim/pond'
import type { Parameter } from '../sim/settings'
import { defineApp } from './app-definition'

export const pages = [
  { id: 'Life', help: 'Stock the pool and adjust water clarity.', groups: {
    'On the water': ['lilyPads', 'lilyBlooms', 'frogs'],
    'Below the surface': ['fish', 'rays', 'jellies'],
    'Water': ['duckweed', 'pondScum', 'clearWater'],
  } },
  { id: 'Pond', help: 'Place the plants and shape the floating leaves.', groups: {
    Placement: ['pondX', 'pondZ', 'pondSpread', 'pondSeed'],
    'Lily pads': ['lilyDiameter', 'lilyHue', 'lilyCurl', 'lilyAge', 'lilyDew'],
    Rafts: ['algaeHue', 'duckweedSize', 'pondDrift'],
  } },
  { id: 'Blooms & frogs', help: 'Open the petals and set the rhythm of frog hops.', groups: {
    'Water lilies': ['lilySize', 'lilyOpen', 'lilyPetalHue', 'lilyBlush'],
    Frogs: ['frogLength', 'frogHue', 'frogHops', 'frogBreath'],
  } },
  { id: 'Reef', help: 'Move the reef toward the near bank or slow the current to watch the animals.', groups: {
    'On the rocks': ['anemones', 'seaSlugs', 'seaStars', 'urchins'],
    'In the crevices': ['crabs', 'octopus', 'shrimp', 'shellfish'],
    'In the water': ['sculpins', 'plankton', 'reefTempo', 'reefZ'],
  } },
  { id: 'Sea', help: 'Set the size, depth, color and motion of the swimmers.', groups: {
    School: ['animalSize', 'schoolSpread', 'schoolZ'],
    Motion: ['swimSpeed', 'finBeat', 'shoalTurn'],
    'Depth & light': ['swimDepth', 'seaHue', 'seaGlow'],
  } },
] as const satisfies readonly { id: string; help: string; groups: Record<string, readonly Parameter[]> }[]

export const tidepoolKeys = pages.flatMap(page => Object.values(page.groups).flat() as Parameter[])

export const tidepoolApp = defineApp({
  id: 'tidepool',
  title: 'Tidepool',
  group: 'World',
  heading: 'Scene',
  element: 'tidepool-studio',
  opaque: true,
  keys: [...tidepoolKeys, 'reefLayout'],
  needs: ['readTerrain', 'live', 'watchVideo', 'rig', 'scene', 'origin'],
  active: s => !s.hardFloor && (reefActive(s) || s.plankton) ? 'Living reef' : pondActive(s) ? 'Pond life' : s.fish || s.rays || s.jellies ? 'Sea life' : '',
  words: 'placer reef layout tide pool tidepools intertidal macro 3d models nudibranch octopus urchin sculpin anemone crabs barnacle chiton limpet sea slug shrimp plankton sea stars pond life sea reef fish school manta rays moon jelly jellyfish jellies frogs lily pads lilies flowers blooms duckweed algae scum rafts underwater swimming clarity',
  glyph: 'M2 6q3-3 6 0t6 0 7 0M2 15q7-9 15 0l5-4v8l-5-4q-8 9-15 0M7 14h.1',
  tags: ['water', 'plants', 'wildlife'],
  use: 'Dive among reef animals or grow a pond of lilies and frogs.',
  lore: 'Every spring the gardener counts the frogs. He gets a different answer on the way back.',
})
