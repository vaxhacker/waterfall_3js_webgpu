import { centreLines, type Lines } from '@waterfallsim/studio/ui/lettering/pen'
import type { Face, Ruler } from '@waterfallsim/studio/ui/titles/layout'

const plain: Face = { family: `'Helvetica Neue', Arial, 'Noto Sans', 'Liberation Sans', sans-serif`, weight: 700 }

/** A line of a title in an alphabet of centre lines, in units of a capital's
 * height. A name with a sign that the alphabet lacks is set in type. */
export interface DrawnLine {
  readonly text: string
  readonly width: number
  readonly lines: Lines | undefined
}
type Write = (text: string) => Lines | undefined

const kept = new Map<Write, Map<string, DrawnLine>>()
export function drawn(text: string, write: Write, ruler: Ruler): DrawnLine {
  const book = kept.get(write) ?? new Map<string, DrawnLine>()
  kept.set(write, book)
  let line = book.get(text)
  if (!line) {
    const lines = write(text)
    line = { text, lines, width: lines ? lines.width / 100 : ruler(text, plain) * 1.38 }
    if (book.size > 400) book.clear()
    book.set(text, line)
  }
  return line
}
/** The type that stands in, with capitals as high as the drawn ones. */
export const standIn = plain

export const even: Write = text => centreLines(text)
