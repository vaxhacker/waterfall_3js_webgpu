import { sheet, smooth, type Paper } from './brushes'
import { sizes, type TitleChoices } from './choices'
import { hasRoom, type TitleFrame, type TitleWords } from './layout'
import type { TitleArt } from './style'
import { titleStyles } from './styles'
import { resting, type Moment } from './timeline'
import { ruler } from './type'

export type TitleLook = Pick<TitleChoices, 'style' | 'size'> & Partial<Pick<TitleChoices, 'place'>>
export interface TitlePicture {
  readonly words: TitleWords
  readonly look: TitleLook
  readonly moment: Moment
  /** The person asked for less motion, so names only fade. */
  readonly calm: boolean
  /** Letters for a picture smaller than a screen. */
  readonly zoom?: number
}

/** Paints titles on one canvas. The page, the stream and each sample have one,
 * so all of them show the same drawing at their own size. The set title and
 * its finished picture stay until the words, the look or the canvas change. */
export class TitlePress {
  private set: { key: string; art: TitleArt } | undefined
  /** The title as it stands at some age. Most of the time nothing moves. */
  private still: { age: number; picture: HTMLCanvasElement } | undefined

  /** The title as it is set for this canvas. */
  art({ words, look, zoom = 1 }: Pick<TitlePicture, 'words' | 'look' | 'zoom'>, frame: TitleFrame) {
    const key = JSON.stringify([words.scene, words.tour, look.style, look.place, look.size, zoom, frame.width, frame.height, frame.top, frame.bottom])
    if (this.set?.key !== key) {
      const style = titleStyles[look.style]
      this.set = { key, art: style.compose(words, { frame, place: look.place ?? style.home, scale: sizes[look.size] * zoom }, ruler) }
      this.still = undefined
    }
    return this.set.art
  }
  forget() {
    this.set = this.still = undefined
  }
  paint(paper: Paper, picture: TitlePicture, frame: TitleFrame) {
    if (!hasRoom(frame)) return
    const { moment: { age, gone }, look, calm } = picture, style = titleStyles[look.style], art = this.art(picture, frame)
    const lay = (at: number, alpha: number) => {
      const until = Math.min(at, style.enter)
      if (this.still?.age !== until) this.still = { age: until, picture: sheet(frame.width, frame.height, paper => art.paint(paper, until)) }
      paper.globalAlpha = alpha
      paper.drawImage(this.still.picture, 0, 0)
    }
    paper.save()
    if (calm) lay(style.enter, smooth(Math.min(1, age / style.enter * 2)) * (1 - smooth(gone)))
    else if (resting(picture.moment, style)) lay(age, 1)
    else if (!gone) art.paint(paper, age)
    else if (style.exit === 'back') art.paint(paper, Math.min(age, style.enter) * (1 - gone))
    // Called away while it was still arriving, it fades as far as it got.
    else lay(age, 1 - smooth(gone))
    paper.restore()
  }
}
