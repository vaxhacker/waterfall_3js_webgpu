import type { echoTime, SpaceFrame } from './space-design'

type Frame = SpaceFrame

/** One circular tape per channel. The input gate is upstream of the
 * tape and spring, leaving the tape feedback and spring free to ring out. */
export function echoKernel(rate: number, initial: Frame, clock: typeof echoTime, masks: readonly number[]) {
  const meter = new Float32Array(1)
  const volume = 1 - Math.exp(-1 / (.012 * rate))
  const glide = 1 - Math.exp(-1 / (.066 * rate))
  const release = 1 - Math.exp(-1 / (.22 * rate))
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate)
  const tapeLength = Math.ceil(4.6 * rate) + 2
  let valid = 0, cursor = 0, phase = 0, envelope = 0
  let interval = 0, color = 0, bass = 0, wow = 0, drive = 0
  let first = 0, second = 0, third = 0, spring = 0, mono = 0
  let s = initial
  function update(frame: Frame) {
    s = frame
    const mode = Math.round(s.audioEchoMode), model = Math.round(s.audioEchoModel)
    const heads = masks[mode] ?? 0
    const n = (heads & 1) + ((heads >> 1) & 1) + (heads >> 2) || 1
    first = (heads & 1) / n
    second = ((heads >> 1) & 1) / n
    third = (heads >> 2) / n
    spring = mode >= 4 && mode <= 11 ? s.audioEchoSpring / 100 : 0
    mono = +(model === 2)
    const age = s.audioEchoAge / 100
    interval = clock(s.audioEchoTime, s.audioEchoClock, s.audioTempo) * rate / 1000
    color = pole(Math.min(s.audioEchoTreble, model === 2 ? 3400 : model === 0 ? 7000 : 16000) * (1 - age * .65))
    bass = pole(s.audioEchoBass)
    drive = (model === 2 ? 1.8 : model === 0 ? 1.3 : 1) + s.audioEchoDrive * .045
    wow = rate * age * (model === 2 ? .0028 : model === 0 ? .0013 : .0006)
  }
  update(initial)
  let time = interval, low = bass, high = color, flutter = wow, gain = drive
  let h1 = first, h2 = second, h3 = third, tank = spring, fold = mono
  let input = +!(s.audioDubCut >= .5), feedback = s.audioEchoFeedback / 100
  let cross = s.audioEchoCross / 100
  let duck = s.audioEchoDuck / 100
  function read(line: Float32Array, at: number) {
    if (cursor - at > valid) return 0
    if (at < 0) at += line.length
    const i = Math.floor(at)
    return line[i]! + (at - i) * (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!)
  }
  // Soft saturation has unity slope around zero in the regenerating path.
  function clip(x: number) { return x / Math.sqrt(1 + x * x) }
  function channel(span: number) {
    const tape = new Float32Array(tapeLength)
    const coil = new Float32Array(Math.round(rate * span)), scatter = new Float64Array(12)
    const damp = pole(4400)
    let at = 0, bottom = 0, top = 0, memory = 0, delayed = 0
    function heads(offset: number) {
      delayed = h1 * read(tape, cursor - offset) + h2 * read(tape, cursor - offset * 2) +
        h3 * read(tape, cursor - offset * 3)
      return delayed
    }
    function sample(x: number, other: number) {
      const source = x
      const echo = delayed + cross * (other - delayed)
      bottom += low * (echo - bottom)
      top += high * (echo - bottom - top)
      tape[cursor] = clip((source + feedback * top) * gain) / gain
      // All-pass dispersion makes the spring chirp. Its loop is independent
      // of tape feedback and stays below unity even at maximum spring level.
      let wave = valid < coil.length ? 0 : coil[at]!
      for (let i = 0; i < scatter.length; i++) {
        const next = scatter[i]! - .67 * wave
        scatter[i] = wave + .67 * next
        wave = next
      }
      memory += damp * (wave - memory)
      coil[at] = clip(source + .81 * memory)
      if (++at === coil.length) at = 0
      return delayed + tank * wave * .7
    }
    function reset() {
      scatter.fill(0)
      bottom = top = memory = delayed = 0
    }
    return { heads, sample, reset }
  }
  const l = channel(.0317), r = channel(.0371)
  function process(_time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    let peak = 0
    const motion = flutter * (Math.sin(phase) + .052 * Math.sin(17 * phase))
    const end = (phase + 2 * Math.PI * .61 * outL.length / rate) % (2 * Math.PI)
    const slope = (flutter * (Math.sin(end) + .052 * Math.sin(17 * end)) - motion) / outL.length
    phase = end
    for (let i = 0; i < outL.length; i++) {
      time += glide * (interval - time)
      low += volume * (bass - low)
      high += volume * (color - high)
      flutter += volume * (wow - flutter)
      gain += volume * (drive - gain)
      h1 += volume * (first - h1)
      h2 += volume * (second - h2)
      h3 += volume * (third - h3)
      fold += volume * (mono - fold)
      tank += volume * (spring - tank)
      input += volume * (+!(s.audioDubCut >= .5) - input)
      feedback += volume * (s.audioEchoFeedback / 100 - feedback)
      cross += volume * (s.audioEchoCross / 100 - cross)
      duck += volume * (s.audioEchoDuck / 100 - duck)
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      const level = Math.max(Math.abs(x), Math.abs(y))
      envelope += (level > envelope ? volume : release) * (level - envelope)
      const attenuate = 1 / (1 + 20 * duck * duck * envelope)
      const side = (y - x) * fold * .5
      const offset = time + motion + slope * i
      const a = l.heads(offset), b = r.heads(offset)
      const wetL = l.sample(input * (x + side), b), wetR = r.sample(input * (y - side), a)
      outL[i] = clip(wetL) * attenuate
      outR[i] = clip(wetR) * attenuate
      peak = Math.max(peak, Math.abs(wetL), Math.abs(wetR))
      if (valid < tapeLength) valid++
      if (++cursor === tapeLength) cursor = 0
    }
    meter[0] = Math.max(peak, meter[0]! * .97)
  }
  function reset() {
    valid = envelope = meter[0] = 0
    l.reset()
    r.reset()
  }
  return { update, process, meter, reset }
}
