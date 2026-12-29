import { brush } from '@waterfallsim/studio/ui/brush'

/** Capitals 20 high: how far on the next one starts, then the strokes. */
const letters: Record<string, readonly [step: number, ...strokes: string[]]> = {
  A: [16.6, '1.4,20.4,4 5.4,10,4.6 9,.4,4.2', '8.2,.4,4.4 12,10,5 15,20.4,4.8', '4.4,14,3 13,13.2,3.2'],
  B: [14.8, '3,-.2,4.8 3,20.2,4.8', '.7,1.8,4 8,1.4,4 11.2,4.8,4.8 8.4,8.9,4 3,9.8,3.4', '3,9.8,3.4 9.4,10,4.2 12.6,14.4,5 9,18.6,4.2 .7,19,4'],
  C: [14.2, '13,4.8,3.6 9.8,1.4,4.2 4.8,4.2,4.8 2.8,10.8,5.2 5,17.2,4.8 9.6,19,4.2 13.2,16,3.6'],
  D: [16, '3,0,4.8 3,20.4,4.8', '.7,1.8,4 8.8,2.4,4.4 13,9.8,5.2 8.8,18,4.4 .7,19,4'],
  E: [13, '3,0,4.8 3,20.4,4.8', '.7,1.8,4.2 11.8,1.2,3.8', '3,10.3,3.6 10.4,9.8,3.4', '.7,18.8,4.2 12.2,18.4,4'],
  F: [12.4, '3,0,4.8 3,20.6,4.8', '.7,1.8,4.2 12,1.2,3.8', '3,10.8,3.6 10.2,10.2,3.6'],
  G: [16.2, '13.2,4.8,3.6 9.8,1.4,4.2 4.8,4.2,4.8 2.8,10.8,5.2 5,17.2,4.8 9.8,18.8,4.4 13.4,16,4.4 13.6,11.4,4.4', '8.4,11.9,3.4 15.6,11.3,3.8'],
  H: [16.4, '3,.2,4.8 3,20.4,4.8', '13,0,4.8 13.2,20.2,4.8', '3,10.9,3.6 13,10.1,3.6'],
  I: [6.8, '3.2,.1,5 3.2,20.3,5'],
  J: [12.4, '9,.1,5 9.2,12.6,5 7,17.8,4.4 3,17.6,3.6 1.6,14.6,3'],
  K: [14.6, '3,.2,4.8 3,20.4,4.8', '12.6,.8,4 4,11.4,3.8', '6.2,8.8,4 13.6,20.2,4.8'],
  L: [12.4, '3,.1,5 3,20.2,4.8', '.7,18.8,4.2 11.6,18.4,4'],
  M: [19.4, '2,20.4,4.2 3.8,.2,4.4', '3.4,.4,4.6 9.4,14,4.4', '9.2,14,4 15,.4,4.2', '15.2,.2,4.8 17.2,20.4,4.8'],
  N: [16, '2.6,20.4,4.4 2.8,.2,4.6', '2.8,.4,4.8 13,19.6,4.8', '13,20,4.6 13.2,0,4.6'],
  O: [17, '10.4,1.2,4.2 4.6,3.6,4.8 2.8,10.6,5.2 5,17.2,4.8 9.6,18.8,4.4 13.4,15.4,4.9 14.4,8.8,5.2 12.4,3,4.7 7.4,1.4,4.2'],
  P: [13.8, '3,0,4.8 3,20.6,4.8', '.7,1.8,4 8.6,1.6,4.2 12,5.8,5 8.8,10.8,4.2 3,11.8,3.6'],
  Q: [17, '10.4,1.2,4.2 4.6,3.6,4.8 2.8,10.6,5.2 5,17.2,4.8 9.6,18.8,4.4 13.4,15.4,4.9 14.4,8.8,5.2 12.4,3,4.7 7.4,1.4,4.2', '9,14,3.8 15,21.6,4.2'],
  R: [14.8, '3,0,4.8 3,20.4,4.8', '.7,1.8,4 8.6,1.6,4.2 11.8,5.4,5 8.8,10,4.2 3,11,3.6', '7,10.6,4 13.2,20.2,4.8'],
  S: [13.6, '12,4.4,3.6 8,1.3,4.2 3.9,4,4.7 5.6,8.4,4.8 10.4,11.2,4.8 11,15.8,4.9 7,18.9,4.3 1.8,16,3.6'],
  T: [13.8, '.6,2,4.2 13.6,1.2,4.2', '7.2,1.6,5 7,20.5,5'],
  U: [16, '3,.1,4.8 2.9,12,5 5,17.6,4.6 9.6,18,4.6 12.7,12.6,4.8 13,0,4.8'],
  V: [14.8, '1.6,.1,4.8 7.4,19.6,4.8', '7.2,19.6,4.4 13.4,.1,4.4'],
  W: [20.8, '1.8,.1,4.8 5.2,19.6,4.6', '5,19.6,4.2 10.2,5.4,4.2', '10,5.4,4.4 14.4,19.6,4.6', '14.2,19.6,4.4 19,.1,4.4'],
  X: [14.6, '1.8,.5,4.8 12.8,20.1,5', '12.4,.4,4.2 1.6,20.3,4.2'],
  Y: [14.4, '1.4,.3,4.8 7.2,11,4.8', '13.2,.3,4.4 7.2,10.8,4.6 6.6,20.5,4.8'],
  Z: [14.2, '1.8,2,4.2 13,1.4,4', '12,2,4 2.4,18.4,4.2', '1.4,18.8,4.2 13,18.4,4.2'],
  '!': [7, '4,-.4,6 3,13,3.6', '2.7,16.4,4.8 2.5,20.6,4.8'],
  '?': [12.4, '1.8,5,3.8 6,1.4,4.2 10.4,4,4.8 8.8,8.6,4.6 6,13,4', '5.6,16.4,4.6 5.5,20.6,4.6'],
  "'": [6, '4,-.6,4.6 2.8,5.8,2.6'],
  '-': [8.6, '1,11.4,4 7.4,11,4'],
  '.': [5.4, '2.6,16.2,4.6 2.5,20.4,4.6'],
  ',': [5.4, '2.8,17,4.6 1.4,23,2.2'],
  ' ': [7],
}
const outlines = new Map<string, string>()
/** The ink of a letter, made when it is first used. */
function outlineOf(letter: string) {
  const [, ...strokes] = letters[letter] ?? [0]
  const outline = outlines.get(letter) ?? strokes.map((stroke) => brush(stroke)).join('')
  outlines.set(letter, outline)
  return outline
}
const stepOf = (letter: string) => letters[letter]?.[0] ?? 0
const lengthOf = (row: string) => [...row].reduce((sum, letter) => sum + stepOf(letter), 0)

