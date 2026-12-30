import { artURL, dimensions, vector, type Shape } from '@calastudio/sdk/art'
import {
  titleLimit,
  parseDesign,
  parseFolio,
  writeDesign,
  writeFolio,
  type Design,
  type Folio,
} from '@calastudio/sdk/document'

export function filename(design: Design) {
  // Accents and vowel signs belong to the letter before them. Alone they print nothing.
  const name = design.title
    .slice(0, titleLimit)
    .match(/[\p{Letter}\p{Number}][\p{Letter}\p{Mark}\p{Number}]*/gu)
    ?.join('-')
  return `Cala-${name || design.motif}`
}
export async function readFile(file: Blob) {
  if (file.size > 16384) throw Error('Choose a Cala project smaller than 16 KB.')
  return parseDesign(await file.text())
}
export async function readCollection(file: Blob) {
  if (file.size > 262144) throw Error('Choose a Cala folio under 256 KB.')
  return parseFolio(await file.text())
}
export function collectionFile(value: Folio) {
  return new File([writeFolio(value)], `${filename(value.design)}.folio.json`, { type: 'application/json' })
}
export function projectFile(design: Design) {
  return new File([writeDesign(design)], `${filename(design)}.cala.json`, { type: 'application/json' })
}
export function svgFile(design: Design, shape: Shape = 'wall') {
  return new File([vector(design, shape)], `${filename(design)}-${shape}.svg`, { type: 'image/svg+xml' })
}
export function fromCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(Error('Could not encode this picture.'))),
      'image/png',
    ),
  )
}
/** Rasterize the standalone flat SVG at an integer scale. Neither selections
 * nor project history can be included by accidentally grabbing a visible canvas. */
export async function pngFile(design: Design, shape: Shape = 'wall', tileSize = 200) {
  if (!Number.isInteger(tileSize) || tileSize < 32 || tileSize > 400)
    throw RangeError('Use 32–400 pixels per square.')
  const [w, h] = dimensions(shape)
  const image = new Image()
  image.src = artURL(design, shape)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = w * tileSize
  canvas.height = h * tileSize
  const c = canvas.getContext('2d')
  if (!c) throw Error('Canvas is unavailable.')
  c.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new File([await fromCanvas(canvas)], `${filename(design)}-${shape}.png`, { type: 'image/png' })
}
export function download(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  try {
    a.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
}
