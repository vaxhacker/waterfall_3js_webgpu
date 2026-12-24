import { shippedPicture } from '../sim/shipped-pictures'
import type { Tour } from '../sim/tours'

/** True in a frame on someone else's page, made by Copy embed code. It shows
 * the moving picture and nothing else, and takes no clicks, keys or scrolling. */
export const embedded = new URLSearchParams(location.search).has('embed')

/** Nobody can press Next in a frame, so the tour goes on by itself and starts over. */
export const unattended = (tour: Tour): Tour =>
  ({ ...tour, loop: true, cues: tour.cues.map((cue) => ({ ...cue, wait: false })) })

/** Show the scene's still until the water moves, or for good without WebGPU. */
export async function showStill(cover: HTMLElement, index: number) {
  const file = await shippedPicture(index)
  if (file) cover.style.setProperty('--still', `url("${new URL(file, document.baseURI).href}")`)
}
