import { moodPitch } from '@waterfallsim/studio/scene/mood-design'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { players, partKey, type Player } from '@waterfallsim/studio/scene/sankyoku-design'
import { modelRate, renderLayer, type Layer } from '@waterfallsim/studio/scene/sankyoku-kernel'
import { flutePhrase } from '@waterfallsim/studio/scene/sankyoku-phrase'
import { cycleSteps, kotoPitch, pulseTime, sankyokuPattern, sounds } from '@waterfallsim/studio/scene/sankyoku-rhythm'
import { swungSpan } from '@waterfallsim/studio/scene/pulse-clock'
import type { VoiceBuilder, VoiceReading } from '@waterfallsim/studio/scene/voice'

type Strike = {
  player: Player
  at: number
  end: number
  string: number
  velocity: number
  position: number
  sources: AudioBufferSourceNode[]
  gate: GainNode
  /** Damping has a gain of its own. It is booked ahead, and Firefox can't hold
   * the decay in `gate` at a later time: the string swells until then. */
  choke: GainNode
}

type Clock = { at: number; span: number; step: number; length: number }
type Light = { player: Player; position: number; intensity: number }
export interface SankyokuFrame extends VoiceReading {
  cycle?: number
  lights?: Light[]
}

const places = { Koto: -0.53, Shamisen: 0.59, Flute: 0.09, Drum: -0.12 }
const polyphony = { Koto: 13, Shamisen: 4, Flute: 1, Drum: 4 }
const balance = { Koto: 0.164, Shamisen: 0.205, Flute: 0.23, Drum: 0.245 }

function registerPitch(hz: number, steps: number) {
  // Quantize only the stored sound. Three cells per octave put the first boundary
  // above 220 Hz at 220 × 2^(1/6) ≈ 246.94 Hz. A 250 Hz note then borrows the 277
  // Hz buffer and runs it at 250/277 speed. Six cells put the same note on 247 Hz.
  const octave = Math.round(steps * Math.log2(hz / 220)) / steps
  return Math.round(220 * 2 ** octave)
}

/** One deck, one clock and one stereo destination. Each part can be muted
 * independently while its companions continue the same cycle. */
