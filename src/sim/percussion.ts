import type { NightGlass } from '@waterfallsim/studio/scene/night-glass'
import { chordPitch } from '@waterfallsim/studio/scene/mood-design'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { noteReserve } from '@waterfallsim/studio/scene/note-output'
import { euclideanHit, lanes, laneSettings, type Pattern } from '@waterfallsim/studio/scene/rhythm'

export function createPercussion(nodes: ReturnType<typeof audioNodes>, noise: AudioBuffer, mix: AudioNode, glass?: NightGlass) {
  const { ctx, gain, pan, filter, set } = nodes
  const master = gain(0)
  master.connect(mix)
  // Pan after summing all the layers. A hit with stereo noise must keep
  // the stereo panning law, including while its mono tone rings out.
  type Layer = { amp: GainNode; band: BiquadFilterNode | undefined }
  const hit = noteReserve(ctx, (_: Pattern['instrument']) => {
    const bus = gain(1), place = pan(0)
    bus.connect(place).connect(master)
    return { bus, place, layers: [] as Layer[] }
  })

  function play(s: AudioDesign, part: Pattern, step: number, scheduled: number) {
    const human = s.audioHumanize / 100
    // The timing draw is one-sided. At full Humanize the mean delay is 11 ms and
    // the mean level multiplier before accent is 1 − .34/2 = .83.
    const time = scheduled + Math.random() * 0.022 * human
    const accent = step % 4 === 0 || step % part.steps === part.rotation ? 1 : 1 - s.audioAccent * 0.0056
    const level = part.level * 0.01 * accent * (1 - Math.random() * 0.34 * human)
    // The pan phase advances about 137.5° per step. After 16 steps it has moved
    // about 40.1° past six whole turns, so a repeated downbeat lands in a
    // different stereo position.
    const position = Math.sin(step * 2.39996 + part.id * 3.4) * (part.instrument === 'Kick' ? 0.18 : 0.9)
    const lane = hit(part.instrument, time)
    const { bus, place, layers } = lane.path
    bus.gain.value = level
    place.pan.value = position * s.audioPanMotion * 0.01
    let layer = 0
    const pitch = 2 ** (part.pitch / 12)
    const hz = (f: number) => Math.min(f * pitch, ctx.sampleRate * 0.45)
    const duration = s.audioRhythmDecay

    function envelope(start: number, end: number, amount: number, rise: number, band?: BiquadFilterNode) {
      // Reserve through the last delayed layer and the decay of its
      // high-pass filter. Filter history never enters the next hit.
      lane.until = Math.max(lane.until, end + (band ? 0.06 : 0))
      let voice = layers[layer]
      if (!voice) {
        voice = { amp: gain(0), band }
        voice.amp.connect(bus)
        layers.push(voice)
      } else {
        voice.band?.disconnect(voice.amp)
        voice.band = band
      }
      layer++
      const { amp } = voice
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(amount, start + Math.min((end - start) * 0.35, rise))
      amp.gain.exponentialRampToValueAtTime(0.0001, end)
      return amp
    }
    function tone(from: number, to: number, length: number, amount: number, bend = 0.048, offset = 0, pitched = false) {
      // Fit only the pitched body after lane transposition. The attack,
      // inharmonic partials and noise keep their original shape.
      const written = from * pitch
      const first = pitched ? chordPitch(s, written) : written
      const last = first === written ? to * pitch : first * (to / from)
      const start = time + offset,
        end = start + length * duration
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(Math.min(first, ctx.sampleRate * 0.45), start)
      o.frequency.exponentialRampToValueAtTime(Math.min(last, ctx.sampleRate * 0.45), Math.min(end, start + bend))
      o.connect(envelope(start, end, amount, 0.003))
      o.start(start)
      o.stop(end)
    }
    function sand(cutoff: number, length: number, amount: number, offset = 0, rise = 0.002) {
      const start = time + offset,
        end = start + length * duration
      const src = ctx.createBufferSource()
      src.buffer = noise
      const band = filter('highpass', hz(cutoff))
      src.connect(band).connect(envelope(start, end, amount, rise, band))
      src.start(start, Math.random() * (noise.duration - (end - start)))
      src.stop(end)
    }
    const root = s.audioRoot
    if (part.instrument === 'Rim' || part.instrument === 'Talking drum') {
      const rim = part.instrument === 'Rim'
      glass?.play(rim ? 'rim' : 'bongo', master, time, pitch, level * .85, place.pan.value, duration * (rim ? .12 : .24))
    }
    switch (part.instrument) {
      case 'Kick':
        tone(161, 49, 0.53, 0.88, 0.067)
        sand(2180, 0.032, 0.2)
        break
      case 'Frame drum':
        tone(158, 122, 0.57, 0.53)
        tone(216, 194, 0.26, 0.24)
        sand(730, 0.08, 0.24)
        break
      case 'Snare':
        tone(248, 171, 0.21, 0.35)
        sand(1090, 0.29, 0.97)
        sand(3800, 0.096, 0.41, 0.012)
        break
      case 'Rim':
        tone(622, 519, 0.09, 0.39, 0.013)
        tone(1440, 1380, 0.048, 0.18, 0.009, 0.004)
        break
      case 'Hi-hat':
        sand(5400, 0.13, 0.59)
        tone(6100, 5920, 0.045, 0.067)
        tone(7820, 7280, 0.063, 0.043)
        break
      case 'Shaker':
        sand(3200, 0.12, 0.49, 0, 0.024)
        sand(4600, 0.13, 0.36, 0.044, 0.017)
        break
      case 'Talking drum':
        tone(root * 1.29, root * 2, 0.47, 0.54, 0.12)
        tone(root * 2.22, root * 3, 0.23, 0.23, 0.094)
        break
      case 'Glass':
        tone(root * 6, root * 6, 0.93, 0.29, 0.048, 0, true)
        tone(root * 14.1, root * 13.96, 0.27, 0.1)
        break
      case 'Sonar':
        tone(root * 3, root * 3.025, 1.6, 0.31, 0.77, 0, true)
        tone(root * 4.5, root * 4.5, 0.64, 0.1, 0.15, 0.09, true)
        break
      case 'Water tap':
        tone(root * 4, root * 7, 0.24, 0.34, 0.084)
        sand(2600, 0.058, 0.36)
        break
    }
  }

  function pulse(s: AudioDesign, step: number, time: number) {
    for (const id of lanes) {
      const part = laneSettings(s, id)
      if (part.level && euclideanHit(step, part)) play(s, part, step, time)
    }
  }
  return { pulse, update: (s: AudioDesign) => set(master.gain, s.audioEuclid * 0.0076) }
}
