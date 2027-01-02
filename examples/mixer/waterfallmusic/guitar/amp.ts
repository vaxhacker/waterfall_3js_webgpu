import { triode } from '@waterfallmusic/sdk/guitar/triode'
import type { RigFrame } from '@waterfallmusic/sdk/guitar/design'
import type { RigFilter } from '@waterfallmusic/sdk/guitar/filter'
import { solveLadder } from '@waterfallmusic/sdk/guitar/ladder'

import { vintageTone, voicings } from '@waterfallmusic/sdk/guitar/circuits'
import { outputIron } from '@waterfallmusic/sdk/guitar/iron'
import { powerPair } from '@waterfallmusic/sdk/guitar/power'
import { cascade } from '@waterfallmusic/sdk/guitar/preamp'
import { reactiveOutput } from '@waterfallmusic/sdk/guitar/reactive'

// Original voice, one fixed network per pass. The matrix advances all
// four reactive histories simultaneously from the previous sample.
function originalTone(rate: number, b: number, m: number, t: number) {
  const matrix = solveLadder(
    {
      makeup: 1,
      steps: [
        { feed: [{ slot: 0, r: 12000, c: 22e-9 }], ground: [{ slot: 1, r: 17000 + 2030 * b }] },
        {
          feed: [
            { slot: 2, r: 47000 },
            { slot: 3, r: 1000 + 1400 * (100 - t), c: 1e-9 },
          ],
          ground: [
            { slot: 4, r: 7500 + 920 * m, c: 10e-9, l: 4.7 },
            { slot: 5, r: 100000 },
          ],
        },
      ],
    },
    rate,
  ).values

  let h = new Float64Array(5),
    z = new Float64Array(5)
  function tick(x: number) {
    for (let r = 0; r < 5; r++) {
      const k = 5 * r
      z[r] =
        matrix[k]! * x +
        matrix[k + 1]! * h[1]! +
        matrix[k + 2]! * h[2]! +
        matrix[k + 3]! * h[3]! +
        matrix[k + 4]! * h[4]!
    }
    const tmp = z
    z = h
    h = tmp
    return h[0]!
  }
  return { tick }
}

// At the secondary of the virtual output transformer, eliminate cone speed
// from the coupled coil and mass/spring equations. Trapezoidal companion
// voltages/forces keep both paths passive for a fixed set of controls.
export function speakerLoad(rate: number) {
  const zL = 2 * rate * 0.00036,
    zM = 2 * rate * 0.03,
    bl = 7.2,
    re = 6.4
  let coil = 0,
    mass = 0,
    spring = 0,
    current = 0
  function tick(volts: number, source: number, stiffness: number) {
    const zK = stiffness / (2 * rate)
    const mechanical = 1.8 + zM + zK
    const history = mass + spring
    current = (volts - coil + (bl * history) / mechanical) / (re + source + zL + (bl * bl) / mechanical)
    const speed = (bl * current - history) / mechanical
    coil = -coil - 2 * zL * current
    mass = -mass - 2 * zM * speed
    spring += 2 * zK * speed
    return volts - source * current
  }
  return {
    tick,
    get current() {
      return current
    },
  }
}

