import { busAudible } from './mixer'
import { moodOf, moodReply, type Mood } from './mood-design'
import type { EdgeReader } from './scene-sensors'
import type { RouteRange, Settings } from './settings'
import type { SoundScene } from './soundscape'
import { strikeReader } from './strike-input'

type Frame = SoundScene & Partial<Pick<Settings, 'routeRanges'>>
const sameRange = (a?: RouteRange, b?: RouteRange) =>
  a === b || (!!a && !!b && a.min === b.min && a.max === b.max && a.scale === b.scale && a.curve === b.curve)

/** One inbox per deck. An edge belongs to the mapping that caught it. */
export function moodAnswer(edge?: EdgeReader) {
  const read = strikeReader('audioMoodStrike', edge)
  let strength = 0, count = 0, next = 0
  let mask = 0, lane = 0, amount = 1
  let range: RouteRange | undefined
  let mood: Mood | undefined
  function clear() {
    strength = count = next = 0
    mood = undefined
  }
  function update(s: Frame, restart: boolean) {
    const chosen = moodOf(s)
    if (!chosen) { if (mood) clear(); return }
    const bits = s.routes?.audioMoodStrike ?? 0
    const input = bits & 16 ? s.chainLanes?.audioMoodStrike ?? 0 : 0
    const depth = bits & 16 ? s.routeAmounts?.audioMoodStrike?.[16] ?? 1 : 1
    const map = bits & 16 ? s.routeRanges?.audioMoodStrike?.[16] : undefined
    const reset = restart || !mood || bits !== mask || lane !== input || depth !== amount || !sameRange(range, map)
    if (reset || chosen !== mood) strength = 0
    if (restart) clear()
    mood = chosen
    mask = bits
    lane = input
    amount = depth
    range = map
    const hit = read(s, reset)
    if (hit !== undefined) strength = hit
    if (strength && (!s.audioLevel || !busAudible(s, 'Bells'))) strength = 0
  }
  function take(s: SoundScene, step: number, time: number) {
    if (time < next) strength = 0
    if (!strength || !mood || step % 2) return
    const hz = moodReply(s, count)
    const loud = 0.09 + 0.09 * Math.min(1, strength / 100)
    strength = 0
    if (!hz) return
    const side = Math.sin(count * 2.4) * 0.5
    count++
    next = time + mood.rest * 60 / s.audioTempo - 0.01
    return { hz, loud, side }
  }
  return { update, take, clear }
}
