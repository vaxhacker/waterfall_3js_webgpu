import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

/** A bank supplies one bar of stereo audio for each zero-based loop number.
 * The low bit of a gate word is the first sixteenth. */
export interface LoopLibrary {
  id: string
  title: string
  accent: string
  surface: string
  help: string
  snapshots: number
  loop: (index: number) => Source
  label: (index: number) => string
  start: (snapshot: number, lane: number) => { loop: number; gates: number }
  panel: (state: Face) => ReturnType<Face['html']>
}
const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const lanes = range(8),
  steps = range(16),
  slots = range(17)
const mod = (n: number, size: number) => ((n % size) + size) % size
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const number = (i: number) => String(i + 1).padStart(2, '0')
const tau = Math.PI * 2
function hash(x: number) {
  let n = Math.imul(x ^ 0x52741d, 0x9747b28d)
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b)
  return (n ^ (n >>> 13)) >>> 0
}
function load(library: LoopLibrary, index: number, sounds: boolean, pattern: boolean) {
  const snapshot = mod(Math.round(index), library.snapshots)
  const p: Patch = { snapshot }
  for (const i of lanes) {
    const entry = library.start(snapshot, i)
    if (sounds) p['loop' + i] = entry.loop
    if (pattern) p['gates' + i] = entry.gates
  }
  return p
}
export function loadSounds(library: LoopLibrary, index: number): Patch {
  return load(library, index, true, false)
}
export function loadPattern(library: LoopLibrary, index: number): Patch {
  return load(library, index, false, true)
}
export function loadSnapshot(library: LoopLibrary, index: number): Patch {
  return load(library, index, true, true)
}

const fxNames = ['Repeat', 'Sweep', 'Reverse', 'Scatter', 'Brake', 'Chop']
const dial = (
  key: string,
  label: string,
  value: number,
  max = 100,
  min = 0,
  advanced = true,
  unit = '',
): Dial => ({ key, label, value, min, max, step: 1, advanced, unit })
const main = (key: string, label: string, value: number, max = 100, min = 0, unit = '%') =>
  dial(key, label, value, max, min, false, unit)
const option = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, value, choices.length - 1, 0, false),
  choices,
})

// Use mixed-radix words for stored grids. Each word is an exact JS integer.
// The editable lane controls always remain individual numeric parameters.
const groups = [
  ...[0, 3, 6].map(i => ({ keys: lanes.slice(i, i + 3).map(lane => 'gates' + lane), base: 65536 })),
  ...[0, 4].map(i => ({ keys: lanes.slice(i, i + 4).map(lane => 'loop' + lane), base: 128 })),
  { keys: ['fxSteps', 'motionSeed'], base: 65536 },
  {
    keys: ['length', 'trim', 'track', 'motion', 'trackPlay', 'motionPlay', 'sync', 'cycle', 'poly'],
    base: 33,
  },
  { keys: ['blend', ...fxNames.map((_, i) => 'send' + i)], base: 101 },
  { keys: ['attack', 'hold', 'decay', 'release', 'smooth'], base: 101 },
  ...['track', 'motion'].flatMap(row =>
    lanes.slice(0, 4).map(i => ({
      keys: lanes.map(j => row + 'Point' + (i * 8 + j)),
      base: 17,
    })),
  ),
]
function pack(p: Patch, keys: string[], base: number) {
  return keys.reduceRight((sum, key) => sum * base + p[key]!, 0)
}
function unpack(p: Patch, keys: string[], base: number, word: number) {
  for (const key of keys) {
    p[key] = word % base
    word = Math.floor(word / base)
  }
}
const sceneKey = (scene: number, g: number) => 'bank' + scene + 'Word' + g
const trackKey = (slot: number, g: number) => 'take' + slot + 'Word' + g
// Every scene has 25 registers for the pattern and its lanes, then these 48.
// They hold the same three packed lane groups for each noncentral gate position,
// where -1 turns the center row and 0 is silence.
const alternateWords = slots
  .filter(i => i !== 8)
  .flatMap(slot =>
    range(3).map(g => ({
      key: trackKey(slot, g),
      label: 'Grid ' + number(slot) + ' register ' + number(g),
      size: 65536 ** (g === 2 ? 2 : 3),
    })),
  )
