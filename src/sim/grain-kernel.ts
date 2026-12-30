// A note carries only timing and settings. Both recorded and live voices
// use the same jitter, pan, transposition, resonance and window.
export type LiveGrain = {
  frame: number
  length: number
  speed: number
  position: number
  pan: number
  level: number
  rise: number
  hold: number
  hz: number
  q: number
  key: number
  figure?: boolean
}
export type GrainMeter = {
  state: 'loading' | 'rolling' | 'arming' | 'held' | 'unavailable'
  seconds: number
  peaks: Float32Array
}

/** This closure runs unchanged in the worklet and the numeric tests.
 * Keep the newest four seconds plus a full grain behind the oldest
 * readable sample. A reverse voice can finish while recording continues.
 * No separate frozen or reversed copy. All positions are sample frames. */
export function grainKernel(rate: number) {
  const capacity = Math.ceil(4.6 * rate) + 2048
  const left = new Float32Array(capacity)
  const right = new Float32Array(capacity)
  const slope = Float32Array.from({ length: 2049 }, (_, i) => Math.sin((i * Math.PI) / 4096) ** 2)
  const pending: LiveGrain[] = []
  // A 600 ms window can contain 36 free grains at minimum jitter
  // spacing and 24 notes at the fastest three-grain roll. Leave four
  // more slots for block boundaries and a pad handoff.
  const voices = Array.from({ length: 64 }, () => ({
    length: 0, key: 0, fade: 0, age: 0, delay: 0, pos: 0, speed: 0, attack: 0, release: 0,
    l: 0, r: 0, lr: 0, rl: 0, b: 0, a1: 0, a2: 0, l1: 0, l2: 0, r1: 0, r2: 0,
  }))
  let written = 0, history = Math.round(4 * rate)
  let freezeAt = Infinity
  let paused = false

  function schedule(note: LiveGrain) {
    // Bursts and free grains arrive from different loops in the same
    // scheduler. Store the soonest at the back. Leave room for longer
    // pre-scheduled OfflineAudioContext renders.
    let i = pending.length
    if (i >= 2048) return
    while (i && pending[i - 1]!.frame < note.frame) {
      pending[i] = pending[i - 1]!
      i--
    }
    pending[i] = note
  }

  function strike(note: LiveGrain, delay: number, head: number, history: number) {
    const available = Math.min(head, history)
    const speed = Math.abs(note.speed)
    // An N-frame grain makes N−1 moves. At 48 kHz the 5 ms minimum means 240
    // samples. At speed ±4 it needs 1 + 239 × 4 = 957 captured frames. With 956
    // the grain stays silent.
    const length = Math.min(note.length, 1 + Math.floor((available - 1) / speed))
    // Wait for a usable slice on startup. Never read a future sample,
    // even at the latest playhead position or four times normal speed.
    if (length < 0.005 * rate) return
    let index = 0
    while (index < voices.length && voices[index]!.length) index++
    const v = voices[index]
    if (!v) return
    // The division above can round to an integer whose product is just
    // past the last sample. Keep the first read inside the captured range.
    const span = Math.min(available - 1, speed * (length - 1))
    // Position selects the unused space around the grain. Reading backward starts
    // at the far end of the same span, so reversing twice keeps the selection even
    // at fractional speed.
    const start = head - available + (available - 1 - span) * note.position
    v.pos = (start + (note.speed < 0 ? span : 0)) % capacity
    v.speed = note.speed
    v.length = length
    v.key = note.key
    v.fade = 2048
    v.age = 0
    v.delay = delay
    // Hold reserves the flat portion of the grain. Rise divides the remaining intervals
    // between attack and release. Both slopes advance through the same 0–2048
    // sine-squared lookup, one from each end.
    const sloped = (length - 1) * (1 - note.hold)
    v.attack = 2048 / (sloped * note.rise)
    v.release = 2048 / (sloped * (1 - note.rise))
    const angle = note.pan * Math.PI / 2
    v.l = note.level * (angle > 0 ? Math.cos(angle) : 1)
    v.r = note.level * (angle < 0 ? Math.cos(angle) : 1)
    v.lr = note.level * (angle > 0 ? Math.sin(angle) : 0)
    v.rl = note.level * (angle < 0 ? -Math.sin(angle) : 0)
    v.b = 0
    if (note.hz) {
      // Constant-peak bandpass matching the recording's resonator.
      const w = 2 * Math.PI * note.hz / rate
      const alpha = Math.sin(w) / (2 * note.q)
      v.b = alpha / (1 + alpha)
      v.a1 = 2 * Math.cos(w) / (1 + alpha)
      v.a2 = (alpha - 1) / (1 + alpha)
      v.l1 = v.l2 = v.r1 = v.r2 = 0
    }
  }

  function pause() {
    // The recording keeps its scheduled starts through a quick pause.
    // Keep future live notes too, and drop only those that elapsed.
    paused = true
    for (let i = 0; i < voices.length; i++) voices[i]!.length = 0
  }

  function process(
    frame: number,
    captureL: Float32Array | undefined, captureR: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
    freeze: boolean, historyMs: number, held = 0, capturing = true,
  ) {
    const block = outL.length
    history = Math.round(historyMs * rate / 1000)
    if (!freeze) freezeAt = Infinity
    // A saved freeze contains no PCM. Prime once before holding. An
    // in-session edit with water already available holds immediately.
    // The 20 ms test is strict. At 48 kHz with a 100 ms history, freezing after
    // 959 frames let the buffer fill to 4800. After 960 it kept just those 960.
    else if (freezeAt === Infinity) freezeAt = written < 0.02 * rate ? history : written
    else if (written < freezeAt) freezeAt = Math.max(written, history)
    const begin = written
    // A fresh freeze normally fills the ring. A transport fade must not
    // record even that first slice of paused input.
    const count = capturing ? Math.min(block, freezeAt - begin) : 0
    let write = begin % capacity
    for (let i = 0; i < count; i++) {
      // A frozen capture can send one bad sample through every later
      // resonator. Replace it once, in the affected channel only.
      const l = captureL?.[i] ?? 0, r = captureR?.[i] ?? l
      left[write] = Number.isFinite(l) ? l : 0
      right[write] = Number.isFinite(r) ? r : 0
      if (++write === capacity) write = 0
    }
    written += count

    const earliest = paused ? frame : frame - 0.05 * rate
    paused = false
    while (pending.length && pending[pending.length - 1]!.frame < frame + block) {
      const note = pending.pop()!
      // Only a programmed attack yields to a pad. Cloud notes and the
      // tails of figure notes that already started remain independent.
      if (note.frame < earliest || (note.figure && held) || (note.key && note.key !== held)) continue
      const delay = Math.max(0, note.frame - frame)
      strike(note, delay, begin + Math.min(count, delay), history)
    }
    // One inner loop per active voice, with no sorting, allocations or
    // trigonometry at audio rate. Web Audio supplies zeroed output blocks.
    for (let j = 0; j < voices.length; j++) {
      const v = voices[j]!
      if (!v.length) continue
      // A released performance pad must also cancel look-ahead notes,
      // leaving the independent cloud and its tails untouched.
      const cut = v.key && v.key !== held ? 2048 / (rate * 0.008) : 0
      const end = Math.min(block, v.delay + v.length - v.age, cut ? v.delay + Math.ceil(v.fade / cut) : block)
      let pos = v.pos
      for (let i = v.delay; i < end; i++) {
        // Both table indices fit in signed 32 bits. The ring position
        // stays nonnegative, so truncation picks the earlier sample.
        const x = pos | 0
        const y = x === capacity - 1 ? 0 : x + 1
        const t = pos - x
        const xl = left[x]!, xr = right[x]!
        let l = xl + (left[y]! - xl) * t
        let r = xr + (right[y]! - xr) * t
        if (v.b) {
          const a = v.b * l, b = v.b * r
          l = a + v.l1
          r = b + v.r1
          v.l1 = v.l2 + v.a1 * l
          v.r1 = v.r2 + v.a1 * r
          v.l2 = v.a2 * l - a
          v.r2 = v.a2 * r - b
        }
        // With rise .5 and no hold, 2049 samples span 2048 intervals. Shift
        // another identical window by 1024 frames and the gains sum to 1
        // throughout the overlap because sin²θ + cos²θ = 1.
        const amp = slope[Math.round(Math.min(v.age * v.attack, (v.length - 1 - v.age) * v.release, v.fade)) | 0]!
        v.fade -= cut
        outL[i] = outL[i]! + amp * (v.l * l + v.rl * r)
        outR[i] = outR[i]! + amp * (v.r * r + v.lr * l)
        v.age++
        pos += v.speed
        if (pos < 0) pos += capacity
        // A reversed grain can end a rounding error below zero, where the wrap
        // rounds up to the length itself. One read there is not a number, and
        // every filter after it stays silent until the scene changes.
        if (pos >= capacity) pos -= capacity
      }
      v.delay = 0
      v.pos = pos
      if (v.age === v.length || v.fade <= 0) v.length = 0
    }
  }

  // The editor asks for a small stereo peak preview. No running meter,
  // sample blocks or port traffic when the editor is closed.
  const peaks = new Float32Array(80)
  function meter(): GrainMeter {
    const n = Math.min(written, history)
    for (let i = 0; i < peaks.length; i++) {
      let peak = 0
      for (let j = 0; j < 16; j++) {
        const offset = Math.floor(written - n + n * (i + j / 16) / peaks.length) % capacity
        peak = Math.max(peak, Math.abs(left[offset]!), Math.abs(right[offset]!))
      }
      peaks[i] = peak
    }
    const state = freezeAt === Infinity ? 'rolling' : written < freezeAt ? 'arming' : 'held'
    return { state, seconds: n / rate, peaks }
  }
  return { schedule, process, pause, meter }
}
