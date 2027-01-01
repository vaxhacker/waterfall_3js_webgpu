import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { padSource, noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type {
  AudioFrame,
  Control,
  Device,
  Dial,
  Face,
  Hit,
  Patch,
  Source,
} from '@waterfallmusic/sdk/devices/types'

const indexes = Array.from({ length: 8 }, (_, i) => i)
const slots = ['Slate', ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const positions = [0, 4, 1, 7, 2, 6, 3, 5]
const tones = ['Veiled', 'Soft', 'Clear', 'Open']
const steps = [0.5, 1, 2, 4]
const TAU = 2 * Math.PI
const clamp = (x: number, hi: number) => Math.max(0, Math.min(hi, x))
const pick = (key: string, label: string, choices: string[], value: number): Dial => ({
  key,
  label,
  choices,
  advanced: /^(?:mark|take|ink|edit|pencil)/.test(key),
  min: 0,
  max: choices.length - 1,
  step: 1,
  value,
})
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})

// A single address stores a hit's position, repeats and pencil lock. Rests keep their position.
function point(value: number) {
  return { x: value % 8, y: Math.floor(value / 8) % 5, locked: value >= 40 }
}
function pointName(value: number) {
  const { x, y, locked } = point(value)
  return (locked ? 'Pinned · ' : '') + (x + 1) + (y ? ' × ' + y : ' · Rest')
}
const strokeNames = Array.from({ length: 80 }, (_, i) => pointName(i))
const shading = Array.from(
  { length: 16 },
  (_, i) => tones[i % 4] + ' · ' + 25 * (1 + Math.floor(i / 4)) + '%',
)
function pattern(hits: number[], ink: number[]): Patch {
  return Object.fromEntries(
    indexes.flatMap(i => [
      ['mark' + i, hits[i]!],
      ['ink' + i, ink[i]!],
    ]),
  )
}
const dials: Dial[] = [
  pick('source', 'Main sound', slots, 0),
  pick('trigger', 'Read path', ['Clock', 'Keys 60–67'], 0),
  pick('division', 'Cell length', ['1/32', '1/16', '1/8', '1/4'], 1),
  dial('span', 'Slice cycle', 1, 8, 8, 'cells'),
  dial('rhythm', 'Repeat cycle', 1, 8, 8, 'cells'),
  dial('tail', 'Tail', 5, 100, 84, '%'),
  pick('slices', 'Pad slices', ['Equal regions', 'Strongest attacks'], 0),
  pick('warp', 'Duration', ['Natural', 'Fit gate'], 0),
  dial('snap', 'Attack snap', 0, 100, 100, '%'),
  dial('resonance', 'Resonance', 0, 95, 30, '%'),
  dial('width', 'Stereo scatter', 0, 100, 44, '%'),
  pick('pitchMode', 'Pitch source', ['Original', 'Shift', 'Note', 'Note + shift'], 3),
  dial('shift', 'Shift', -24, 24, 0, 'st'),
  dial('fine', 'Fine', -100, 100, 0, 'ct'),
  pick('shape', 'Pitch motion', ['Off', 'Sine', 'Triangle', 'Square', 'Sweep'], 4),
  dial('depth', 'Motion depth', 0, 24, 3, 'st'),
  dial('period', 'Motion cycle', 1, 16, 2, 'steps'),
  pick('restart', 'Motion phase', ['Clock', 'Each strike'], 1),
  pick('gestures', 'Controller input', ['Off', 'CC 16 + 17'], 0),
  pick(
    'edit',
    'Selected cell',
    indexes.map(i => String(i + 1)),
    0,
  ),
  pick('pencil', 'Pencil', ['Point', 'Trace'], 0),
  ...indexes.map(i =>
    pick('mark' + i, 'Point ' + (i + 1), strokeNames, positions[i]! + [1, 2, 1, 3, 1, 1, 2, 4][i]! * 8),
  ),
  ...indexes.map(i => pick('ink' + i, 'Shade ' + (i + 1), shading, [15, 6, 14, 7, 13, 11, 8, 6][i]!)),
  ...indexes.map(i => pick('take' + i, 'Sound ' + (i + 1), ['Main', ...slots], 0)),
]

