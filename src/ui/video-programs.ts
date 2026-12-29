import { videoEffectDials, type VideoEffectKey } from '@waterfallsim/studio/scene/video-effects'

const effect = (patch: Partial<Record<VideoEffectKey, number>>) => ({ ...videoEffectDials.defaults, ...patch })
export const videoEffectLooks = {
  Clean: effect({}),
  'Hall of mirrors': effect({ vtFeedback: 94, vtZoom: 3.5 }),
  'Color spiral': effect({ vtFeedback: 95, vtZoom: 2.4, vtTurn: 2.2, vtTint: 6, vtChroma: 140 }),
  'Music video': effect({ vtStrobe: .15, vtPaint: 30, vtChroma: 165, vtVideo: 108 }),
  'Poster paint': effect({ vtPaint: 72, vtChroma: 180 }),
  'Face withheld': effect({ vtMosaic: 62 }),
  'Security tape': effect({ vtStrobe: .5, vtChroma: 0, vtSetup: 7, vtVideo: 88 }),
}
