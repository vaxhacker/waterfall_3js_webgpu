import { audioModule } from '@waterfallsim/sdk/audio/module'
import { atRate, devicesOf, type Devices } from '@waterfallsim/studio/scene/held-sound'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import type { StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'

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

export interface Take {
  left: Float32Array
  right: Float32Array
  rate: number
}

type Reading = { recording: boolean; seconds: number; head: number }
type Command =
  | { type: 'pulse'; frame: Frame }
  | { type: 'cancel'; from: number }
  | { type: 'patch'; patch: Patch; seconds: number }
  | { type: 'restore'; takes: (Take | null)[] }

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
    function rewind() {
      if (!count) return
      const position = (start * clipRate) / rate
      head = mod(speed < 0 ? count - 1 - position : position, count)
      original = 0
      join = true
    }
    function launch() {
      if (recorded) {
        const previous = current
        current = punch
        punch = previous
        count = recorded
        recorded = 0
        clipRate = rate
      }
      rewind()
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
        punch.left[recorded] = inputL
        punch.right[recorded++] = inputR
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
        recording: !!arm && !locked,
        seconds: count / clipRate,
        head: count ? head / count : 0,
      }),
      save: () => {
        const side = count ? current : punch
        return {
          left: side.left.slice(0, count || recorded),
          right: side.right.slice(0, count || recorded),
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
// Keep what the reels of a device hold for the next one, with the tape set it was on.
// `step` is what History remembered last of the whole song. `due` counts the processors whose
// last takes still come here.
type Shelf = { slot: number; reels: (Held | undefined)[]; step?: Map<string, Shelf>; due?: number }
/** All of a song, by the name that each device has in it. */
export type Reels = ReadonlyMap<string, Shelf>
const shelves = new WeakMap<object, Map<string, Shelf>>()
const copied = (all: Reels = new Map()) =>
  new Map(
    Array.from(all, ([name, { slot, reels }]): [string, Shelf] => [
      name,
      { slot, reels: reels.map(held => held && { ...held }) },
    ]),
  )

/** An export has a separate project and audio graph. Give it the reels as they are
 * now. Nobody writes to a take, so both songs can use the same samples. */
export function copyReels(from: object, to: object) {
  const all = shelves.get(from)
  if (all) shelves.set(to, copied(all))
}

/** History keeps the reels of each step. A song file has only the tape set. */
export function rememberReels(song: object): Reels {
  const all = shelves.get(song)
  const step = copied(all)
  for (const shelf of all?.values() ?? []) shelf.step = step
  return step
}
/** The devices of these names have gone, so the song lets go of their reels. Only History
 * keeps them, as long as it has room. The step that they leave gets the shelf itself. One
 * that still records puts its last takes there when it closes, about 0.1 s from now. */
export function releaseReels(song: object, names: readonly string[]) {
  const all = shelves.get(song)
  for (const name of names) {
    const shelf = all?.get(name)
    shelf?.step?.set(name, shelf)
    all?.delete(name)
  }
}
const erased: Take = { left: new Float32Array(), right: new Float32Array(), rate: 48000 }
/** The song is at another step of History, and has the devices of that one. `then` is what
 * their reels held there, or nothing if History had no room for it. `steps` is all that it
 * has, the latest first. One that comes back goes on from there as if it had never left.
 *
 * A reel that already holds its take keeps turning. One that was empty then loses
 * what a tape set brought in since, and keeps what it recorded itself. */
export function restoreReels(
  song: object,
  then: Reels | undefined,
  steps: readonly { song: object; devices: Devices; reels: Reels }[],
) {
  const all = shelves.get(song) ?? new Map<string, Shelf>()
  const own = steps.filter(step => step.song === song)
  const device = devicesOf(song)
  for (const name of new Set([all, ...own.map(step => step.reels)].flatMap(reels => [...reels.keys()]))) {
    const live = all.get(name)
    if (live && !then) continue
    // What the reels held last. Of one that was gone, any step can have a take.
    const last = live
      ? [live]
      : own.flatMap(step => (step.devices[name] === device[name] && step.reels.get(name)) || [])
    const before = then?.get(name)
    if (!before && !last.length) continue
    const slot = then ? (before?.slot ?? 0) : last[0]!.slot
    // Back at the step where it went, it takes the shelf that its last takes are still on their
    // way to, also when History was at another step in between. Once they are there, a take that
    // it records now can be on its way to the live one.
    const shelf: Shelf = (before?.due ? before : live) ?? before ?? { slot, reels: [] }
    shelf.reels = reels.map((_, i) => {
      const held = before?.reels[i],
        from = last.find(shelf => shelf.reels[i]),
        current = from?.reels[i]
      if (held && (held.take !== current?.take || held.record !== current.record))
        return { ...held, returned: true }
      if (!held && current && from?.slot !== slot) return { take: erased, record: 0, returned: true }
      return current && { ...current }
    })
    shelf.slot = slot
    all.set(name, shelf)
  }
  if (all.size) shelves.set(song, all)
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
  name = 'threeweirs',
): StreamPlayer {
  const input = ctx.createGain()
  let patch: Patch | undefined
  // The patch of the device in the rack. The one of an update can be a copy with modulation.
  let own: Patch | undefined
  let loading: Promise<void> | undefined
  let closed = false,
    passing = false,
    busy = false,
    replace = 0,
    generation = 0
  // The song, or the audio graph for a host without songs.
  let owner: object = ctx
  // Every pass of an export begins with the same reels, so none may change them.
  const offline = 'startRendering' in ctx
  // Which device of this name it is. Once that one has gone, the shelf is no longer in the
  // song, and a later device can have one there.
  let device: number | undefined
  let mine: Shelf = { slot: 0, reels: [] }
  const inSong = () => devicesOf(owner)[name] === device
  // The shelf that counts on the last takes of this processor, until it has them.
  let owed: Shelf | undefined
  function owe(shelf?: Shelf) {
    if (offline || shelf === owed) return
    if (owed) owed.due!--
    if (shelf) shelf.due = (shelf.due ?? 0) + 1
    owed = shelf
  }
  // Only an update asks for it. A processor that has closed stays with the last one, so its
  // takes find their place wherever History is when they arrive.
  function ownShelf() {
    if (!inSong()) return mine
    const all = shelves.get(owner) ?? new Map<string, Shelf>()
    mine = all.get(name) ?? mine
    shelves.set(owner, all.set(name, mine))
    owe(mine)
    return mine
  }
  // The setting of Record at which a set holds an armed reel. 0 for all others.
  const locks = reels.map(() => 0)
  const record = (p: Patch, i: number) => p['record' + reels[i]]!
  // The set that the reels came from, or that they went to.
  let tapeSet = 0
  function belongTo(slot: number) {
    tapeSet = slot
    if (!offline) mine.slot = slot
  }
  function keep(i: number, take: Take) {
    if (offline || !take.left.length) return
    const old = mine.reels[i]?.take
    const held: Held = { take: old && sameTake(old, take) ? old : take, record: locks[i]! }
    mine.reels[i] = held
    // History can have brought the device back at another step. If the reel is still empty
    // there, this is its take as well.
    const now = inSong() ? shelves.get(owner)?.get(name) : undefined
    if (now && !now.reels[i]) now.reels[i] = { ...held }
  }
  /** What the reels get from the shelf. An armed reel starts over, a held one goes
   * on looping its take. */
  function handOver(p: Patch, shelf: Shelf, onlyReturned: boolean) {
    return reels.map((_, i) => {
      const held = shelf.reels[i]
      if (!held || (onlyReturned && !held.returned)) return null
      held.returned = false
      if (!held.take.left.length) {
        delete shelf.reels[i]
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
  // Without a processor there are no takes to wait for.
  let release = () => owe()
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
  async function load(slot: number) {
    if (!slot || closed || busy) return
    const ticket = ++generation
    replace = 0
    busy = true
    status = `Loading set ${slot}…`
    try {
      const files = await library(slot)
      if (closed || ticket !== generation) return
      if (!files || files.length !== 3) {
        belongTo(slot)
        status = `Set ${slot} is empty.`
        return
      }
      const takes = files.map(take => restoreTake(take, ctx.sampleRate))
      if (closed || ticket !== generation) return
      send({ type: 'restore', takes: passing ? takes.map(blank) : takes })
      belongTo(slot)
      takes.forEach((take, i) => {
        locks[i] = record(patch!, i)
        keep(i, take)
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
    detail.receive({
      readings,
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
        if (own === detail.patch) void load(slot)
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
      owe()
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
          owe()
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
      if (!patch) owner = song
    },
    update(p, _root, tempo) {
      if (closed) return
      const last = patch
      if (!last) device = devicesOf(owner)[name]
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
        send({ type: 'patch', patch: p, seconds: 15 / tempo })
      }
      const shelf = ownShelf()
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
          const held = shelf.reels[i]
          if (held) held.record = 0
          // Punched out. The reel now holds what it recorded.
          if (!record(p, i)) send({ type: 'copy', reel: i })
        })
        return
      }
      const takes = handOver(p, shelf, false)
      const holds = takes.some(Boolean)
      if (holds) send({ type: 'restore', takes })
      // What the reels hold can be newer than their set. Another number asks for its own.
      tapeSet = shelf.slot
      if (p.slot && !(holds && tapeSet === p.slot))
        loading = Promise.all([ready, load(p.slot)]).then(() => {})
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
