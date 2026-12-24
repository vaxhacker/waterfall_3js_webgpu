/** The name on the app, cut from heavy slabs 100 units tall with slits for
 * openings. Every outline starts at the top left of its letter. */
const letters: readonly (readonly [width: number, outline: string])[] = [
  [78, 'm22 0h34q22 0 22 22v11h-44a4.5 4.5 0 0 0 0 9h22q22 0 22 22v14q0 22-22 22h-34q-22 0-22-22v-11h44a4.5 4.5 0 0 0 0-9h-22q-22 0-22-22v-14q0-22 22-22z'],
  [74, 'm0 0h74v31h-21v69h-32v-69h-21z'],
  [80, 'm22 0h36q22 0 22 22v78h-35v-28h-10v28h-35v-78q0-22 22-22zm18 28a4.5 4.5 0 0 0-4.5 4.5v17.5h9v-17.5a4.5 4.5 0 0 0-4.5-4.5z'],
  [78, 'm22 0h34q22 0 22 22v19h-34.5v-9a4.5 4.5 0 0 0-9 0v36a4.5 4.5 0 0 0 9 0v-9h34.5v19q0 22-22 22h-34q-22 0-22-22v-56q0-22 22-22z'],
  [82, 'm0 0h32v38l15-38h35l-19 50l19 50h-35l-15-38v38h-32z'],
  [78, 'm22 0h34q22 0 22 22v11h-44a4.5 4.5 0 0 0 0 9h22q22 0 22 22v14q0 22-22 22h-34q-22 0-22-22v-11h44a4.5 4.5 0 0 0 0-9h-22q-22 0-22-22v-14q0-22 22-22z'],
]
const gap = 5
let pen = 0
/** All six as one outline, from 0 to `wordWidth` and from 0 to 100. */
export const word = letters.map(([width, outline]) => {
  const at = pen
  pen += width + gap
  return `M${at} 0${outline}`
}).join('')
export const wordWidth = pen - gap
