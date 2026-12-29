import type { Paper } from '@waterfallsim/studio/ui/titles/brushes'
import type { Place } from '@waterfallsim/studio/scene/tour-intro'
import type { Box, Ruler, TitleFrame } from '@waterfallsim/studio/ui/titles/layout'
import type { Pace } from '@waterfallsim/studio/ui/titles/timeline'

/** How and where a title is set. */
export interface Setting {
  readonly frame: TitleFrame
  readonly place: Place
  /** 1 is the size the style was drawn for. */
  readonly scale: number
}

/** A title set for one picture. Nothing in it depends on when it is painted. */
export interface TitleArt {
  /** What must stay in the picture: all letters, and any board they are on. */
  readonly box: Box
  readonly lines: readonly string[]
  /** Height of the letters, in pixels. */
  readonly size: number
  /** Paint it as it is some seconds after it started to appear. */
  paint(paper: Paper, seconds: number): void
}

export interface TitleStyle extends Pace {
  readonly name: string
  /** In a few words, for whoever chooses. */
  readonly note: string
  /** Where it stands unless somebody moves it. */
  readonly home: Place
  /** Fade away as it is, or take the way it came. */
  readonly exit: 'fade' | 'back'
  compose(title: string, setting: Setting, ruler: Ruler): TitleArt
}