const sceneWords = lanes.map(scene =>
  alternateWords.map(({ key, label, size }, i) => ({
    key,
    stored: sceneKey(scene, groups.length + lanes.length + i),
    label: 'Scene ' + number(scene) + ' ' + label,
    size,
  })),
)
const rotate = (mask: number, amount: number) => {
  const n = mod(amount, 16)
  return ((mask << n) | (mask >>> (16 - n))) & 65535
}
// Keep the output stage and physical row locks global. Each scene can
// independently mix, filter, reverse or substitute a sampler pad in each lane.
const channelFields: readonly [string, number, number][] = [
  ['level', 0, 100],
  ['pan', -100, 100],
  ['tone', -100, 100],
  ['res', 0, 95],
  ['pad', 0, 16],
  ['phrase', 0, 5],
  ['speed', 0, 2],
  ['pitch', 0, 1],
  ['reverse', 0, 1],
  ['fx', 0, 1],
  ['mute', 0, 1],
]
const channelRange = channelFields.reduce((n, [, lo, hi]) => n * (hi - lo + 1), 1)
function savedScene(p: Patch, to: number) {
  const out: Patch = {}
  groups.forEach(({ keys, base }, i) => {
    out[sceneKey(to, i)] = pack(p, keys, base)
  })
  for (const lane of lanes) {
    out[sceneKey(to, groups.length + lane)] = channelFields.reduceRight(
      (word, [key, lo, hi]) => word * (hi - lo + 1) + p[key + lane]! - lo,
      0,
    )
  }
  for (const { key, stored } of sceneWords[to]!) out[stored] = p[key]!
  return out
}
function recall(lib: LoopLibrary, p: Patch, index: number) {
  if (index === p.scene) return p
  const result: Patch = { ...p, scene: index }
  if (p[sceneKey(index, 0)]! < 0) {
    Object.assign(result, loadSnapshot(lib, p.snapshot! + index), { snapshot: p.snapshot })
    result.fxSteps = rotate(0x8080, index)
    result.motion = mod(index * 3 + 8, 17)
    return result
  }
  groups.forEach(({ keys, base }, i) => {
    const word = p[sceneKey(index, i)]!
    if (word >= 0) unpack(result, keys, base, word)
  })
  for (const lane of lanes) {
    let word = p[sceneKey(index, groups.length + lane)]!
    if (word < 0) continue
    for (const [key, lo, hi] of channelFields) {
      result[key + lane] = lo + (word % (hi - lo + 1))
      word = Math.floor(word / (hi - lo + 1))
    }
  }
  for (const { key, stored } of sceneWords[index]!) result[key] = p[stored]!
  for (const key of ['poly', 'trim', 'trackPlay', 'motionPlay']) result[key] = Number(!!result[key])
  result.smooth = clamp(result.smooth!, 0, 20)
  result.length = clamp(result.length!, 1, 16)
  result.cycle = clamp(result.cycle!, 1, 32)
  result.sync = clamp(result.sync!, 0, 2)
  result.track = clamp(result.track!, 0, 16)
  result.motion = clamp(result.motion!, 0, 16)
  return result
}
function sceneChange(lib: LoopLibrary, p: Patch, index: number) {
  const next = recall(lib, p, index)
  const result: Patch = { ...savedScene(p, p.scene!), scene: index }
  for (const group of groups) for (const key of group.keys) result[key] = next[key]!
  for (const lane of lanes) for (const [key] of channelFields) result[key + lane] = next[key + lane]!
  for (const { key } of alternateWords) result[key] = next[key]!
  return result
}
function maskAt(p: Patch, slot: number, lane: number) {
  if (slot === 8) return p['gates' + lane]!
  const word = p[trackKey(slot, Math.floor(lane / 3))]!
  return word < 0 ? rotate(p['gates' + lane]!, slot - 8) : Math.floor(word / 65536 ** (lane % 3)) % 65536
}
function writeTrack(slot: number, masks: number[]) {
  const out: Patch = {}
  if (slot === 8)
    lanes.forEach(i => {
      out['gates' + i] = masks[i]!
    })
  else
    for (let g = 0; g < 3; g++) {
      out[trackKey(slot, g)] = masks.slice(3 * g, 3 * g + 3).reduceRight((sum, n) => sum * 65536 + n, 0)
    }
  return out
}
function position(p: Patch, row: string, step: number) {
  if (!p[row + 'Play'] || step < 0) return p[row]!
  const quantum = 1 << p.sync!
  const at = Math.floor((step % p.cycle!) / quantum) * quantum
  return p[row + 'Point' + at]!
}
function selectSlot(p: Patch, row: string, slot: number, tick: number) {
  const out: Patch = { [row]: slot }
  if (p[row + 'Rec']) {
    const quantum = 1 << p.sync!
    const cursor = tick < 0 ? p.cursor! : Math.floor(tick)
    const at = Math.floor((cursor % p.cycle!) / quantum) * quantum
    out[row + 'Point' + at] = slot
    if (tick < 0) out.cursor = (at + quantum) % p.cycle!
  }
  return out
}
function draw(p: Patch, lane: number, step: number, on: boolean): Patch {
  const bit = 1 << step
  if (lane < 0) return { fxSteps: on ? p.fxSteps! | bit : p.fxSteps! & ~bit }
  if (p['lock' + lane]) return {}
  const slot = p.track!
  const masks = lanes.map(i => {
    const mask = maskAt(p, slot, i)
    if (i === lane) return on ? mask | bit : mask & ~bit
    return !p.poly && on && !p['lock' + i] ? mask & ~bit : mask
  })
  return writeTrack(slot, masks)
}
function arrange(p: Patch, mode: 'clear' | 'copy' | 'left' | 'right' | 'random') {
  const out: Patch = {}
  const region = steps.map(i => mod(i + p.region!, 16)).slice(0, p.span!)
  const scope = p.single ? [p.track!] : slots
  for (const slot of scope) {
    const masks = lanes.map(i => maskAt(p, slot, i))
    for (const [n, j] of region.entries()) {
      const chance = hash(p.seed! + slot * 1789 + j * 31)
      for (const i of lanes) {
        if (p['lock' + i]) continue
        const source = region[mod(n + (mode === 'right' ? -1 : 1), region.length)]!
        const on =
          mode === 'clear'
            ? false
            : mode === 'copy'
              ? maskAt(p, p.copyFrom!, i) & (1 << j)
              : mode === 'random'
                ? p.poly
                  ? ((chance >>> (i * 4)) & 15) < 5
                  : chance % 8 === i
                : maskAt(p, slot, i) & (1 << source)
        masks[i] = on ? masks[i]! | (1 << j) : masks[i]! & ~(1 << j)
      }
    }
    Object.assign(out, writeTrack(slot, masks))
  }
  return out
}
function mutate(p: Patch) {
  const next: Patch = { seed: (p.seed! + 1) & 65535 }
  if (p.varyPattern) Object.assign(next, arrange(p, 'random'))
  if (p.varyLoops)
    for (const i of lanes) {
      if (!p['lock' + i]) next['loop' + i] = hash(p.seed! * 13 + i) % 128
    }
  if (p.varyFx) {
    next.fxSteps = hash(p.seed!) & 0xffff
    next.motionSeed = hash(p.seed! + 417) & 0xffff
  }
  return next
}

