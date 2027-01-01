import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { glueCell } from '@waterfallsim/studio/scene/glue-cell'
import { glue, type GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import { glueAttack, glueRelease } from '@waterfallsim/studio/scene/glue-models'

// Measuring here keeps all probe samples out of the mix and its sidechain.
// A new cell also keeps the second reading independent of the first one's
// optical memory, valve bias and transformer history. The only thing shared
// with the audio thread is the implementation, never mutable circuit state.
export const probeRate = 48000
export type ProbeDials = Pick<GlueDesign, 'audioGlueModel' | 'audioGlueMachine' |
  'audioGlueAttack' | 'audioGlueRelease' |
  'audioGlueKnee' | 'audioGlueRange' | 'audioGlueRatio' | 'audioGlueAuto' | 'audioGlueColor'>

export type Probe =
  | { kind: 'Attack' | 'Release', above: number, hold: number }
  | { kind: 'Tone', frequency: 80 | 1000, peak: number }

export const probeViews = ['Attack', 'Release', 'Waveform', 'Harmonics'] as const
export type ProbeView = typeof probeViews[number]

// Four frames per point on the attack and 240 on release. The 1 ms FET
// reading and the 300 ms tail both land on exact samples. Point zero is
// the state BEFORE the edge. In particular, a release starts from the
// measured reduction of that exact hold, never an assumed steady state.
export function measureEnvelope(dials: ProbeDials, model: number, probe: Extract<Probe, { above: number }>) {
  const cell = glueCell(probeRate, glueAttack, glueRelease)
  // model is the resolved voice under test, independent of the selector
  // positions remembered by the strip. Never pass it to a saved dial.
  const s = { ...glue.defaults, ...dials }
  cell.reset(model, 0)
  cell.configure(s)
  const key = 10 ** ((s.audioGlueThreshold + probe.above) / 20)
  const tail = probe.kind === 'Release'
  const stride = tail ? 240 : 4
  if (tail) {
    for (let i = 0; i < probe.hold * 48; i++) cell.detect(key, true, s.audioGlueRange)
  }
  const points = [cell.reduction]
  for (let i = 0; i < 240; i++) {
    // Inject at the linked detector, downstream of the key filter. Self
    // peak hold and all the circuit-specific release paths still run.
    for (let n = 0; n < stride; n++) cell.detect(tail ? 0 : key, true, s.audioGlueRange)
    points.push(cell.reduction)
  }
  return points
}

// Take the projection onto both quadratures. A delayed harmonic can have
// zero sine coefficient and still carry power. Using one complete period
// eliminates leakage from the fundamental without needing a taper window.
function magnitude(samples: number[], harmonic: number) {
  let re = 0, im = 0
  const count = samples.length - 1 // the graph includes the next zero crossing
  const step = 2 * Math.PI * harmonic / count
  for (let i = 0; i < count; i++) {
    const x = samples[i] ?? 0
    re += x * Math.cos(i * step)
    im += x * Math.sin(i * step)
  }
  return Math.hypot(re, im) * 2 / count
}

export const harmonicFloor = -100
export function measureTone(dials: ProbeDials, model: number, probe: Extract<Probe, { kind: 'Tone' }>) {
  const cell = glueCell(probeRate, glueAttack, glueRelease)
  cell.reset(model, 0)
  // Fix the gain at unity. Otherwise a different amount of compression
  // would move both the fundamental and the drive of the output stage.
  cell.configure({ ...glue.defaults, audioGlueRatio: 1 })
  const period = probeRate / probe.frequency
  const color = dials.audioGlueColor / 100
  const wave: number[] = []
  const warmup = probeRate / 4
  // Both frequencies divide 48 kHz exactly, and 250 ms contains an integer
  // number of cycles. The first 250 ms charge bias and coupling capacitors.
  for (let i = -warmup; i <= period; i++) {
    const x = probe.peak * Math.sin(2 * Math.PI * (i % period) / period)
    cell.process(x, x, Math.abs(x), true, 36, color)
    if (i >= 0) wave.push(cell.left)
  }
  const fundamental = magnitude(wave, 1)
  // dBc is relative to THIS circuit's output fundamental. Never present
  // the display floor as an actual reading or divide two silent bins.
  const harmonics = Array.from({ length: 8 }, (_, i) => {
    const ratio = fundamental ? magnitude(wave, i + 2) / fundamental : 0
    return Math.max(harmonicFloor, amplitudeDb(ratio))
  })
  return { wave, harmonics }
}

// A cache belongs to one open comparison. Changing the cursor, a live LFO,
// the mixer transport or the other circuit costs no new measurements.
// One result per voice survives. Switching between a wave and its spectrum
// reuses the same samples, so both views always describe the same test.
export function probeBank() {
  let signature = ''
  const results = new Map<number, { wave: number[], harmonics: number[] }>()
  return (dials: ProbeDials, model: number, probe: Probe) => {
    const key = probe.kind === 'Tone'
      ? [probe.kind, probe.frequency, probe.peak, dials.audioGlueColor]
      : [probe.kind, probe.above, probe.kind === 'Release' ? probe.hold : 0,
        dials.audioGlueRatio, dials.audioGlueRange, dials.audioGlueKnee,
        dials.audioGlueAuto, dials.audioGlueAttack, dials.audioGlueRelease]
    const next = key.join('/')
    if (next !== signature) {
      signature = next
      results.clear()
    }
    let result = results.get(model)
    if (!result) {
      result = probe.kind === 'Tone' ? measureTone(dials, model, probe)
        : { wave: measureEnvelope(dials, model, probe), harmonics: [] }
      results.set(model, result)
    }
    return result
  }
}
