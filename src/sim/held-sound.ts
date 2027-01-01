/** Sound that a device keeps playing for as long as its Hold, Freeze or Lock is on.
 *
 * It lives in the audio processor, and that one goes with its output: every Play opens a
 * new output, and so does another sample rate or buffer size. So the processor hands over
 * a copy as soon as it holds something. The copy stays here, under the song it belongs to,
 * for the next processor of the same device and for an export. */
export interface HeldSound {
  /** Samples per second of the parts. */
  readonly rate: number
  /** The channels of a recording, or the delay lines of a reverb. Nobody writes to them. */
  readonly parts: readonly Float32Array[]
}

/** A page keeps these with its local copies. Structured cloning preserves the samples
 * and device-specific fields. The portable song file contains none of them. */
export type HeldSounds = ReadonlyMap<string, HeldSound>
const shelves = new WeakMap<object, HeldSounds>()
const listeners = new WeakMap<object, () => void>()
const lifetimes = new WeakMap<object, Map<string, number>>()

// A freeze may take several blocks to reach the host. The old output and its
// replacement share a request until one delivers. A thaw, Undo or retirement
// removes the request itself. No later recording can complete an older one.
type Listener = (sound?: HeldSound) => void
type Capture = {
  outputs: Set<Listener>
  copies: Set<Listener>
  retiring: Set<Promise<void>>
}
const captures = new WeakMap<object, Map<string, Capture>>()

function settle(song: object, name: string, sound?: HeldSound, restored = sound) {
  const map = captures.get(song)
  const entry = map?.get(name)
  if (!map || !entry) return
  map.delete(name)
  for (const receive of entry.copies) receive(sound)
  for (const receive of entry.outputs) receive(restored)
  entry.outputs.clear()
  entry.copies.clear()
}

/** A strip number can be reused. Ignore messages still on their way from the
 * processor of the previous strip, even when there is no recording yet. */
export function retireHeldSounds(song: object, names: readonly string[]) {
  const versions = lifetimes.get(song) ?? new Map<string, number>()
  lifetimes.set(song, versions)
  const shelf = new Map(heldSounds(song))
  for (const name of names) {
    versions.set(name, (versions.get(name) ?? 0) + 1)
    settle(song, name)
    shelf.delete(name)
  }
  if (shelf.size !== (heldSounds(song)?.size ?? 0)) publish(song, shelf)
}

/** History brings these devices back, also to a recording that is still on its way. Only for
 * names that no other device can have had in between, so not for those of a strip. */
export function returnHeldSounds(song: object, names: readonly string[]) {
  const versions = lifetimes.get(song)
  for (const name of names) versions?.delete(name)
}

/** A recording can arrive after the edit that asked for it was saved. */
export function watchHeldSounds(song: object, changed: () => void) {
  listeners.set(song, changed)
}

// A device with its own recording store can finish between song edits too.
export function recordingChanged(song: object) {
  listeners.get(song)?.()
}

/** A snapshot shares immutable recordings. Only a new recording replaces the map. */
export const heldSounds = (song: object) => shelves.get(song)

export function restoreHeldSounds(song: object, sounds?: HeldSounds) {
  // Only an explicit restore replaces the entire shelf. Ordinary updates
  // must leave simultaneous recordings on other devices alone.
  for (const name of captures.get(song)?.keys() ?? []) settle(song, name, undefined, sounds?.get(name))
  publish(song, sounds)
}

function publish(song: object, sounds?: HeldSounds) {
  if (sounds?.size) shelves.set(song, sounds)
  else shelves.delete(song)
  recordingChanged(song)
}
type Owner = { song: () => object, passing?: ((strip: string) => boolean) | undefined }
const owners = new WeakMap<BaseAudioContext, Owner>()

/** Say which song plays in this context. `passing` names the strips whose effects add no
 * sound of their own to this file of an export, as it is in another file of the set. */
export function ownSounds(ctx: BaseAudioContext, song: () => object, passing?: Owner['passing']) {
  owners.set(ctx, { song, passing })
}