function parameters(lib: LoopLibrary) {
  const initial = loadSnapshot(lib, 0)
  const names = ['Track', 'Motion']
  const fields: Dial[] = [
    dial('snapshot', 'Snapshot', 0, lib.snapshots - 1),
    dial('lane', 'Focus lane', 0, 7),
    dial('poly', 'Layered drawing', 1, 1),
    dial('trim', 'Trim to gate', 0, 1),
    dial('fxSteps', 'Gesture gates', 0x8080, 65535),
    dial('length', 'Gate length', 16, 16, 1),
    dial('seed', 'Variation seed', 1761, 65535),
    dial('motionSeed', 'Movement seed', 23, 65535),
    dial('single', 'Edit one slot', 1, 1),
    dial('pin', 'Latch selection', 1, 1),
    dial('copyFrom', 'Copy from', 8, 16),
    dial('region', 'Region start', 0, 15),
    dial('span', 'Region extent', 16, 16, 1),
    dial('scene', 'Current scene', 0, 7),
    dial('target', 'Scene destination', 1, 7),
    dial('song', 'Sequence scenes', 0, 1),
    dial('count', 'Chain length', 4, 8, 1),
    dial('sceneSpan', 'Scene span', 8, 16, 1),
    dial('cursor', 'Write head', 0, 31),
    dial('cycle', 'Motion cycle', 16, 32, 1),
    dial('sync', 'Quantize', 0, 2),
    ...['Loops', 'Pattern', 'Fx'].map((name, i) => dial('vary' + name, 'Vary ' + name, i === 1 ? 1 : 0, 1)),
    ...lanes.flatMap(i => [
      dial('order' + i, 'Scene step ' + number(i), i, 7),
      dial('loop' + i, 'Source ' + number(i), initial['loop' + i]!, 127),
      dial('gates' + i, 'Gate mask ' + number(i), initial['gates' + i]!, 65535),
      dial('pad' + i, 'Pad override ' + number(i), 0, 16),
      dial('phrase' + i, 'Pad phrase ' + number(i), 0, 5),
      dial('lock' + i, 'Protect ' + number(i), 0, 1),
      dial('mute' + i, 'Mute ' + number(i), 0, 1),
      dial('fx' + i, 'Send ' + number(i), 1, 1),
      dial('reverse' + i, 'Reverse ' + number(i), 0, 1),
      dial('speed' + i, 'Speed ' + number(i), 1, 2),
      dial('pitch' + i, 'Follow rate ' + number(i), 1, 1),
      dial('level' + i, 'Level ' + number(i), 82),
      dial('pan' + i, 'Pan ' + number(i), 0, 100, -100),
      dial('tone' + i, 'Filter ' + number(i), 0, 100, -100),
      dial('res' + i, 'Resonance ' + number(i), 12, 95),
      ...groups.map(({ keys, base }, g) =>
        dial(
          sceneKey(i, g),
          'Scene ' + number(i) + ' register ' + number(g),
          -1,
          base ** keys.length - 1,
          -1,
        ),
      ),
      ...lanes.map(lane =>
        dial(
          sceneKey(i, groups.length + lane),
          'Scene ' + number(i) + ' channel ' + number(lane),
          -1,
          channelRange - 1,
          -1,
        ),
      ),
    ]),
    ...alternateWords.map(({ key, label, size }) => dial(key, label, -1, size - 1, -1)),
    ...names.flatMap(name => {
      const row = name.toLowerCase()
      return [
        dial(row, name + ' slot', 8, 16),
        dial(row + 'Rec', name + ' record', 0, 1),
        dial(row + 'Play', name + ' play', 0, 1),
        ...range(32).map(j => dial(row + 'Point' + j, name + ' step ' + number(j), 8, 16)),
      ]
    }),
    main('attack', 'Attack', 0),
    main('hold', 'Hold', 96),
    main('decay', 'Decay', 12),
    main('release', 'Release', 4),
    main('smooth', 'Edge fade', 3, 20, 0, 'ms'),
    option('trigger', 'Scene keys', ['Off', 'Latch', 'Gate', 'Retrigger', 'Exact gate']),
    option('octave', 'First key', ['C1', 'C2', 'C3', 'C4', 'C5'], 2),
    ...fxNames.map((name, i) => main('send' + i, name, [74, 66, 43, 37, 44, 63][i]!)),
    main('blend', 'Gesture mix', 73),
    main('punch', 'Punch', 23),
    main('level', 'Output', 78),
    ...sceneWords.flatMap(words =>
      words.map(({ stored, label, size }) => dial(stored, label, -1, size - 1, -1)),
    ),
  ]
  return fields
}
const titles = [
  'Copper steps',
  'Air pockets',
  'Jet stream',
  'Hollow bridge',
  'Signal crossing',
  'After the rush',
  'Violet hours',
  'Last spill',
]
export function createDeck(library: LoopLibrary): Device {
  const dials = parameters(library)
  return {
    id: library.id,
    title: library.title,
    kind: 'instrument',
    help: library.help,
    accent: library.accent,
    surface: library.surface,
    dials,
    presets: titles.map((name, i) => {
      const snapshot = Math.round(((library.snapshots - 1) * i) / (titles.length - 1))
      return {
        name: name + ' · ' + number(snapshot),
        patch:
          i === 0
            ? loadSnapshot(library, 0)
            : {
                ...loadSnapshot(library, snapshot),
                motionSeed: i * 1423,
                fxSteps: rotate(0x4180, i),
                motion: (i * 7) % 17,
                blend: 45 + i * 7,
                hold: 100 - 5 * i,
                punch: 10 + i * 8,
                ['reverse' + (i % 8)]: 1,
                ['tone' + ((i + 2) % 8)]: i % 2 ? -36 : 45,
                ['pan' + (i % 8)]: i % 2 ? -42 : 45,
              },
      }
    }),
    continuous: p => !gated(p),
    render: (p, frame) => render(library, p, frame),
    face: state => panel(library, state),
  }
}

const gated = (p: Patch) => p.trigger === 2 || p.trigger === 4
// Keep existing Gate patches snapped to the sixteenth. If the next
// boundary is outside the score, play the remaining fraction in place.
function sceneKeys(p: Patch, s: Face | AudioFrame) {
  if (p.trigger !== 2) return s.notes
  return s.notes.map(hit => {
    const at = Math.ceil(hit.at)
    return at < s.length ? { ...hit, at, length: Math.max(1, Math.ceil(hit.length)) } : hit
  })
}
function locate(p: Patch, tick: number, notes: readonly Hit[]) {
  const step = Math.floor(tick)
  const now = gated(p) ? tick : step
  let scene = p.scene!,
    offset = 0
  if (p.song) {
    const slot = Math.floor(step / p.sceneSpan!) % p.count!
    scene = p['order' + slot]!
  }
  if (p.trigger) {
    const key = 24 + p.octave! * 12
    let last = -1
    for (const n of notes) {
      if (n.note < key || n.note >= key + 8 || n.at > now || n.at < last || n.velocity <= 0) continue
      if (gated(p) && n.at + n.length <= now) continue
      scene = n.note - key
      last = n.at
      if (p.trigger === 3) offset = Math.ceil(n.at)
    }
    if (gated(p) && last < 0) return null
  }
  return { scene, step: step - offset }
}

