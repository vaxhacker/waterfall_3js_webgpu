export type JogMove =
  | { type: 'turn'; seconds: number; torque?: number }
  | { type: 'step'; seconds: number }
  | { type: 'release'; inertia: number }
  | { type: 'brake'; strength: number }
  | { type: 'level'; value: number }
  | { type: 'live' | 'sleep' | 'start' }

export interface TapePosition {
  behind: number
  available: number
  speed: number
}

// Self-contained for the audio thread. The head and the writer use absolute
// sample positions. Only the storage wraps, never the distance to live.
export function jogKernel(rate: number, seconds = 120) {
  const size = Math.ceil(rate * seconds) + 2
  const left = new Float32Array(size), right = new Float32Array(size)
  let writer = 0, head = 0, speed = 1, pending = 0
  let targetDelay = 0
  let mode: 'live' | 'step' | 'turn' | 'coast' | 'brake' | 'play' = 'live'
  let blend = 0, level = 1, reference = 1, gain = 1, awake = false
  const ease = 1 - Math.exp(-1 / (.006 * rate))
  const follow = 1 - Math.exp(-1 / (.035 * rate))
  const chase = 1 - Math.exp(-1 / (.025 * rate))
  const fade = 1 / (.012 * rate)
  let drive = ease, coast = 0, brake = ease, contact = 0
  let torque = .5

  function command(move: JogMove) {
    switch (move.type) {
      case 'level':
        if (Number.isFinite(move.value)) level = Math.max(0, Math.min(1, move.value))
        return
      case 'start':
        awake = true
        return
      case 'sleep':
        // Mute and suspend stop reading the tape immediately. The live
        // feed already owns the speaker fade and may be completely silent.
        awake = false
        blend = 0
        head = writer
        speed = 1
        mode = 'live'
        break
      case 'live':
        mode = 'live'
        break
      case 'step': {
        if (!awake || !writer || !Number.isFinite(move.seconds)) return
        // A key press changes the delay relative to live. Accumulate repeats
        // against the destination, even while the previous step is in flight.
        const from = mode === 'step' ? targetDelay : mode === 'live' ? 0 : writer - head
        targetDelay = Math.max(0, Math.min(writer, size - 2, from - move.seconds * rate))
        if (mode === 'live') head = writer
        mode = 'step'
        break
      }
      case 'turn': {
        if (!awake || !writer || !Number.isFinite(move.seconds)) return
        // Forward travel is spent at the live edge. A later reverse
        // gesture can leave it immediately, even during the crossfade.
        if (mode === 'live' && move.seconds >= 0) return
        if (mode === 'live' && !blend) head = writer
        if (mode !== 'turn') pending = 0
        // Torque changes the motor's rise time, never the distance requested.
        // The middle setting preserves the original 6 ms response.
        const setting = move.torque ?? .5
        if (setting !== torque && Number.isFinite(setting)) {
          torque = Math.max(0, Math.min(1, setting))
          drive = 1 - Math.exp(-1 / (.006 * 16 ** (.5 - torque) * rate))
        }
        // Distribute each pointer delta over audio frames, keeping slow
        // moves continuous even at a modest pointer event rate.
        contact = Math.ceil(.05 * rate)
        pending = Math.max(-size, Math.min(size, pending + move.seconds * rate))
        mode = 'turn'
        return
      }
      case 'release':
        if (!Number.isFinite(move.inertia) || move.inertia < 0 || move.inertia > 1) return
        if (mode === 'live' || mode === 'play' || mode === 'step') return
        // A flick carries the speed at lift-off. Keep a final unrendered
        // delta for very short gestures.
        if (mode === 'turn' && move.inertia > 0 && speed * pending > 0 && Math.abs(speed - 1) > .1) pending = 0
        coast = 1 - Math.exp(-1 / (rate * (.008 + .38 * move.inertia ** 2)))
        mode = 'coast'
        return
      case 'brake':
        if (!Number.isFinite(move.strength) || move.strength < 0 || move.strength > 1) return
        if (!awake || !writer) return
        if (mode === 'live' && !blend) head = writer
        mode = 'brake'
        brake = 1 - Math.exp(-1 / (rate * (.018 + .5 * (1 - move.strength) ** 2)))
        break
    }
    pending = 0
  }

  function interpolate(channel: Float32Array, j: number, k: number, fraction: number) {
    const a = channel[j] ?? 0
    return a + ((channel[k] ?? a) - a) * fraction
  }

  function process(a: Float32Array | undefined, b: Float32Array | undefined, l: Float32Array, r: Float32Array) {
    for (let i = 0; i < l.length; i++) {
      const x = a?.[i] ?? 0, y = b?.[i] ?? x
      // The signal has already passed the fader. Remember its reference
      // level so the current volume still works when listening to history.
      reference += (level - reference) * follow
      if (awake) {
        const at = writer % size
        const scale = 1 / Math.max(.025, reference)
        left[at] = x * scale
        right[at] = y * scale
      }
      if (mode === 'live' && !blend) {
        l[i] = x
        r[i] = y
        if (awake) writer++
        head = writer
        speed = 1
        gain = level
        continue
      }
      // Pointer capture does not report a stationary hand. After two or
      // three quiet display frames the brake takes over from the last drag.
      if (mode === 'turn' && --contact <= 0) {
        mode = 'brake'
        pending = 0
      }
      if (mode === 'step') {
        const remaining = writer - head - targetDelay
        if (Math.abs(remaining) < .5) {
          head = writer - targetDelay
          speed = 1
          mode = targetDelay ? 'play' : 'live'
        } else speed = 1 + Math.max(-48, Math.min(47, remaining * chase))
      } else if (mode === 'turn' || mode === 'coast') {
        const step = Math.max(-48, Math.min(48, pending * chase))
        pending -= step
        if (mode === 'turn' || Math.abs(step) > .08) speed += (step - speed) * (mode === 'turn' ? drive : ease)
        else {
          speed += (1 - speed) * coast
          if (Math.abs(speed - 1) < .001) {
            speed = 1
            mode = 'play'
          }
        }
      } else if (mode === 'brake') speed *= 1 - brake

      const oldest = Math.max(0, writer - size + 2)
      if (head < oldest) {
        head = oldest
        pending = Math.max(0, pending)
        speed = mode === 'turn' || mode === 'brake' ? 0 : 1
      } else if (head > writer) {
        head = writer
        pending = 0
        speed = 1
        mode = 'live'
      }
      const base = Math.floor(head), t = head - base
      const j = base % size, k = (j + 1) % size
      // Linear interpolation runs in either direction. At rest the head
      // must fade to silence rather than emitting one sample as DC.
      const amplitude = level * Math.min(1, Math.abs(speed) * 16)
      gain += (amplitude - gain) * ease
      blend = Math.min(1, Math.max(0, blend + (mode === 'live' ? -fade : fade)))
      let u = interpolate(left, j, k, t)
      let v = interpolate(right, j, k, t)
      // A fast shuttle skips samples. Average across the head's travel so
      // the skipped treble does not fold back as a loud low whistle. Keep
      // fractional speeds continuous and never read before the oldest frame.
      if (Math.abs(speed) > 1) {
        const span = Math.min(Math.abs(speed), 1 + base - oldest)
        let next = j
        for (let rest = span - 1; rest > 0; rest--) {
          const last = next
          next = next ? next - 1 : size - 1
          const weight = Math.min(1, rest)
          u += interpolate(left, next, last, t) * weight
          v += interpolate(right, next, last, t) * weight
        }
        u /= span
        v /= span
      }
      u *= gain
      v *= gain
      l[i] = x + blend * (Math.max(-.9, Math.min(.9, u)) - x)
      r[i] = y + blend * (Math.max(-.9, Math.min(.9, v)) - y)
      head += speed
      if (awake) writer++
    }
  }
  function position(): TapePosition {
    const available = Math.min(writer, size - 2) / rate
    const behind = mode === 'live' ? 0 : Math.max(0, Math.min(available, (writer - head) / rate))
    return { behind, available, speed }
  }
  return { process, position, command }
}
