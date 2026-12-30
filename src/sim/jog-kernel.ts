export type JogMove =
  | { type: 'turn'; seconds: number; torque?: number }
  | { type: 'step'; seconds: number }
  | { type: 'release'; inertia: number }
  | { type: 'brake'; strength: number }
  | { type: 'level'; value: number }
  | { type: 'live' | 'back' | 'sleep' | 'start' | 'scene' }

export interface TapePosition {
  behind: number
  available: number
  speed: number
  returnDelay?: number
}

// Self-contained for the audio thread. The head and the writer use absolute
// sample positions. Only the storage wraps, never the distance to live.
export function jogKernel(rate: number, seconds = 120) {
  const size = Math.ceil(rate * seconds) + 2
  const left = new Float32Array(size), right = new Float32Array(size)
  let writer = 0, head = 0, speed = 1, pending = 0
  let targetDelay = 0, bookmark = -1
  // An exact seek has two normal-speed readers. The outgoing one lives
  // for one fade, regardless of how far apart the two addresses are.
  let previous = 0, remaining = 0
  let mode: 'live' | 'step' | 'turn' | 'coast' | 'brake' | 'play' = 'live'
  let blend = 0, level = 1, reference = 1, gain = 1, awake = false
  const ease = 1 - Math.exp(-1 / (.006 * rate))
  const follow = 1 - Math.exp(-1 / (.035 * rate))
  const chase = 1 - Math.exp(-1 / (.025 * rate))
  const fade = 1 / (.012 * rate)
  let drive = ease, coast = 0, brake = ease, contact = 0
  let torque = .5

  function leaveLive() {
    if (mode !== 'live') return
    // A new gesture can arrive before Live has faded out the old tape.
    // Start at the writer even then, without dropping the outgoing signal.
    if (blend && !remaining) {
      previous = head
      remaining = 1
    }
    head = writer
    speed = 1
  }

  function command(move: JogMove) {
    switch (move.type) {
      case 'level':
        if (Number.isFinite(move.value)) level = Math.max(0, Math.min(1, move.value))
        return
      case 'start':
        awake = true
        return
      case 'scene':
      case 'sleep':
        // Drop the address range in constant time. Neither the outgoing fade
        // nor a queued seek can put old samples on the new scene's tape.
        if (move.type === 'scene') writer = previous = targetDelay = contact = 0
        // Mute and suspend stop reading the tape immediately. The live
        // feed already owns the speaker fade and may be completely silent.
        awake = false
        bookmark = -1
        remaining = 0
        blend = 0
        head = writer
        speed = 1
        mode = 'live'
        break
      case 'live':
        // Save the actual frame, not a delay that drifts with the writer.
        if (mode !== 'live' && writer - head >= .05 * rate) bookmark = Math.round(head)
        mode = 'live'
        speed = 1
        break
      case 'back':
        if (!awake || mode !== 'live' || bookmark < 0 || writer - bookmark > size - 2) return
        targetDelay = writer - bookmark
        bookmark = -1
        mode = 'step'
        break
      case 'step': {
        if (!awake || !writer || !Number.isFinite(move.seconds)) return
        // A key press changes the delay relative to live. Accumulate repeats
        // against the destination, even while the previous step is in flight.
        const from = mode === 'step' ? targetDelay : mode === 'live' ? 0 : writer - head
        targetDelay = Math.max(0, Math.min(writer, size - 2, from - move.seconds * rate))
        mode = 'step'
        break
      }
      case 'turn': {
        if (!awake || !writer || !Number.isFinite(move.seconds)) return
        // Forward travel is spent at the live edge. A later reverse
        // gesture can leave it immediately, even during the crossfade.
        if (mode === 'live' && move.seconds >= 0) return
        leaveLive()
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
        leaveLive()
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

  function record(at: number, x: number, y: number, volume: number) {
    // Remember the level after the fader so the current volume still
    // works when listening to history. Keep following it during sleep.
    volume += (level - volume) * follow
    if (!awake) return volume
    const scale = 1 / Math.max(.025, volume)
    left[at] = x * scale
    right[at] = y * scale
    return volume
  }

  function process(a: Float32Array | undefined, b: Float32Array | undefined, l: Float32Array, r: Float32Array) {
    for (let i = 0; i < l.length; i++) {
      if (mode === 'live' && !blend) {
        // Commands arrive between blocks. Once the fade ends, the rest
        // of this block can run straight through, even across a wrap.
        let at = writer % size, volume = reference
        const count = l.length - i
        for (; i < l.length; i++) {
          const x = a?.[i] ?? 0, y = b?.[i] ?? x
          volume = record(at, x, y, volume)
          if (++at === size) at = 0
          l[i] = x
          r[i] = y
        }
        reference = volume
        if (awake) writer += count
        remaining = 0
        head = writer
        speed = 1
        gain = level
        return
      }
      const x = a?.[i] ?? 0, y = b?.[i] ?? x
      reference = record(writer % size, x, y, reference)
      // Pointer capture does not report a stationary hand. After two or
      // three quiet display frames the brake takes over from the last drag.
      if (mode === 'turn' && --contact <= 0) {
        mode = 'brake'
        pending = 0
      }
      if (mode === 'step') {
        // Coalesce key repeats during a fade. Scanning every intermediate
        // frame at up to 48x turned even low notes into a high chirp.
        if (!remaining) {
          if (targetDelay) {
            previous = head
            remaining = blend ? 1 : 0
            head = writer - targetDelay
            mode = 'play'
          } else mode = 'live'
        }
        speed = 1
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
      // A smooth, speed-scaled window reduces folding during a shuttle.
      // At 1x the radius is one and the original interpolator is exact.
      // Above that, neighbouring taps enter at zero weight. A shared
      // stereo window stays inside the written portion of the ring.
      const travel = Math.abs(speed)
      const excess = Math.max(0, travel - 1)
      const radius = 1 + 2 * excess
      const center = Math.max(oldest, Math.min(head, writer - (radius - 1)))
      const base = Math.floor(center), t = center - base
      const j = base % size, k = (j + 1) % size
      let u = interpolate(left, j, k, t)
      let v = interpolate(right, j, k, t)
      if (excess) {
        let low = j, high = j, sum = 1
        const inverse = 1 / (radius * radius)
        for (let d = 1; d < radius; d++) {
          const edge = 1 - d * d * inverse
          const weight = edge * edge * edge
          if (base - d >= oldest) {
            const next = low
            low = low ? low - 1 : size - 1
            u += weight * interpolate(left, low, next, t)
            v += weight * interpolate(right, low, next, t)
            sum += weight
          }
          if (base + d <= writer) {
            high = high + 1 === size ? 0 : high + 1
            const next = base + d === writer ? high : (high + 1) % size
            u += weight * interpolate(left, high, next, t)
            v += weight * interpolate(right, high, next, t)
            sum += weight
          }
        }
        // A genuine pitch-up survives anti-alias filtering. Ease the cue
        // down at wind speeds, leaving hand motion and playback untouched.
        const scale = 1 / (sum * (1 + .055 * excess * excess))
        u *= scale
        v *= scale
      }
      if (remaining) {
        const old = Math.max(oldest, Math.min(previous, writer))
        const frame = Math.floor(old), first = frame % size, last = (first + 1) % size
        const weight = remaining * remaining * (3 - 2 * remaining)
        u += weight * (interpolate(left, first, last, old - frame) - u)
        v += weight * (interpolate(right, first, last, old - frame) - v)
        previous++
        remaining = Math.max(0, remaining - fade)
      }
      // A stationary head should never sustain a DC sample.
      const amplitude = level * Math.min(1, travel * 16)
      gain += (amplitude - gain) * ease
      blend = Math.min(1, Math.max(0, blend + (mode === 'live' ? -fade : fade)))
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
    const canReturn = mode === 'live' && bookmark >= 0 && writer - bookmark <= size - 2
    return canReturn ? { behind, available, speed, returnDelay: (writer - bookmark) / rate } : { behind, available, speed }
  }
  return { process, position, command }
}