// A bounded transient scan. Keep one onset per region to preserve the ordering of the touch surface.
interface Material {
  source: Source
  starts: number[]
}
function analyze(source: Source, snap: number): Material {
  const n = Math.min(source.left.length, source.right.length)
  const window = Math.max(1, Math.round(source.rate * 0.003))
  const starts = indexes.map(i => {
    const lo = Math.floor((i * n) / 8),
      hi = Math.floor(((i + 1) * n) / 8)
    let chosen = lo,
      best = 0,
      previous = 0
    const hop = Math.max(window, Math.ceil((hi - lo) / 512))
    const stride = Math.max(1, Math.floor(hop / 96))
    for (let j = lo; j < hi; j += hop) {
      let energy = 0
      const end = Math.min(j + hop, hi)
      for (let k = j; k < end; k += stride) {
        const l = source.left[k]!,
          r = source.right[k]!
        energy += l * l + r * r
      }
      energy /= Math.ceil((end - j) / stride)
      const rise = energy - previous
      if (rise > best) {
        best = rise
        chosen = j
      }
      previous = energy
    }
    return lo + Math.round((chosen - lo) * snap * 0.01)
  })
  return { source, starts }
}

// Find attacks across the whole pad before assigning them to keys. A
// cluster can occupy several keys even if it falls in a single eighth.
// Keep the eight strongest separated rises in chronological order.
function attacks(source: Source, snap: number): Material {
  const n = Math.min(source.left.length, source.right.length)
  const hop = Math.max(1, Math.round(source.rate * 0.003), Math.ceil(n / 8192))
  const gap = Math.max(2 * hop, Math.round(source.rate * 0.018))
  const rises: { at: number; strength: number }[] = []
  let prior = 0,
    peak = 0
  for (let start = 0; start < n; start += hop) {
    let sum = 0
    const stop = Math.min(start + hop, n)
    for (let i = start; i < stop; i++) sum += source.left[i]! ** 2 + source.right[i]! ** 2
    const energy = sum / (stop - start)
    const rise = energy - prior
    if (rise > 0) rises.push({ at: start, strength: rise })
    prior = energy
    peak = Math.max(peak, energy)
  }
  const points: number[] = []
  for (const { at, strength } of rises.sort((a, b) => b.strength - a.strength)) {
    if (strength < 0.08 * peak || points.length === 8) break
    if (points.every(other => Math.abs(other - at) >= gap)) points.push(at)
  }
  if (!points.length) return analyze(source, snap)
  points.sort((a, b) => a - b)
  const starts = points.map((at, i) => Math.floor(((n * i) / 8) * (1 - snap / 100) + (at * snap) / 100))
  return { source, starts }
}

// Stereo overlap-add. Advance the slice according to the gate, and read
// each grain at the selected pitch. Both channels share the same offsets.
// Compare a bounded set of overlap samples around the target to line up
// periodic waveforms. No lookup may cross into the next attack.
function matchGrain(
  s: Source,
  first: number,
  end: number,
  from: number,
  target: number,
  step: number,
  span: number,
) {
  const radius = Math.min(Math.floor(0.005 * s.rate), Math.floor((end - first) / 4))
  const stride = Math.max(1, Math.ceil(radius / 48))
  const last = Math.max(first, end - Math.ceil(2 * span * step))
  let best = Infinity,
    chosen = Math.max(first, Math.min(last, Math.round(target)))
  for (let k = -radius; k <= radius; k += stride) {
    const start = Math.round(target) + k
    if (start < first || start > last) continue
    let error = 0
    for (let i = 0; i < 16; i++) {
      const delta = Math.floor((i * span * step) / 16)
      const a = Math.min(end - 1, Math.floor(from) + delta),
        b = Math.min(end - 1, start + delta)
      error += (s.left[a]! - s.left[b]!) ** 2 + (s.right[a]! - s.right[b]!) ** 2
    }
    error += 1e-6 * Math.abs(k)
    if (error < best) {
      best = error
      chosen = start
    }
  }
  return chosen
}

