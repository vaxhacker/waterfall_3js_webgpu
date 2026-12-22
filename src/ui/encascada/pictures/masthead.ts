import { fade, type Ink } from '../../reference/brush'
import { paintGlobe } from '../../reference/globe-dial'
import { mist } from '../water'
import { beds, broadFall, columnWall, melt, tallFall } from './montage'

export const wordmark = 'Encascada'
const face = '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", "Goudy Bookletter 1911", Georgia, "Times New Roman", serif'

/** The title strip: rock, a gorge, a globe and a great curved fall, each
 * melting into the next. Returns where the words end. */
export function paintMasthead(c: Ink, width: number, height: number) {
  c.fillStyle = fade(c, [0, 0], [width, 0], [[0, '#0a1440'], [0.34, '#0c3a66'], [0.62, '#0f6a7c'], [1, '#3a2a78']])
  c.fillRect(0, 0, width, height)
  c.fillStyle = fade(c, [0, 0], [0, height], [[0, '#ffffff1f'], [0.5, '#0000'], [1, '#00061c80']])
  c.fillRect(0, 0, width, height)
  const wide = width > 640
  const word = wide ? Math.min(430, width * 0.42) : width * 0.78
  // Rock under the name, held down so the letters stay clear of it.
  melt(c, { x: 0, y: 0, width: word * 1.12, height, right: 0.62, alpha: 0.5 }, (ink, w) => beds(ink, w, height * 1.5))
  c.fillStyle = fade(c, [0, 0], [word * 1.15, 0], [[0, '#071038d9'], [0.7, '#0a1c4a9c'], [1, '#0a1c4a00']])
  c.fillRect(0, 0, word * 1.15, height)

  const rest = width - word
  if (wide) {
    melt(c, { x: width - rest * 0.3, y: 0, width: rest * 0.3, height, left: 0.6, alpha: 0.9 }, (ink, w) => {
      ink.translate(0, -height * 0.24)
      columnWall(ink, w, height * 1.9, 7)
    })
    melt(c, { x: word + rest * 0.4, y: 0, width: rest * 0.48, height, left: 0.26, right: 0.34 }, (ink, w) => {
      ink.translate(0, -height * 0.34)
      broadFall(ink, w, height * 1.7, 3)
    })
  }
  const r = height * (wide ? 0.74 : 0.62)
  const gx = wide ? word + rest * 0.33 : width - r * 0.66
  const gy = height * (wide ? 0.62 : 0.56)
  const glow = c.createRadialGradient(gx, gy, r * 0.8, gx, gy, r * 1.7)
  glow.addColorStop(0, '#8fe8ffa6')
  glow.addColorStop(1, '#8fe8ff00')
  c.fillStyle = glow
  c.fillRect(gx - r * 2, 0, r * 4, height)
  melt(c, { x: gx - r - 2, y: gy - r - 2, width: 2 * r + 4, height: 2 * r + 4, right: 0.24, bottom: 0.2, alpha: 0.96 }, (ink) => paintGlobe(ink, r + 2, r + 2, r, -62, 14))
  if (wide)
    melt(c, { x: word - rest * 0.08, y: 0, width: rest * 0.36, height, left: 0.4, right: 0.42 }, (ink, w) => {
      ink.translate(0, -height * 0.52)
      tallFall(ink, w, height * 2.1, 3)
    })
  mist(c, { x: width * 0.72, y: height + 8, spread: width * 0.32, rise: height * 0.26, size: height * 0.3, time: 6, amount: 0.6, count: 46 })

  const size = Math.min(height * 0.62, word * 0.19)
  const x = height * 0.2
  const y = height * 0.6
  c.save()
  c.font = `700 ${size}px ${face}`
  c.textBaseline = 'alphabetic'
  const letters = (dx: number, dy: number) => c.fillText(wordmark, x + dx, y + dy)
  c.fillStyle = '#00031a'
  c.shadowColor = '#000c'
  c.shadowBlur = 8
  letters(2.5, 3)
  c.shadowColor = 'transparent'
  c.fillStyle = '#04125a'
  letters(2, 2)
  letters(1, 1)
  c.fillStyle = fade(c, [0, y - size * 0.75], [0, y + size * 0.05], [[0, '#ffffff'], [0.45, '#fff7d8'], [0.55, '#ffe9a0'], [1, '#ffcf5e']])
  letters(0, 0)
  c.font = `700 ${Math.max(10, size * 0.27)}px Arial, Helvetica, sans-serif`
  c.fillStyle = '#00031a'
  c.fillText('The illustrated encyclopedia of waterfalls', x + 3, y + size * 0.42 + 1)
  c.fillStyle = '#d8f4ff'
  c.fillText('The illustrated encyclopedia of waterfalls', x + 2, y + size * 0.42)
  c.restore()
}