// Choose the circuit once at patch recall, never from a preset name.
export function ampStage(rate: number, f: RigFilter, s: RigFrame) {
  const { section, db } = f
  const input = section('high'),
    presence = section('treble')
  const speaker = speakerLoad(rate)
  const family = s.audioAmpCircuit - 1
  const profile = voicings[family]
  const voice = s.audioAmpVoice
  const bass = s.audioAmpBass,
    mid = s.audioAmpMid,
    treble = s.audioAmpTreble
  const recovery = (s.audioAmpRecovery ?? 0) / 100
  const tubes =
    profile && !s.audioAmpPreamp
      ? [
          cascade(
            rate,
            family,
            s.audioAmpValve,
            s.audioAmpGrid,
            s.audioAmpCathode / 100,
            s.audioAmpSag / 100,
            s.audioAmpCascade / 100,
            recovery,
            s.audioAmpInput === 1,
          ),
        ]
      : originalPreamp()
  function originalPreamp() {
    const valve = triode(rate, recovery)
    valve.set(1 + s.audioAmpValve, s.audioAmpGrid, s.audioAmpCathode / 100, s.audioAmpSag / 100)
    if (s.audioAmpPreamp !== 2) return [valve]
    // The triode solver owns the coupling and load of each independent
    // socket. Cascade sets the drive into V2. Only Stock shares a supply.
    const second = triode(rate, recovery)
    second.set(
      s.audioAmpValve2 || 1 + s.audioAmpValve,
      0.24 * s.audioAmpCascade,
      s.audioAmpCathode / 100,
      s.audioAmpSag / 100,
    )
    return [valve, second]
  }
  const tone = profile
    ? vintageTone(rate, family, bass / 100, mid / 100, treble / 100)
    : originalTone(rate, bass, mid, treble)
  input.set(profile?.inputHz ?? [60, 105, 28][voice]!)
  presence.set(profile?.presenceHz ?? [3300, 2300, 1450][voice]!, 0.71, db(s.audioAmpPresence))
  const stiffness = 0.03 * (2 * Math.PI * (profile?.resonanceHz ?? [115, 94, 54][voice]!)) ** 2
  const master = (profile?.drive ?? 2.45) * db(s.audioAmpMaster)
  const attack = -Math.expm1(-1 / (0.004 * rate)),
    release = -Math.expm1(-1 / (0.105 * rate))
  let envelope = 0
  const tube = s.audioAmpPower === 0 ? family : s.audioAmpPower - 1
  function vintage() {
    const pair = powerPair(rate, family, tube)
    const iron = outputIron(rate, family, s.audioAmpIron / 100)
    return (drive: number) => iron.tick(pair.tick(drive, speaker.current))
  }
  function original() {
    const rail = [1.35, 0.62, 0.88][voice]!
    const leakage = section('low')
    leakage.set(15500)
    const core = -Math.expm1((-2 * Math.PI * 75) / rate)
    let flux = 0,
      draw = 0
    return (drive: number) => {
      const load = Math.min(2, 12 * Math.abs(speaker.current))
      draw += (load > draw ? attack : release) * (load - draw)
      const headroom = rail / (1 + 0.58 * draw)
      const u = drive / headroom
      const pair = 0.56 * headroom * (Math.tanh(u + 0.34) + Math.tanh(u - 0.34))
      flux += core * (pair - flux)
      return leakage.tick(pair + 0.32 * (0.5 * Math.tanh(2 * flux) - flux))
    }
  }
  const load =
    profile && s.audioAmpOutputModel === 1
      ? reactiveOutput(rate, family, tube, s.audioAmpIron / 100, s.audioAmpLoad, stiffness)
      : undefined
  function outputStage() {
    // The reactive solve already includes transformer loss, source impedance
    // and speaker motion. Its output is the speaker terminal voltage.
    if (load) return load.tick
    const drive = profile ? vintage() : original()
    return (x: number) => speaker.tick(drive(x), s.audioAmpLoad, stiffness)
  }
  const output = outputStage()
  // Nothing behind the preamp feeds back into it, so each of the three
  // parts can take a whole block before the next one starts.
  function driveInput(x: number) {
    const v = input.tick(x),
      level = Math.abs(v)
    envelope += (level > envelope ? attack : release) * (level - envelope)
    const depth = s.audioAmpFollow * 0.01 * Math.min(1, 3 * envelope)
    return v * (1 + 0.86 * depth)
  }
  const before = (x: number) => (Number.isFinite(Math.fround(x)) ? driveInput(x) : 0)
  const shape = (x: number) => master * presence.tick(tone.tick(x))
  const after = (x: number) => output(shape(x))

  // SDK callers can still play one sample at a time. Reject a malformed
  // sample before advancing any of the filters or the tube histories.
  function tick(x: number) {
    if (!Number.isFinite(Math.fround(x))) return 0
    let y = driveInput(x)
    for (const socket of tubes) y = socket.tick(y)
    return after(y)
  }
  const power = load && { tube: load, shape }
  return { tick, before, tubes, after, power }
}
