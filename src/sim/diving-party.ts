import { diveCourses, siteAt, type Course } from './dive-course'
import { diveTiming, diverPose, type DiveTiming } from './diver'
import type { Terrain } from './terrain'
import type { Settings } from './settings'
import { poolStage } from './ripples'

export interface Swimmer {
  course: Course
  suit: number
  time: number
  timing: DiveTiming
}

export function swimmers(
  s: Settings,
  terrain: Terrain,
  time: number,
  age: number,
  visit: (who: Swimmer) => void,
) {
  if (!s.divers || s.hardFloor) return
  const level = poolStage(s, time)
  const routes = diveCourses(terrain)
  let wait = 0
  for (let i = 0; i < routes.length; i++) {
    const course = routes[i],
      suit = Number(s.divers[i]) - 1
    if (!course || suit < 0 || level >= course.shore || level < -0.4) continue
    const timing = diveTiming(course, s.gravity, level, suit)
    const elapsed = age - wait
    wait += 1.23
    if (elapsed < 0) continue
    const local = elapsed % (timing.end + 1.2)
    if (local <= timing.end) visit({ course, suit, time: local, timing })
  }
}

export function disturbance(who: Swimmer, dt: number) {
  const { course, time: t, timing } = who
  // Hands break the surface just before the hips. Drive one broad entry and
  // then alternate narrower strokes at the same clock as the recovery arm.
  const { entry } = timing
  if (t >= entry && t < entry + dt)
    return { ...siteAt(course, 4.07 + timing.speed * (entry - timing.impact) + 0.21), entry: true }
  // Look for the crossing only near the end of the recovery. Each hand
  // follows a different arc and the last reach can stop above the surface.
  const halfStroke = timing.period / 2
  const index = Math.round((t - timing.surface) / halfStroke)
  const scheduled = timing.surface + index * halfStroke
  if (index < 1 || index > timing.pulls || Math.abs(t - scheduled) > 0.1 + dt) return
  const side = index % 2 ? 'far' : 'near'
  const { hand } = diverPose(course, t, timing)[side]
  if (hand.y > timing.level) return
  const previous = diverPose(course, t - dt, timing)[side].hand
  if (previous.y <= timing.level) return
  const contact = previous.lerp(hand, (previous.y - timing.level) / (previous.y - hand.y))
  return { ...siteAt(course, contact.x, contact.z), entry: false }
}
