import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { playBreak } from '@waterfallsim/studio/scene/break-score'
import { anySolo, busAudible, mixerBuses, mixKey, type Bus, type Strip } from '@waterfallsim/studio/scene/mixer'
import { overlay } from '@waterfallsim/studio/scene/mood-design'
import { euclideanHit, laneSettings, lanes, type Pattern } from '@waterfallsim/studio/scene/rhythm'
import { woodPulse } from '@waterfallsim/studio/scene/soundscape'
import { steelStroke } from '@waterfallsim/studio/scene/steel-pan-design'
import { type MemoryCell, tekherStep, type TekherStep } from '@waterfallsim/studio/scene/tekher-pattern'

type Leader = 'A + B' | 'Steel pan' | 'Kick' | 'Ring kick' | 'Wood' | 'Silent wood'
export interface BeatPair {
  leader: Leader
  ring?: Pattern
  target: Bus
  name: string
}

// Choose from the unmodified deck, so a deep dip cannot switch its own target.
export function beatPair(s: AudioDesign): BeatPair | undefined {
  const solo = anySolo(s)
  const open = (id: Bus) => s[mixKey(id, 'Dry')] > -60 && busAudible(s, id, solo)
  const ring = s.audioEuclid && open('Rings') ? lanes.map(id => laneSettings(s, id))
    .find(part => part.instrument === 'Kick' && part.level && part.pulses) : undefined
  const steel = s.audioSteel && s.audioSteelHits && open('Steel')
  const leader: Leader = s.audioTekher && open('Tekher') ? 'A + B'
    : steel && s.audioSankyoku && open('Sankyoku') ? 'Steel pan'
    : ring ? 'Ring kick'
    : s.audioBeat && s.audioBreakKick && open('Drums') ? 'Kick'
    : steel ? 'Steel pan'
    : s.audioPulse && open('Drums') ? 'Wood' : 'Silent wood'
  const preferred = leader === 'Steel pan' ? 'Sankyoku' : leader === 'A + B' ? 'Grains'
    : leader === 'Wood' ? 'City' : 'Synth'
  const eligible = (id: Bus) => id !== 'Drums' && id !== 'Rings' && id !== 'Tekher' &&
    (id !== 'Steel' || leader !== 'Steel pan') && open(id)
  // Prefer a pitched or textured voice. In a water-only scene the falls
  // themselves take the rhythm, without enabling an instrument.
  let chosen: Strip | undefined
  for (const strip of mixerBuses) {
    if (!strip.sources.some(key => s[key] > 0) || !eligible(strip.id)) continue
    if (strip.id === preferred) {
      chosen = strip
      break
    }
    if (!chosen || (chosen.id === 'Falls' && strip.id !== 'Field') || chosen.id === 'Field') chosen = strip
  }
  if (chosen) return { leader, ...(ring && { ring }), target: chosen.id, name: chosen.name }
}

const fade = (age: number, span: number) =>
  age < 0 || age >= span ? 0 : (1 + Math.cos(Math.PI * age / span)) / 2

// Envelopes are expressed in straight sixteenths since the swung attack.
// Each returns a temporary reduction in dB. Overlaps take the maximum.
function dip(sign: number, age: number, force: number) {
  switch (sign) {
    case 1: return 7 * force * fade(age, 2)
    // At full force the dip is 9, 4.5 and 0 dB at ages 0, 2 and 4. Half the dB
    // reduction gives the square root of the initial gain.
    case 2: return 9 * force * fade(age, 4)
    case 3: return 9 * force * fade(age - 1, 1.5)
    case 4: return 13 * force * Math.max(fade(age, 2), .75 * fade(age - 3, 1.5))
    case 5: return 12 * force * Math.max(fade(age, 1.5), .85 * fade(age - 2, 1.5))
    case 6: return 10 * force * fade(Math.abs(age - 4), 4)
    case 7: return force >= .8 ? 12 * force * fade(age, 6) : 0
    case 8: return force * Math.max(8 * fade(age, 1.4), 6 * fade(age - 3, 1.4),
      4 * fade(age - 6, 1.4), 2 * fade(age - 9, 1.4))
    default: return 0
  }
}

