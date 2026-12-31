import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

const lanes = [0, 1, 2, 3]
const eight = Array.from({ length: 8 }, (_, i) => i)
const cells = Array.from({ length: 32 }, (_, i) => i)
const limit = (x: number) => Math.max(0, Math.min(1, x))

// Four normalized dial values travel together. Exact integers keep the patch compact.
// Each ancestry digit is zero for a seed or mutation and 1..32 for a surviving parent.
const pack = (digits: number[], base: number) => digits.reduceRight((tail, digit) => tail * base + digit, 0)
const digit = (value: number, base: number, lane: number) => Math.floor(value / base ** lane) % base
export const gene = (p: Patch, id: number, lane: number) => digit(p[`cell${id}`]!, 101, lane) / 100
export const origin = (p: Patch, id: number, lane: number) => digit(p[`from${id}`]!, 33, lane) - 1
export const pinned = (p: Patch) =>
  cells.filter(i => i < p.rows! * 8 && (p[`pins${Math.floor(i / 8)}`]! & (1 << (i % 8))) !== 0).slice(0, 8)

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function seedPool(p: Patch, centers: number[]): Patch {
  const random = randomSequence(p.seed!)
  const changes: Patch = {
    rows: 1,
    selected: 0,
    generation: 0,
    mode: 0,
    pins0: 129,
    pins1: 0,
    pins2: 0,
    pins3: 0,
  }
  for (const id of cells) {
    changes[`cell${id}`] =
      id < 8
        ? pack(
            lanes.map(lane => {
              const center = centers[lane] ?? 0.5
              const low = p[`lo${lane}`]! / 100,
                high = p[`hi${lane}`]! / 100
              const relative = high === low ? 0.5 : limit((center - low) / (high - low))
              return Math.round(100 * relative + (random() - relative) * p.spread!)
            }),
            101,
          )
        : 0
    changes[`from${id}`] = 0
    changes[`weight${id}`] = 1
  }
  return changes
}

export function breed(p: Patch): Patch {
  const parents = pinned(p)
  if (!parents.length) return {}
  // The original uniform draw is unchanged until the user weights a pin.
  const choices = parents.flatMap(id => Array<number>(p['weight' + id] ?? 1).fill(id))
  const generation = (p.generation! + 1) % 100000
  const random = randomSequence(p.seed! + Math.imul(generation, 105943))
  const rows = Math.min(4, p.rows! + 1),
    start = (rows - 1) * 8
  const changes: Patch = { rows, selected: start, generation, mode: 0 }
  const shift = p.rows === 4 ? 8 : 0
  if (shift) {
    for (let i = 0; i < 24; i++) {
      changes[`cell${i}`] = p[`cell${i + 8}`]!
      changes[`weight${i}`] = p[`weight${i + 8}`] ?? 1
      changes[`from${i}`] = pack(
        lanes.map(lane => Math.max(0, origin(p, i + 8, lane) + 1 - shift)),
        33,
      )
    }
    for (let i = 0; i < 3; i++) changes[`pins${i}`] = p[`pins${i + 1}`]!
  }
  changes[`pins${rows - 1}`] = 0
  for (const column of eight) {
    const ancestry: number[] = []
    const genes = lanes.map(lane => {
      const parent = choices[Math.floor(random() * choices.length)]!
      const mutate = random() * 100 < p.mutation!
      ancestry.push(mutate ? 0 : Math.max(0, parent + 1 - shift))
      const value = !mutate
        ? gene(p, parent, lane)
        : p.method === 0
          ? random()
          : gene(p, parent, (lane + 1) % 4)
      return Math.round(value * 100)
    })
    changes[`cell${start + column}`] = pack(genes, 101)
    changes[`weight${start + column}`] = 1
    changes[`from${start + column}`] = pack(ancestry, 33)
  }
  // Preserve the ability to continue when the last pinned parent rolls out of history.
  if (shift && parents.every(id => id < 8)) changes.pins3 = 1
  return changes
}

export function undoBrood(p: Patch): Patch {
  if (p.rows === 1) return {}
  const rows = p.rows! - 1
  const next: Patch = {
    rows,
    generation: Math.max(0, p.generation! - 1),
    mode: 0,
    selected: (rows - 1) * 8,
    [`pins${rows}`]: 0,
  }
  if (!pinned({ ...p, ...next }).length) next[`pins${rows - 1}`] = 1
  return next
}

