import { diveCourses, siteAt, type Course } from './dive-course'
import { diveTiming, path, stroke, type DiveTiming } from './diver'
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
    const timing = diveTiming(course, s.gravity, level)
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
  const entry = timing.impact - 1.14 / (timing.flight * timing.g - 1.54)
  if (t >= entry && t < entry + dt)
    return { ...siteAt(course, 4.07 + timing.speed * (entry - timing.impact) + 0.21), entry: true }
  const lap = (t - timing.surface) / (stroke / 2)
  if (lap < 0 || t > timing.haul - 0.3 || ((lap % 1) * stroke) / 2 >= dt) return
  const at = path(course, t, timing)
  return { ...siteAt(course, at.x + 0.91, Math.floor(lap) % 2 ? -0.22 : 0.22), entry: false }
}
