import { morphFlashes, tourFlashes } from './flashes'
import type { Settings } from './settings'
import { defaultSlides, type SlideOptions } from './slides'
import { tours, type Tour } from './tours'
import { transitionDuration } from './transition'

const softly: SlideOptions = { ...defaultSlides, mode: 'Soft morph', out: 1.2, in: 1.8, feather: 97, warp: 6, swirl: 0 }

/** The way from the scene on screen into a tour: the morph that ends the tour
 * before it, or else a soft one. A plain fade with reduced motion, and where a
 * morph between the two scenes would flash. */
export function joinTours(from: Settings, to: Settings, calm: boolean, before?: Tour): SlideOptions {
  if (calm || morphFlashes(from, to)) return defaultSlides
  const last = before?.cues.at(-1)
  return last?.mode.endsWith('morph') && transitionDuration(last) ? last : softly
}

/** A built-in tour picked at random. Nobody sees its name first, so nothing
 * could warn of flashes: tours with any stay out. */
export function surpriseTour(except: readonly string[], random = Math.random): Tour {
  const choices = tours.filter(({ name }) => !except.includes(name))
  const tour = choices[Math.floor(random() * choices.length)]!
  return tourFlashes(tour) ? surpriseTour([...except, tour.name], random) : tour
}
