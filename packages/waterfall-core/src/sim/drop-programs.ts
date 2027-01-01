import { beadShape } from '@waterfallsim/studio/scene/drop-profile'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'

const original = {
  ...beadShape.defaults,
  dropMin: defaults.dropMin,
  dropMax: defaults.dropMax,
  dropBias: defaults.dropBias,
  beads: defaults.beads,
  stretch: defaults.stretch,
  variance: defaults.variance,
}
type Bead = Pick<Settings, keyof typeof original>
export const dropletKeys = Object.keys(original) as (keyof Bead)[]

// A recipe restores the whole instrument. Avoid capturing a liquid, nozzle,
// camera, scene clock or modulation route from the scene used to design it.
function program(name: string, description: string, patch: Partial<Bead>) {
  return { name, description, patch: { ...original, ...patch } }
}
export const dropPrograms = [
  program('Falls', 'Restore the original profile, sizes and motion.', {}),
  program('Dew pearls', 'Round, nearly equal beads with no stretch.', {
    dropMin: 8, dropMax: 10, dropBias: 1, stretch: 0, variance: 0,
  }),
  program('April shower', 'Fine spray with a few pointed raindrops.', {
    dropAspect: 1.24, dropTaper: 88, dropMin: 1.6, dropMax: 16, dropBias: 2.65,
    dropPulse: 14, dropHertz: 3.2, stretch: 0.5, variance: 95,
  }),
  program('Silver comets', 'Long trailing tips with a slight curve.', {
    dropAspect: 1.8, dropTaper: 96, dropBend: -60, dropBias: 0.75, dropMax: 32,
    stretch: 1.55, variance: 60,
  }),
  program('Hourglass', 'Twin lobes joined by a fine thread.', {
    dropAspect: 1.42, dropWaist: 79, dropMin: 7, dropMax: 25, dropBias: 1.2,
    dropPulse: 30, dropHertz: 1.25, stretch: 0.25,
  }),
  program('Copper bells', 'Broad shoulders taper into a narrow leading edge.', {
    dropAspect: 0.81, dropTaper: -82, dropMin: 3, dropBias: 0.6, beads: 1.35,
    stretch: 0.4, variance: 50,
  }),
  program('Crescent', 'A curved waist and a heavier lower lobe.', {
    dropAspect: 1.03, dropTaper: 28, dropWaist: 34, dropBend: 100, dropMin: 7,
    dropMax: 37, dropBias: 1.5, beads: 1.2, stretch: 0.65, variance: 94,
  }),
  program('Jellyfish', 'Large, flat beads with a deep slow pulse.', {
    dropAspect: 0.64, dropMin: 9, dropMax: 42, dropBias: 1.1, beads: 1.65,
    dropPulse: 87, dropHertz: 0.8, stretch: 0.4, variance: 68,
  }),
]