function gesture(seed: number, slot: number) {
  const code = hash(seed * 131 + slot)
  const order = range(6)
  for (let i = 5; i > 0; i--) {
    const j = hash(code + i) % (i + 1)
    const k = order[i]!
    order[i] = order[j]!
    order[j] = k
  }
  return { order, code }
}
function applyGesture(
  p: Patch,
  move: ReturnType<typeof gesture>,
  time: number,
  rate: number,
  block: Float32Array,
  work: Float32Array,
  size: number,
) {
  for (const index of move.order) {
    const amount = p['send' + index]! / 100
    if (amount === 0) continue
    const key = hash(move.code + index * 17)
    const pieces = 2 << ((key >>> 3) % 3)
    const span = Math.max(1, Math.floor(size / pieces))
    const grain = Math.max(1, Math.floor(rate * (0.006 + (key % 31) * 0.001)))
    const phase = tau * ((key & 255) / 256 + time / (pieces * 2))
    const sweep = 0.06 + 0.65 * (0.5 + 0.5 * Math.sin(phase))
    let prev = 0
    for (let i = 0; i < size; i++) {
      const x = block[i]!
      const t = i / size
      let y = x
      switch (index) {
        case 0:
          y = block[i % span]!
          break
        case 1:
          prev += (key & 1 ? sweep * (1 - 0.92 * t) : sweep * (0.08 + 0.92 * t)) * (x - prev)
          y = key & 2 ? x - prev : prev
          break
        case 2:
          y = block[size - 1 - i]!
          break
        case 3: {
          const offset = hash(key + Math.floor(i / grain)) % size
          const fade = Math.min(1, (i % grain) / 20, (grain - (i % grain)) / 20)
          y = x + (block[(offset + (i % grain)) % size]! - x) * fade
          break
        }
        case 4: {
          const at = key & 1 ? i * (1 - 0.48 * t) : i * (0.2 + 0.8 * t)
          const j = Math.floor(at)
          y = block[j]! + (block[Math.min(size - 1, j + 1)]! - block[j]!) * (at - j)
          break
        }
        case 5:
          y = x * clamp((0.36 + (key % 35) / 100 - (i % span) / span) * 26)
          break
      }
      work[i] = x + amount * (y - x)
    }
    block.set(work.subarray(0, size))
  }
}

// Walk only key edges and sixteenth boundaries. The latest held key
// has priority. When released, a still-held earlier scene takes over.
function* windows(p: Patch, f: AudioFrame) {
  if (!gated(p)) {
    for (let at = 0; at < f.length; at++) {
      const event = locate(p, at, f.notes)!
      yield { ...event, at, until: at + 1 }
    }
    return
  }
  const key = 24 + p.octave! * 12
  const notes = sceneKeys(p, f)
    .filter(n => n.note >= key && n.note < key + 8 && n.velocity > 0 && n.length > 0)
    .sort((a, b) => a.at - b.at)
  const held: Hit[] = []
  let index = 0
  for (let at = 0; at < f.length; ) {
    while (index < notes.length && notes[index]!.at <= at) held.push(notes[index++]!)
    let hit = held.at(-1)
    while (hit && hit.at + hit.length <= at) {
      held.pop()
      hit = held.at(-1)
    }
    const next = notes[index]?.at ?? f.length
    if (!hit) {
      at = next
      continue
    }
    const step = Math.floor(at)
    const until = Math.min(step + 1, next, hit.at + hit.length, f.length)
    yield { scene: hit.note - key, step, at, until }
    at = until
  }
}

// A lane's read head is a function of score time, including all closed gates.
// External pads keep their pad identity when the sampler is rearranged.
function render(library: LoopLibrary, p: Patch, f: AudioFrame) {
  const { left, right, rate } = f
  left.fill(0)
  right.fill(0)
  const outputLength = Math.min(left.length, right.length)
  const samples = (15 * rate) / f.tempo
  const size = Math.ceil(samples) + 1
  const a = new Float32Array(size),
    b = new Float32Array(size),
    tmp = new Float32Array(size)
  const scenes = new Map<number, Patch>(),
    pool = new Map<number, Source>()
  for (const event of windows(p, f)) {
    const index = Math.round(samples * event.at)
    if (index >= outputLength) break
    const skip = index - Math.round(samples * Math.floor(event.at))
    const n = Math.min(outputLength, Math.round(samples * event.until)) - index
    if (n <= 0) continue
    const s = scenes.get(event.scene) ?? recall(library, p, event.scene)
    scenes.set(event.scene, s)
    const at = event.step % s.length!
    const track = position(s, 'track', event.step)
    const withFx = !!(s.fxSteps! & (1 << at)) && s.blend! > 0
    a.fill(0, 0, n)
    b.fill(0, 0, n)
    for (const lane of lanes) {
      if (s['mute' + lane] || !(maskAt(s, track, lane) & (1 << at))) continue
      const pad = s['pad' + lane]!,
        source = s['loop' + lane]!
      const file = pad
        ? f.sources.find(clip => clip.id === 'pad-' + pad)
        : (pool.get(source) ?? library.loop(source))
      if (!file || file.rate <= 0) continue
      if (!pad) pool.set(source, file)
      const frames = Math.min(file.left.length, file.right.length)
      if (frames < 1) continue
      // Pad lengths are snapped to the nearest binary phrase before manual speed correction.
      const phrase = s['phrase' + lane]!
      const original = pad
        ? 2 ** (phrase ? phrase + 1 : clamp(Math.round(Math.log2(frames / (file.rate * 0.12))), 0, 10))
        : 16
      const stride = frames / original
      const speed = 2 ** (s['speed' + lane]! - 1)
      const units = s.trim ? Math.min(original, s.length!) : original
      const limit = Math.min(frames, Math.max(1, Math.round(units * stride)))
      const start = ((event.step * speed) % units) * stride
      const coupled = s['pitch' + lane]
      const delta = coupled ? (speed * stride) / samples : file.rate / rate
      // In Slices mode the source can run out before the host step ends.
      const audible = coupled ? n : Math.min(n, Math.ceil((stride * speed) / delta) - skip)
      const reverse = s['reverse' + lane]
      const level = s['level' + lane]! / 100
      const pan = s['pan' + lane]! / 100
      const gainL = level * Math.min(1, 1 - pan)
      const gainR = level * Math.min(1, 1 + pan)
      const fx = withFx && s['fx' + lane]
      const edge = (s.smooth! * rate) / 1000
      const attack = (audible * s.attack!) / 100,
        hold = (audible * s.hold!) / 100
      const decay = (audible * s.decay!) / 100,
        release = (audible * s.release!) / 100
      const tone = s['tone' + lane]!
      const cutoff = tone < 0 ? 0.42 * 2 ** (tone / 13) : 0.0015 * 2 ** (tone / 13)
      const g = Math.tan(Math.PI * Math.min(0.44, cutoff))
      const q = 1.8 - s['res' + lane]! * 0.016
      const k = 1 / (1 + g * (g + q))
      let lowL = 0,
        bandL = 0,
        lowR = 0,
        bandR = 0
      for (let i = 0; i < audible; i++) {
        const pos = (start + (skip + i) * delta) % limit
        const point = reverse ? limit - 1 - pos : pos
        const j = Math.floor(point)
        const first = j < 0 ? limit - 1 : j,
          second = first === limit - 1 ? 0 : first + 1
        let l = file.left[first]! + (file.left[second]! - file.left[first]!) * (point - j)
        let r = file.right[first]! + (file.right[second]! - file.right[first]!) * (point - j)
        if (tone) {
          const v1 = (bandL + g * (l - lowL)) * k,
            v2 = lowL + g * v1
          bandL = 2 * v1 - bandL
          lowL = 2 * v2 - lowL
          l = tone < 0 ? v2 : l - q * v1 - v2
          const v3 = (bandR + g * (r - lowR)) * k,
            v4 = lowR + g * v3
          bandR = 2 * v3 - bandR
          lowR = 2 * v4 - lowR
          r = tone < 0 ? v4 : r - q * v3 - v4
        }
        let env = attack > 0 ? Math.min(1, i / attack) : 1
        if (i > hold) env *= decay > 0 ? clamp(1 - (i - hold) / decay) : 0
        if (release > 0) env *= Math.min(1, (audible - i) / release)
        if (edge > 0) env *= Math.min(1, i / edge, (audible - 1 - i) / edge)
        if (fx) {
          a[i] = a[i]! + l * gainL * env
          b[i] = b[i]! + r * gainR * env
        } else {
          left[index + i] = left[index + i]! + l * gainL * env
          right[index + i] = right[index + i]! + r * gainR * env
        }
      }
    }
    if (withFx) {
      const mix = s.blend! / 100
      const move = gesture(s.motionSeed!, position(s, 'motion', event.step))
      for (const [src, out] of [
        [a, left],
        [b, right],
      ] as const) {
        for (let i = 0; i < n; i++) out[index + i] = out[index + i]! + src[i]! * (1 - mix)
        applyGesture(s, move, event.step, rate, src, tmp, n)
        for (let i = 0; i < n; i++) out[index + i] = out[index + i]! + src[i]! * mix
      }
    }
  }
  const level = p.level! / 250,
    drive = p.punch! / 100
  let peak = 0
  const fall = Math.exp(-1 / (rate * 0.055))
  for (let i = 0; i < outputLength; i++) {
    const l = left[i]! * level,
      r = right[i]! * level
    peak = Math.max(peak * fall, Math.abs(l), Math.abs(r))
    const gain = drive ? (1 + 1.8 * drive) / (1 + Math.max(0, peak - 0.15) * 4 * drive) : 1
    left[i] = drive ? Math.tanh(l * gain) : clamp(l, -1, 1)
    right[i] = drive ? Math.tanh(r * gain) : clamp(r, -1, 1)
  }
}

