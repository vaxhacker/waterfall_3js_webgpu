import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import { softRail } from '@waterfallsim/studio/audio/headroom'
import { mistbankEQ } from '@waterfallsim/studio/audio/mistbank-eq'
import { mistbankBuildup, mistbankRoom } from '@waterfallsim/studio/audio/mistbank-room'
import { quadValve, valveDelay, valveTable } from '@waterfallsim/studio/audio/quad-valve'
import { triode } from '@waterfallsim/studio/audio/triode'
import { mistbankTimes, type MistbankFrame } from '@waterfallsim/studio/scene/mistbank-design'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

/** L/R output peaks, early/late return peaks before ducking, fractional gain
 * reduction and cumulative valve faults. The optional valves row carries the
 * model, grid current (mA), supply (V) and drop from idle (V). */
export const mistbankReadings = 6

// Music worklets require compiled code alongside the initial settings.
// Updates carry just the controls. All delay history stays in this insert.
type InitialFrame = MistbankFrame & { cubicRoomModulation?: boolean; fourierModule?: WebAssembly.Module }

function mistbankKernel(
  rate: number, first: InitialFrame, table: Float64Array,
  line: typeof delayLine, valve: typeof quadValve, circuit: typeof triode, room: typeof mistbankRoom,
  equalizer: typeof mistbankEQ, times: typeof mistbankTimes, protect: typeof softRail,
  buildup: typeof mistbankBuildup, readings: number, worklet = false,
) {
  if (worklet && first.cubicRoomModulation && !first.fourierModule)
    throw Error('MISTBANK Music requires a WebAssembly module')
  const l = valve(rate, table, circuit), r = valve(rate, table, circuit)
  const tank = room(rate, table.length / 3, line, !!first.cubicRoomModulation, true, first.fourierModule)
  const near = equalizer(rate), far = equalizer(rate)
  const spread = buildup(rate, line, first.fourierModule)
  const fade = Math.round(.018 * rate)
  // A dotted bar lasts six beats, or 12 seconds at Music's 30 BPM minimum.
  // Keep that history even before a tempo drop. Tap 1 is zero delay.
  const preFrames = 1 + Math.round(12 * rate)
  const preL = line(preFrames, fade), preR = line(preFrames, fade)
  const meter = new Float32Array(readings), panel = new Float32Array(4)
  const fall = Math.exp(-1 / (.14 * rate))
  const level = (db: number) => db <= -60 ? 0 : 10 ** (.05 * db)
  const slew = -Math.expm1(-1 / (.008 * rate))
  let initial = true, bypass = false, pre = 1
  let envelope = 0, attack = 0, release = 0
  let focus = 0, nextFocus = 0
  let dry = 0, wet = 0, duck = 0, nextDry = 0, nextWet = 0, nextDuck = 0

  // Fold the orthonormal M/S encoder and decoder into the balance matrix.
  // A centered control gives the identity in either basis.
  function fader() {
    let a = 0, b = 0, c = 0, ta = 0, tb = 0, tc = 0
    const out = { l: 0, r: 0 }
    function set(db: number, balance: number, mode: number) {
      const gain = level(db)
      const x = gain * (1 - Math.max(0, .01 * balance))
      const y = gain * (1 + Math.min(0, .01 * balance))
      ta = mode >= .5 ? (x + y) * .5 : x
      tb = mode >= .5 ? (x + y) * .5 : y
      tc = mode >= .5 ? (x - y) * .5 : 0
      if (initial) {
        a = ta
        b = tb
        c = tc
      }
    }
    function tick(x: number, y: number) {
      a += slew * (ta - a)
      b += slew * (tb - b)
      c += slew * (tc - c)
      out.l = x * a + y * c
      out.r = y * b + x * c
      return out
    }
    return { set, tick }
  }
  const walls = fader(), tail = fader()
  function update(s: MistbankFrame) {
    const time = times(s)
    bypass = s.audioMistBypass >= .5 || !s.audioMistMix
    pre = 1 + Math.round(time.pre * rate)
    spread.set(s.audioMistBuildup, initial)
    const match = .01 * (s.audioMistMatch ?? 0)
    nextFocus = .01 * (s.audioMistFocus ?? 0)
    l.set(s.audioMistValve, s.audioMistGrid, .01 * s.audioMistCathode, .01 * s.audioMistSag)
    r.set(s.audioMistValve, s.audioMistGrid, .01 * s.audioMistCathode, .01 * s.audioMistSag)
    tank.tuneEarly(time.earlyScale, s.audioMistEarlyCut, .01 * s.audioMistEarlyLight,
      .01 * s.audioMistEarlyDiffusion, .01 * s.audioMistEarlyMotion, .01 * s.audioMistCross, match)
    tank.tuneLate(time.lateScale, s.audioMistLateCut, .01 * s.audioMistLateLight,
      .01 * s.audioMistLateDiffusion, .01 * s.audioMistLateMotion, time.late, match)
    near.tune(s.audioMistEarlyShape, s.audioMistEarlyGain, s.audioMistEarlyHz, s.audioMistEarlyWidth)
    far.tune(s.audioMistLateShape, s.audioMistLateGain, s.audioMistLateHz, s.audioMistLateWidth)
    walls.set(s.audioMistEarlyLevel, s.audioMistEarlyBalance, s.audioMistMode)
    tail.set(s.audioMistLateLevel, s.audioMistLateBalance, s.audioMistMode)

    const seconds = .002 * 8 ** (.01 * s.audioMistSpeed)
    attack = -Math.expm1(-1 / (rate * seconds))
    release = -Math.expm1(-1 / (rate * seconds * 25))
    nextDuck = .01 * s.audioMistDuck
    const mix = .01 * s.audioMistMix, curve = .01 * s.audioMistCurve, gain = level(s.audioMistOutput)
    nextDry = mix === 1 ? 0 : gain * ((1 - curve) * (1 - mix) + curve * Math.cos(.5 * Math.PI * mix))
    nextWet = gain * ((1 - curve) * mix + curve * Math.sin(.5 * Math.PI * mix))
    if (initial) {
      focus = nextFocus
      dry = nextDry
      wet = nextWet
      duck = nextDuck
      initial = false
    }
  }

  function render(
    left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const second = right ?? left
    let peakL = meter[0]!, peakR = meter[1]!, earlyPeak = meter[2]!, latePeak = meter[3]!
    for (let i = 0; i < outL.length; i++) {
      const a = left ? left[i]! : 0, b = second ? second[i]! : 0
      const x = Number.isFinite(a) ? a : 0, y = Number.isFinite(b) ? b : 0
      const key = Math.max(Math.abs(x), Math.abs(y))
      envelope += (key - envelope) * (key > envelope ? attack : release)
      // Write first so tap(1) gives a true zero pre-delay. The valve pair
      // has fixed group delay, already subtracted from every wall tap.
      preL.push(l.tick(Math.max(-8, Math.min(8, x))))
      preR.push(r.tick(Math.max(-8, Math.min(8, y))))
      const echo = tank.early(preL.tap(pre), preR.tap(pre))
      const source = near.tick(echo.l, echo.r)
      const wash = tank.late(source.l, source.r)
      const colored = far.tick(wash.l, wash.r)
      const early = walls.tick(source.l, source.r)
      const late = tail.tick(colored.l, colored.r)
      earlyPeak = Math.max(earlyPeak * fall, Math.abs(early.l), Math.abs(early.r))
      latePeak = Math.max(latePeak * fall, Math.abs(late.l), Math.abs(late.r))
      dry += slew * (nextDry - dry)
      wet += slew * (nextWet - wet)
      duck += slew * (nextDuck - duck)
      const send = wet * (1 - duck * envelope / (.085 + envelope))
      let aL = early.l + late.l, aR = early.r + late.r
      focus += slew * (nextFocus - focus)
      if (spread.active) {
        // Keep the attack aboard. Split after the early fader so moving
        // Focus never changes what feeds the tank or clears a ringing tail.
        const directL = focus * early.l, directR = focus * early.r
        const diffuse = spread.tick(early.l - directL + late.l, early.r - directR + late.r)
        aL = directL + diffuse.l
        aR = directR + diffuse.r
      }
      const u = bypass ? x : x * dry + protect(send * aL)
      const v = bypass ? y : y * dry + protect(send * aR)
      outL[i] = u
      outR[i] = v
      peakL = Math.max(peakL * fall, Math.abs(u))
      peakR = Math.max(peakR * fall, Math.abs(v))
    }
    meter[0] = peakL
    meter[1] = peakR
    meter[2] = earlyPeak
    meter[3] = latePeak
    meter[4] = duck * envelope / (.085 + envelope)
    meter[5] = l.meter.faults + r.meter.faults
  }
  // A trap can strike after a partial write. Scuttle the entire quantum
  // and latch the failure so direct callers cannot advance a damaged tank.
  let failed: Error | undefined
  function process(
    _time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    if (failed) throw failed
    try {
      render(left, right, outL, outR)
    } catch (cause) {
      outL.fill(0)
      outR.fill(0)
      failed = new Error('MISTBANK render failed · ' + String(cause), { cause })
      throw failed
    }
  }
  update(first)
  return { process, update, meter, get valves() { return l.active ? l.probe(r.meter, panel) : undefined } }
}

const parts = [delayLine, quadValve, triode, mistbankRoom, mistbankEQ, mistbankTimes, softRail, mistbankBuildup] as const
export const makeMistbank = (rate: number, first: InitialFrame, music = !!first.cubicRoomModulation) =>
  mistbankKernel(rate, { ...first, cubicRoomModulation: music }, valveTable(rate), ...parts, mistbankReadings)

export function mistbankSource(name: string) {
  // The sinc designer closes over valveDelay. Bind its bundled spelling
  // explicitly and share only the resulting immutable taps across instances.
  const table = `((${valveDelay.name}) => (${valveTable.toString()})(sampleRate))(${valveDelay.toString()})`
  const factories = parts.map(fn => fn.toString()).join(',')
  return volumeStripProcessor(name, `((...parts) => (rate, first) => (${mistbankKernel.toString()})(rate, first, ...parts))(
    ${table}, ${factories}, ${mistbankReadings}, true)`)
}
