import { moodScore } from '../sim/mood-score'
import type { InstrumentPanel } from './instrument-panel'
import { VisibleMeter } from './visible-meter'

/** The same bar and harmony as SoundStudio. A displayed pitch can change
 * on a downbeat even when none of the instrument's own settings changed. */
export function playingScore(panel: InstrumentPanel) {
  const harmony = moodScore()
  const bar = () => Math.max(0, Math.floor((panel.beatClock?.() ?? 0) / 16))
  let shown = -1
  new VisibleMeter(panel, 80,
    () => !!(panel.running && panel.beatClock && panel.settings?.audioMood),
    () => { if (bar() !== shown) panel.requestUpdate() })
  return () => {
    shown = bar()
    return harmony(panel.settings, shown)
  }
}