const voices = ['Floor', 'Rattle', 'Shims', 'Pulse', 'Chimes', 'Flange', 'Pebble', 'Foam']
const cache = new Map<number, Source>()
function loop(index: number) {
  const prior = cache.get(index)
  if (prior) {
    cache.delete(index)
    cache.set(index, prior)
    return prior
  }
  const rate = 44100,
    frames = 5292
  const left = new Float32Array(frames * 16),
    right = new Float32Array(frames * 16)
  const voice = index % 8,
    bank = index >> 3
  // Put a separate attack under every slice, including the back half of
  // the bar. Each take retains its tuning, length and stereo movement.
  const take = recording([4, bank % 2 ? 5 : 14, 6, 2, 12, 15, 8, 13][voice]!)
  const onset = Math.max(0, take.left.findIndex(value => Math.abs(value) > 0.02) - 8)
  for (const step of steps) {
    const code = hash(99 * index + step)
    const gain = 0.64 + (code % 32) / 100
    const speed =
      (take.rate / rate) * (1 + bank * 0.016) * (1 + ((code >>> 4) % 7) * (voice === 0 ? 0.008 : 0.046))
    const decay = [8, 12, 22, 12, 8, 15, 20, 4][voice]! * (1 + (code % 9) * 0.04)
    for (let i = 0; i < frames; i++) {
      const t = i / rate
      const value =
        readTake(take, onset + i * speed) *
        Math.min(1, i / 18) *
        gain *
        Math.exp(-t * decay) *
        Math.min(1, (frames - 1 - i) / 128)
      const pan = voice === 0 ? 0 : 0.23 * Math.sin(t * 38 + step + bank)
      left[step * frames + i] = value * (1 - pan) * 0.82
      right[step * frames + i] = value * (1 + pan) * 0.82
    }
  }
  const clip = { id: 'octa-' + number(index), rate, left, right }
  cache.set(index, clip)
  if (cache.size > 16) cache.delete(cache.keys().next().value!)
  return clip
}

export const library: LoopLibrary = {
  id: 'octaslice',
  title: 'Octa Slice',
  accent: '#a5ffe7',
  surface: '#14222b',
  help: 'Eight loops run together. Open a gate to hear its place in the bar. Select a lane to shape the source, or paint the amber row for clocked effects.',
  snapshots: 32,
  loop,
  label: i => voices[i % 8] + ' ' + number(i >> 3),
  start: (snapshot, lane) => {
    const base = [0x1111, 0x1010, 0x4444, 0x0908, 0x2040, 0x8002, 0x0220, 0x4000]
    const choice = hash(19 * snapshot + lane)
    let gates = rotate(base[lane]!, snapshot === 0 || lane === 0 ? 0 : choice % 16)
    if (snapshot && lane > 0) gates ^= 1 << (choice % 16)
    return { loop: lane + 8 * ((snapshot * 3 + lane * 5 + Math.floor(snapshot / 16)) % 16), gates }
  },
  panel: ({ html, patch: p, change }) => html`<div class="octa-banks">
    <strong>TAKE ${number(p.snapshot!)}</strong>
    <button type="button" aria-label="Previous snapshot" @click=${() => change(loadSnapshot(library, p.snapshot! - 1))}>−</button>
    <button type="button" aria-label="Next snapshot" @click=${() => change(loadSnapshot(library, p.snapshot! + 1))}>+</button>
    <button type="button" @click=${() => change(loadSounds(library, p.snapshot! + 1))}>Next sounds</button>
    <button type="button" @click=${() => change(loadPattern(library, p.snapshot! + 1))}>Next pattern</button>
  </div>`,
}
export const device: Device = createDeck(library)

