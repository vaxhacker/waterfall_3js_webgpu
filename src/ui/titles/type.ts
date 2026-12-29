import type { Face, Ruler } from '@waterfallsim/studio/ui/titles/layout'

export const fontOf = ({ family, weight, italic }: Face, size: number) => `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`

let paper: CanvasRenderingContext2D | undefined
const known = new Map<string, number>()
/** Widths in the fonts this computer has. */
export const ruler: Ruler = (text, face) => {
  const font = fontOf(face, 100), key = `${font}\n${text}`
  let width = known.get(key)
  if (width === undefined) {
    paper ??= document.createElement('canvas').getContext('2d')!
    paper.font = font
    width = paper.measureText(text).width / 100
    if (known.size > 4000) known.clear()
    known.set(key, width)
  }
  return width
}
