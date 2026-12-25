import { html, svg } from 'lit'

/** The round handle that turns a tree: an arc with an arrow around a trunk.
 * `toward` is where it stands on the ring, in degrees from the right, clockwise. */
export const turnHandle = (toward: number) => html`<svg class="handle" viewBox="-14 -14 28 28" aria-hidden="true">
  <circle r="12"/>${svg`<path transform="rotate(${toward})" d="M-2.6 -5.6A6.2 6.2 0 1 1 -2.6 5.6M-6.4 3.4 -2.9 5.7 -5.2 9.2"/>`}</svg>`
/** A place where a tree could stand. */
export const treeSpotMark = html`<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-8 1.9-1.9 8 0 1.9 1.9 0 8-1.9 1.9-8 0-1.9-1.9Z"/></svg>`