const hues = ['#f59a73', '#ffce72', '#bde689', '#67e5bf', '#61c5ed', '#a3afff', '#d4a3ed', '#ef98b7']
function panel(lib: LoopLibrary, state: Face) {
  const { html, svg, patch: p, change, tick } = state
  // Bank panels share the same lock policy for full and partial loads.
  // Explicit lane edits and scene recall stay independent of bank browsing.
  const changeBank: Face['change'] = (values, expected) => {
    const next = { ...values }
    for (const i of lanes) {
      if (!p['lock' + i]) continue
      delete next['loop' + i]
      delete next['gates' + i]
    }
    change(next, expected)
  }
  const lane = p.lane!
  const active = tick < 0 ? null : locate(p, tick, sceneKeys(p, state))
  const currentScene = active ? recall(lib, p, active.scene) : p
  const column = active ? active.step % currentScene.length! : -1
  const selectedTrack = position(currentScene, 'track', active?.step ?? -1)
  const selectedMotion = position(currentScene, 'motion', active?.step ?? -1)
  const movement = gesture(currentScene.motionSeed!, selectedMotion)
  const flip = (key: string, label: string, name = label) => html`<button type="button" aria-label=${name}
    aria-pressed=${Boolean(p[key])} @click=${() => change({ [key]: 1 - p[key]! })}>${label}</button>`
  const select = (key: string, label: string, list: string[], start = 0) => html`<label>${label}
    ${choiceMenu(html, { label, choices: list, min: start }, p[key]!, n => change({ [key]: n }))}</label>`
  const key = (name: string) => name + lane
  const volume = (name: string, label: string, signed = false) => html`<label class="octa-fader">${label}
    <input type="range" aria-label=${'Lane ' + number(lane) + ' ' + label} min=${signed ? -100 : 0} max=${name === 'res' ? 95 : 100}
      .value=${String(p[key(name)])} @input=${(e: Event) => change({ [key(name)]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
    <output>${p[key(name)]}</output></label>`
  const hit = (lane: number, step: number) =>
    !!((lane < 0 ? p.fxSteps! : maskAt(p, p.track!, lane)) & (1 << step))
  function paint(e: PointerEvent, first: boolean) {
    const group = e.currentTarget as HTMLElement
    if (first) {
      if (e.button !== 0) return
      group.setPointerCapture(e.pointerId)
      group.dataset.last = ''
    } else if (!group.hasPointerCapture(e.pointerId)) return
    const root = group.getRootNode() as ShadowRoot | Document
    const cell = root.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-octa-cell]')
    if (!cell || !group.contains(cell) || cell.dataset.octaCell === group.dataset.last) return
    const line = Number(cell.dataset.line),
      step = Number(cell.dataset.step)
    if (first) {
      group.dataset.paint = hit(line, step) ? 'off' : 'on'
      cell.focus({ preventScroll: true })
    }
    group.dataset.last = cell.dataset.octaCell!
    change(draw(p, line, step, group.dataset.paint === 'on'))
  }
  const row = (i: number) => {
    const title = i < 0 ? 'FX' : p['pad' + i] ? 'Pad ' + p['pad' + i] : lib.label(p['loop' + i]!)
    const locked = i >= 0 && !!p['lock' + i]
    return html`<div class="octa-row" style=${'--wire:' + (hues[i] ?? '#ffbb56')}
      ?data-muted=${i >= 0 && !!p['mute' + i]}>
      ${
        i < 0
          ? html`<strong>FX BUS</strong>`
          : html`<button class="octa-name" type="button"
        title=${title} aria-pressed=${lane === i} aria-label=${'Edit lane ' + number(i) + ' ' + title}
        @click=${() => change({ lane: i })}><b>${number(i)}</b> ${locked ? 'L · ' : ''}${title}</button>`
      }
      ${steps.map(
        step => html`<button type="button" data-octa-cell=${i + '/' + step} data-line=${i} data-step=${step}
        aria-label=${(i < 0 ? 'Effect' : 'Lane ' + number(i)) + ' step ' + number(step)}
        aria-pressed=${hit(i, step)} aria-disabled=${locked}
        ?data-cursor=${step === column} ?data-out=${step >= p.length!}
        @click=${(e: MouseEvent) => {
          if (!e.detail) change(draw(p, i, step, !hit(i, step)))
        }}>${i < 0 ? step + 1 : ''}</button>`,
      )}
    </div>`
  }
  const memories = (name: string, label: string) => {
    const current = name === 'track' ? selectedTrack : selectedMotion
    return html`<div class="octa-memory"><div class="octa-line">
      <strong>${label} · ${number(current)}</strong>
      ${flip(name + 'Rec', 'Rec', 'Record ' + label)}
      ${flip(name + 'Play', 'Play', 'Play ' + label)}
    </div>
    <div class="octa-points">${slots.map(i => {
      const play = () => change(selectSlot(p, name, i, state.now?.() ?? tick))
      const end = () => {
        if (!p.pin) change({ [name]: 8 })
      }
      return html`<button type="button" aria-label=${label + ' position ' + number(i)}
        aria-pressed=${p[name] === i} ?data-current=${current === i}
        @pointerdown=${(e: PointerEvent) => {
          if (e.button !== 0) return
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          play()
        }} @lostpointercapture=${end}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault()
          if (!e.repeat) play()
        }}
        @keyup=${(e: KeyboardEvent) => {
          if (e.key === ' ' || e.key === 'Enter') end()
        }}
        @click=${(e: MouseEvent) => {
          if (!e.detail) play()
        }}
      >${i + 1}</button>`
    })}</div></div>`
  }
  const options = (n: number) => range(n).map(i => String(i + 1))
  const meter = lanes.map(i => {
    const mask = currentScene['mute' + i] ? 0 : maskAt(currentScene, selectedTrack, i)
    const trace = steps
      .map(j => 'M' + (5 + j * 6) + ' ' + (i * 5 + 4) + 'v' + (mask & (1 << j) ? -4 : -0.7))
      .join(' ')
    return svg`<path d=${trace} stroke=${hues[i]} stroke-width="4" />`
  })
  return html`
    <style>${skin}</style>
    ${lib.panel({ ...state, change: changeBank })}
    <section class="octaslice" aria-label=${lib.title + ' gate console'} style=${'--wire:' + hues[lane]}>
      <div class="octa-head">
        <div><strong>8 × 16</strong><span>SCENE ${number(active?.scene ?? p.scene!)}</span></div>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          ${meter}${column >= 0 ? svg`<rect x=${2 + column * 6} y="0" width="5" height="40" fill="#fff" opacity=".45"/>` : null}
        </svg>
        <div><strong>${column < 0 ? '––' : number(column)}</strong><span>${state.tempo} BPM</span></div>
      </div>
      <div class="octa-line">
        ${flip('poly', p.poly ? 'Poly' : 'Mono', 'Polyphonic drawing')}
        ${flip('trim', 'Trim')}
        ${select('length', 'Steps', options(16), 1)}
        ${select('region', 'From', options(16))}
        ${select('span', 'Span', options(16), 1)}
        <button type="button" @click=${() => change(arrange(p, 'left'))}>Shift −</button>
        <button type="button" @click=${() => change(arrange(p, 'right'))}>Shift +</button>
        <button type="button" @click=${() => change(arrange(p, 'clear'))}>Clear</button>
      </div>
      <div class="octa-matrix"
        @pointerdown=${(e: PointerEvent) => {
          if ((e.target as Element).matches('[data-octa-cell]')) paint(e, true)
        }}
        @pointermove=${(e: PointerEvent) => paint(e, false)}>
        ${row(-1)}${lanes.map(row)}
      </div>
      <div class="octa-channel">
        <div class="octa-line"><strong>${number(lane)}</strong>
          ${select(
            key('loop'),
            'Loop',
            range(128).map(i => number(i) + ' · ' + lib.label(i)),
          )}
          ${select(key('pad'), 'Pad', ['Off', ...options(16)])}
          ${p[key('pad')] ? select(key('phrase'), 'Pad steps', ['Auto', '4', '8', '16', '32', '64']) : null}
          ${flip(key('lock'), 'Lock')}${flip(key('mute'), 'Mute')}${flip(key('fx'), 'FX')}
          ${flip(key('reverse'), 'Reverse')}
          ${select(key('speed'), 'Speed', ['½', '1', '2'])}
          ${flip(key('pitch'), p[key('pitch')] ? 'Rate' : 'Slices', 'Follow rate')}
        </div>
        <div class="octa-faders">${volume('level', 'Level')}${volume('pan', 'Pan', true)}
          ${volume('tone', 'LP · HP', true)}${volume('res', 'Q')}</div>
      </div>
      <div class="octa-line">
        <strong>Vary</strong>${flip('varyLoops', 'Loops')}${flip('varyPattern', 'Gates')}${flip('varyFx', 'FX')}
        <button type="button" @click=${() => change(mutate(p))}>Roll</button>
        <button type="button" @click=${() => change({ motionSeed: (p.motionSeed! + 1) & 65535 })}>New movements</button>
      </div>
      <div class="octa-path" aria-label="Current signal order">
        ${movement.order.map(
          i => html`<span ?data-active=${column >= 0 && (currentScene.fxSteps! & (1 << column)) && currentScene['send' + i]}>
          ${fxNames[i]} <b>${currentScene['send' + i]}%</b>
        </span>`,
        )}
      </div>
      <div class="octa-takes">${memories('track', 'Gates')}${memories('motion', 'Gesture')}</div>
      <div class="octa-line">
        ${flip('pin', 'Pin')}${flip('single', p.single ? 'Single' : 'All', 'Edit one position')}
        ${select('copyFrom', 'Source', options(17))}
        <button type="button" @click=${() => change(arrange(p, 'copy'))}>Copy gates</button>
        ${select('cycle', 'Cycle', options(32), 1)}${select('sync', 'Sync', ['1', '2', '4'])}
        <strong>${number(tick < 0 ? p.cursor! : Math.floor(tick) % p.cycle!)}</strong>
      </div>
      <div class="octa-line">
        <strong>Scenes</strong>${lanes.map(
          i => html`<button type="button"
          aria-label=${'Edit scene ' + number(i)} aria-pressed=${p.scene === i} ?data-current=${active?.scene === i}
          @click=${() => change(sceneChange(lib, p, i))}>${i + 1}</button>`,
        )}
        ${select('target', 'To', options(8))}
        <button type="button" @click=${() => change(savedScene(p, p.target!))}>Store scene</button>
      </div>
      <div class="octa-line">
        ${flip('song', 'Chain')}${select('sceneSpan', 'Length', options(16), 1)}
        ${select('count', 'Count', options(8), 1)}
        ${lanes.slice(0, p.count!).map(
          i => html`<button type="button" aria-label=${'Chain position ' + number(i) + ', scene ' + number(p['order' + i]!)}
          ?data-current=${p.song && tick >= 0 && Math.floor(tick / p.sceneSpan!) % p.count! === i}
          @click=${() => change({ ['order' + i]: (p['order' + i]! + 1) % 8 })}>${p['order' + i]! + 1}</button>`,
        )}
      </div>
    </section>`
}

