import { once } from '@waterfallsim/studio/scene/once'
import type { Point } from '@waterfallsim/studio/ui/lettering/pen'
import { fontOf } from '@waterfallsim/studio/ui/titles/type'
import { piecesOf, type Box, type Face } from '@waterfallsim/studio/ui/titles/layout'

export type Paper = CanvasRenderingContext2D

export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x))
/** How far a step of the entrance is that starts at a second and takes some. */
export const step = (now: number, start: number, seconds: number) => clamp((now - start) / seconds)
export const smooth = (x: number) => x * x * (3 - 2 * x)
export const settle = (x: number) => 1 - (1 - x) ** 3
/** Goes a little too far and comes back. */
export const spring = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2
export const blend = (from: number, to: number, x: number) => from + (to - from) * x

/** A drawing that is made once and laid down many times. */
export function sheet(width: number, height: number, draw: (paper: Paper) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  const paper = canvas.getContext('2d')
  if (paper) draw(paper)
  return canvas
}

/** What a drawing leaves inside a box, made once and then only laid down.
 * Blurred light is dear, and most of a picture has none. */
export function patch({ x, y, width, height }: Box, draw: (paper: Paper) => void) {
  const left = Math.floor(x), top = Math.floor(y)
  const drawing = once(() => sheet(width + 1, height + 1, paper => {
    paper.translate(-left, -top)
    draw(paper)
  }))
  return (paper: Paper) => paper.drawImage(drawing(), left, top)
}

/** Darken the scene softly behind letters, so white water cannot swallow them. */
export function shade(paper: Paper, { x, y, width, height }: Box, color: string, alpha: number) {
  paper.save()
  paper.translate(x + width / 2, y + height / 2)
  paper.scale(width / 2, height / 2)
  const light = paper.createRadialGradient(0, 0, 0, 0, 0, 1)
  // Even steps show as rings. These follow a bell.
  for (let i = 0; i <= 10; i++) light.addColorStop(i / 10, `rgb(${color} / ${(alpha * (0.5 + 0.5 * Math.cos(Math.PI * i / 10)) ** 0.8).toFixed(3)})`)
  paper.fillStyle = light
  paper.fillRect(-1, -1, 2, 2)
  paper.restore()
}

export const grow = ({ x, y, width, height }: Box, across: number, down = across): Box =>
  ({ x: x - across, y: y - down, width: width + 2 * across, height: height + 2 * down })

/** Puts one letter down. It may move or fade it. */
export type WriteLetter = (letter: string, x: number, y: number, index: number) => void
/** Letters with room between them, one by one where the script allows it. */
export function spaced(paper: Paper, text: string, x: number, y: number, face: Face, size: number, spacing: number, write: WriteLetter) {
  paper.font = fontOf(face, size)
  let at = x, index = 0
  for (const letter of piecesOf(text)) {
    write(letter, at, y, index++)
    at += paper.measureText(letter).width + spacing * size
  }
}

export function follow(paper: Paper | Path2D, line: readonly Point[]) {
  // The first of a path moves there by itself, but a path may hold more lines.
  line.forEach(([x, y], i) => {
    if (i) paper.lineTo(x, y)
    else paper.moveTo(x, y)
  })
}
export function lengthOf(line: readonly Point[]) {
  let length = 0, last = line[0]
  for (const point of line) {
    if (last) length += Math.hypot(point[0] - last[0], point[1] - last[1])
    last = point
  }
  return length
}

/** A box with its corners cut to a slant, `lean` pixels over its height. */
export function slab(paper: Paper, { x, y, width, height }: Box, lean: number) {
  paper.beginPath()
  paper.moveTo(x + lean, y)
  paper.lineTo(x + width + lean, y)
  paper.lineTo(x + width, y + height)
  paper.lineTo(x, y + height)
  paper.closePath()
}
