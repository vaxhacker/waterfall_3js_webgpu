import { chordStep } from '@waterfallsim/studio/scene/mood-design'
import { draw } from '@waterfallsim/studio/scene/note'
import type { City } from '@waterfallsim/studio/scene/city-design'

export interface Car {
  start: number
  duration: number
  lane: number
  speed: number
  distance: number
  motor: number
  pull: number
  puddle: number
  water: number
  offset: number
  level: number
}

export function car(s: City, index: number, start: number): Car {
  const pick = (channel: number) => draw(2815, index, channel)
  const lane = pick(0) < 0.5 ? 1 : -1
  // The dial is in km/h. Dividing by 3.6 gives m/s before the car travels along
  // the road. A 72 km/h setting centres the speed range on 20 m/s.
  const speed = s.audioCitySpeed * (0.84 + pick(1) * 0.32) / 3.6
  const distance = s.audioCityDistance + (lane === 1 ? 0 : 3.7) + pick(2) * 1.7
  return {
    start, speed, distance, lane,
    duration: Math.min(22, 4 + (90 + distance * 2) / speed),
    motor: 41 + pick(3) * 42 + speed * 0.88,
    pull: pick(4) * 0.11 - 0.04,
    puddle: 0.395 + pick(5) * 0.21,
    water: 0.12 + 0.78 * pick(18) ** 1.5,
    offset: pick(6),
    level: (0.72 + 0.28 * pick(7)) * (lane === 1 ? 1 : 0.85),
  }
}

// The same trajectory drives the street display, sound pressure, panning
// and Doppler shift. Positive radial velocity means moving away.
export function crossing(c: Car, t: number) {
  const x = (t - 0.5) * c.duration * c.speed
  const range = Math.hypot(c.distance, x)
  // The rate of change of √(distance²+x²) is speed·x/range. This signed radial
  // speed sets the Doppler shift. Reversing the lane mirrors the pan but leaves
  // the approach and retreat in the same order.
  const pan = x / range
  const fade = Math.sin(Math.PI * t)
  const weight = c.level * fade * c.distance / range
  // With no engine pull, an 80 Hz motor at 20 m/s gives 83.44 Hz when x =
  // −distance, 80 Hz at the closest point and 76.83 Hz when x = distance.
  const frequency = c.motor * (1 + (t - 0.5) * c.pull) * 343 / (343 + pan * c.speed)
  const splash = 1 + 0.5 * Math.exp(-(((t - c.puddle) * c.duration / 0.21) ** 2))
  return { pan: pan * c.lane, weight, frequency, splash }
}

// Advance absolute audio deadlines. Retain the elapsed part of the gap
// when modulating Traffic, and skip expired events after backgrounding.
export function streetClock(now: number) {
  let pass = now
  let traffic = 0
  let earliest = now
  let call = now + 13 + 10 * draw(2815, 0, 9)
  let chord = now
  let cars = 0
  let calls = 0
  let chords = 0
  return {
    schedule(s: City, now: number, until: number,
      vehicle: (c: Car) => void,
      siren: (time: number, index: number) => void,
      pad: (time: number, duration: number, index: number) => void) {
      if (s.audioCityTraffic > 0) {
        if (!traffic || pass < now - 0.08) pass = now
        else if (traffic !== s.audioCityTraffic) pass = now + Math.max(0, pass - now) * traffic / s.audioCityTraffic
        // A fast LFO grazing zero must never spawn a fleet at once.
        pass = Math.max(pass, earliest)
        while (pass < until) {
          vehicle(car(s, cars, pass))
          // At the dial maximum of 30 cars/min the shortest draw gives .48·60/30 =
          // .96 s. Keep that same gap if a change to Traffic brings the next car
          // forward.
          earliest = pass + 0.96
          pass += (0.48 + 1.04 * draw(2815, cars++, 8)) * 60 / s.audioCityTraffic
        }
      }
      traffic = s.audioCityTraffic
      if (call < now - 0.08) call = now + 14
      while (call < until) {
        siren(call, calls)
        call += 72 + 58 * draw(2815, calls++, 10)
      }
      if (chord < now - 0.08) chord = now
      while (chord < until) {
        const duration = 30 + 30 * draw(2815, chords, 11)
        pad(chord, duration, chords++)
        chord += duration
      }
    },
  }
}

// Voice leading from a minor pentatonic set, with occasional ninths.
// Chords share two tones and rotate their inner voices independently.
export function voicing(index: number) {
  const choose = (lane: number, options: number[]) => options[Math.floor(draw(2815, index, lane) * options.length)]!
  return [0, choose(12, [5, 7]), choose(13, [10, 12]), 15, choose(14, [19, 22, 26])]
}

// Two different parts can snap to the same chord tone. Try the closest
// alternative within a minor third of the written note, leaving room for
// its neighbours. Keep the bass and every note that already fits.
export function citySteps(s: Parameters<typeof chordStep>[0], written: readonly number[]) {
  const steps = written.map(step => chordStep(s, step))
  for (const [i, upper] of written.entries()) {
    const lower = written[i - 1], shared = steps[i]
    if (lower === undefined || lower === upper || shared === undefined || shared !== steps[i - 1]) continue
    const next = steps[i + 1] ?? Infinity, previous = steps[i - 2] ?? -Infinity
    for (let distance = 1; distance <= 3; distance++) {
      const up = upper + distance, down = lower - distance
      if (upper !== shared && up >= shared + 2 && up <= next - 2 && chordStep(s, up) === up) {
        steps[i] = up
        break
      }
      if (i > 1 && lower !== shared && down <= shared - 2 && down >= previous + 2 && chordStep(s, down) === down) {
        steps[i - 1] = down
        break
      }
    }
  }
  return steps
}