type Strike = (onset: number, level: number) => void
export type BeatStep = { step: number; leader: Leader; hits: [number, number][] }

// Form the full onset before subtracting it from the clock, as drumSignal
// does. At 20% swing, 1.2 - 1 - .2 would miss the attack at exactly 1.2.
function score(s: AudioDesign, pair: BeatPair, step: number, strike: Strike, event?: TekherStep) {
  const start = step + (step % 2 ? s.audioSwing / 100 : 0)
  switch (pair.leader) {
    case 'Kick':
      playBreak(s, step, (voice, fraction, level) => {
        if (voice === 0) strike(start + fraction, level)
      })
      break
    case 'A + B': {
      const hit = event ?? tekherStep(s, step)
      if (hit.bass && hit.accent && hit.count > 0) strike(start, 1)
      break
    }
    case 'Ring kick':
      if (pair.ring && euclideanHit(step, pair.ring)) strike(start, 1)
      break
    case 'Steel pan':
      strike(start, (steelStroke(s, step)?.velocity ?? 0) / .82)
      break
    default: strike(start, woodPulse(step)?.[1] ?? 0)
  }
}

// Each deck keeps just the scheduled attacks, never copies of the scene.
// Leave room for the twelve-step release and the scheduler's lookahead.
export function rememberBeat(beats: BeatStep[], s: AudioDesign, step: number, last?: MemoryCell, late = 0) {
  while (beats.length && beats.at(-1)!.step >= step) beats.pop()
  const pair = beatPair(s)
  if (!pair) return
  const hits: BeatStep['hits'] = []
  const earliest = step + (step % 2 ? s.audioSwing / 100 : 0) + late
  const hit = last?.at === step ? last.event : undefined
  if (pair.leader !== 'A + B' || hit) score(s, pair, step, (onset, level) => {
    if (level > 0 && onset >= earliest) hits.push([onset, level])
  }, hit)
  beats.push({ step, leader: pair.leader, hits })
  if (beats.length > 24) beats.shift()
}

export function beatReading(s: AudioDesign, pair: BeatPair, tick: number, beats?: readonly BeatStep[]) {
  const sign = Math.round(s.audioBeatDevil)
  let pulse = 0, reduction = 0
  if (Number.isFinite(tick) && tick >= 0) {
    const strike = (onset: number, level: number) => {
      const age = tick - onset
      if (age < 0 || level <= 0) return
      const force = Math.min(1, level)
      pulse = Math.max(pulse, force * fade(age, 1.5))
      reduction = Math.max(reduction, dip(sign, age, force))
    }
    if (beats) {
      for (const beat of beats) if (beat.leader === pair.leader && beat.step > tick - 12)
        for (const [onset, level] of beat.hits) strike(onset, level)
    } else {
      // A static preview has no scheduler.
      for (let step = Math.floor(tick); step >= 0 && step > tick - 12; step--) score(s, pair, step, strike)
    }
  }
  // Never hit the strip's hard mute at −60 dB, even near the floor.
  // At −59 dB even a 9 dB dip has only .9 dB to spend.
  return { pulse, reduction: Math.min(reduction, Math.max(0, s[mixKey(pair.target, 'Dry')] + 59.9)) }
}

export function beatMix(s: AudioDesign, tick: number | undefined, beats?: readonly BeatStep[]) {
  if (!s.audioBeatDevil || tick === undefined) return s
  const pair = beatPair(s)
  if (!pair) return s
  const { reduction } = beatReading(s, pair, tick, beats)
  const key = mixKey(pair.target, 'Dry')
  return reduction ? overlay(s, { [key]: s[key] - reduction }) : s
}