// Eight recorded attacks laid out on an evenly sliced strip.
function slate(): Material {
  const rate = 24000,
    size = Math.round(rate * 0.28)
  const left = new Float32Array(size * 8),
    right = new Float32Array(left.length)
  for (const i of indexes) {
    const take = recording([4, 5, 8, 7, 6, 15, 9, 13][i]!)
    const pan = ((i % 3) - 1) * 0.16
    for (let j = 0; j < size; j++) {
      const x = readTake(take, (j * take.rate) / rate) * Math.min(1, (size - 1 - j) / 92)
      left[i * size + j] = x * (1 - pan)
      right[i * size + j] = x * (1 + pan)
    }
  }
  return { source: { id: 'slate', rate, left, right }, starts: indexes.map(i => i * size) }
}
let plates: Material | undefined
// Build a small peak strip once for the internal sounds, without retaining a host recording.
let peaks: string[] | undefined
function plateArt() {
  if (peaks) return peaks
  plates ??= slate()
  const { source, starts } = plates
  peaks = starts.map((start, i) => {
    const n = (starts[i + 1] ?? source.left.length) - start
    let path = ''
    for (let k = 0; k < 64; k++) {
      let peak = 0
      for (let j = start + Math.floor((k * n) / 64); j < start + Math.floor(((k + 1) * n) / 64); j++)
        peak = Math.max(peak, Math.abs(source.left[j]!), Math.abs(source.right[j]!))
      const amp = Math.min(16, Math.round(23 * peak))
      path += 'M' + (k * 2 + 1) + ' ' + (17 - amp) + 'v' + (1 + 2 * amp)
    }
    return path
  })
  return peaks
}
function modulation(shape: number, t: number) {
  const a = t - Math.floor(t)
  switch (shape) {
    case 1:
      return Math.sin(TAU * a)
    case 2:
      return 1 - 4 * Math.abs(a - 0.5)
    case 3:
      return a < 0.5 ? 1 : -1
    case 4:
      return 1 - a * 2
    default:
      return 0
  }
}
function strike(
  p: Patch,
  frame: AudioFrame,
  material: Material,
  hit: Hit,
  position: number,
  ink: number,
  repeat: number,
  at: number,
  stop: number,
  unit: number,
) {
  const { source, starts } = material
  const length = stop - at
  const end = starts[position + 1] ?? Math.min(source.left.length, source.right.length)
  const first = starts[position]
  if (first === undefined || end <= first) return
  let cursor = first
  const pitch =
    (p.pitchMode! >= 2 ? hit.note - 60 + (hit.bend ?? 0) : 0) +
    (p.pitchMode! % 2 ? p.shift! + p.fine! * 0.01 : 0)
  const speed = (source.rate / frame.rate) * 2 ** (pitch / 12) * (p.pitchMode! >= 2 ? frame.root / 440 : 1)
  const gain = 0.66 * (hit.velocity / 127) * (Math.floor(ink / 4) + 1) * 0.25 * (1 - 0.12 * repeat)
  const pan = (position % 2 ? 1 : -1) * (repeat % 2 ? -0.55 : 1) * p.width! * 0.008
  const lGain = gain * Math.sqrt(1 - pan),
    rGain = gain * Math.sqrt(1 + pan)
  // Bilinear two-pole low pass. Integrator state belongs to this strike, including retriggers.
  const hz = Math.min(frame.rate * 0.42, [470, 1650, 4900, 12400][ink % 4]!)
  const g = Math.tan((Math.PI * hz) / frame.rate),
    damping = 1.65 - p.resonance! * 0.014
  const a = 1 / (1 + g * (g + damping)),
    b = g * a,
    c = g * b
  const slope = Math.max(1, Math.min(length * 0.25, frame.rate * 0.004))
  const attack = Math.max(1, Math.min(length * 0.15, frame.rate * 0.0006))
  const cycle = p.period! * unit
  let l1 = 0,
    l2 = 0,
    r1 = 0,
    r2 = 0
  // Keep short hits as one-shots when there is no room to overlap.
  const hop = p.warp
    ? Math.min(
        Math.floor(frame.rate * 0.012),
        Math.floor((end - first) / (3 * speed)),
        Math.floor(length / 3),
      )
    : 0
  const fit = hop >= 16
  let other = first
  for (let j = 0; j < length && (fit || cursor < end); j++) {
    const step = speed * 2 ** ((p.depth! * modulation(p.shape!, (p.restart! ? j : at + j) / cycle)) / 12)
    if (fit && j && j % hop === 0) {
      if (j > hop) cursor = other
      const goal = first + (Math.max(0, end - first - 2 * hop * step) * j) / (length - 1)
      other = matchGrain(source, first, end, cursor, goal, step, hop)
    }
    if (fit && cursor >= end) cursor = first + ((cursor - first) % (end - first))
    const k = Math.floor(cursor),
      next = Math.min(k + 1, end - 1),
      t = cursor - k
    let l = (1 - t) * source.left[k]! + t * source.left[next]!
    let r = (1 - t) * source.right[k]! + t * source.right[next]!
    if (fit && j >= hop) {
      if (other >= end) other = first + ((other - first) % (end - first))
      const i = Math.floor(other),
        next = Math.min(i + 1, end - 1),
        u = other - i
      const cross = 0.5 - 0.5 * Math.cos((Math.PI * (j % hop)) / hop)
      l += cross * ((1 - u) * source.left[i]! + u * source.left[next]! - l)
      r += cross * ((1 - u) * source.right[i]! + u * source.right[next]! - r)
      other += step
    }
    const lBand = a * l1 + b * (l - l2),
      lOut = l2 + b * l1 + c * (l - l2)
    const rBand = a * r1 + b * (r - r2),
      rOut = r2 + b * r1 + c * (r - r2)
    l1 = 2 * lBand - l1
    l2 = 2 * lOut - l2
    r1 = 2 * rBand - r1
    r2 = 2 * rOut - r2
    const env = Math.min(1, (j + 1) / attack, (length - j) / slope, fit ? 1 : (end - cursor) / (slope * step))
    frame.left[at + j]! += lOut * env * lGain
    frame.right[at + j]! += rOut * env * rGain
    cursor += step
  }
}
function gesture(p: Patch, at: number, cell: number, row: number, controls: readonly Control[]) {
  const mark = point(p['mark' + cell]!)
  const roll = point(p['mark' + row]!)
  let position = mark.x,
    count = roll.y,
    xTime = -1,
    yTime = -1
  if (p.gestures) {
    for (const event of controls) {
      if (event.at > at) continue
      if (event.cc === 16 && event.at >= xTime && !mark.locked) {
        position = clamp(Math.floor(event.value / 16), 7)
        xTime = event.at
      }
      if (event.cc === 17 && event.at >= yTime && !roll.locked) {
        count = clamp(Math.floor(event.value / 32), 3) + 1
        yTime = event.at
      }
    }
  }
  return { position, count }
}
function render(p: Patch, frame: AudioFrame) {
  const { left, right, rate, notes } = frame
  left.fill(0)
  right.fill(0)
  const unit = (rate * 15) / frame.tempo
  const limit = Math.min(left.length, right.length, Math.round(unit * frame.length))
  const cache = new Map<number, Material>()
  const duration = steps[p.division!]!
  let strikes = 0
  const voices: number[] = []
  const most = noteLimit(frame)
  for (const hit of notes.slice(0, most)) {
    if (strikes >= most) break
    const stop = Math.min(frame.length, hit.at + hit.length)
    if (hit.at < 0 || hit.at >= stop || hit.velocity <= 0) continue
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i]! <= hit.at) voices.splice(i, 1)
    if (voices.length >= 16) continue
    voices.push(stop)
    // Sustains trace several cells. Key mode recalls one stored point for the entire held note.
    for (let at = hit.at; at < stop && strikes < most; at += p.trigger ? hit.length : duration) {
      const index = p.trigger ? (((hit.note - 60) % 8) + 8) % 8 : Math.floor(at / duration)
      const cell = p.trigger ? index : index % Math.round(p.span!)
      const row = p.trigger ? index : index % Math.round(p.rhythm!)
      const { position, count } = gesture(p, at, cell, row, frame.controls)
      if (!count) continue
      const id = p['take' + cell]! ? p['take' + cell]! - 1 : p.source!
      let material = cache.get(id)
      if (!material) {
        if (!id) material = plates ??= slate()
        else {
          const source = padSource(frame.sources ?? [], id)
          if (!source || !(source.rate > 0) || !source.left.length || !source.right.length) continue
          material = p.slices ? attacks(source, p.snap!) : analyze(source, p.snap!)
        }
        cache.set(id, material)
      }
      const spacing = Math.min(p.trigger ? hit.length : duration, stop - at) / count
      for (let r = 0; r < count && strikes < most; r++) {
        const start = Math.round((at + r * spacing) * unit)
        const finish = Math.min(limit, Math.round((at + (r + p.tail! * 0.01) * spacing) * unit))
        if (finish <= start) continue
        strike(p, frame, material, hit, position, p['ink' + cell]!, r, start, finish, unit)
        strikes++
      }
    }
  }
  for (let j = 0; j < limit; j++) {
    left[j] = Math.tanh(left[j]!)
    right[j] = Math.tanh(right[j]!)
  }
}

