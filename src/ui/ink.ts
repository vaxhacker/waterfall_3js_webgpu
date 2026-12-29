import { svg } from 'lit'
import { brush, placed, shape, type Place } from '@waterfallsim/studio/ui/brush'

/** Draws in the manner of nineties clip art, at one place in a picture: flat
 * color over its own ink. The ink sits a little down and to the right, so a
 * line is thin toward the light and thick away from it, whichever way the pen
 * is turned. The colors are classes in styles/ink.css. */
export class Pen {
  constructor(readonly place?: Place) {}

  /** Where a point of this drawing is in the picture. */
  spot(x: number, y: number) {
    return this.place ? placed(this.place, x, y) : { x, y }
  }
  readonly ink = (points: string, line = '') => svg`<path class=${`ink ${line}`} d=${shape(points, this.place)}></path>`
  readonly flat = (color: string, ...shapes: string[]) =>
    svg`<path class=${color} d=${shapes.map((points) => shape(points, this.place)).join('')}></path>`
  /** One flat color in its ink. */
  readonly part = (color: string, points: string, line = '') => svg`${this.ink(points, line)}${this.flat(color, points)}`
  readonly lines = (color: string, ...strokes: string[]) =>
    svg`<path class=${color} d=${strokes.map((points) => brush(points, this.place)).join('')}></path>`
}