export const createSankyoku: VoiceBuilder = ({ ctx, lead, set, gain, pan, filter }, destination) => {
  const output = gain(0)
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.84 * Math.tanh((i / 512 - 1) / 0.84))
  limit.connect(output).connect(destination)
  const wood = filter('lowshelf', 400)
  wood.gain.value = -4.3
  const skin = filter('highpass', 596)
  skin.Q.value = 2.3
  const pick = filter('lowpass', 5000)
  pick.Q.value = 0.54
  const channels = players.map(id => {
    const stereo = pan(0), input = gain(0)
    if (id === 'Shamisen') input.connect(skin).connect(pick).connect(stereo)
    else if (id === 'Koto') input.connect(wood).connect(stereo)
    else input.connect(stereo)
    stereo.connect(limit)
    return { id, input, stereo }
  })
  const bank = new Map<string, AudioBuffer>()
  const strikes = new Set<Strike>()
  const clock: Clock[] = []
  let current: AudioDesign | undefined
  let closed = false
  let nextPluck = 0

  function buffer(layer: Layer, base: number) {
    const key = layer + base
    let sample = bank.get(key)
    if (!sample) {
      const data = renderLayer(layer, base)
      sample = ctx.createBuffer(1, data.length, modelRate)
      sample.copyToChannel(data, 0)
      bank.set(key, sample)
    }
    return sample
  }

  /** The first moment from then on when a pluck that rings can start to fade. */
  const fadeFrom = (time: number) => Math.max(time, ctx.currentTime + lead)
  function damp(hit: Strike, now: number) {
    // A pluck still to come never sounds.
    const waits = hit.at >= now, start = waits ? now : fadeFrom(now)
    if (hit.end <= start) return
    // For a sounding string, 21 ms at τ = 2.6 ms leaves exp(−21/2.6) of the gain,
    // about −70 dB. A strike still in the queue has no audible tail to fade.
    if (!waits) hit.choke.gain.setTargetAtTime(0, start, 0.0026)
    hit.end = start
    for (const source of hit.sources) source.stop(waits ? start : start + 0.021)
  }

  function silence() {
    for (const hit of strikes) damp(hit, ctx.currentTime)
    current = undefined
    nextPluck = 0
    strikes.clear()
    clock.length = 0
  }

  function strike(
    s: AudioDesign, id: Player, at: number, string: number, velocity: number, position: number, gap: number, touch = 0,
  ) {
    const channel = channels.find(part => part.id === id)
    if (!channel || !s[partKey(id, 'Mix')]) return
    let count = 0, oldest: Strike | undefined, reattack = Infinity
    for (const hit of strikes) {
      if (hit.player !== id || hit.end <= fadeFrom(at)) continue
      // A new pluck stops the vibrating string. Its unison on a different
      // bridge can keep ringing, including the re-entrant first string.
      if (id === 'Koto' && hit.string === string) {
        if (hit.at > at) reattack = Math.min(reattack, hit.at)
        else damp(hit, at)
        continue
      }
      if (hit.at > at) continue
      count++
      if (!oldest || hit.at < oldest.at) oldest = hit
    }
    if (oldest && count >= polyphony[id]) damp(oldest, at)

    const koto = id === 'Koto', flute = id === 'Flute', drum = id === 'Drum'
    // The open courses at root, fifth and octave ring longer than stopped
    // notes, which can take a short slide into their pitch.
    const open = id === 'Shamisen' && (string === 0 || string === 1 || string === 4 || string === 6)
    const note = moodPitch(s, kotoPitch(s.audioRoot, s.audioSankyokuTuning, string))
    const hz = drum ? 203 + 2.73 * s.audioSankyokuTension : id === 'Shamisen' ? note / 2 : note
    const life = flute ? Math.min(3, Math.max(0.056, gap * 0.87)) : koto ? s.audioSankyokuRing
      : drum ? 0.42 : open ? 0.94 : 0.69
    const end = at + life
    const register = flute ? Math.min(1, (690 / hz) ** 0.85)
      : drum ? 1 : Math.sqrt(Math.min(1, hz / (koto ? 220 : 124)))
    const strength = velocity * balance[id] * register
    const gate = gain(0), choke = gain(1)
    gate.connect(choke)
    if (koto && velocity < 0.86) {
      // Roll off upper partials on soft strokes. Open the filter smoothly
      // as pen pressure approaches the normal keyboard attack.
      const cutoff = Math.min(ctx.sampleRate * 0.45, 315 + 495 / (0.86 - velocity))
      choke.connect(filter('lowpass', Math.max(hz * 1.65, cutoff))).connect(channel.input)
    } else choke.connect(channel.input)
    const hit: Strike = { player: id, at, end, string, velocity, position, gate, choke, sources: [] }
    strikes.add(hit)
    gate.gain.setValueAtTime(strength, at)
    if (!flute) {
      if (id === 'Shamisen') {
        gate.gain.exponentialRampToValueAtTime(strength * 0.69, at + (open ? 0.41 : 0.13))
      }
      const tail = drum ? 0.14 : koto ? Math.min(0.022, life * 0.019) : open ? 0.022 : 0.008
      gate.gain.exponentialRampToValueAtTime(strength * tail, end - 0.01)
      gate.gain.linearRampToValueAtTime(0, end)
    }

    const phrase = flute ? flutePhrase(life, hz, string, velocity, touch, s) : undefined
    // One envelope and pitch gesture per note. Keep body and beater impacts
    // independent of string bends and drumhead tension.
    function add(layer: Layer, amount: number, curve?: Float32Array, frequency = hz) {
      if (amount <= 0) return
      const impact = layer === 'Tsume' || layer === 'Bachi' || layer === 'Rim'
      // The shamisen's narrow skin resonances need finer sampling. All
      // pitches on a head, a rim or a plectrum share a single excitation.
      // String pitch changes the speed of the resonant body. A pick or rim impact
      // gets just the small speed variations from touch and velocity.
      const base = impact || drum ? 480 : registerPitch(frequency, id === 'Shamisen' ? 6 : 3)
      const source = ctx.createBufferSource()
      source.buffer = buffer(layer, base)
      source.playbackRate.value = impact ? 0.99 + 0.03 * touch + 0.017 * velocity : frequency / base
      // Integer-Hz oscillations can repeat after one second with no seam.
      // Keep pressure and detune continuous and let the air evolve freely.
      if (layer === 'Flute' || layer === 'Harmonics') {
        source.loop = true
        source.loopStart = 0.0625
        source.loopEnd = 1.0625
      }
      if (!curve && amount === 1) source.connect(gate)
      else {
        const mix = gain(amount)
        if (curve) mix.gain.setValueCurveAtTime(curve, at, life)
        if (layer === 'Buzz') {
          // Let the string clear the bachi before the ridge starts to sing.
          mix.gain.setValueAtTime(0.39 * amount, at)
          mix.gain.linearRampToValueAtTime(amount, at + 0.28)
        }
        source.connect(mix).connect(gate)
      }
      const pitch = source.detune
      if (koto && !impact) {
        // Detune is in cents. Doubling velocity multiplies the bend by eight. At
        // press 100, half velocity lifts 25 cents and full velocity lifts 200, a
        // whole tone.
        const lift = 2 * s.audioSankyokuPress * velocity ** 3
        const span = Math.min(0.55, life * 0.64, gap ? gap * 0.79 : 0.5) * (1 + 0.14 * touch + 0.13 * Math.sin(2 * string))
        pitch.setValueAtTime(0, at + span * 0.11)
        pitch.linearRampToValueAtTime(0.75 * lift, at + span * 0.27)
        pitch.linearRampToValueAtTime(lift, at + span * 0.37)
        pitch.setTargetAtTime(0, at + span * 0.49, span * 0.18)
      } else if (phrase) {
        pitch.setValueCurveAtTime(phrase.pitch, at, life)
      } else if (!impact) {
        // Allow a small left-hand slide into accented stopped notes.
        const slide = layer === 'Shamisen' && !open && velocity > 0.8
        pitch.setValueAtTime(slide ? -65 - 18 * touch : (drum ? 112 : 22) * velocity, at)
        pitch.setTargetAtTime(drum ? 6 * touch : 0, at + 0.001, drum ? 0.009 : slide ? 0.031 : 0.042)
      }
      if (!hit.sources.length) source.onended = () => strikes.delete(hit)
      hit.sources.push(source)
      source.start(at)
      source.stop(end)
    }

    if (drum) {
      const rim = s.audioSankyokuRim / 100 * (velocity > 0.8 ? 0.58 : 1)
      add('Drum', 1 - 0.67 * rim)
      add('Rim', rim)
    } else if (phrase) {
      add('Flute', 1, phrase.tone)
      add('Harmonics', 1, phrase.colour)
      if (s.audioSankyokuAir) add('Breath', 1, phrase.air)
    } else if (koto) {
      add('Koto', 1)
      add('Tsume', velocity ** 1.6)
    } else {
      add('Shamisen', 1)
      add('Bachi', (0.26 + 0.009 * s.audioSankyokuBachi) * velocity)
      // Higher strings can set the lowest open string buzzing through
      // the bridge. The fifth and octave share more partials with it.
      const low = string >= 1 && string <= 3
      const ratio = 2 * hz / s.audioRoot
      const sympathy = Math.abs(ratio - Math.round(ratio)) < 0.02 ? 0.46 : 0.23
      add('Buzz', 0.008 * s.audioSankyokuSawari * (low ? 1 : sympathy), undefined, low ? hz : s.audioRoot)
    }
    if (reattack < end) damp(hit, reattack)
  }

  function pulse(s: AudioDesign, step: number, when: number, tick: number, clockTime = when) {
    if (!current || !s.audioSankyoku || step < 0) return
    const length = cycleSteps(s)
    const cycle = Math.floor(step / length)
    const span = swungSpan(step, tick, s.audioSwing)
    clock.push({ at: when, span, step, length })
    if (clock.length > 8) clock.shift()
    for (const id of players) {
      if (!s[partKey(id, 'Mix')]) continue
      const pattern = sankyokuPattern(s, id, cycle)
      for (const pulse of pattern) {
        if (pulse.step !== step % length || !sounds(pulse)) continue
        const gap = tick * length / pattern.length
        const at = pulseTime(pulse, when, span, gap)
        if (at < clockTime) continue
        const touch = 2 * pulse.delay - s.audioSankyokuHuman / 100
        strike(s, id, at, pulse.string, pulse.velocity, pulse.position, gap, touch)
      }
    }
  }

  return {
    update(s) {
      if (closed) return
      if (s.audioSankyoku <= 0) {
        if (current) silence()
        set(output.gain, 0, 0.006)
        return
      }
      for (const { id, input, stereo } of channels) {
        const mix = s[partKey(id, 'Mix')]
        const stopped = Math.round(s[partKey(id, 'Pulses')]) <= Math.round(s[partKey(id, 'Rests')])
        if (!mix || stopped) {
          for (const hit of strikes) {
            if (hit.player === id && (!mix || hit.position >= 0 && hit.at > ctx.currentTime)) damp(hit, ctx.currentTime)
          }
        }
        set(input.gain, mix / 100, 0.008)
        set(stereo.pan, places[id] * s.audioSankyokuWidth / 100)
      }
      set(pick.frequency, 1200 + s.audioSankyokuBachi * 82)
      set(output.gain, s.audioSankyoku / 100, 0.009)
      current = s
    },
    pulse,
    recover: pulse,
    play(note, velocity) {
      if (!current || !Number.isInteger(note) || note < 0 || note >= 13 || !Number.isFinite(velocity) || velocity <= 0) return
      // Several crossed strings may arrive in a single pointer event. Give
      // each pluck a distinct attack and cap the queue at one fast sweep.
      const now = ctx.currentTime
      const at = Math.max(now + 0.004, Math.min(now + 0.052, nextPluck))
      nextPluck = at + 0.004
      strike(current, 'Koto', at, note, Math.min(1, velocity), -1, 0)
    },
    perform(key, velocity, at) {
      if (!current || !Number.isInteger(key) || key < 0 || key > 127 || !Number.isFinite(velocity) || velocity <= 0) return
      // Middle C through the next C pluck bridges 1–13. Repeat the bank
      // in both directions, keeping the re-entrant string and chosen tuning.
      const string = ((key - 60) % 13 + 13) % 13
      strike(current, 'Koto', at, string, Math.min(1, velocity), -1, 0)
    },
    cancelNotes(at) {
      for (const hit of strikes) if (hit.at >= at) {
        damp(hit, at)
        strikes.delete(hit)
      }
    },
    read(): SankyokuFrame | undefined {
      if (!current) return
      const time = ctx.currentTime
      const points: [number, number][] = [], lights: Light[] = []
      const frame: SankyokuFrame = { time, lights, points, level: 0 }
      const tick = clock.findLast(p => p.at <= time)
      if (tick) {
        frame.cycle = Math.floor(tick.step / tick.length)
        frame.phase = (tick.step % tick.length + Math.min(1, (time - tick.at) / tick.span)) / tick.length
      }
      for (const hit of strikes) {
        if (time < hit.at || time >= hit.end) continue
        const intensity = hit.velocity * Math.exp(-3 * (time - hit.at) / (hit.end - hit.at))
        frame.level = Math.max(frame.level ?? 0, intensity)
        if (hit.position >= 0) lights.push({ player: hit.player, position: hit.position, intensity })
        if (hit.player === 'Koto') {
          frame.note = hit.string
          points.push([hit.string, intensity])
        }
      }
      return frame
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      bank.clear()
      for (const { input, stereo } of channels) {
        input.disconnect()
        stereo.disconnect()
      }
      wood.disconnect()
      skin.disconnect()
      pick.disconnect()
      limit.disconnect()
      output.disconnect()
    },
  }
}