export function position(p: Patch, tick: number, barSteps = 16) {
  const ids = pinned(p)
  const selected = Math.min(p.selected!, p.rows! * 8 - 1)
  if (p.mode === 0 || !ids.length) return { a: selected, b: selected, f: 0 }
  const walk = p.mode === 1
  const location = walk
    ? Math.max(0, tick) / [1, 2, 4, 8, barSteps][p.period!]!
    : (p.mix! * (ids.length - 1)) / 100
  const step = Math.floor(location)
  const a = ids[step % ids.length]!,
    b = ids[(step + 1) % ids.length]!
  const t = location - step
  const f = walk ? t + ((t * t * (3 - 2 * t) - t) * p.ease!) / 100 : t
  return { a, b, f }
}

export function level(p: Patch, tick: number, lane: number, barSteps = 16) {
  const hold = p[`hold${lane}`]!
  if (hold >= 0) return hold / 100
  const { a, b, f } = position(p, tick, barSteps)
  const value = gene(p, a, lane) * (1 - f) + gene(p, b, lane) * f
  const low = p[`lo${lane}`]!,
    high = p[`hi${lane}`]!
  return limit((low + (high - low) * value) / 100)
}

const dial = (key: string, label: string, max: number, value: number, hidden = false, min = 0): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  hidden,
})
// A library belongs to the patch. The rolling population never edits it.
// Reserve zero for an empty slot. An all-zero candidate is a valid parent.
export const library = eight
const labelWords = [0, 1, 2, 3]
const titleKey = (slot: number, word: number) => 'archive' + slot + 'Label' + word
const soundKey = (slot: number, key: string) => 'archive' + slot + '_' + key
const stored = (slot: number) => 'archive' + slot
const current = (p: Patch) => Math.min(p.selected!, p.rows! * 8 - 1)

export function libraryDials(sound: Dial[] = []): Dial[] {
  const fields = [
    ...cells.map(id => dial('weight' + id, 'Parent ' + (id + 1) + ' weight', 8, 1, true, 1)),
    dial('archiveSlot', 'Parent slot', 7, 0, true),
    ...library.flatMap(slot => [
      dial(stored(slot), 'Parent ' + (slot + 1), 101 ** 4, 0, true),
      ...labelWords.map(i =>
        dial(titleKey(slot, i), 'Parent ' + (slot + 1) + ' name ' + (i + 1), 2 ** 48 - 1, 0, true),
      ),
      ...sound.map(d =>
        dial(soundKey(slot, d.key), 'Parent ' + (slot + 1) + ' ' + d.label, d.max, d.value, true, d.min),
      ),
    ]),
  ]
  return fields.map(field => ({ ...field, extension: true, actionOnly: true }))
}

export function nameParent(slot: number, name: string) {
  // Three UTF-16 units fit in an exact patch integer.
  const label = name.trim().slice(0, 12)
  return Object.fromEntries(
    labelWords.map(word => [
      titleKey(slot, word),
      pack(
        [0, 1, 2].map(i => label.charCodeAt(3 * word + i) || 0),
        65536,
      ),
    ]),
  )
}

export function parentName(p: Patch, slot: number) {
  const codes = labelWords.flatMap(word => [0, 1, 2].map(i => digit(p[titleKey(slot, word)]!, 65536, i)))
  return String.fromCharCode(...codes.filter(code => code >= 32)).trim()
}

export function occupied(p: Patch, slot = p.archiveSlot!) {
  return !!p[stored(slot)]
}

export function saveParent(p: Patch, sound: readonly string[] = []): Patch {
  const slot = p.archiveSlot!
  const change: Patch = { [stored(slot)]: p['cell' + current(p)]! + 1 }
  for (const key of sound) change[soundKey(slot, key)] = p[key]!
  return change
}

export function recallSound(p: Patch, sound: readonly string[]): Patch {
  if (!occupied(p)) return {}
  return Object.fromEntries(sound.map(key => [key, p[soundKey(p.archiveSlot!, key)]!]))
}

export function recallParent(p: Patch): Patch {
  if (!occupied(p)) return {}
  return replaceCandidate(p, p[stored(p.archiveSlot!)]! - 1)
}

