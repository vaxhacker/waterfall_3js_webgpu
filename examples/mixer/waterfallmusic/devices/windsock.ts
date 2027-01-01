import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import type { Control, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import {
  controlLimit,
  noteLimit,
  soundBars,
  soundRun,
  stripControllers,
} from '@waterfallmusic/sdk/devices/types'

const flags = [1, 2, 3, 4, 5]
const inputs = [
  'Velocity',
  'Wheel',
  'Bend',
  'Pressure',
  'Key',
  'Expression',
  'Random',
  'Counter',
  'Slide',
  'Sustain',
]
const output = ['Off', ...Array.from({ length: 120 }, (_, i) => 'CC ' + i)]
const clip = (x: number, high = 127) => Math.min(high, Math.max(0, x))
const field = (
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  step = 1,
): Dial => ({ key, label, value, min, max, unit, step })
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...field(key, label, value, 0, choices.length - 1),
  choices,
})
const dials: Dial[] = [
  menu(
    'view',
    'Inspect',
    flags.map(i => 'Line ' + i),
  ),
  menu('knee', 'Curve', ['Two points', 'Three points'], 1),
  field('pivot', 'Knee X', 64, 1, 126),
  field('lift', 'Knee Y', 64, 0, 127),
  field('inCurve', 'Curve A', 28, -100, 100, '%'),
  field('outCurve', 'Curve B', -28, -100, 100, '%'),
  menu('linked', 'Pair', ['Independent', 'Inverse'], 1),
  field('lower', 'Range start', 0, 0, 127),
  field('upper', 'Range end', 127, 0, 127),
  field('base', 'Base value', 64, 0, 127),
  field('steps', 'Count cycle', 4, 1, 32, 'hits'),
  field('seed', 'Random seed', 33, 1, 999),
  field('variation', 'Deviation', 80, 0, 100, '%'),
  field('bendRange', 'Bend span', 12, 1, 48, 'st'),
  // Bend, pressure and slide can move while a key is down.
  menu('moves', 'Moves', ['Strike', 'Follow'], 1),
  // One bar, whose end leads into its start.
  { ...soundRun, value: 1 },
  menu('holdVelocity', 'Velocity', ['Reset at key up', 'Hold'], 1),
  menu('glide', 'Smoothing', ['Linear', 'Logarithmic', 'Exponential']),
  menu('slew', 'Ramp times', ['Shared steps', 'Per line · ms']),
  field('rise', 'Rise', 0, 0, 8, 'steps', 0.0625),
  field('fall', 'Fall', 0, 0, 8, 'steps', 0.0625),
  ...flags.flatMap(i => [
    menu('input' + i, 'Source ' + i, inputs, [0, 3, 8, 7, 6][i - 1]!),
    {
      ...menu('target' + i, 'Destination ' + i, output, i === 1 ? 22 : 0),
      reserved: stripControllers.map(cc => cc + 1),
    },
    menu('mode' + i, 'Travel ' + i, ['Absolute', 'Above base', 'Bipolar']),
    field('amount' + i, 'Amount ' + i, 100, -100, 100, '%'),
    field('rise' + i, 'Rise ' + i, 0, 0, 1000, 'ms'),
    field('fall' + i, 'Fall ' + i, 0, 0, 1000, 'ms'),
  ]),
].map(d =>
  d.key === 'view' || d.key === 'linked' || /^(input|target|mode|amount)\d$/.test(d.key)
    ? { ...d, advanced: true }
    : d,
)
const used = (p: Patch, ...sources: number[]) =>
  flags.some(i => p['target' + i] && p['amount' + i] && sources.includes(p['input' + i]!))