const skin = `
.octaslice,.octa-banks{
  font:600 12px/1.25 system-ui,sans-serif;color:#e9f6f6;
  background:linear-gradient(130deg,#45525a70,transparent 42%),var(--surface);
  border:1px solid #03070b;border-radius:6px;
  box-shadow:inset 0 1px #fff5,inset 0 -2px #0005,0 2px 3px #0008;
  padding:clamp(5px,1cqi,10px);min-width:0;
}
.octaslice{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.octa-banks,.octaslice .octa-line{
  display:flex;align-items:center;gap:5px;flex-wrap:wrap;
}
.octa-banks{
  margin-bottom:6px;
  background:linear-gradient(90deg,#31211a 0%,#442b1c91 25%,#211811 70%),var(--cascade) center / cover;
}
.octaslice strong,.octa-banks strong{font:bold 12px/1.15 monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--light)}
.octa-banks strong{font-size:16px;color:#ffd39c;margin-right:auto;text-shadow:0 2px 2px #000}
.octaslice button,.octaslice :is(select, music-dropdown),.octa-banks button{
  font:700 11px/1.1 system-ui,sans-serif;min-width:26px;min-height:28px;
  background:linear-gradient(#43535c,#2d383e 52%,#1c252b 53%,#343d42);
  border:1px solid #05090c;color:#f4f6f7;padding:5px 7px;border-radius:3px;
  box-shadow:inset 0 1px #ffffff40,0 1px #ffffff26,0 1px 2px #0009;
}
.octaslice button[aria-pressed="true"]{
  color:#0b171b;background:linear-gradient(#ffffff55,transparent 52%,#0002),var(--light);
  box-shadow:inset 0 1px #ffffffe0,0 0 5px #8dffd830;
}
.octaslice button[data-current]{border-bottom:3px solid #ffb459}
.octaslice button:hover,.octa-banks button:hover,.octaslice :is(select, music-dropdown):hover{border-color:#fbfaff}
.octaslice button:focus-visible,.octaslice :is(select, music-dropdown):focus-visible,.octaslice input:focus-visible{
  outline:2px solid #fff;outline-offset:1px;z-index:1
}
.octaslice label{display:flex;align-items:center;gap:4px;min-width:0;font-size:11px;color:#d3e0e8}
.octaslice :is(select, music-dropdown){--drop-focus:#fff;background:#0b171c;font-family:monospace;color:var(--light);max-width:100%;min-width:0;padding-inline:4px}
.octaslice .octa-head{
  display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:7px;
  padding:6px 10px;background:
    repeating-linear-gradient(#0002 0 1px,transparent 1px 3px),
    linear-gradient(90deg,#061115 8%,#0611153b 44%,#061115 92%),var(--cascade) 50% 45% / 260px auto no-repeat,#061115;
  border-radius:5px;border:1px solid #020304;box-shadow:inset 0 3px 8px #000d,0 1px 1px #fff4
}
.octaslice .octa-head div{display:grid;gap:3px;text-align:center}
.octaslice .octa-head strong{font:italic 900 clamp(18px,3.3cqi,36px)/1 Arial,sans-serif;letter-spacing:-.06em}
.octaslice .octa-head span{font:11px/1.2 monospace;color:#ffc072}
.octaslice .octa-head svg{width:100%;height:62px;filter:drop-shadow(0 1px 2px #030b0f)}
.octaslice .octa-matrix{
  display:grid;gap:3px;padding:4px;background:#070d12;border:1px solid #050608;
  box-shadow:inset 0 2px 4px #000,0 1px #fff3;border-radius:5px;user-select:none;
}
.octaslice .octa-row{
  display:grid;grid-template-columns:minmax(78px,16%) repeat(16,minmax(0,1fr));gap:3px;
}
.octaslice .octa-row strong{align-self:center;text-align:center;color:var(--wire)}
.octaslice .octa-row .octa-name{
  min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:left;
  border-inline-start:3px solid var(--wire);background:linear-gradient(#303b3f,#1b2328);color:var(--wire);
}
.octaslice .octa-row .octa-name[aria-pressed=true]{
  color:#101517;background:linear-gradient(#fff5,transparent 55%),var(--wire)
}
.octaslice .octa-row button[data-octa-cell]{
  min-width:0;min-height:25px;padding:0;touch-action:none;color:#cdd8da;
  background:linear-gradient(#202d33,#152126);border:1px solid #0f171c;border-radius:2px;
  font:700 11px/1 monospace;box-shadow:inset 0 1px #ffffff19;
}
.octaslice .octa-row button[data-octa-cell]:nth-child(4n+2){border-left:2px solid #8b989b80}
.octaslice .octa-row button[data-octa-cell][aria-pressed=true]{
  background:linear-gradient(#fff6,transparent 10% 45%,#0001 45% 83%,#0003 83%),var(--wire);
  color:#0b1418;border-color:var(--wire);box-shadow:inset 0 0 3px #fff5,0 0 6px color-mix(in srgb,var(--wire) 27%,transparent);
}
.octaslice .octa-row button[data-octa-cell][data-cursor]{outline:1px solid white;outline-offset:-3px}
.octaslice .octa-row[data-muted] button[data-octa-cell],.octaslice .octa-row button[data-out]{opacity:.45}
.octaslice .octa-channel{
  padding:6px 7px;background:#0d1519a8;border-left:3px solid var(--wire);box-shadow:0 1px #fff3;display:grid;gap:6px;
}
.octaslice .octa-channel strong{color:var(--wire)}
.octaslice .octa-channel label:first-of-type{flex:1 1 155px}
.octaslice .octa-channel :is(select, music-dropdown){flex:1}
.octaslice .octa-faders{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(157px,100%),1fr));gap:6px}
.octaslice .octa-fader input{min-width:0;width:0;flex:1;accent-color:var(--wire);min-height:26px}
.octaslice .octa-fader output{min-width:4ch;text-align:right;font:12px monospace;color:var(--wire)}
.octaslice .octa-path{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px}
.octaslice .octa-path span{padding:4px;text-align:center;background:#0b151b;border-top:1px solid #c3d2e459;color:#e2eaed;font:11px monospace}
.octaslice .octa-path b{color:#ffc573}
.octaslice .octa-path [data-active]{background:#72472c;border-color:#ffca77}
.octaslice .octa-takes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(395px,100%),1fr));gap:6px}
.octaslice .octa-memory{display:grid;gap:6px;padding:5px;background:#091113b8;border-radius:4px;box-shadow:inset 0 1px #000b,0 1px #fff3}
.octaslice .octa-memory strong{margin-right:auto}
.octaslice .octa-points{display:grid;grid-template-columns:repeat(17,minmax(0,1fr));gap:2px}
.octaslice .octa-points button{padding-inline:0;min-width:0;font:700 11px monospace}
.octaslice .octa-points button:nth-child(9){border-top:2px solid var(--light)}
@container (width < 605px){
  .octaslice .octa-path{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@container (width < 485px){
  .octaslice .octa-row{grid-template-columns:minmax(58px,22%) repeat(8,minmax(0,1fr));gap:2px}
  .octaslice .octa-row>:first-child{grid-row:span 2}
  .octaslice .octa-row .octa-name{white-space:normal;padding:3px;font-size:10px}
  .octaslice .octa-row .octa-name b{display:block}
  .octaslice .octa-line{gap:4px}
  .octaslice .octa-points{grid-template-columns:repeat(9,minmax(0,1fr))}
  .octaslice .octa-head{padding-inline:5px}
}
`