// Capture a rack's saved target values in the selected cell. Reverse each
// output range independently. Unmapped or fixed lanes keep their own genes.
export function collect(p: Patch, targets: readonly (number | undefined)[]) {
  const id = current(p)
  const code = pack(
    lanes.map(i => {
      const value = targets[i]
      const low = p['lo' + i]!,
        high = p['hi' + i]!
      if (value === undefined || high === low) return digit(p['cell' + id]!, 101, i)
      return Math.round(100 * limit((100 * value - low) / (high - low)))
    }),
    101,
  )
  return replaceCandidate(p, code)
}

export function replaceCandidate(p: Patch, code: number, ancestry = 0): Patch {
  const id = current(p)
  const change: Patch = { ['cell' + id]: code, ['from' + id]: ancestry }
  if ('mode' in p) change.mode = 0
  // An imported candidate has no lineage in this pool. Do not leave
  // descendants pointing at traits their apparent parent never had.
  for (let child = id + 1; child < p.rows! * 8; child++) {
    const row = lanes.map(i => {
      const parent = origin(p, child, i)
      return parent === id && digit(code, 101, i) !== digit(p['cell' + child]!, 101, i) ? 0 : parent + 1
    })
    const next = pack(row, 33)
    if (next !== p['from' + child]) change['from' + child] = next
  }
  return change
}

const dials: Dial[] = [
  ...libraryDials(),
  { ...dial('mutation', 'Mutate %', 100, 22), actionOnly: true },
  { ...dial('method', 'Mutation', 1, 0), actionOnly: true, choices: ['Random', 'Copy next'] },
  { ...dial('spread', 'Seed spread %', 100, 100), actionOnly: true },
  { ...dial('seed', 'Seed', 999, 73, false, 1), actionOnly: true },
  { ...dial('period', 'Sweep span', 4, 2), choices: ['1/16', '1/8', '1/4', '1/2', '1 bar'] },
  dial('ease', 'Sweep ease %', 100, 84),
  dial('mix', 'Blend %', 100, 50, true),
  dial('rows', 'Rows', 4, 1, true, 1),
  dial('selected', 'Audition', 31, 0, true),
  dial('mode', 'Playback', 2, 1, true),
  dial('generation', 'Generation', 99999, 0, true),
  ...lanes.flatMap(i => [
    dial(`lo${i}`, `Range start ${i + 1}`, 100, 0, true),
    dial(`hi${i}`, `Range end ${i + 1}`, 100, 100, true),
    dial(`hold${i}`, `Hold value ${i + 1}`, 100, -1, true, -1),
    dial(`pins${i}`, `Parents row ${i + 1}`, 255, 0, true),
  ]),
  ...cells.flatMap(i => [
    dial(`cell${i}`, `Candidate ${i + 1}`, 101 ** 4 - 1, 0, true),
    dial(`from${i}`, `Ancestry ${i + 1}`, 33 ** 4 - 1, 0, true),
  ]),
]

function garden(settings: Patch, pins: number[]): Patch {
  const p: Patch = { ...Object.fromEntries(dials.map(d => [d.key, d.value])), ...settings }
  Object.assign(p, seedPool(p, []))
  for (const [row, mask] of pins.entries()) {
    p[`pins${row}`] = mask
    if (row + 1 < pins.length) Object.assign(p, breed(p))
  }
  return { ...p, mode: 1, selected: 0 }
}

const glade = garden({}, [5, 24, 66])
const rapids = garden(
  { seed: 615, mutation: 48, method: 1, period: 0, ease: 0, lo1: 95, hi1: 24 },
  [17, 48, 129, 36],
)
const tide = garden(
  { seed: 179, mutation: 9, spread: 66, period: 4, ease: 100, lo0: 20, hi0: 84, lo3: 31, hi3: 71 },
  [64, 34],
)
export const device: Module = {
  id: 'spawning',
  title: 'Spawning Pool',
  kind: 'modulator',
  accent: '#e2cb82',
  help: 'Selected combinations of four control values breed new variations and blend over time.',
  dials: dials.map(d => ({ ...d, value: glade[d.key]! })),
  presets: [
    { name: 'Fireflies', patch: glade },
    { name: 'Rapid crossing', patch: rapids },
    { name: 'Tidal gardens', patch: tide },
  ],
  modulate: (p, tick, lane, _samples, _target, _attack, barSteps) => level(p, tick, lane, barSteps),
}
