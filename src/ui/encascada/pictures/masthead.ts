import { fade, type Ink } from '../../reference/brush'
import { broadFall, columnWall, melt, tallFall } from './montage'

export const wordmark = 'Encascada'
export const strapline = 'The illustrated encyclopedia of waterfalls'

/** The heading: the name in plain type on slate blue, and three falls beside
 * it, washed down to the same blue so that they stay in the background. */
export function paintMasthead(c: Ink, width: number, height: number) {
  c.fillStyle = fade(c, [0, 0], [width, 0], [[0, '#24425f'], [1, '#3c627d']])
  c.fillRect(0, 0, width, height)
  if (width > 560) {
    const from = Math.max(330, width * 0.4)
    melt(c, { x: from, y: 0, width: width - from, height, left: 0.34 }, (ink, w, h) => {
      const third = (at: number, wide: number, up: number, tall: number, draw: (ink: Ink, w: number, h: number) => void) =>
        melt(ink, { x: w * at, y: 0, width: w * wide, height: h, left: at ? 0.36 : 0, right: at + wide < 1 ? 0.36 : 0 }, (sheet, sw) => {
          sheet.translate(0, -h * up)
          draw(sheet, sw, h * tall)
        })
      third(0, 0.42, 0.9, 3.2, tallFall)
      third(0.7, 0.3, 0.5, 2.6, (sheet, sw, sh) => columnWall(sheet, sw, sh, 7))
      third(0.28, 0.54, 0.62, 2.4, broadFall)
      ink.globalCompositeOperation = 'color'
      ink.fillStyle = '#3f6785'
      ink.fillRect(0, 0, w, h)
      ink.globalCompositeOperation = 'source-over'
      ink.fillStyle = '#37597480'
      ink.fillRect(0, 0, w, h)
    })
  }
  c.save()
  c.textBaseline = 'alphabetic'
  c.shadowColor = '#0b1a2a99'
  c.shadowBlur = 2
  c.shadowOffsetX = c.shadowOffsetY = c.getTransform().a
  c.fillStyle = '#fff'
  c.font = `700 ${Math.round(height * 0.5)}px "Times New Roman", Times, "Liberation Serif", serif`
  c.fillText(wordmark, 13, Math.round(height * 0.55))
  c.shadowColor = 'transparent'
  c.fillStyle = '#d5e2ec'
  c.font = `${height > 48 ? 12 : 11}px Arial, Helvetica, sans-serif`
  c.fillText(strapline, 14, Math.round(height * 0.85))
  c.restore()
}