/** Whether a song plays in this context. The simulator plays scenes, and up to two at once. */
export const hasSong = (ctx: BaseAudioContext) => owners.has(ctx)

/** Whether the song keeps a sound for this device. */
export const holdsSound = (song: object, device: string) => !!shelves.get(song)?.has(device)

/** An export plays a copy of the song, and begins with the same held sounds. */
export function copyHeldSounds(from: object, to: object) {
  restoreHeldSounds(to, heldSounds(from))
}

/** Call in the same turn as copyHeldSounds, before the first render pass.
 * Wait only for recordings requested at the snapshot boundary. Do not read
 * the live shelf again, even when a different device has since been edited. */
export function finishHeldCopy(from: object, to: object, signal?: AbortSignal) {
  const pending = captures.get(from)
  if (!pending?.size) return
  return new Promise<void>((resolve, reject) => {
    const shelf = new Map(heldSounds(to))
    const subscriptions = new Map<Capture, Listener>()
    const timer = setTimeout(() => fail(Error('Still recording Freeze. Try exporting again.')), 2000)
    function clear() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      for (const [entry, receive] of subscriptions) entry.copies.delete(receive)
      subscriptions.clear()
    }
    function fail(reason: unknown) {
      clear()
      reject(reason)
    }
    function abort() {
      fail(signal!.reason)
    }
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort)
    for (const [name, entry] of pending) {
      const receive: Listener = sound => {
        if (!sound) return fail(Error('Freeze changed before recording finished. Try exporting again.'))
        subscriptions.delete(entry)
        shelf.set(name, sound)
        if (subscriptions.size) return
        clear()
        publish(to, shelf)
        resolve()
      }
      subscriptions.set(entry, receive)
      entry.copies.add(receive)
    }
  })
}

/** The place of one device on the shelf of the song that plays now. `device` is its own
 * name in the song, and `strip` is where it plays. Without a song, as in a test of one
 * strip, the context stands for it. */
export function soundShelf<T extends HeldSound = HeldSound>(ctx: BaseAudioContext, device: string, strip?: string) {
  const owner = owners.get(ctx)
  const song = owner?.song() ?? ctx
  const silent = strip !== undefined && !!owner?.passing?.(strip)
  // Every file of an export begins with the same sound, so none may change it.
  const offline = 'startRendering' in ctx
  const version = () => lifetimes.get(song)?.get(device)
  const opened = version()
  // The recording that this output made or read last.
  let known: HeldSound | undefined
  function keep(sound: Omit<T, 'rate'>) {
    if (offline || version() !== opened) return
    const shelf = new Map(heldSounds(song))
    const stored = { ...sound, rate: ctx.sampleRate } as unknown as T
    known = stored
    shelf.set(device, stored)
    settle(song, device, stored)
    publish(song, shelf)
    return stored
  }
  return {
    keep,
    /** A retiring output need only delay opening this one device. */
    pending() {
      const closing = captures.get(song)?.get(device)?.retiring
      if (closing?.size) return Promise.all(closing)
    },
    /** Join the same freeze across overlapping outputs. Once the first
     * recording arrives only a new request can write another. */
    capture(restore: (sound: T) => void) {
      if (offline || version() !== opened || holdsSound(song, device)) return
      const map = captures.get(song) ?? new Map<string, Capture>()
      const request: Capture = map.get(device) ?? { outputs: new Set(), copies: new Set(), retiring: new Set() }
      captures.set(song, map.set(device, request))
      let closing: Promise<void> | undefined
      let release: (() => void) | undefined
      const receive: Listener = sound => {
        if (closing) request.retiring.delete(closing)
        release?.()
        if (sound) restore(sound as T)
      }
      request.outputs.add(receive)
      const current = () => map.get(device) === request && request.outputs.has(receive)
      return {
        current,
        retire() {
          if (!current() || closing) return
          closing = new Promise<void>(done => { release = done })
          request.retiring.add(closing)
        },
        finish(sound?: Omit<T, 'rate'>) {
          if (!current()) return
          request.outputs.delete(receive)
          receive()
          if (sound) return keep(sound)
          if (!request.outputs.size) settle(song, device)
        },
      }
    },
    /** The hold was released. */
    drop() {
      if (offline || version() !== opened) return
      settle(song, device)
      known = undefined
      if (!holdsSound(song, device)) return
      const shelf = new Map(heldSounds(song))
      shelf.delete(device)
      publish(song, shelf)
    },
    /** Whether Undo or another version of the song has put a recording here that this output
     * has not read yet. A device that holds goes on with it. If it recorded what it hears
     * now, that would take the place of the old one for good. */
    restored() {
      const sound = shelves.get(song)?.get(device)
      return !offline && version() === opened && !!sound && sound !== known
    },
    /** What the device goes on with if its hold is still on. In a file without its own sound
     * this is silence of the same length. Then it does not take in what passes instead. */
    read(): T | undefined {
      if (version() !== opened) return
      const sound = shelves.get(song)?.get(device) as T | undefined
      known = sound
      return sound && silent ? { ...sound, parts: sound.parts.map(part => new Float32Array(part.length)) } : sound
    },
  }
}

