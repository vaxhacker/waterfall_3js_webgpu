import { html, svg } from 'lit'

/** One cloven print that points to the right, 17 by 14. */
export const hoofPath = 'M1.3 5.9C-.3 3.3 1.9 1 5.4 1.2 9.8 1.5 14.2 3.9 17 6.1 12.5 5.7 6 6.7 1.3 5.9ZM1.3 8.1C-.3 10.7 1.9 13 5.4 12.8 9.8 12.5 14.2 10.1 17 7.9 12.5 8.3 6 7.3 1.3 8.1Z'
/** The round handle with the print. `turn` is where it points, in degrees
 * from the right, clockwise. */
export const hoofGrip = (turn = -90) => html`<svg class="hoof" viewBox="-14 -14 28 28" aria-hidden="true">
  <circle r="13"/>${svg`<path transform="rotate(${turn}) translate(-8.5 -7)" d=${hoofPath}/>`}</svg>`
/** The bare print, on a place where a deer could stand. */
export const hoofPrint = (turn: number) => html`<svg viewBox="-10 -10 20 20" aria-hidden="true">${svg`<path transform="rotate(${turn}) translate(-8.5 -7)" d=${hoofPath}/>`}</svg>`