/** Whether every letter of a text has been drawn. */
export const canLetter = (text: string) => [...text.toUpperCase()].every((letter) => letter in letters)

/** The space for a few words. */
export const space = { width: 158, height: 47 }

/** The rows that let a text be as large as its space allows, and how high its
 * capitals are then. Of two ways that do, the more even one. */
export function layOut(text: string) {
  const words = text.toUpperCase().split(' ')
  const breaks = words.map((_, i) => [words.slice(0, i).join(' '), words.slice(i).join(' ')].filter(Boolean))
  return breaks.map((rows) => {
    const longest = Math.max(...rows.map(lengthOf))
    return { rows, longest, size: Math.min(space.width / longest, space.height / (rows.length * 24 - 2)) * 20 }
  }).reduce((best, one) => (one.size > best.size || (one.size === best.size && one.longest < best.longest) ? one : best))
}

/** The outline of every letter in a text, and the transform that puts it in
 * its place. Rows end below each other, on the side of whoever says it. */
export function letterText(text: string) {
  const { rows, size } = layOut(text)
  const scale = size / 20
  return rows.flatMap((row, line) => {
    let x = space.width - lengthOf(row) * scale
    const y = space.height / 2 + ((line - rows.length / 2) * 24 + 2) * scale
    return [...row].map((letter, i) => {
      // Hand lettering is never quite level. This is off in the same way every time.
      const lift = (i * 7 % 5 - 2) * 0.35 * scale, turn = (i * 5 % 7 - 3) * 0.7
      const place = `translate(${x.toFixed(1)} ${(y + lift).toFixed(1)}) scale(${scale.toFixed(3)}) skewX(-9) rotate(${turn.toFixed(1)} 7 10)`
      x += stepOf(letter) * scale
      return { letter, outline: outlineOf(letter), place }
    })
  })
}
