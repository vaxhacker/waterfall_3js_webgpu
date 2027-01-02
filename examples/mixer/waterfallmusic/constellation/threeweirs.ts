import { audioModule } from '@waterfallsim/sdk/audio/module'
import { atRate, recordingChanged } from '@waterfallsim/studio/scene/held-sound'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { processorStopped, type StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'

export const reels = [1, 2, 3] as const
export const controls = [
  { key: 'length', label: 'Length', min: 1, max: 74, unit: ' steps', values: [4, 8, 12] },
  { key: 'offset', label: 'Offset', min: -74, max: 74, unit: ' steps', values: [1, 0, -2] },
  { key: 'delay', label: 'Delay', min: 0, max: 1000, unit: ' ms', values: [12, 60, 108] },
  { key: 'speed', label: 'Speed', min: 1, max: 1000, unit: '%', values: [100, 75, 150] },
  { key: 'start', label: 'Start', min: 0, max: 2000, unit: ' ms', values: [0, 28, 70] },
  { key: 'pan', label: 'Pan', min: 0, max: 127, unit: '', values: [22, 64, 108] },
  { key: 'level', label: 'Volume', min: 0, max: 127, unit: '', values: [105, 90, 82] },
] as const
export const globalControls = [
  { key: 'limit', label: 'Tape cap', min: 1, max: 20000, unit: ' ms', value: 4000 },
  { key: 'dry', label: 'Take', min: 0, max: 100, unit: '%', value: 0 },
  { key: 'wet', label: 'Treated', min: 0, max: 100, unit: '%', value: 90 },
] as const
// The grid of Free tape, counted from punch-in and independent of the bar of
// the song. Song counts its sixteenths, Free counts steps of Advance.
export const freeRate: Dial = {
  key: 'freeRate',
  label: 'Tape rate',
  min: 0,
  max: 1,
  step: 1,
  value: 1,
  choices: ['Song', 'Free'],
  hidden: true,
}
export const advanceMs = {
  key: 'advanceMs',
  label: 'Advance',
  min: 30,
  max: 3000,
  step: 1,
  unit: ' ms',
  value: 125,
  hidden: true,
} satisfies Dial
const dials: Dial[] = [
  freeRate,
  advanceMs,
  {
    key: 'output',
    label: 'Output',
    min: 0,
    max: 1,
    step: 0.01,
    unit: '×',
    value: 0.4,
  },
  {
    key: 'clock',
    label: 'Launch grid',
    min: 0,
    max: 2,
    step: 1,
    value: 0,
    choices: ['Host · 1/16', 'Double · 1/32', 'Free tape'],
  },
  { key: 'edit', label: 'Selected reel', min: 1, max: 3, step: 1, value: 2, hidden: true },
  { key: 'slot', label: 'Tape set', min: 0, max: 99, step: 1, value: 0, hidden: true },
  ...globalControls.map(d => ({ ...d, step: 1, hidden: true })),
  ...reels.flatMap(i => [
    { key: 'record' + i, label: 'Record ' + i, min: 0, max: 2, step: 1, value: 1, hidden: true },
    { key: 'reverse' + i, label: 'Reverse ' + i, min: 0, max: 1, step: 1, value: +(i === 2), hidden: true },
    ...controls.map(({ key, label, values, ...range }) => ({
      ...range,
      key: key + i,
      label: label + ' ' + i,
      step: 1,
      value: values[i - 1]!,
      hidden: true,
    })),
  ]),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const unarmed: Patch = Object.fromEntries(reels.map(i => ['record' + i, 0]))

export interface Take {
  left: Float32Array
  right: Float32Array
  rate: number
}

/** `recording` is missing for an armed reel that waits for the song. */
type Reading = { recording?: boolean; seconds: number; head: number }
type Command =
  | { type: 'pulse'; frame: Frame }
  | { type: 'cancel'; from: number }
  | { type: 'patch'; patch: Patch; seconds: number }
  | { type: 'restore'; takes: (Take | null)[] }
  /** Sound of the song can come in from this time on, in seconds of the audio clock. */
  | { type: 'hear'; from: number }

/** Self-contained for the worklet. Each reel has a playing take and a
 * separate punch buffer. A boundary exchanges them in constant time.
 * The free grid starts at punch-in. With the tape rate on Song, held
 * takes keep running without a grid. */
export function threeWeirs(rate: number, makeQueue: typeof pulseQueue = pulseQueue) {
  const mod = (n: number, size: number) => {
    const wrapped = n - Math.floor(n / size) * size
    // A tiny negative remainder can round up to the first invalid index.
    return wrapped === size ? 0 : wrapped
  }
  const samples = (ms: number) => Math.round((ms * rate) / 1000)
  const smooth = 1 - Math.exp(-1 / (0.003 * rate))
  const splice = 1 - Math.exp(-1 / (0.0009 * rate))
  const pulses = makeQueue<Frame>()
  let stepFrames = 1,
    mode = 0,
    limit = 1,
    dry = 0,
    wet = 0,
    next = 0,
    step = 0
  let extra = Infinity,
    extraStep = 0,
    played = -1,
    started = false,
    host = false
  let output = 0.4,
    trim = 0.4
  let wetTarget = 0,
    dryTarget = 0
  // The frame from which sound can come in, and whether that is so now. A muted strip has
  // none, and neither has a stopped song. A host that tells nothing always lets it in.
  let from = -Infinity,
    open = true

  function reel(index: number) {
    const tape = (size = 0) => ({ left: new Float32Array(size), right: new Float32Array(size) })
    let current = tape(),
      punch = tape()
    // Grow in whole seconds on capacity edits, never in the sample loop.
    function reserve(frames: number) {
      if (frames <= current.left.length) return
      const size = rate * Math.ceil(frames / rate)
      function grow(t: typeof current) {
        const next = tape(size)
        next.left.set(t.left)
        next.right.set(t.right)
        return next
      }
      current = grow(current)
      punch = grow(punch)
    }
    const delayL = new Float32Array(rate + 1),
      delayR = new Float32Array(rate + 1)
    let write = 0,
      delay = 0,
      oldDelay = 0,
      blend = 1
    let length = 1,
      offset = 0,
      start = 0,
      speed = 1,
      arm = 0,
      locked = false
    let volume = 0,
      pan = 0,
      gain = 0,
      balance = 0
    let count = 0,
      recorded = 0,
      head = 0,
      original = 0,
      free = 0
    let left = 0,
      right = 0,
      joinL = 0,
      joinR = 0,
      join = true
    let clipRate = rate,
      freeStep = 0,
      freeFrames = 0
    // Whether sound could come in since the last boundary, and how far the recording head
    // is down, from 0 to 1.
    let heard = false,
      press = 1
    function rewind() {
      if (!count) return
      const position = (start * clipRate) / rate
      head = mod(speed < 0 ? count - 1 - position : position, count)
      original = 0
      join = true
    }
    function launch() {
      // A pass that nothing could reach is no take. The one before it turns on.
      if (recorded && heard) {
        const previous = current
        current = punch
        punch = previous
        count = recorded
        clipRate = rate
      }
      recorded = 0
      heard = false
      rewind()
    }
    /** Record one frame. While the strip is shut the tape keeps what it had at this place, so
     * a mute in the middle of a pass leaves no hole in the take. The gains of the old tape
     * and the new sound add up to 1. A reel without a take has nothing to fade from, so an
     * open strip records the whole attack there. */
    function record(a: number, b: number) {
      if (press < 1) {
        const level = open && !count ? 1 : press
        const at = count ? Math.floor((recorded * clipRate) / rate) % count : 0
        a = level * a + (count ? (1 - press) * current.left[at]! : 0)
        b = level * b + (count ? (1 - press) * current.right[at]! : 0)
      }
      punch.left[recorded] = a
      punch.right[recorded++] = b
      heard ||= open
    }
    function set(p: Patch) {
      const value = (field: string) => p[field + index]!
      // Preserve fractional progress through a live tape-rate edit.
      const framesPerStep = mode === 2 && p.freeRate ? (rate * p.advanceMs!) / 1000 : 0
      if (framesPerStep !== freeFrames) {
        if (framesPerStep && freeFrames) free *= framesPerStep / freeFrames
        else free = freeStep = 0
        freeFrames = framesPerStep
      }
      reserve(limit)
      recorded = Math.min(recorded, limit)
      length = value('length')
      offset = value('offset')
      const from = samples(value('start'))
      if (from !== start) {
        start = from
        if (mode === 2) rewind()
      }
      const nextSpeed = ((value('reverse') ? -1 : 1) * value('speed')) / 100
      if (nextSpeed * speed < 0) join = true
      speed = nextSpeed
      volume = value('level') / 127
      const position = value('pan') - 64
      pan = position / (position < 0 ? 64 : 63)
      const frames = samples(value('delay'))
      if (frames !== delay) {
        oldDelay = delay
        delay = frames
        blend = 0
      }
      // Both nonzero arm values start recording. Changing between them
      // punches back in after a set recall without first erasing the take.
      if (arm !== value('record')) {
        arm = value('record')
        locked = false
        if (arm) free = freeStep = 0
        else if (recorded) launch()
      }
    }
    function restore(take: Take) {
      recorded = 0
      heard = false
      // An empty take erases the reel. An armed one then records, as at the start.
      locked = !!take.left.length
      if (freeFrames) free = freeStep = 0
      clipRate = take.rate
      count = Math.min(take.left.length, take.right.length, rate * 20)
      reserve(count)
      current.left.set(take.left.subarray(0, count))
      current.right.set(take.right.subarray(0, count))
      rewind()
    }
    function trigger(unit: number) {
      if ((unit - offset) % length === 0) launch()
    }
    function run(inputL: number, inputR: number) {
      const recording = arm && !locked
      // After a strip has shut, its sound still comes in for 64 ms, so the end of that sound
      // needs a fade. Over an old take its return needs one too. 3 ms prevent a click.
      press = open ? Math.min(1, press + 1 / (0.003 * rate)) : Math.max(0, press - 1 / (0.003 * rate))
      if (mode === 2 && (recording || freeFrames)) {
        const span = freeFrames || stepFrames
        if (free >= span) {
          free -= span
          freeStep++
          trigger(freeStep)
        }
        free++
      }
      if (recording) {
        if (recorded >= limit) launch()
        record(inputL, inputR)
      }
      let a = 0,
        b = 0
      if (count) {
        const i = Math.floor(head),
          j = i + 1 === count ? 0 : i + 1,
          f = head - i
        const u = Math.floor(original),
          v = u + 1 === count ? 0 : u + 1,
          g = original - u
        const l = current.left,
          r = current.right
        // The parallel bus carries recorded material only, including
        // the unity-speed reference take. The source strip owns live dry.
        a = wet * (l[i]! + f * (l[j]! - l[i]!)) + dry * (l[u]! + g * (l[v]! - l[u]!))
        b = wet * (r[i]! + f * (r[j]! - r[i]!)) + dry * (r[u]! + g * (r[v]! - r[u]!))
        if (join) {
          joinL = left - a
          joinR = right - b
          join = false
        }
        joinL *= 1 - splice
        joinR *= 1 - splice
        a += joinL
        b += joinR
        if (!Number.isFinite(a)) a = joinL = 0
        if (!Number.isFinite(b)) b = joinR = 0
        left = a
        right = b
        head += (speed * clipRate) / rate
        original += clipRate / rate
        if (head < 0 || head >= count) {
          head = mod(head, count)
          join = true
        }
        if (original >= count) {
          original = mod(original, count)
          if (dry) join = true
        }
      }
      delayL[write] = a
      delayR[write] = b
      const pos = (write + delayL.length - delay) % delayL.length
      a = delayL[pos]!
      b = delayR[pos]!
      if (blend < 1) {
        const old = (write + delayL.length - oldDelay) % delayL.length
        a += (1 - blend) * (delayL[old]! - a)
        b += (1 - blend) * (delayR[old]! - b)
        blend = Math.min(1, blend + 120 / rate)
      }
      write = (write + 1) % delayL.length
      gain += (volume - gain) * smooth
      balance += (pan - balance) * smooth
      // Fold the far side toward the near side as the pan leaves centre.
      busL += (balance < 0 ? a - balance * b : (1 - balance) * a) * gain
      busR += (balance > 0 ? b + balance * a : (1 + balance) * b) * gain
    }
    return {
      run,
      trigger,
      set,
      restore,
      read: (): Reading => ({
        ...((open || !arm || locked) && { recording: !!arm && !locked }),
        seconds: count / clipRate,
        head: count ? head / count : 0,
      }),
      save: () => {
        const side = count ? current : punch
        // Empty if nothing could reach it, and the host then keeps the take it has.
        const frames = count || (heard ? recorded : 0)
        return {
          left: side.left.slice(0, frames),
          right: side.right.slice(0, frames),
          rate: count ? clipRate : rate,
        }
      },
    }
  }
  let busL = 0,
    busR = 0
  const decks = [reel(1), reel(2), reel(3)]
  function send(message: Command) {
    if (message.type === 'pulse') {
      const waiting = pulses.next
      pulses.push(message.frame)
      const { next: first } = pulses
      if (first && !waiting) {
        next = Math.round(first.time * rate)
        step = first.step
      }
      host = true
    } else if (message.type === 'cancel') {
      pulses.cancel(message.from)
      // The step that sounds goes on until the host sends another one.
      if (host && !pulses.next) next = Infinity
    } else if (message.type === 'restore') {
      decks.forEach((d, i) => {
        const take = message.takes[i]
        if (take) d.restore(take)
      })
    } else if (message.type === 'hear') {
      from = Math.round(message.from * rate)
    } else {
      const p = message.patch
      mode = p.clock!
      trim = p.output!
      if (!started) output = trim
      limit = Math.max(1, samples(p.limit!))
      dryTarget = p.dry! / 100
      wetTarget = p.wet! / 100
      stepFrames = Math.max(1, message.seconds * rate)
      for (const deck of decks) deck.set(p)
    }
  }
  function clock(frame: number) {
    // Once transport pulses arrive, never predict a straight step over
    // a late swung one. Plain offline bus renders may omit pulse entirely.
    if (!host && !started) next = frame
    if (frame >= next) {
      const pulse = pulses.take()
      if (pulse) stepFrames = Math.max(1, pulse.seconds * rate)
      started = true
      const following = pulses.next
      const late = (pulse?.late ?? 0) * rate
      const due = following ? Math.round(following.time * rate) : next - late + stepFrames
      if (mode !== 2) {
        const unit = mode === 1 ? step * 2 : step
        // A new tempo tells the step that sounds again. Its reels run already.
        if (!late || step !== played) for (const deck of decks) deck.trigger(unit)
        played = step
        extra = mode === 1 ? Math.round((next - late + due) / 2) : Infinity
        if (extra < next) extra = Infinity
        extraStep = unit + 1
      }
      next = host && !following ? Infinity : due
      step = following?.step ?? step + 1
    }
    if (frame >= extra) {
      if (mode === 1) for (const deck of decks) deck.trigger(extraStep)
      extra = Infinity
    }
  }
  function render(
    first: number,
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    for (let k = 0; k < outL.length; k++) {
      open = first + k >= from
      clock(first + k)
      dry += (dryTarget - dry) * smooth
      wet += (wetTarget - wet) * smooth
      busL = busR = 0
      const a = l?.[k] ?? 0,
        b = r?.[k] ?? a
      for (const deck of decks) deck.run(a, b)
      output += (trim - output) * smooth
      outL[k] = Math.tanh(busL * output)
      outR[k] = Math.tanh(busR * output)
    }
  }
  return {
    send,
    render,
    read: () => decks.map(d => d.read()),
    save: () => decks.map(d => d.save()),
    /** The take of one reel, counted from 0. */
    copy: (index: number) => decks[index]!.save(),
  }
}

/** Convert a take to another sample rate, in Hz. */
function convertTake(take: Take, rate: number): Take {
  if (rate === take.rate) return take
  const [left, right] = atRate({ rate: take.rate, parts: [take.left, take.right] }, rate)
  return { rate, left: left!, right: right! }
}

/** As long as this take, so that a reel holds and turns as before, but without sound. */
const blank = ({ left, right, rate }: Take): Take => ({
  rate,
  left: new Float32Array(left.length),
  right: new Float32Array(right.length),
})

/** Check a take from the tape library and convert it to the sample rate of
 * this context, both in Hz. */
export function restoreTake(take: Take, rate: number): Take {
  const { left, right, rate: from } = take
  if (
    !(left instanceof Float32Array) ||
    !(right instanceof Float32Array) ||
    !Number.isInteger(from) ||
    from < 8000 ||
    from > 384000 ||
    !Number.isInteger(rate) ||
    rate < 8000 ||
    rate > 384000 ||
    !left.length ||
    left.length > 20 * from ||
    left.length !== right.length ||
    !left.every(Number.isFinite) ||
    !right.every(Number.isFinite)
  )
    throw Error('Invalid reel')
  return convertTake(take, rate)
}

function library(slot: number, files?: Take[], replace = false) {
  return new Promise<Take[] | undefined>((resolve, reject) => {
    if (!Number.isInteger(slot) || slot < 1 || slot > 99) throw Error('Invalid set')
    const request = indexedDB.open('waterfallsim.threeweirs.pcm', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('sets')
    request.onblocked = () => reject(new Error('Storage busy'))
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('sets', files ? 'readwrite' : 'readonly')
      const store = tx.objectStore('sets')
      const read = files ? undefined : store.get(slot)
      if (files) {
        if (replace) store.put(files, slot)
        else store.add(files, slot)
      }
      tx.oncomplete = () => resolve(read?.result as Take[] | undefined)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

declare const sampleRate: number, currentFrame: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, ctor: new () => AudioWorkletProcessor): void

type Instruction = Command | { type: 'save'; ticket: number } | { type: 'copy'; reel: number } | 'close'
/** What a worklet sends back: its meters, all takes for the library, or one reel. */
type Reply = { readings: Reading[] } | { takes: Take[]; ticket: number } | { take: Take; reel: number }
function register(make: typeof threeWeirs, makeQueue: typeof pulseQueue) {
  class Reels extends AudioWorkletProcessor {
    private readonly engine = make(sampleRate, makeQueue)
    private closed = false
    private report = 0
    constructor() {
      super()
      this.port.onmessage = ({ data }: MessageEvent<Instruction>) => {
        if (data === 'close') this.closed = true
        else if (data.type === 'save') {
          const takes = this.engine.save()
          this.port.postMessage(
            { ticket: data.ticket, takes },
            takes.flatMap(t => [t.left.buffer, t.right.buffer]),
          )
        } else if (data.type === 'copy') {
          const take = this.engine.copy(data.reel)
          this.port.postMessage({ reel: data.reel, take }, [take.left.buffer, take.right.buffer])
        } else this.engine.send(data)
      }
    }
    process(input: Float32Array[][], output: Float32Array[][]) {
      if (this.closed) return false
      this.engine.render(currentFrame, input[0]?.[0], input[0]?.[1], output[0]![0]!, output[0]![1]!)
      if (currentFrame >= this.report) {
        this.port.postMessage({ readings: this.engine.read() })
        this.report = currentFrame + sampleRate / 24
      }
      return true
    }
  }
  registerProcessor('waterfall-threeweirs', Reels)
}
export const reelSource = () => `(${register.toString()})(${threeWeirs.toString()}, ${pulseQueue.toString()})`
const install = audioModule(reelSource)

type Panel = {
  readings: Reading[]
  status: string
  replace: boolean
  busy: boolean
  store(): void
  load(): void
}

// The face can ask the matching live processor for a snapshot. No deck,
// recording or setting is kept in the dispatcher. Identity, never patch
// contents, distinguishes two studios with identical settings.
const requests = new EventTarget()
export function tapePanel(patch: Patch): Panel | undefined {
  let panel: Panel | undefined
  requests.dispatchEvent(
    new CustomEvent('inspect', {
      detail: {
        patch,
        receive: (p: Panel) => {
          panel = p
        },
      },
    }),
  )
  return panel
}

/** A take that a reel holds, and the setting of Record at which it does: 0, or that
 * of an armed reel when a tape set came in. Any other setting records a new one.
 * History has put a returned take here, and the running reel does not have it yet. */
type Held = { take: Take; record: number; returned?: boolean }
// Pause, Stop and power off close the processor, and an export has one of its own.
// Keep what the reels of a song hold for the next one, with the tape set it was on.
// `step` is the copy of it that History took last.
export type Shelf = { slot: number; reels: (Held | undefined)[]; step?: Shelf }
const shelves = new WeakMap<object, Shelf>()
// The original keeps its song address. A second desk on the same song
// needs a separate owner even when both effects are on the same strip.
// Its last takes come about 0.1 s after it has left, and still go to the shelf of this owner.
const owners = new WeakMap<object, Map<string, object>>()
function reelOwner(song: object, address: string) {
  if (address === 'threeweirs') return song
  let desks = owners.get(song)
  if (!desks) {
    desks = new Map()
    owners.set(song, desks)
  }
  const current = desks.get(address)
  if (current) return current
  const owner = {}
  desks.set(address, owner)
  return owner
}

/** These copies have left the song. The step of History that they leave shares their reels,
 * for the takes that are still on their way. */
export function retireReels(song: object, addresses: readonly string[]) {
  const desks = owners.get(song)
  if (!desks) return
  for (const address of addresses) {
    const owner = desks.get(address)
    const shelf = owner && shelves.get(owner)
    if (shelf?.step) shelf.step.reels = shelf.reels
    desks.delete(address)
  }
}

type Remembered = Shelf & { copies?: Map<string, Shelf> }
const copied = ({ slot, reels }: Shelf): Shelf => ({ slot, reels: reels.map(held => held && { ...held }) })

/** An export has a separate project and audio graph. Give it the reels as they are
 * now. Nobody writes to a take, so both songs can use the same samples. */
export function copyReels(from: object, to: object) {
  const shelf = shelves.get(from)
  if (shelf) shelves.set(to, copied(shelf))
  for (const [address, owner] of owners.get(from) ?? []) {
    const other = shelves.get(owner)
    if (other) shelves.set(reelOwner(to, address), copied(other))
  }
}

/** History keeps the reels of each step. A song file has only the tape set. */
export function rememberReels(song: object): Remembered | undefined {
  const shelf = shelves.get(song)
  let result: Remembered | undefined = shelf && copied(shelf)
  for (const [address, owner] of owners.get(song) ?? []) {
    const other = shelves.get(owner)
    if (!other) continue
    result ??= { slot: 0, reels: [] }
    result.copies ??= new Map()
    result.copies.set(address, copied(other))
  }
  return result
}
/** What a step of History keeps. It holds the owners of its copies too, so a shelf lasts as
 * long as a step that can bring its device back. */
export function reelStep(song: object, copies: readonly string[]) {
  for (const address of copies) reelOwner(song, address)
  const reels = rememberReels(song)
  const devices: ReadonlyMap<string, object> = new Map(owners.get(song))
  for (const [address, owner] of devices) {
    const shelf = shelves.get(owner)
    const step = reels?.copies?.get(address)
    if (shelf && step) shelf.step = step
  }
  return { reels, devices }
}
/** All shelves that such a step holds. That of a device can have got a take since. */
export const shelvesOf = ({ reels, devices }: ReturnType<typeof reelStep>): readonly Shelf[] => [
  ...(reels ? [reels] : []),
  ...(reels?.copies?.values() ?? []),
  ...[...devices.values()].flatMap(owner => shelves.get(owner) ?? []),
]
const erased: Take = { left: new Float32Array(), right: new Float32Array(), rate: 48000 }
/** A reel that already holds its take keeps turning. One that was empty then loses
 * what a tape set brought in since, and keeps what it recorded itself. */
export function restoreReels(song: object, then?: Remembered, devices?: ReadonlyMap<string, object>) {
  if (devices) owners.set(song, new Map([...(owners.get(song) ?? []), ...devices]))
  restoreShelf(song, then)
  for (const [address, shelf] of then?.copies ?? []) restoreShelf(reelOwner(song, address), shelf)
  for (const [address, owner] of owners.get(song) ?? []) if (!then?.copies?.has(address)) restoreShelf(owner)
}
function restoreShelf(song: object, then: Shelf = { slot: 0, reels: [] }) {
  const now = shelves.get(song)
  if (!now && !then.reels.length) return
  shelves.set(song, {
    slot: then.slot,
    reels: reels.map((_, i) => {
      const held = then.reels[i],
        current = now?.reels[i]
      if (held) {
        const same = held.take === current?.take && held.record === current.record
        return same ? current : { ...held, returned: true }
      }
      return current && now?.slot !== then.slot ? { take: erased, record: 0, returned: true } : current
    }),
  })
}

/** Every Stop reads the reels out again. The same sound stays the same take. */
function sameTake(a: Take, b: Take) {
  const same = (x: Float32Array, y: Float32Array) => {
    if (x.length !== y.length) return false
    // Up to a million frames, so without a call for each of them.
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false
    return true
  }
  return a.rate === b.rate && same(a.left, b.left) && same(a.right, b.right)
}

export function create(
  ctx: BaseAudioContext,
  output: AudioNode,
  _strip?: string,
  address = 'threeweirs',
): StreamPlayer {
  const input = ctx.createGain()
  let patch: Patch | undefined
  // The patch of the device in the rack. The one of an update can be a copy with modulation.
  let own: Patch | undefined
  let loading: Promise<void> | undefined
  let closed = false,
    passing = false,
    // In a live desk. An armed reel waits there for the song, and the shelf stays as it is.
    holding = false,
    busy = false,
    replace = 0,
    generation = 0
  // The song, or the audio graph for a host without songs.
  let scene: object = ctx
  let owner: object = ctx
  // The setting of Record at which a set holds an armed reel. 0 for all others.
  const locks = reels.map(() => 0)
  const record = (p: Patch, i: number) => p['record' + reels[i]]!
  // Every pass of an export begins with the same reels, so none may change them.
  const offline = 'startRendering' in ctx
  // The set that the reels came from, or that they went to.
  let tapeSet = 0
  function belongTo(slot: number) {
    tapeSet = slot
    const shelf = shelves.get(owner)
    if (shelf && !offline) shelf.slot = slot
  }
  /** For each reel the recording that it plays at another sample rate, and that copy. */
  const converted: ({ from: Take; copy: Take } | undefined)[] = []
  function keep(i: number, played: Take, asked = false) {
    if (offline || (holding && !asked) || !played.left.length) return
    // A reel that recorded nothing since gives the copy back. The shelf and the disk keep the
    // recording it was made from, or every change of the sample rate would dull it for good.
    const loan = converted[i]
    const take = loan && sameTake(loan.copy, played) ? loan.from : played
    if (take === played) converted[i] = undefined
    const shelf = shelves.get(owner) ?? { slot: tapeSet, reels: [] }
    const old = shelf.reels[i]
    const saved = old && sameTake(old.take, take) ? old.take : take
    if (old && saved === old.take && old.record === locks[i]) return
    shelf.reels[i] = { take: saved, record: locks[i]! }
    shelves.set(owner, shelf)
    recordingChanged(scene)
  }
  /** What the reels get from the shelf. An armed reel starts over, a held one goes
   * on looping its take. */
  function handOver(p: Patch, shelf: Shelf | undefined, onlyReturned: boolean) {
    return reels.map((_, i) => {
      const held = shelf?.reels[i]
      if (!held || (onlyReturned && !held.returned)) return null
      held.returned = false
      if (!held.take.left.length) {
        delete shelf!.reels[i]
        locks[i] = 0
        return onlyReturned ? held.take : null
      }
      if (record(p, i) && record(p, i) !== held.record) {
        // It recorded at that step. Only a set that came in since can stop that.
        const free = onlyReturned && locks[i] ? erased : null
        locks[i] = 0
        return free
      }
      locks[i] = record(p, i)
      const take = convertTake(held.take, ctx.sampleRate)
      converted[i] = take === held.take ? undefined : { from: held.take, copy: take }
      return passing ? blank(take) : take
    })
  }
  let previous = '',
    status = ''
  let readings: Reading[] = []
  let waiting: Instruction[] = []
  let send = (message: Instruction) => {
    waiting.push(message)
  }
  let release = () => {}
  function connect(post: typeof send) {
    send = post
    for (const message of waiting) send(message)
    waiting = []
  }
  async function store(takes: Take[], ticket: number) {
    const slot = patch?.slot
    if (closed || !slot || ticket !== generation) return
    if (takes.some(t => !t.left.length)) {
      status = 'A reel is empty.'
      busy = false
      return
    }
    try {
      await library(slot, takes, slot === replace)
      if (ticket !== generation) return
      replace = 0
      belongTo(slot)
      status = `Set ${slot} saved.`
    } catch (error) {
      if (ticket !== generation) return
      if (error instanceof DOMException && error.name === 'ConstraintError') {
        replace = slot
        status = `Replace set ${slot}?`
      } else status = 'Save failed.'
    } finally {
      if (ticket === generation) busy = false
    }
  }
  /** Play this set. `asked` if somebody pressed Load, and not for the one of a new output. */
  async function load(slot: number, asked = false) {
    if (!slot || closed || busy) return
    const ticket = ++generation
    replace = 0
    busy = true
    status = `Loading set ${slot}…`
    try {
      const files = await library(slot)
      if (closed || ticket !== generation) return
      // A live desk plays the set too, but a newer recording must still be there for the song.
      const moves = asked || !holding
      if (!files || files.length !== 3) {
        if (moves) belongTo(slot)
        status = `Set ${slot} is empty.`
        return
      }
      const takes = files.map(take => restoreTake(take, ctx.sampleRate))
      if (closed || ticket !== generation) return
      send({ type: 'restore', takes: passing ? takes.map(blank) : takes })
      if (moves) belongTo(slot)
      takes.forEach((take, i) => {
        locks[i] = record(patch!, i)
        keep(i, take, asked)
      })
      status = `Set ${slot} loaded.`
    } catch {
      if (ticket === generation) status = 'Cannot read this set.'
    } finally {
      if (ticket === generation) busy = false
    }
  }
  function inspect(event: Event) {
    const detail = (event as CustomEvent<{ patch: Patch; receive(p: Panel): void }>).detail
    if (!own || detail.patch !== own) return
    const slot = own.slot!
    const waits = (i: number) => holding && record(detail.patch, i) && !locks[i]
    detail.receive({
      readings: readings.map((reel, i) => (waits(i) ? { seconds: reel.seconds, head: reel.head } : reel)),
      status,
      replace: !!slot && replace === slot,
      busy,
      store() {
        if (!slot || busy || closed || own !== detail.patch) return
        busy = true
        status = `Saving set ${slot}…`
        send({ type: 'save', ticket: ++generation })
      },
      load() {
        if (own === detail.patch) void load(slot, true)
      },
    })
  }
  requests.addEventListener('inspect', inspect)

  function buffered() {
    if (closed) return
    const dsp = threeWeirs(ctx.sampleRate)
    const processor = ctx.createScriptProcessor(512, 2, 2)
    let first = Math.round(ctx.currentTime * ctx.sampleRate)
    processor.onaudioprocess = ({ inputBuffer: source, outputBuffer: dest }) => {
      dsp.render(
        first,
        source.getChannelData(0),
        source.getChannelData(1),
        dest.getChannelData(0),
        dest.getChannelData(1),
      )
      first += source.length
      readings = dsp.read()
    }
    input.connect(processor).connect(output)
    release = () => {
      processor.onaudioprocess = null
      processor.disconnect()
      dsp.save().forEach((take, i) => {
        keep(i, take)
      })
    }
    connect(message => {
      if (message === 'close') return
      if (message.type === 'save') void store(dsp.save(), message.ticket)
      else if (message.type === 'copy') keep(message.reel, dsp.copy(message.reel))
      else dsp.send(message)
    })
  }
  let ready: Promise<void> | undefined
  if (!ctx.audioWorklet) buffered()
  else
    ready = install(ctx).then(() => {
      if (closed) return
      const node = new AudioWorkletNode(ctx, 'waterfall-threeweirs', {
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
      })
      node.onprocessorerror = () => processorStopped(ctx, device.title, output)
      node.port.onmessage = ({ data }: MessageEvent<Reply>) => {
        if ('readings' in data) readings = data.readings
        else if ('reel' in data) keep(data.reel, data.take)
        else void store(data.takes, data.ticket)
      }
      input.connect(node).connect(output)
      release = () => {
        node.disconnect()
        node.port.onmessage = ({ data }: MessageEvent<Reply>) => {
          if ('reel' in data) keep(data.reel, data.take)
          if (!('takes' in data)) return
          data.takes.forEach((take, i) => {
            keep(i, take)
          })
          node.port.postMessage('close')
          node.port.onmessage = null
          node.port.close()
        }
        node.port.postMessage({ type: 'save', ticket: 0 })
      }
      connect(message => node.port.postMessage(message))
    })
  return {
    input,
    get ready() {
      return loading ?? ready
    },
    stream(song, device) {
      own = device
      if (!patch) {
        scene = song
        owner = reelOwner(song, address)
      }
    },
    update(p, _root, tempo) {
      if (closed) return
      const last = patch
      if (patch && patch.slot !== p.slot) {
        generation++
        busy = false
        replace = 0
        status = ''
      }
      patch = p
      const stamp = [tempo, ...dials.map(d => p[d.key])].join(',')
      if (stamp !== previous) {
        previous = stamp
        send({ type: 'patch', patch: holding ? { ...p, ...unarmed } : p, seconds: 15 / tempo })
      }
      const shelf = shelves.get(owner)
      if (last) {
        if (last.slot !== p.slot) belongTo(p.slot!)
        const returned = handOver(p, shelf, true)
        if (returned.some(Boolean)) {
          // A set that is still on its way would replace them.
          generation++
          busy = false
          replace = 0
          status = ''
          send({ type: 'restore', takes: returned })
        }
        reels.forEach((_, i) => {
          if (returned[i] || record(p, i) === record(last, i)) return
          locks[i] = 0
          const held = shelf?.reels[i]
          if (held) held.record = 0
          if (record(p, i)) return
          // Punched out. The reel now holds what it recorded.
          if (!holding) send({ type: 'copy', reel: i })
          else if (held) {
            // It recorded nothing here, so it turns with the take it had before.
            held.returned = true
            send({ type: 'restore', takes: handOver(p, shelf, true) })
          }
        })
        return
      }
      const takes = handOver(p, shelf, false)
      const holds = takes.some(Boolean)
      if (holds) send({ type: 'restore', takes })
      // What the reels hold can be newer than their set. Another number asks for its own.
      tapeSet = shelf?.slot ?? 0
      if (p.slot && !(holds && tapeSet === p.slot))
        loading = Promise.all([ready, load(p.slot)]).then(() => {})
    },
    hear(from) {
      send({ type: 'hear', from })
    },
    pulse(_p, frame) {
      send({ type: 'pulse', frame })
    },
    cancelPulses(from) {
      send({ type: 'cancel', from })
    },
    passOnly() {
      passing = true
    },
    holdOnly() {
      holding = true
    },
    close() {
      closed = true
      generation++
      requests.removeEventListener('inspect', inspect)
      input.disconnect()
      release()
      waiting = []
      send = () => {}
      release = () => {}
    },
  }
}

export const device: Module = {
  routable: ['dry', 'wet', ...reels.flatMap(i => ['speed', 'pan', 'level'].map(key => key + i))],
  tone: ['clock', 'dry', 'wet', 'output'],
  id: 'threeweirs',
  title: 'Three Weirs Circus',
  accent: '#ffd282',
  kind: 'effect',
  playsAlone: true,
  bufferFrames: 512,
  patterns: true,
  create,
  dials,
  help: 'Select a reel to tune it. Punch out to loop its take, or keep recording to replace it each pass. Take replays the recording at normal speed. Treated follows the reel settings.',
  presets: [
    { name: 'Trapeze', patch: initial },
    {
      name: 'Quick change',
      patch: {
        ...initial,
        clock: 1,
        length1: 3,
        length2: 5,
        length3: 7,
        offset1: 0,
        offset2: -2,
        offset3: 2,
        speed1: 200,
        speed2: 100,
        speed3: 50,
        reverse1: 1,
        reverse2: 0,
        reverse3: 1,
        start2: 12,
        start3: 30,
        delay1: 30,
        delay2: 90,
        delay3: 0,
        pan1: 5,
        pan3: 119,
        dry: 14,
        wet: 75,
      },
    },
    {
      name: 'Moon parade',
      patch: {
        ...initial,
        clock: 2,
        limit: 8000,
        length1: 8,
        length2: 13,
        length3: 21,
        offset1: 0,
        offset2: 3,
        offset3: -5,
        speed1: 50,
        speed2: 67,
        speed3: 33,
        reverse1: 1,
        reverse2: 0,
        delay1: 95,
        delay2: 240,
        delay3: 510,
        start1: 180,
        start2: 500,
        start3: 700,
        dry: 20,
        wet: 80,
      },
    },
  ],
}