for (const d of dials) {
  if (['pivot', 'lift', 'linked'].includes(d.key)) d.shown = p => !!p.knee
  if (d.key === 'outCurve') d.shown = p => !!p.knee && !p.linked
  if (d.key === 'moves') d.shown = p => used(p, 2, 3, 8)
  if (d.key === 'steps') d.shown = p => used(p, 7)
  if (d.key === 'seed' || d.key === 'variation') d.shown = p => used(p, 6)
  if (d.key === 'bendRange') d.shown = p => used(p, 2)
  if (d.key === 'holdVelocity') d.shown = p => used(p, 0)
  if (d.key === 'glide')
    d.shown = p =>
      p.slew ? flags.some(i => !!(p['target' + i] && (p['rise' + i] || p['fall' + i]))) : !!(p.rise || p.fall)
  if (d.key === 'rise' || d.key === 'fall') d.shown = p => !p.slew
  if (/^(rise|fall)\d$/.test(d.key)) d.shown = p => !!(p.slew && p['target' + d.key.at(-1)])
  if (d.key === 'base') d.shown = p => flags.some(i => !!(p['target' + i] && p['mode' + i]))
  if (d.key === 'lower' || d.key === 'upper')
    d.shown = p => flags.some(i => !!p['target' + i] && !p['mode' + i])
  if (/^(amount|mode)/.test(d.key)) d.shown = p => !!p['target' + d.key.at(-1)]
}
function curve(p: Patch, x: number) {
  const part = (a: number, v: number) => clip(v, 1) ** (2 ** (a / 45))
  const u = clip(x)
  if (!p.knee) return part(p.inCurve!, u / 127) * 127
  if (u <= p.pivot!) return part(p.inCurve!, u / p.pivot!) * p.lift!
  return (
    p.lift! + (127 - p.lift!) * part(p.linked ? -p.inCurve! : p.outCurve!, (u - p.pivot!) / (127 - p.pivot!))
  )
}
interface Point {
  at: number
  value: number
}
const axes = { 2: 'bend', 3: 'pressure', 8: 'timbre' } as const
// Split at key-down and key-up, so only the newest held key moves the
// destination. Read every source slice before thinning the mapped line.
function gesture(score: Score, axis: (typeof axes)[keyof typeof axes], bendRange: number) {
  const notes = [...(score.held ?? []), ...score.notes.slice(0, noteLimit(score))].sort((a, b) => a.at - b.at)
  const points: Point[] = []
  const stack: Hit[] = []
  let next = 0
  for (let start = 0; start < score.length; ) {
    while (next < notes.length && notes[next]!.at <= start) stack.push(notes[next++]!)
    while (stack.length && stack.at(-1)!.at + stack.at(-1)!.length <= start) stack.pop()
    const h = stack.at(-1)
    const stop = Math.min(score.length, notes[next]?.at ?? Infinity, h ? h.at + h.length : Infinity)
    if (h) {
      const values = h.curves?.[axis]
      const count = values?.length || 1
      // Resuming an earlier note also restores its current sample, even
      // when the release falls between two samples of that curve.
      const from = Math.max(0, Math.min(count - 1, Math.floor(((start - h.at) * count) / h.length + 1e-9)))
      for (let j = from; j < count; j++) {
        const at = Math.max(start, h.at + (h.length * j) / count)
        if (at >= stop) break
        const v = values?.[j] ?? h[axis] ?? (axis === 'bend' ? 0 : undefined)
        if (v !== undefined && Number.isFinite(v))
          points.push({ at, value: clip(axis === 'bend' ? 63.5 * (1 + v / bendRange) : v) })
      }
    }
    start = stop
  }
  return points
}
function readings(p: Patch, score: Score, line: number): Point[] {
  const source = p['input' + line]!
  const cc = source === 1 ? 1 : source === 5 ? 11 : source === 9 ? 64 : -1
  if (cc !== -1) {
    const values = score.controls
      .filter(c => c.cc === cc)
      .map(c => ({ at: c.at, value: cc === 64 ? (c.value >= 64 ? 127 : 0) : c.value }))
      .sort((a, b) => a.at - b.at)
    // A strip's expression value is setup, never a controller emitted by
    // this device. Explicit automation at zero wins over that baseline.
    if (cc === 11 && score.expression !== undefined && values[0]?.at !== 0)
      values.unshift({ at: 0, value: score.expression })
    return values
  }
  if (source === 0 && p.holdVelocity === 0) {
    const points: Point[] = []
    // A release on an attack edge goes first. With Hold off any key-up
    // returns this source to zero, even if another key is still down.
    for (const h of [...(score.held ?? []), ...score.notes.slice(0, noteLimit(score))]) {
      const end = h.at + h.length
      if (end >= 0 && end <= score.length) points.push({ at: Math.min(end, score.length - 1e-7), value: 0 })
      if (h.at >= 0) points.push({ at: h.at, value: h.velocity })
    }
    return points.sort((a, b) => a.at - b.at || Number(!!a.value) - Number(!!b.value))
  }
  if (p.moves && (source === 2 || source === 3 || source === 8))
    return gesture(score, axes[source], p.bendRange!)
  const n = Math.round(p.steps!)
  // Smoothing may need to read several runs at once. Keep the
  // counter and random sequence local to the chosen repeat period.
  const { part, bars = 1 } = score
  const bar = score.length / bars
  const period = p.repeats ? soundBars(p) * bar : Infinity
  // Bars chosen for a file can begin within a run. The end of the song ends a run too,
  // and a song has 16 at most.
  const runAt = (at: number) => {
    const place = at + (part?.first ?? 0) * bar
    const song = (part?.cycle ?? Infinity) * bar
    return 16 * Math.floor(place / song) + Math.floor((place % song) / period)
  }
  // The notes of this run that came before the chosen bars count too.
  let run = runAt(0),
    origin = 0
  if (p.repeats && part) {
    const from = part.first * bar
    const begun = from - (from % period)
    origin = -(part.song?.windsock ?? []).filter(h => h.at >= begun - 1e-9 && h.at < from - 1e-9).length
  }
  const cents = (bend: number) => 63.5 * (1 + bend / p.bendRange!)
  return score.notes
    .slice(0, noteLimit(score))
    .sort((a, b) => a.at - b.at)
    .flatMap((h, index) => {
      if (runAt(h.at) !== run) {
        run = runAt(h.at)
        origin = index
      }
      const i = index - origin
      let value: number | undefined
      switch (source) {
        case 0:
          value = h.velocity
          break
        case 2:
          value = cents(h.bend ?? 0)
          break
        case 3:
          value = h.pressure
          break
        case 4:
          value = h.note
          break
        case 6: {
          let hash =
            Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(p.seed!, 0x1234567) ^ Math.imul(line, 0x85ebca6b)
          hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d)
          hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b)
          value = 63.5 + (((hash ^ (hash >>> 16)) >>> 0) / 4294967295 - 0.5) * 127 * p.variation! * 0.01
          break
        }
        case 7:
          value = n === 1 ? 0 : (127 * (i % n)) / (n - 1)
          break
        case 8:
          value = h.timbre
          break
      }
      return value === undefined || !Number.isFinite(value) ? [] : [{ at: h.at, value: clip(value) }]
    })
}
// An internal slice has no preceding CC history. Let the actual writer
// stand until a source arrives instead of replaying this slice into itself. A file of
// chosen bars is no slice. It repeats, so its own end comes before it.
const wrapsLine = (p: Patch, s: Score) => !!p.repeats && !s.first && (s.until === undefined || !!s.part)
// Sample interrupted ramps from the current value. A chord consumes all its strikes,
// then leaves the final strike in control of the destination. A line that runs on
// starts where the pass ends, because that is what came before it.
function mapLine(p: Patch, line: number, score: Score, raw: Point[], cc: number) {
  const events: Control[] = []
  const mode = p['mode' + line]!,
    depth = p['amount' + line]! / 100
  const base = score.controls.filter(c => c.cc === cc).sort((a, b) => a.at - b.at)
  const runs = wrapsLine(p, score)
  const first = runs ? -Infinity : raw[0]!.at
  const changes = [
    ...raw,
    ...(mode ? base.filter(c => c.at >= first).map(c => ({ at: c.at, value: NaN })) : []),
  ].sort((a, b) => a.at - b.at)
  let index = 0,
    baseline = (runs ? base.at(-1)?.value : undefined) ?? p.base!,
    input = runs ? raw.at(-1)!.value : 0
  while (index < base.length && base[index]!.at < first) baseline = base[index++]!.value
  let current = mode ? baseline : p.lower!
  const targets: Point[] = []
  for (let i = 0; i < changes.length; i++) {
    const { at, value } = changes[i]!
    if (Number.isFinite(value)) input = value
    if (changes[i + 1]?.at === at) continue
    while (index < base.length && base[index]!.at <= at) baseline = base[index++]!.value
    const v = curve(p, input) / 127
    const target = clip(
      mode === 0
        ? p.lower! + (p.upper! - p.lower!) * (depth < 0 ? 1 - v : v) * Math.abs(depth)
        : baseline + depth * (mode === 2 ? 127 * v - 63.5 : v * 127),
    )
    targets.push({ at, value: target })
  }
  // Per-line times stay fixed in milliseconds across tempo changes.
  // For an exponential response the dial sets one time constant. After
  // six, the remaining distance is always less than half a MIDI step.
  const rampTime = (key: string) =>
    (p.slew ? (p[key + line]! * score.tempo) / 15000 : p[key]!) * (p.glide === 2 ? 6 : 1)
  const rise = rampTime('rise')
  const fall = rampTime('fall')
  const fraction = (x: number) =>
    p.glide === 2 ? (x >= 1 ? 1 : -Math.expm1(-6 * x)) : p.glide ? Math.log1p(15 * x) / Math.log(16) : x
  if (runs) {
    // The value just before the first change must return to itself. A
    // full turn is a monotone contraction even when rise and fall differ.
    // Solve in MIDI units, without assuming two warm-up passes suffice.
    const last = targets.at(-1)!
    const before = targets[0]!.at
    const after = before + score.length
    const advance = (value: number, j: number) => {
      const target = targets[j]!
      const span = target.value >= value ? rise : fall
      const elapsed = (targets[j + 1]?.at ?? after) - target.at
      return span && elapsed < span ? value + (target.value - value) * fraction(elapsed / span) : target.value
    }
    current = last.value
    if ((rise || fall) && targets.some(target => target.value !== last.value)) {
      let low = 0,
        high = 127
      for (let n = 0; n < 42; n++) {
        const start = (low + high) / 2
        current = start
        for (let j = 0; j < targets.length; j++) current = advance(current, j)
        if (current === start || after - last.at >= Math.max(rise, fall)) break
        if (current > start) low = start
        else high = start
      }
    }
    // Replay the last ramp from its true starting value across time zero.
    if (before > 0) {
      for (let j = 0; j < targets.length - 1; j++) current = advance(current, j)
      targets.unshift({ ...last, at: last.at - score.length })
    }
  }
  const append = (at: number, v: number) => {
    if (at >= score.length || at < 0) return
    const value = Math.round(clip(v))
    if (events.at(-1)?.value !== value) events.push({ cc, value, at })
  }
  for (let i = 0; i < targets.length; i++) {
    const { at, value: target } = targets[i]!
    const next = targets[i + 1]?.at ?? score.length
    const span = target >= current ? rise : fall
    const duration = Math.min(next - at, span)
    // The value the pass opens with, between two events on either side of it.
    const opens = at < 0 && next > 0
    const ramp = (x: number) => current + (target - current) * fraction(x)
    if (!span) {
      current = target
      append(opens ? 0 : at, current)
      continue
    }
    if (opens) append(0, ramp(Math.min(1, -at / span)))
    const steps = Math.max(1, Math.ceil(duration * 16))
    for (let s = 0; s < steps; s++) append(at + (s * duration) / steps, ramp((duration * s) / (steps * span)))
    current = ramp(duration / span)
    if (at + duration < next) append(at + duration, current)
  }
  return events
}
// Keep both ends and the high and low in each successive group. Taking
// every nth sample can turn a periodic bend into a horizontal line.
function thin(line: Control[], limit: number) {
  if (line.length <= limit) return line
  const groups = Math.floor((limit - 2) / 2)
  const kept = [line[0]!]
  for (let j = 0; j < groups; j++) {
    const from = 1 + Math.floor((j * (line.length - 2)) / groups)
    const to = 1 + Math.floor(((j + 1) * (line.length - 2)) / groups)
    let low = from,
      high = from
    for (let k = from + 1; k < to; k++) {
      if (line[k]!.value < line[low]!.value) low = k
      if (line[k]!.value >= line[high]!.value) high = k
    }
    kept.push(line[Math.min(low, high)]!, line[Math.max(low, high)]!)
  }
  kept.push(line.at(-1)!)
  return kept
}
function process(p: Patch, score: Score) {
  const most = controlLimit(score)
  const original = score.controls
    .slice(0, most)
    .filter(
      c =>
        Number.isInteger(c.cc) &&
        c.cc >= 0 &&
        c.cc < 120 &&
        Number.isInteger(c.value) &&
        c.value >= 0 &&
        c.value <= 127 &&
        c.at >= 0 &&
        c.at < score.length,
    )
    .map(c => ({ ...c }))
  const input = { ...score, controls: original }
  const lines = new Map<number, Control[]>()
  const first = new Map<number, number>()
  for (const i of flags) {
    const cc = Math.round(p['target' + i]!) - 1
    if (cc < 0 || cc > 119 || stripControllers.includes(cc) || !p['amount' + i] || lines.has(cc)) continue
    const raw = readings(p, input, i)
    if (!raw.length) continue
    first.set(cc, wrapsLine(p, score) ? 0 : raw[0]!.at)
    lines.set(cc, mapLine(p, i, input, raw, cc))
  }
  const result = original.filter(c => c.at < (first.get(c.cc) ?? Infinity))
  const notes = score.notes.slice(0, noteLimit(score)).map(n => ({ ...n }))
  const limit = Math.floor((most - result.length) / lines.size)
  if (limit < 2) return { notes, controls: original }
  for (const line of lines.values()) result.push(...thin(line, limit))
  return { notes, controls: result.sort((a, b) => a.at - b.at) }
}

