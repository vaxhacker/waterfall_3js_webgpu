import { morphFlashes, tourFlashes, washes } from '@waterfallsim/studio/scene/flashes'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { defaultSlides, type SlideOptions } from '@waterfallsim/studio/scene/slides'
import { readTransition, tours, type Tour } from '@waterfallsim/studio/scene/tours'
import { transitionDuration } from '@waterfallsim/studio/scene/transition'

const softly: SlideOptions = { ...defaultSlides, mode: 'Soft morph', out: 1.2, in: 1.8, feather: 97, warp: 6, swirl: 0 }

/** The way out of a tour into the next: what someone set, or the morph that
 * ends the tour, or else a soft one. */
export function tourExit(tour?: Tour): SlideOptions {
  if (tour?.after?.morph) return { hold: 0, ...tour.after.morph }
  const last = tour?.cues.at(-1)
  return last?.mode.endsWith('morph') && transitionDuration(last) ? { hold: 0, ...readTransition(last) } : softly
}
/** The way from the scene on screen into a tour. A plain fade with reduced
 * motion, and where the change or a morph between the two scenes would flash. */
export function joinTours(from: Settings, to: Settings, calm: boolean, before?: Tour): SlideOptions {
  const exit = tourExit(before)
  return calm || washes(exit) || morphFlashes(from, to) ? defaultSlides : exit
}

/** A built-in tour picked at random. Nobody sees its name first, so nothing
 * could warn of flashes: tours with any stay out. */
export function randomTour(except: readonly string[], random = Math.random): Tour {
  const choices = tours.filter(({ name }) => !except.includes(name))
  const tour = choices[Math.floor(random() * choices.length)]!
  return tourFlashes(tour) ? randomTour([...except, tour.name], random) : tour
}
