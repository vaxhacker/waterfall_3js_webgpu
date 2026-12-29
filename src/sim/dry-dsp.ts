import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { createTrails } from '@waterfallsim/studio/scene/soundscape'

// Preserve the authored routing. Echo and trails are parallel taps of the
// filtered signal, before the return buses join. No scene or camera inputs.
export function dryDSP(nodes: ReturnType<typeof audioNodes>) {
  const { ctx, gain, filter, set } = nodes
  function saturate() {
    const limiter = ctx.createWaveShaper()
    // The WaveShaper spans [-1, 1], placing zero at entry 2048. In .5 * tanh(2x) the
    // factors cancel near zero, so quiet signals keep their gain while large peaks
    // flatten.
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 2) * 0.5)
    return limiter
  }

  const input = gain(1)
  const drive = gain(1)
  const tone = filter('lowpass', 9800)
  const output = gain(1)
  const driveOut = gain(1), clean = gain(0), colored = gain(1)
  input.connect(filter('highpass', 27)).connect(drive).connect(saturate()).connect(colored).connect(driveOut)
  input.connect(clean).connect(driveOut)
  const dry = gain(0), filtered = gain(1), send = gain(1)
  driveOut.connect(tone).connect(filtered).connect(send)
  driveOut.connect(dry).connect(send)
  send.connect(output)
  const delay = ctx.createDelay(2)
  const record = gain(0)
  const echo = gain(0)
  const feedback = gain(0)
  send.connect(record).connect(delay).connect(filter('lowpass', 3400)).connect(echo).connect(output)
  echo.connect(feedback).connect(delay)
  let trails: ReturnType<typeof createTrails> | undefined
  let first = true
  function update(s: AudioDesign) {
    // A saved bypass must pass the very first transient unchanged.
    // Only edits to a running deck need a crossfade.
    const select = first ? nodes.initialize : set
    first = false
    const over = +((s.audioDriveOff ?? 0) < .5), low = +((s.audioCutoffOff ?? 0) < .5)
    select(clean.gain, 1 - over)
    select(colored.gain, over)
    select(dry.gain, 1 - low)
    select(filtered.gain, low)
    select(drive.gain, 1 + 9 * (s.audioDrive / 100) ** 2)
    select(tone.frequency, Math.min(s.audioCutoff, ctx.sampleRate * 0.47))
    // A dotted eighth is ¾ beat, so T = ¾ × 60/BPM seconds. At 120 BPM and 48 kHz
    // the first repeat began 18000 frames late in Chrome. Later trips took 18128
    // frames each, including one 128-frame feedback block.
    select(delay.delayTime, 45 / s.audioTempo)
    // Closing only the return lets a note played in bypass come out
    // later, after the return reopens. Fade the record head as well.
    const bypass = s.audioEchoOff >= .5
    select(record.gain, bypass ? 0 : 1, 0.006)
    set(echo.gain, bypass ? 0 : s.audioEcho * 0.008)
    // The echo fader is inside the loop. At Echo 50 it passes .4 and each trip
    // keeps .4 × .77 = .308 at DC. Summing the samples of successive filtered
    // pulses gave .4, .1232 and .03795 times the dry impulse.
    set(feedback.gain, 0.77)
    if (s.audioOrbit && (s.audioOrbitOff ?? 0) < .5) trails ??= createTrails(nodes, send, output)
    trails?.(s)
  }
  return { input, output, update }
}