let preview: { key: string; readings: Point[]; controls: Control[] } | undefined
function face(f: Face) {
  const { html, svg, change, patch: p, tick } = f
  const selected = p.view! + 1
  const key = JSON.stringify([
    p,
    f.length,
    f.bars,
    f.first,
    f.until,
    f.expression,
    f.tempo,
    f.held,
    f.notes,
    f.controls,
  ])
  if (preview?.key !== key)
    preview = { key, readings: readings(p, f, selected), controls: process(p, f).controls }
  const line = preview.readings.findLast(c => c.at <= tick)
  const points = Array.from({ length: 128 }, (_, i) => i * 2 + 10 + ',' + (138 - curve(p, i))).join(' ')
  // Lit can replace the listeners on a transport refresh while the same
  // SVG keeps capture. Keep the initiating pointer on that element.
  const endDrag = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    if (el.dataset.dragPointer !== String(e.pointerId)) return
    delete el.dataset.dragPointer
    el.querySelector('.windsock-ghost')?.setAttribute('transform', 'translate(-20 -20)')
  }
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    const pointer = String(e.pointerId)
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0 || el.dataset.dragPointer !== undefined) return
      el.setPointerCapture(e.pointerId)
      el.dataset.dragPointer = pointer
    }
    if (el.dataset.dragPointer !== pointer || !el.hasPointerCapture(e.pointerId)) return
    if (e.type === 'pointerup') {
      endDrag(e)
      if (!e.isPrimary || e.button !== 0) return
    }
    const box = el.getBoundingClientRect()
    const x = Math.round((((e.clientX - box.left) * 274) / box.width - 10) / 2)
    const y = Math.round(138 - ((e.clientY - box.top) * 148) / box.height)
    const pos = 1 + clip(x - 1, 125),
      val = clip(y)
    if (e.type === 'pointerup') change({ knee: 1, pivot: pos, lift: val })
    else
      el.querySelector('.windsock-ghost')?.setAttribute(
        'transform',
        `translate(${pos * 2 + 10} ${138 - val})`,
      )
  }
  const nudge = (e: KeyboardEvent) => {
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    change({ knee: 1, pivot: 1 + clip(p.pivot! + dx * step - 1, 125), lift: clip(p.lift! + dy * step) })
  }
  const latest = new Map<number, number>()
  for (const c of preview.controls) if (c.at <= tick) latest.set(c.cc, c.value)
  // The striped sleeve extends and lifts with the inspected line's input.
  const level = (line?.value ?? 0) / 127
  const sock = (i: number, top: number) => {
    const t = i / 7
    const x = 16 + t * (58 + 48 * level)
    const y = 20 + (1 - level) * 25 * t * t - 2 * t * level + top * (12 - 6.5 * t)
    return x + ',' + y
  }
  const control = (prefix: string, label: string) => {
    const key = prefix + selected,
      d = dials.find(v => v.key === key)!,
      value = p[key]!
    if (d.shown && !d.shown(p)) return null
    return html`<label>${label}
      ${
        d.choices
          ? choiceMenu(html, { ...d, label: 'Windsock ' + d.label }, value, n => change({ [key]: n }))
          : html`<output>${value}%</output><input type="range" min=${d.min} max=${d.max}
        step="1" aria-label=${'Windsock ' + d.label} .value=${String(value)}
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>`
      }
    </label>`
  }
  return html`<section class="windsock" aria-label="Expression routing and transfer curve">
    <style>
      .windsock {min-width:0;padding:clamp(8px,1.5cqi,16px);border-radius:8px;border:1px solid #1b1713;
        color:#ffedd7;font:700 12px/1.3 Arial,sans-serif;
        background:linear-gradient(112deg,#2e393c,#4c5150 30%,#343a3d 65%,#202a2e);
        box-shadow:inset 0 2px #b7b9ad9c,inset 0 -4px #1b2426,0 4px 6px #1007137d}
      .windsock * {box-sizing:border-box;min-width:0}
      .windsock :is(:focus-visible, [data-ring]) {outline:3px solid #7beaff;outline-offset:1px}
      .windsock :is(button, music-key),.windsock :is(select, music-dropdown) {--drop-focus:#7beaff;border-radius:4px;min-height:36px;font:700 12px/1.25 Arial,sans-serif;
        border:1px solid #121718;color:#fff4de;background:linear-gradient(#444743,#292c2c 64%,#222528);
        box-shadow:inset 0 1px #ffffff60,inset 0 -2px #16191d,0 1px #b8c8c778;padding:6px}
      .windsock :is(button, music-key)[aria-pressed=true] {color:#391b0a;border-color:#3b2816;
        background:linear-gradient(#ffdda1,#ffa339 48%,#d47222);
        box-shadow:inset 0 1px #ffec9c,inset 0 -3px #a54d1e,0 1px #ffe8aa74}
      .windsock :is(button, music-key):hover,.windsock :is(select, music-dropdown):hover {border-color:#ffc26f}
      .windsock .ws-plate {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.8fr);
        border:1px solid #101619;border-radius:6px;overflow:hidden;
        background:linear-gradient(165deg,#fff0c8,#d0b584);box-shadow:0 1px #cec9b7}
      .windsock .ws-mast {position:relative;display:grid;place-items:center;
        isolation:isolate;min-height:75px;background:#4b626a;overflow:hidden}
      .windsock .ws-mast:before {content:"";position:absolute;inset:0;z-index:-1;
        background:linear-gradient(110deg,#261c1abe,transparent 76%,#101c28aa),var(--cascade) center 52%/cover;
        filter:saturate(.58) contrast(1.3);opacity:.92}
      .windsock .ws-mast svg {height:100%;position:absolute;inset:0;width:100%;filter:drop-shadow(1px 2px 1px #09192199)}
      .windsock .ws-sign {display:flex;align-items:center;justify-content:space-evenly;flex-wrap:wrap;gap:8px;
        padding:8px;color:#3a281c;box-shadow:inset 0 2px #fff9,inset 0 -2px #aa8960}
      .windsock .ws-sign strong {font:italic 900 17px/1.1 Arial,sans-serif;letter-spacing:-.04em;text-shadow:0 1px #fffb}
      .windsock .ws-sign strong:after {display:block;content:"";margin-top:4px;height:5px;
        background:repeating-linear-gradient(125deg,#c55223 0 7px,transparent 7px 11px)}
      .windsock .ws-read {display:grid;font:700 11px/1.2 monospace;gap:3px;text-align:center}
      .windsock .ws-read b {display:block;min-width:48px;color:#ffb95e;background:#291e1b;
        text-shadow:0 0 6px #ffa44266;box-shadow:inset 0 2px #130e0d,0 1px #fffc;
        border-radius:3px;padding:2px 5px;font:700 18px monospace}
      .windsock .ws-layout {display:grid;grid-template-columns:minmax(125px,.78fr) minmax(0,3fr);gap:9px;margin:10px 0}
      .windsock .ws-lines {display:grid;gap:5px;grid-template-columns:1fr}
      .windsock .ws-lines :is(button, music-key) {display:grid;align-content:normal;grid-template-columns:23px 1fr;
        gap:2px 6px;align-items:center;text-align:left;padding:5px 7px;min-height:47px}
      .windsock .ws-lines b {display:grid;grid-row:1/3;place-items:center;align-self:stretch;
        font:700 15px monospace;background:#191b1b66;border-radius:3px}
      .windsock .ws-lines span {font:700 11px monospace;color:#ffc280;overflow-wrap:anywhere}
      .windsock .ws-lines :is(button, music-key)[aria-pressed=true] b {color:#ffde98;background:#322422;box-shadow:inset 0 2px #22191b}
      .windsock .ws-lines :is(button, music-key)[aria-pressed=true] span {color:#452618}
      .windsock .ws-screen {display:grid;grid-template-rows:auto minmax(0,1fr) auto;border-radius:7px;
        background:radial-gradient(ellipse at center,#402c1f,#1b1815 86%);border:4px solid #16191a;
        box-shadow:0 1px 1px #a7acaab3,0 -1px 2px #141412,inset 0 0 17px #130d0b;overflow:hidden}
      .windsock .ws-captions {display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;
        padding:6px 9px;color:#ffbc72;font:700 11px monospace}
      .windsock .ws-captions span {color:#ffeac5}
      .windsock .windsock-curve {touch-action:none;cursor:crosshair;display:block;width:100%;height:100%;min-height:152px;
        background:repeating-linear-gradient(0deg,#150b0a24 0 1px,transparent 1px 4px)}
      .windsock .windsock-curve:focus-visible {outline-offset:-3px}
      .windsock .ws-bottom {display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:space-between}
      .windsock .ws-bottom b {font:700 12px monospace;letter-spacing:.03em}
      .windsock .ws-edit {padding:7px 8px;margin-top:9px;display:grid;gap:7px;grid-template-columns:repeat(4,minmax(0,1fr));
        border:1px solid #1e282c;border-radius:6px;background:#1e282db5;box-shadow:inset 0 1px #0d1013,0 1px #b4b6a344}
      .windsock .ws-edit label {display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px;color:#fff4de}
      .windsock .ws-edit :is(select, music-dropdown),.windsock .ws-edit input {width:100%;margin:0;grid-column:1/-1;accent-color:#ffa458;min-height:32px}
      .windsock .ws-edit output {font:700 12px monospace;color:#ffcc8a}
      @container (width<555px) {
        .windsock .ws-layout {grid-template-columns:1fr}
        .windsock .ws-lines {grid-template-columns:repeat(6,minmax(0,1fr))}
        .windsock .ws-lines :is(button, music-key) {grid-column:span 2;padding:4px;display:flex;
          flex-direction:column;justify-content:center;text-align:center;gap:2px}
        .windsock .ws-lines :is(button, music-key):nth-child(n+4) {grid-column:span 3}
        .windsock .ws-lines b {display:none}
        .windsock .ws-edit {grid-template-columns:repeat(2,minmax(0,1fr))}
        .windsock .ws-sign strong {width:100%;text-align:center;font-size:15px}
        .windsock .ws-sign strong:after {display:none}
        .windsock .ws-read b {font-size:15px}
      }
      @container (width<340px) {
        .windsock .ws-read b {font-size:13px;min-width:31px}
        .windsock .ws-sign {padding:5px;gap:4px}
        .windsock .ws-read {font-size:10px}
        .windsock .ws-bottom b {order:3;width:100%;text-align:center}
        .windsock .ws-lines :is(button, music-key) {font-size:11px}
      }
    </style>
    <div class="ws-plate">
      <div class="ws-mast">
        <svg viewBox="0 0 138 62" aria-hidden="true">
          <path d="M6 61V7" stroke="#172331" stroke-width="5"/>
          <path d="M5 61V7" stroke="#e9e1cd" stroke-width="2"/>
          <circle cx="6" cy="6" r="3" fill="#ffc67d"/>
          <path d="M6 20L16 8M6 20L16 32" fill="none" stroke="#ffe0a9" stroke-width="1.7"/>
          ${Array.from(
            { length: 7 },
            (
              _,
              i,
            ) => svg`<polygon points=${[sock(i, -1), sock(i + 1, -1), sock(i + 1, 1), sock(i, 1)].join(' ')}
            fill=${i % 2 ? '#fff9de' : '#ff682e'} stroke="#652923" stroke-width=".55"/>`,
          )}
          <path d=${`M${sock(0, -0.55)} Q55 ${13 + level * 2} ${sock(7, -0.38)}`} fill="none" stroke="#fff4e6" opacity=".6" stroke-width="1.5"/>
          <ellipse cx="16" cy="20" rx="2.8" ry="12" fill="#932d1f" stroke="#ffc994"/>
        </svg>
      </div>
      <div class="ws-sign">
        <strong>AIR / 05</strong>
        <span class="ws-read">INPUT<b>${line ? Math.round(line.value) : '–'}</b></span>
        <span class="ws-read">CURVE<b>${line ? Math.round(curve(p, line.value)) : '–'}</b></span>
        <span class="ws-read">CC OUT<b>${latest.get(p['target' + selected]! - 1) ?? '–'}</b></span>
      </div>
    </div>
    <div class="ws-layout">
      <div class="ws-lines">${flags.map(i => {
        const cc = p['target' + i]! - 1
        return keyButton(
          html,
          { label: 'Inspect line ' + i + ' ' + inputs[p['input' + i]!], pressed: selected === i },
          html`<b>${i}</b>${inputs[p['input' + i]!]}<span>${cc < 0 ? 'Unmapped' : 'CC ' + cc + ' · ' + (latest.get(cc) ?? '–')}</span>`,
          () => change({ view: i - 1 }),
        )
      })}</div>
      <div class="ws-screen">
        <div class="ws-captions">OUTPUT 127<span>${p.knee ? 'KNEE ' + p.pivot + ' / ' + p.lift : 'TWO POINTS'}</span></div>
        <svg class="windsock-curve" viewBox="0 0 274 148" preserveAspectRatio="none" role="group" tabindex="0"
          aria-label="Transfer curve. Drag or use arrow keys to set the knee."
          @pointerdown=${drag} @pointermove=${drag} @pointerup=${drag} @keydown=${nudge}
          @pointercancel=${endDrag} @lostpointercapture=${endDrag}>
          ${Array.from({ length: 17 }, (_, i) => {
            const n = Math.min(127, i * 8)
            return svg`<path d=${`M10 ${138 - n}h254M${10 + n * 2} 11v127`}
              stroke="#c48c5a" stroke-opacity=${i % 4 ? 0.21 : 0.65} stroke-width=".5" stroke-dasharray=${i % 4 ? '1 2' : '2 1'}/>`
          })}
          <path d="M10 138L264 11" stroke="#e9c494" opacity=".6" stroke-dasharray="4 5"/>
          <polygon points=${`10,138 ${points} 264,138`} fill="#e48029" opacity=".14"/>
          <polyline points=${points} stroke="#d84b13" stroke-width="5" fill="none" opacity=".5"/>
          <polyline points=${points} stroke="#ffbe60" stroke-width="2" fill="none"/>
          ${
            line
              ? svg`<path d=${`M10 ${138 - curve(p, line.value)}H${10 + line.value * 2}V138`}
            stroke="#95e5f7" stroke-width="1" stroke-dasharray="2 2" fill="none"/>
            <circle r="4.2" cx=${10 + line.value * 2} cy=${138 - curve(p, line.value)} fill="#8ae5fb" stroke="#14272d"/>`
              : null
          }
          ${
            p.knee
              ? svg`<path d="M-6 0L0 -6L6 0L0 6Z" transform=${`translate(${10 + p.pivot! * 2} ${138 - p.lift!})`}
            fill="#fff2dd" stroke="#481d15" stroke-width="1.4"/>`
              : null
          }
          <circle class="windsock-ghost" transform="translate(-20 -20)" r="7" fill="none" stroke="#ffeda6" stroke-width="1.8"/>
        </svg>
        <div class="ws-captions">0<span>INPUT 127</span></div>
      </div>
    </div>
    <div class="ws-bottom">
      ${keyButton(html, { label: 'Inverse B', disabled: !p.knee, pressed: !!p.linked }, 'Inverse B', () =>
        change({ linked: 1 - p.linked!, outCurve: p.linked ? -p.inCurve! : p.outCurve! }),
      )}
      <b>LINE ${selected} · ${inputs[p['input' + selected]!]}</b>
      ${keyButton(html, { label: 'Straighten' }, 'Straighten', () =>
        change({ inCurve: 0, outCurve: 0, knee: 0 }),
      )}
    </div>
    <div class="ws-edit">${control('input', 'Source')}${control('target', 'Destination')}${control('mode', 'Travel')}${control('amount', 'Amount')}</div>
  </section>`
}
export const device: Device = {
  id: 'windsock',
  title: 'Windsock',
  kind: 'transform',
  surface: '#281923',
  accent: '#ffac69',
  help: 'Five expression lines share a bendable curve. Drag its knee to reshape all lines. Each output takes one CC. The first active line wins ties.',
  dials,
  process,
  face,
  wraps: p => !!p.repeats,
  cycle: soundBars,
  // A released key can still be moving a ramp when the next bar begins.
  whole: p => !!p.repeats,
  presets: [
    { name: 'Rising gust', patch: {} },
    { name: 'Steady air', patch: { input1: 7, steps: 4, inCurve: 0, knee: 0, target1: 23 } },
    {
      name: 'Crosswind',
      patch: {
        input1: 6,
        seed: 150,
        input2: 0,
        target2: 24,
        amount2: -69,
        mode2: 2,
        rise: 0.25,
        fall: 0.75,
        glide: 1,
      },
    },
    {
      name: 'Thermal',
      patch: { input1: 3, input2: 8, target2: 22, target1: 23, mode1: 1, mode2: 2, base: 42 },
    },
  ],
}
