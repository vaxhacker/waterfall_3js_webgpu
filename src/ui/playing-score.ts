import { moodScore } from '@waterfallsim/studio/scene/mood-score'
import type { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

/** The same bar and harmony as SoundStudio. A displayed pitch can change
 * on a downbeat even when none of the instrument's own settings changed. */
export function playingScore(panel: InstrumentPanel) {
  const harmony = moodScore()
  const bar = () => {
    const tick = panel.running && panel.settings.audioMood ? panel.beatClock?.() : undefined
    return tick !== undefined && Number.isFinite(tick) ? Math.max(0, Math.floor(tick / 16)) : 0
  }
  let shown = -1
  new VisibleMeter(panel, 80,
    () => !!(panel.running && panel.beatClock && panel.settings?.audioMood),
    () => { if (bar() !== shown) panel.requestUpdate() })
  return () => {
    shown = bar()
    return harmony(panel.settings, shown)
  }
}