// Keep in-progress pencil strokes on the actual pad. Only the final quantized gesture is a patch edit.
const drawing = new WeakMap<HTMLElement, { pointer: number; marks: number[] }>()
function face({ html, svg, patch: p, change, tick, notes, controls }: Face) {
  const edit = p.edit!,
    mark = p['mark' + edit]!,
    selected = point(mark)
  const marks = indexes.map(i => point(p['mark' + i]!))
  const live = notes.find(h => h.at <= tick && tick < h.at + h.length)
  const duration = steps[p.division!]!
  const at = live ? live.at + (p.trigger ? 0 : Math.floor((tick - live.at) / duration) * duration) : 0
  const index = live && p.trigger ? (((live.note - 60) % 8) + 8) % 8 : Math.floor(at / duration)
  const sounding = live ? (p.trigger ? index : index % Math.round(p.span!)) : -1
  const roll = p.trigger ? sounding : index % Math.round(p.rhythm!)
  const active = sounding >= 0 ? gesture(p, at, sounding, roll, controls) : null
  const pad = p['take' + edit]! ? p['take' + edit]! - 1 : p.source!
  const x = (column: number) => 20 + 40 * column
  const y = (hits: number) => 162 - 36 * hits
  const path = marks.map(v => x(v.x) + ',' + y(v.y)).join(' ')
  const choose = (i: number) => change({ edit: i })
  const draw = (event: PointerEvent) => {
    const el = event.currentTarget as HTMLElement
    const stroke = drawing.get(el)
    if (!stroke || stroke.pointer !== event.pointerId) return
    const bounds = el.getBoundingClientRect()
    const column = clamp(Math.floor(((event.clientX - bounds.left) * 8) / bounds.width), 7)
    const hits = 4 - clamp(Math.floor(((event.clientY - bounds.top) * 5) / bounds.height), 4)
    const value = column + hits * 8
    if (stroke.marks.at(-1) !== value) {
      if (stroke.marks.length < 128) stroke.marks.push(value)
      else stroke.marks[127] = value
    }
    const points = stroke.marks.map(v => x(v % 8) + ',' + y(Math.floor(v / 8))).join(' ')
    el.querySelector('.chalkline-preview')?.setAttribute(
      'points',
      points + ' ' + x(column) + ',' + (y(hits) + 0.1),
    )
  }
  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || (!p.pencil && selected.locked)) return
    const el = event.currentTarget as HTMLElement
    el.setPointerCapture(event.pointerId)
    drawing.set(el, { pointer: event.pointerId, marks: [] })
    draw(event)
  }
  const end = (event: PointerEvent) => {
    const el = event.currentTarget as HTMLElement
    const stroke = drawing.get(el)
    if (!stroke || stroke.pointer !== event.pointerId) return
    if (event.type === 'pointerup') draw(event)
    drawing.delete(el)
    el.querySelector('.chalkline-preview')?.removeAttribute('points')
    if (event.type !== 'pointerup' || !stroke.marks.length) return
    const updates: Patch = {}
    const trace = p.pencil && stroke.marks.length > 1
    const n = trace ? 8 : 1
    for (let j = 0; j < n; j++) {
      const i = (edit + j) % 8
      if (!marks[i]!.locked)
        updates['mark' + i] = trace
          ? stroke.marks[Math.round((j * (stroke.marks.length - 1)) / 7)]!
          : stroke.marks.at(-1)!
    }
    if (Object.keys(updates).length) change(updates)
  }
  const arrows = (e: KeyboardEvent) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    if (selected.locked) return
    const col = selected.x + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const row = selected.y + Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    change({ ['mark' + edit]: clamp(col, 7) + 8 * clamp(row, 4) })
  }
  const copyTo = (edit + 1) % 8
  const copy = () =>
    change({
      ['mark' + copyTo]: mark % 40,
      ['ink' + copyTo]: p['ink' + edit]!,
      ['take' + copyTo]: p['take' + edit]!,
      edit: copyTo,
    })
  const clear = () =>
    change(Object.fromEntries(indexes.filter(i => !marks[i]!.locked).map(i => ['mark' + i, marks[i]!.x])))
  const cellOption = (title: string, key: string, values: string[]) =>
    html`<label>${title} ${edit + 1}
      ${choiceMenu(html, { label: title + ' for cell ' + (edit + 1), choices: values }, p[key + edit]!, n =>
        change({ [key + edit]: n }),
      )}
    </label>`
  return html`<section class="chalkline-desk" aria-label="Chalkline slice path">
  <style>
    .chalkline-desk{
      --amber:#ffd097;
      color:#fff2d4;border:1px solid #150c0b;border-radius:6px;padding:clamp(8px,1.4cqi,16px);
      background:
        linear-gradient(90deg,#381e17e0,transparent 5px calc(100% - 5px),#381e17ed),
        repeating-linear-gradient(0deg,#0000 0 1px,#0001 1px 2px,#fff1 2px 3px),
        linear-gradient(121deg,#9f5537,#74382b 35%,#462721 89%);
      font:700 12px/1.3 Arial,sans-serif;container-type:inline-size;
      box-shadow:inset 0 2px #ffecba99,inset 0 -4px #1d1212aa,0 4px 9px #0006
    }
    .chalkline-desk *{min-width:0;box-sizing:border-box}
    .chalkline-bar{
      display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;
      margin-bottom:9px;padding:7px 9px;border-radius:3px;
      background:linear-gradient(100deg,#311d1a,#281c1b 43%,#171414 72%);box-shadow:inset 0 2px 4px #0009,0 1px #ffd5a760
    }
    .chalkline-brand{font:900 italic 19px/1.1 Arial,sans-serif;letter-spacing:.03em;text-transform:uppercase;color:var(--amber)}
    .chalkline-bar span{color:#ffedcb;font:700 12px monospace}
    .chalkline-bar svg{max-width:100%;filter:drop-shadow(0 0 2px #ffbd57)}
    .chalkline-board{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
    .chalkline-desk button{
      cursor:pointer;min-width:0;min-height:44px;padding:4px 2px;
      border-radius:4px;border:1px solid #0b0606;color:#fff8e3;
      background:linear-gradient(#79645b,#574340 45%,#413434 49%,#332526);
      box-shadow:0 2px 2px #090404c0,inset 0 1px #fff7,inset 0 -3px #1c100e;
      font:inherit;line-height:1.25
    }
    .chalkline-desk :is(button,select, music-dropdown):hover{border-color:#fff8cb}
    .chalkline-desk button:disabled{opacity:.55;cursor:default}
    .chalkline-desk button[aria-pressed=true]{
      color:#321711;background:linear-gradient(#ffefe1,#ffd295 43%,#ffa74d 48%,#ffcf83);
      box-shadow:0 0 7px #ffa75487,inset 0 2px #fffee3,inset 0 -3px #ad5225
    }
    .chalkline-desk :focus-visible{outline:2px solid white;outline-offset:2px}
    .chalkline-glass{background:#181d1e;padding:7px;border:1px solid #100e0f;border-radius:5px;
      display:grid;grid-template-rows:auto 1fr auto;box-shadow:0 1px #ffd2a674,inset 0 2px 6px #0009}
    .chalkline-pad{
      position:relative;display:block;touch-action:none;user-select:none;min-height:clamp(190px,51cqi,308px);
      overflow:hidden;border-radius:3px;cursor:crosshair;
      background:linear-gradient(90deg,#071513ed,#06262186 37%,#11252282 67%,#081619db),
        linear-gradient(#0d1e2366,#1d363883),var(--cascade) center 46%/cover,#112321;
      box-shadow:inset 0 0 0 1px #759290,inset 0 3px 8px #0008
    }
    .chalkline-pad svg{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}
    .chalkline-read{display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap;color:#aee9dd;font:700 12px monospace;padding:4px 3px}
    .chalkline-read strong{color:var(--amber)}
    .chalkline-tools,.chalkline-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
    .chalkline-side{display:grid;align-content:center;gap:8px}
    .chalkline-strip{grid-template-columns:repeat(4,minmax(0,1fr));padding:6px;
      background:linear-gradient(#251819,#351f1d);border-radius:4px;box-shadow:inset 0 2px 4px #000b,0 1px #ffbc9277}
    .chalkline-strip button{display:grid;align-items:center;gap:3px;position:relative;text-align:center;font-variant-numeric:tabular-nums}
    .chalkline-strip button::before{content:"";height:4px;width:52%;margin:auto;border-radius:1px;background:#1a1010;box-shadow:inset 0 1px 2px #0007,0 1px #fff4}
    .chalkline-strip button[data-on]::before{background:#8bffcb;box-shadow:0 0 6px #73ffe4,0 0 0 1px #08483b}
    .chalkline-strip small{font:700 11px/1.1 monospace;letter-spacing:.4px}
    .chalkline-strip b{font:800 15px/1 monospace;padding-bottom:3px}
    .chalkline-tools button{font-size:12px;overflow-wrap:anywhere}
    .chalkline-desk .chalkline-level{
      color:#ffe3b0;font:700 12px monospace;background:#271815;
      padding:7px;text-align:center;border-radius:3px;box-shadow:inset 0 1px 5px #000c,0 1px #fff3
    }
    .chalkline-cell{display:grid;grid-template-columns:1.35fr 1fr;gap:6px}
    .chalkline-cell label{display:grid;gap:4px;color:#fff4db}
    .chalkline-cell :is(select, music-dropdown){--drop-focus:white;width:100%;background:#281b1b;color:var(--amber);padding:4px 2px;border:1px solid #1c1311;min-height:38px;font:700 12px Arial,sans-serif}
    @container (min-width:468px) and (max-width:689px){.chalkline-strip{grid-template-columns:repeat(8,minmax(0,1fr))}}
    @container (min-width:690px){
      .chalkline-board{grid-template-columns:minmax(0,1.85fr) minmax(238px,1fr);gap:12px}
      .chalkline-pad{min-height:clamp(194px,32cqi,355px)}
      .chalkline-strip button{min-height:clamp(54px,8cqi,82px)}
    }
    @container (max-width:360px){.chalkline-bar svg{width:78px}.chalkline-bar span{flex-basis:100%}}
  </style>
  <div class="chalkline-bar"><b class="chalkline-brand">Slice plot</b>
  ${pad === 0 ? svg`<svg width="105" height="27" viewBox="0 0 128 35" role="img" aria-label="Selected plate peak envelope"><path d=${plateArt()[selected.x]} stroke="#ffdc96" stroke-width="1.5"/></svg>` : null}<span>${slots[pad]} · ${p.trigger ? 'Keys 60–67' : 'Clocked notes'}</span></div>
  <div class="chalkline-board">
    <div class="chalkline-glass">
      <div class="chalkline-read"><span>Slice ${selected.x + 1} / 8</span><strong>${selected.locked ? 'Pinned · ' : ''}${selected.y ? selected.y + '×' : 'Rest'}</strong></div>
      <div class="chalkline-pad" tabindex="0" role="group" aria-label=${'Cell ' + (edit + 1) + ', ' + pointName(mark) + '. Left and right select slice, up and down adjust repeats.'}
        @pointerdown=${down} @pointermove=${draw} @pointerup=${end} @lostpointercapture=${end} @pointercancel=${end} @keydown=${arrows}>
        <svg viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true">
          ${indexes.map(i => svg`<rect x=${i * 40 + 0.4} y="0" width="39.2" height="180" fill=${i === selected.x ? '#eab862' : '#86eec8'} opacity=${i === selected.x ? '.12' : i % 2 ? '.018' : '.046'}/>`)}
          ${[0, 1, 2, 3, 4].map(
            row => svg`<path d=${'M0 ' + (y(row) - 18) + 'h320'} stroke="#d5ffdc" opacity=".37" stroke-width=".7"/>
            ${indexes.map(i => svg`<path d=${'M' + (x(i) - 2.5) + ' ' + y(row) + 'h5m-2.5 -2.5v5'} stroke="#f6ffe5" opacity=".75" stroke-width=".8"/>`)}
            <text x="4" y=${y(row) + 3} font-size="9" fill="#acf1d9">${row || '–'}</text>`,
          )}
          <polyline points=${path} stroke="#001e20" stroke-width="5" opacity=".95" fill="none"/>
          <polyline points=${path} stroke="#affece" stroke-dasharray="6 2" stroke-width="1.8" fill="none"/>
          ${marks.map(
            v => svg`<g transform=${'translate(' + x(v.x) + ',' + y(v.y) + ')'}>
            <circle r="5" fill=${v.y ? '#93f8d9' : '#738884'} stroke="#193c37" stroke-width="1.5"/>
            ${v.locked ? svg`<rect x="-7" y="-7" width="14" height="14" rx="1" fill="none" stroke="#f5e2bc"/>` : null}

          </g>`,
          )}
          <g transform=${'translate(' + x(selected.x) + ',' + y(selected.y) + ')'}>
            <circle r="11" fill="#100e0f" stroke="#fff7d2" stroke-width="1"/>
            <circle r="9.5" fill="#ffc168" stroke="#331911" stroke-width="1.2"/>
            <path d="M-7 -4 Q0 -12 7 -4" stroke="#ffebbf" fill="none" stroke-width="1.2"/>
            ${selected.locked ? svg`<path d="M-13 -9V-13H-9M9 -13H13V-9M-13 9V13H-9M9 13H13V9" stroke="#ffdc97" stroke-width="2" fill="none"/>` : null}
            <text y="4" text-anchor="middle" fill="#252613" font-size="11" font-weight="bold">${edit + 1}</text>
          </g>
          ${active ? svg`<circle cx=${x(active.position)} cy=${y(active.count)} r="13" stroke="#eef5e9" stroke-width="1.5" stroke-dasharray="3 2" fill="none"/>` : null}
          <polyline class="chalkline-preview" fill="none" stroke="#fff4a9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="chalkline-read"><span>${p.pencil ? 'Draw path' : 'Move point'}</span><span>${shading[p['ink' + edit]!]}</span></div>
    </div>
    <div class="chalkline-side">
      <div class="chalkline-tools">
        <button type="button" aria-pressed=${!!p.pencil} @click=${() => change({ pencil: 1 - p.pencil! })}>Trace</button>
        <button type="button" aria-pressed=${selected.locked} @click=${() => change({ ['mark' + edit]: selected.locked ? mark - 40 : mark + 40 })}>${selected.locked ? 'Unpin' : 'Pin'}</button>
        <button type="button" ?disabled=${marks[copyTo]!.locked} @click=${copy}>Copy ${copyTo + 1}</button>
        <button type="button" ?disabled=${marks.every(v => v.locked || !v.y)} title="Rest all unpinned cells" @click=${clear}>Clear</button>
      </div>
      <div class="chalkline-strip">
      ${marks.map(
        (
          v,
          i,
        ) => html`<button type="button" aria-label=${'Cell ' + (i + 1) + ', ' + pointName(p['mark' + i]!)} aria-pressed=${edit === i}
        ?data-on=${sounding === i} @click=${() => choose(i)}><small>${v.locked ? '◆ ' : ''}${p.trigger ? 60 + i : '0' + (i + 1)}</small><b>${v.y ? v.x + 1 + '×' + v.y : '—'}</b></button>`,
      )}
      </div>
      <div class="chalkline-cell">${cellOption('Shade', 'ink', shading)}${cellOption('Sound', 'take', ['Main', ...slots])}</div>
      <div class="chalkline-level">${active ? (active.count ? 'Slice ' + (active.position + 1) + ' · ' + active.count + '×' : 'Rest') : 'Waiting for note'} · ${p.gestures ? 'CC 16 / 17' : 'Pencil'}</div>
    </div>
  </div>
  </section>`
}

