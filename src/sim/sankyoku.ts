import type { AudioDesign } from './audio-design'
import { players, partKey, type Player } from './sankyoku-design'
import { modelRate, renderLayer, type Layer } from './sankyoku-kernel'
import { cycleSteps, kotoPitch, pulseTime, sankyokuPattern, sounds, swungSpan } from './sankyoku-rhythm'
import type { VoiceBuilder, VoiceReading } from './voice'

type Strike = {
  player: Player
  at: number
  end: number
  string: number
  velocity: number
  position: number
  sources: AudioBufferSourceNode[]
  gate: GainNode
}

type Clock = { at: number; span: number; step: number; length: number }
type Light = { player: Player; position: number; intensity: number }
export interface SankyokuFrame extends VoiceReading {
  cycle?: number
  lights?: Light[]
}

const places = { Koto: -0.53, Shamisen: 0.59, Flute: 0.09, Drum: -0.12 }
const polyphony = { Koto: 9, Shamisen: 4, Flute: 1, Drum: 4 }
const balance = { Koto: 0.31, Shamisen: 0.31, Flute: 0.26, Drum: 0.38 }

/** One deck, one clock and one stereo destination. Each part can be muted
 * independently while its companions continue the same cycle. */
export const createSankyoku: VoiceBuilder = ({ ctx, set, gain, pan, filter }, destination) => {
  const output = gain(0)
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.84 * Math.tanh((i / 512 - 1) / 0.84))
  limit.connect(output).connect(destination)
  const pick = filter('lowpass', 5000)
  pick.Q.value = 0.54
  const channels = players.map(id => {
    const stereo = pan(0), input = gain(0)
    if (id === 'Shamisen') input.connect(pick).connect(stereo)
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

  function damp(hit: Strike, now: number) {
    if (hit.end <= now) return
    if (now > hit.at) {
      hit.gate.gain.cancelAndHoldAtTime(now)
      hit.gate.gain.setTargetAtTime(0, now, 0.0026)
    }
    hit.end = now
    for (const source of hit.sources) source.stop(now <= hit.at ? now : now + 0.021)
  }

  function silence() {
    for (const hit of strikes) damp(hit, ctx.currentTime)
    current = undefined
    nextPluck = 0
    strikes.clear()
    clock.length = 0
  }

  function strike(s: AudioDesign, id: Player, at: number, string: number, velocity: number, position: number, gap: number) {
    const channel = channels.find(part => part.id === id)
    if (!channel || !s[partKey(id, 'Mix')]) return
    let count = 0, oldest: Strike | undefined
    for (const hit of strikes) {
      if (hit.player !== id || hit.end <= at || hit.at > at) continue
      count++
      if (!oldest || hit.at < oldest.at) oldest = hit
    }
    if (oldest && count >= polyphony[id]) damp(oldest, at)

    const flute = id === 'Flute', drum = id === 'Drum'
    const pitch = kotoPitch(s.audioRoot, s.audioSankyokuTuning, string)
    const hz = drum ? 182 + 2.73 * s.audioSankyokuTension : id === 'Shamisen' ? pitch / 2 : pitch
    const base = drum ? 480 : 220 * 2 ** Math.ceil(Math.log2(hz / 220))
    const life = flute ? Math.min(3, Math.max(0.056, gap * 0.87)) : id === 'Koto' ? s.audioSankyokuRing
      : drum ? 0.42 : 0.69
    const end = at + life
    const strength = velocity * balance[id]
    const gate = gain(0)
    gate.connect(channel.input)
    const hit: Strike = { player: id, at, end, string, velocity, position, gate, sources: [] }
    strikes.add(hit)
    const env = gate.gain
    if (flute) {
      env.setValueAtTime(0, at)
      env.linearRampToValueAtTime(strength, at + Math.min(0.071, life * 0.22))
      env.linearRampToValueAtTime(strength * 0.78, at + life * 0.69)
      env.linearRampToValueAtTime(0, end)
    } else {
      env.setValueAtTime(strength, at)
      env.exponentialRampToValueAtTime(strength * (drum ? 0.14 : 0.005), end - 0.01)
      env.linearRampToValueAtTime(0, end)
    }

    // Sources of a note share their envelope and their pitch trajectory.
    function add(layer: Layer, amount: number) {
      if (amount <= 0) return
      const source = ctx.createBufferSource()
      source.buffer = buffer(layer, base)
      source.playbackRate.value = hz / base
      if (amount === 1) source.connect(gate)
      else source.connect(gain(amount)).connect(gate)
      const pitch = source.detune
      if (id === 'Koto') {
        const lift = 1.54 * s.audioSankyokuPress * velocity ** 2
        pitch.setValueAtTime(0, at + 0.037)
        pitch.linearRampToValueAtTime(lift, at + 0.096)
        pitch.setTargetAtTime(0, at + 0.121, 0.069)
      } else if (flute) {
        // Settle from a shaded attack. The vibrato grows gradually and its
        // speed depends on fingering. Do not run a perpetual oscillator.
        const curve = Float32Array.from({ length: Math.ceil(life * 55) + 1 }, (_, i) => {
          const t = i / Math.ceil(life * 55)
          const age = t * life
          const yuri = Math.min(1, age * 2.5) * Math.sin(2 * Math.PI * (4.3 + 0.051 * string) * age)
          return -72 * Math.exp(-32 * age) + 0.42 * s.audioSankyokuYuri * yuri - 28 * t ** 9
        })
        pitch.setValueCurveAtTime(curve, at, life)
      } else {
        pitch.setValueAtTime((drum ? 151 : 28) * velocity, at)
        pitch.setTargetAtTime(0, at + 0.001, drum ? 0.013 : 0.025)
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
    } else {
      add(id, 1)
      if (flute) add('Breath', 1.55 * s.audioSankyokuAir / 100)
      if (id === 'Shamisen') add('Buzz', s.audioSankyokuSawari / 100 * (string >= 1 && string <= 3 ? 1 : 0.46))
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
    pulse(s, step, when, tick) {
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
          strike(s, id, at, pulse.string, pulse.velocity, pulse.position, gap)
        }
      }
    },
    play(note, velocity) {
      if (!current || !Number.isInteger(note) || note < 0 || note >= 13 || !Number.isFinite(velocity) || velocity <= 0) return
      // Several crossed strings may arrive in a single pointer event. Give
      // each pluck a distinct attack and cap the queue at one fast sweep.
      const now = ctx.currentTime
      const at = Math.max(now + 0.004, Math.min(now + 0.052, nextPluck))
      nextPluck = at + 0.004
      strike(current, 'Koto', at, note, Math.min(1, velocity), -1, 0)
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
      pick.disconnect()
      limit.disconnect()
      output.disconnect()
    },
  }
}
