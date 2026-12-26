import { bareReef, reefDefaults } from '../sim/intertidal'
import { lifeDefaults } from '../sim/life'
import { pond, pondRecipes } from '../sim/pond'
import type { Settings } from '../sim/settings'

export const emptyPool = { ...bareReef, plankton: 0, lilyPads: 0, lilyBlooms: 0, duckweed: 0, pondScum: 0, frogs: 0, fish: 0, rays: 0, jellies: 0 }

const populations = Object.keys(emptyPool) as (keyof typeof emptyPool)[]
export const occupied = (s: Settings) => populations.some(key => s[key] > 0)

// The other life defaults are for mushrooms. Clarity belongs to the water
// itself, so changing a habitat leaves that and the rest of the scene alone.
const { fish, rays, jellies, swimSpeed, animalSize, schoolSpread, swimDepth, schoolZ, seaHue, seaGlow, finBeat, shoalTurn } = lifeDefaults
const habitat = (patch: Partial<Settings>) => ({
  ...reefDefaults, ...pond.defaults, fish, rays, jellies, swimSpeed, animalSize, schoolSpread, swimDepth, schoolZ, seaHue, seaGlow, finBeat, shoalTurn,
  ...patch,
})

export const starter = { name: 'Sunlit shallows', patch: habitat({
  lilyPads: 12, lilyBlooms: 4, duckweed: 28, frogs: 2, frogLength: 21, lilyDiameter: 56,
  anemones: 1, crabs: 1, seaStars: 1, plankton: 18,
  fish: 14, rays: 1, jellies: 3, swimDepth: .32, seaHue: 188, seaGlow: 1.2,
}) }

export const habitats = [
  starter,
  { name: 'Living reef', patch: habitat({
    anemones: 2, seaSlugs: 3, seaStars: 4, urchins: 1, crabs: 3, octopus: 1, shrimp: 1, sculpins: 2, shellfish: 5,
    plankton: 54, fish: 9, jellies: 3, animalSize: .58, schoolZ: 2.35, seaHue: 38, swimDepth: .31,
  }) },
  ...pondRecipes.filter(recipe => recipe.name !== 'Clear pond').map(({ name, patch }) => ({ name, patch: habitat(patch) })),
  { name: 'Ribbon reef', patch: habitat({ fish: 52, animalSize: .85, swimSpeed: 1.3, seaHue: 34, schoolSpread: 1.4, swimDepth: .33 }) },
  { name: 'Manta pass', patch: habitat({ rays: 4, fish: 9, animalSize: 1.35, schoolSpread: 1.6, seaHue: 216, swimSpeed: .65 }) },
  { name: 'Moon nursery', patch: habitat({ jellies: 18, animalSize: 1.15, swimSpeed: .42, seaGlow: 2.1, seaHue: 284, finBeat: .65 }) },
]
