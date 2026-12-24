/**
 * The shapes that Synesthesia prints for its notes. Kandinsky asked his
 * students at the Bauhaus which form belongs to which color, and settled on a
 * yellow triangle, a red square and a blue circle. Colors in between take the
 * form of the nearest one, and gray is a line.
 */
import { gray, hueOf, strengthOf, type Tone } from '../sim/color-sweep'

export type Shape = 'triangle' | 'square' | 'circle' | 'line'

export function shapeOf(tone: Tone): Shape {
  if (strengthOf(tone) < gray) return 'line'
  const hue = hueOf(tone)
  if (hue >= 60 && hue < 175) return 'triangle'
  return hue >= 175 && hue < 325 ? 'circle' : 'square'
}

/** The color itself, a little stronger, so that it holds on paper. */
export const inkOf = ({ l, a, b }: Tone) => `oklab(${Math.min(.8, Math.max(.24, l)).toFixed(3)} ${(a * 1.35).toFixed(3)} ${(b * 1.35).toFixed(3)})`

export function drawShape(pen: CanvasRenderingContext2D, shape: Shape, x: number, y: number, size: number) {
  const r = size / 2
  pen.beginPath()
  if (shape === 'circle') pen.arc(x, y, r, 0, 2 * Math.PI)
  else if (shape === 'square') pen.rect(x - r * .88, y - r * .88, size * .88, size * .88)
  else if (shape === 'line') pen.rect(x - r, y - size * .11, size, size * .22)
  else {
    pen.moveTo(x, y - r * 1.12)
    pen.lineTo(x + r * 1.1, y + r * .82)
    pen.lineTo(x - r * 1.1, y + r * .82)
    pen.closePath()
  }
  pen.fill()
}
