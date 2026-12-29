import { centreLines, type Lines } from '@waterfallsim/studio/ui/lettering/pen'
import { follow, sheet, type Paper } from '@waterfallsim/studio/ui/titles/brushes'
import { standIn, type DrawnLine } from '@waterfallsim/studio/ui/titles/drawn'
import { fontOf } from '@waterfallsim/studio/ui/titles/type'

export interface PixelPen {
  /** Height of a capital and thickness of a stroke, in pixels of the small picture. */
  readonly capital: number
  readonly stroke: number
  readonly set: number
  readonly track: number
  readonly slant: number
}

export const pixelLines = (text: string, { set, track, slant }: PixelPen): Lines | undefined => centreLines(text, { set, track, slant })

/** Which pixels of a small picture are ink. */
export class Bitmap {
  constructor(readonly width: number, readonly height: number, private readonly ink = new Uint8Array(width * height)) {}
  at(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && !!this.ink[y * this.width + x]
  }
  /** The same with every edge moved outwards. */
  wider(by: number) {
    const ink = new Uint8Array(this.width * this.height)
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      for (let dy = -by; dy <= by && !ink[y * this.width + x]; dy++) for (let dx = -by; dx <= by; dx++)
        if (Math.abs(dx) + Math.abs(dy) <= by + +(by > 1) && this.at(x + dx, y + dy)) ink[y * this.width + x] = 1
    }
    return new Bitmap(this.width, this.height, ink)
  }
  /** Paint each row in its own colour. */
  paint(paper: Paper, x: number, y: number, color: (row: number) => string) {
    for (let j = 0; j < this.height; j++) {
      paper.fillStyle = color(j)
      for (let i = 0; i < this.width; i++) {
        const from = i
        while (this.at(i, j)) i++
        if (i > from) paper.fillRect(x + from, y + j, i - from, 1)
      }
    }
  }
}

/** Draw letters small and keep only whole pixels, as an old machine had them.
 * `margin` leaves room for outlines, accents and tails. */
export function pixelText({ text, lines, width: wide }: DrawnLine, pen: PixelPen, margin = 6): Bitmap {
  const scale = (pen.capital - pen.stroke) / 100
  const type = fontOf(standIn, pen.capital * 1.38)
  const width = Math.ceil(lines ? lines.width * scale + pen.stroke : wide * pen.capital) + 2 * margin
  const height = pen.capital + 2 * margin
  const paper = sheet(width, height, paper => {
    if (lines) {
      paper.lineCap = paper.lineJoin = 'round'
      paper.lineWidth = pen.stroke / scale
      paper.translate(margin + pen.stroke / 2, margin + pen.stroke / 2)
      paper.scale(scale, scale)
      for (const line of lines.strokes) {
        paper.beginPath()
        follow(paper, line)
        paper.stroke()
      }
    } else {
      paper.font = type
      paper.fillText(text, margin, margin + pen.capital)
    }
  }).getContext('2d')!
  const { data } = paper.getImageData(0, 0, width, height), ink = new Uint8Array(width * height)
  for (let i = 0; i < ink.length; i++) ink[i] = +(data[4 * i + 3]! > 118)
  return new Bitmap(width, height, ink)
}
