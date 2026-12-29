import { sizes, type Intro } from '@waterfallsim/studio/scene/tour-intro'
import { sheet, smooth, type Paper } from '@waterfallsim/studio/ui/titles/brushes'
import { hasRoom, type TitleFrame } from '@waterfallsim/studio/ui/titles/layout'
import type { TitleArt } from '@waterfallsim/studio/ui/titles/style'
import { titleStyles } from '@waterfallsim/studio/ui/titles/styles'
import { resting, type Moment } from '@waterfallsim/studio/ui/titles/timeline'
import { ruler } from '@waterfallsim/studio/ui/titles/type'

export interface TitlePicture {
  readonly intro: Omit<Intro, 'hold'>
  readonly moment: Moment
  /** The person asked for less motion, so titles only fade. */
  readonly calm: boolean
  /** Letters for a picture smaller than a screen. */
  readonly zoom?: number
}

/** Paints titles on one canvas. The page, the stream and each sample have one,
 * so all of them show the same drawing at their own size. The set title and
 * its finished picture stay until the title or the canvas changes. */
export class TitlePress {
  private set: { key: string; art: TitleArt } | undefined
  /** The title as it stands at some age. Most of the time nothing moves. */
  private still: { age: number; picture: HTMLCanvasElement } | undefined

  /** The title as it is set for this canvas. */
  private art({ intro: { text, style, place, size }, zoom = 1 }: TitlePicture, frame: TitleFrame) {
    const key = JSON.stringify([text, style, place, size, zoom, frame.width, frame.height, frame.top, frame.bottom])
    if (this.set?.key !== key) {
      const { compose, home } = titleStyles[style]
      this.set = { key, art: compose(text, { frame, place: place ?? home, scale: sizes[size] * zoom }, ruler) }
      this.still = undefined
    }
    return this.set.art
  }
  forget() {
    this.set = this.still = undefined
  }
  paint(paper: Paper, picture: TitlePicture, frame: TitleFrame) {
    if (!hasRoom(frame)) return
    const { moment: { age, gone }, intro, calm } = picture, style = titleStyles[intro.style], art = this.art(picture, frame)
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