/** A stretch of a ring in the order it was written. It starts at `from` and goes round at
 * the end. Self-contained, as the audio processors carry its source. */
export function unroll(ring: Float32Array, from: number, length: number) {
  const first = Math.min(length, ring.length - from)
  const result = new Float32Array(length)
  result.set(ring.subarray(from, from + first))
  result.set(ring.subarray(0, length - first), first)
  return result
}

/** The same sound at another sample rate, through a windowed sinc with 16 crossings on
 * each side. Both rates are whole numbers, so the output falls on a few places between
 * two input samples again and again. 44.1 and 48 kHz need 147 or 160 sets of weights. */
export function resample(data: Float32Array, from: number, to: number) {
  let divisor = from
  for (let rest = to; rest;) [divisor, rest] = [rest, divisor % rest]
  const step = from / divisor, places = to / divisor
  // Input samples to one crossing. A lower rate needs a lower corner, and 4% of room for
  // the slope of the filter keep what would fold back out of the sound.
  const spread = Math.max(1, from / to) / .96
  const half = Math.ceil(16 * spread), taps = 2 * half
  const weights = new Float32Array(places * taps)
  for (let place = 0; place < places; place++) {
    const row = weights.subarray(place * taps, (place + 1) * taps)
    let sum = 0
    for (let i = 0; i < taps; i++) {
      const x = Math.PI * (i + 1 - half - place / places) / spread
      if (Math.abs(x) >= 16 * Math.PI) continue
      // Blackman. What is loud near the top stays 55 dB above its errors, and all else 80.
      const w = .42 + .5 * Math.cos(x / 16) + .08 * Math.cos(x / 8)
      row[i] = x ? Math.sin(x) / x * w : 1
      sum += row[i]!
    }
    for (let i = 0; i < taps; i++) row[i] = row[i]! / sum
  }
  // Beyond both ends the first and last sample go on.
  const input = new Float32Array(data.length + 2 * taps).fill(data[0]!, 0, taps).fill(data.at(-1)!, taps + data.length)
  input.set(data, taps)
  const result = new Float32Array(Math.max(1, Math.round(data.length * to / from)))
  for (let i = 0, place = 0, at = taps + 1 - half; i < result.length; i++) {
    let sum = 0
    for (let k = 0, row = place * taps; k < taps; k++) sum += weights[row + k]! * input[at + k]!
    result[i] = sum
    place += step
    const whole = Math.floor(place / places)
    place -= whole * places
    at += whole
  }
  return result
}

/** All parts at another sample rate. At their own rate they stay as they are. */
export const atRate = ({ rate, parts }: HeldSound, to: number): readonly Float32Array[] =>
  rate === to ? parts : parts.map(part => resample(part, rate, to))