export const device: Device = {
  id: 'chalkline',
  title: 'Chalkline',
  kind: 'instrument',
  surface: '#412724',
  accent: '#ffcb80',
  help: 'Hold notes to play the path. Drag to set a slice and repeat count. Trace draws across unpinned cells. Strongest attacks maps up to eight pad hits in order. Unused slices rest. Fit gate stretches each slice independently of pitch.',
  dials,
  presets: [
    { name: 'Mineral dust', patch: {} },
    {
      name: 'Folded paper',
      patch: {
        ...pattern([15, 33, 13, 29, 4, 14, 20, 8], [10, 4, 15, 5, 12, 7, 10, 11]),
        division: 0,
        rhythm: 5,
        period: 3,
        shape: 2,
        tail: 54,
        depth: 7,
        width: 86,
      },
    },
    {
      name: 'Carbon impression',
      patch: {
        ...pattern([9, 10, 12, 16, 14, 7, 12, 3], [8, 13, 14, 5, 11, 6, 7, 13]),
        span: 5,
        division: 2,
        tail: 96,
        shift: -9,
        depth: 1,
        shape: 1,
        resonance: 65,
      },
    },
    {
      name: 'Eight blocks',
      patch: {
        ...pattern([8, 9, 10, 11, 12, 13, 14, 15], [15, 14, 13, 12, 15, 14, 13, 12]),
        trigger: 1,
        pitchMode: 0,
        shape: 0,
        tail: 98,
        width: 21,
      },
    },
  ],
  render,
  face,
}
