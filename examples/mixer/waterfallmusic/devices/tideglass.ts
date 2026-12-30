import type { Control, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { controlLimit, inputNotes, stripControllers } from '@waterfallmusic/sdk/devices/types'

const slots = Array.from({ length: 8 }, (_, i) => i + 1)
const field = (
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  step = 1,
): Dial => ({ key, label, min, max, step, unit, value })
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...field(key, label, value, 0, choices.length - 1),
  choices,
})
const targets = ['Off', ...Array.from({ length: 120 }, (_, i) => 'CC ' + i)]
const dials: Dial[] = [
  menu('align', 'Start', ['Note', 'Next grid']),
  menu('repeat', 'Repeat', ['Once', 'Held', 'Echo']),
  field('interval', 'Grid', 2, 0.25, 16, 'steps', 0.25),
  field('feedback', 'Echo return', 56, 0, 95, '%'),
  field('attack', 'Rise', 0.25, 0, 8, 'steps', 0.0625),
  field('decay', 'Fall', 0.75, 0, 8, 'steps', 0.0625),
  field('sustain', 'Hold level', 48, 0, 100, '%'),
  field('release', 'Release', 1, 0, 8, 'steps', 0.0625),
  menu('gate', 'Hold', ['One shot', 'To key up'], 1),
  menu('velocity', 'Strength', ['Fixed', 'Velocity'], 1),
  field('attackSlope', 'Rise shape', 0, -100, 100, '%'),
  field('decaySlope', 'Fall shape', 0, -100, 100, '%'),
  field('releaseSlope', 'Release shape', 0, -100, 100, '%'),
  field('stretch', 'Time', 1, 0.25, 4, '×', 0.25),
  field('amount', 'Amount', 82, 0, 100, '%'),
  menu('mode', 'Travel', ['Above base', 'Around base', 'Set range']),
  field('base', 'Resting value', 18, 0, 127),
  field('floor', 'Range start', 0, 0, 127),
  field('ceiling', 'Range end', 127, 0, 127),
  ...slots.flatMap(i => [
    {
      ...menu('route' + i, 'Output ' + i, targets, i === 1 ? 21 : 0),
      reserved: stripControllers.map(cc => cc + 1),
    },
    field('depth' + i, 'Depth ' + i, 100, -100, 100, '%'),
  ]),
]
const bend = (x: number, k: number) => Math.max(0, Math.min(1, x)) ** (2 ** (k / 50))
function contour(p: Patch) {
  const a = p.attack! * p.stretch!,
    d = p.decay! * p.stretch!,
    r = p.release! * p.stretch!,
    s = p.sustain! / 100
  const value = (t: number) =>
    t < a ? bend(t / a, p.attackSlope!) : t < a + d ? 1 - (1 - s) * bend((t - a) / d, p.decaySlope!) : s
  const read = (age: number, hold: number) => {
    if (age < 0) return 0
    if (age < hold) return value(age)
    return age < hold + r ? value(hold) * (1 - bend((age - hold) / r, p.releaseSlope!)) : 0
  }
  return { a, d, r, s, read }
}
function routes(p: Patch) {
  const map = new Map<number, number>()
  if (p.amount! > 0)
    for (const i of slots) {
      const cc = Math.round(p['route' + i]!) - 1
      const depth = p['depth' + i]! / 100
      if (cc >= 0 && cc < 120 && !stripControllers.includes(cc) && depth !== 0 && !map.has(cc))
        map.set(cc, depth)
    }
  return map
}
function data(p: Patch, score: Score) {
  const env = contour(p),
    interval = p.interval!
  // A chord with one length is a single envelope at its strongest velocity.
  const chords = new Map<string, { start: number; length: number; hold: number; velocity: number }>()
  for (const h of inputNotes(score)) {
    const start = p.align ? Math.ceil(h.at / interval) * interval : h.at
    if (!(start >= 0 && start < score.length)) continue
    const velocity = p.velocity ? h.velocity / 127 : 1
    const id = start + '/' + h.length
    const chord = chords.get(id)
    if (chord) chord.velocity = Math.max(chord.velocity, velocity)
    else chords.set(id, { start, length: h.length, hold: p.gate ? h.length : env.a + env.d, velocity })
  }
  const notes = [...chords.values()].sort((a, b) => a.start - b.start)
  // Ordered note and stage landmarks survive fractional start times, even between regular samples.
  const marks = new Set<number>()
  const put = (at: number) => {
    if (at >= 0 && at < score.length) marks.add(at)
  }
  for (const h of notes) {
    const count = p.repeat === 1 ? Math.ceil(h.length / interval) : p.repeat === 2 ? 9 : 1
    for (let n = 0; n < count && n < 96; n++) {
      const a = h.start + n * interval
      if (a >= score.length) break
      const hold = p.repeat === 1 && p.gate ? h.hold - n * interval : h.hold
      put(a)
      put(a + Math.min(env.a, hold))
      put(a + Math.min(env.a + env.d, hold))
      put(a + hold)
      put(a + hold + env.r)
    }
  }
  // Read points in rising order. A note drops out once its last tail is silent.
  let next = 0
  let sounding: typeof notes = []
  const repeats = (h: (typeof notes)[number]) =>
    p.repeat === 2 ? 8 : p.repeat === 1 && !p.gate ? Math.max(0, Math.ceil(h.length / interval) - 1) : 0
  const sample = (at: number) => {
    while (next < notes.length && notes[next]!.start <= at) sounding.push(notes[next++]!)
    sounding = sounding.filter(h => at - h.start < repeats(h) * interval + h.hold + env.r + 1e-6)
    let y = 0
    for (const h of sounding) {
      const t = at - h.start
      if (p.repeat === 1) {
        const offset =
          Math.min(Math.floor(t / interval), Math.max(0, Math.ceil(h.length / interval) - 1)) * interval
        y = Math.max(y, h.velocity * env.read(t - offset, p.gate ? h.hold - offset : h.hold))
      } else {
        let amount = h.velocity
        for (let n = 0; n <= (p.repeat === 2 ? 8 : 0) && t >= n * interval; n++) {
          const age = t - n * interval
          if (age < h.hold + env.r) y = Math.max(y, amount * env.read(age, h.hold))
          amount *= p.feedback! * 0.01
        }
      }
    }
    return y
  }
  return { notes, marks, sample }
}
function process(p: Patch, score: Score) {
  const most = controlLimit(score)
  const notes = inputNotes(score).map(n => ({ ...n }))
  const map = routes(p)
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
  if (!map.size || !notes.length) return { notes, controls: original }
  const env = data(p, score)
  if (!env.notes.length) return { notes, controls: original }
  const begin = Math.min(...env.notes.map(n => n.start))
  const pass = original.filter(c => !map.has(c.cc) || c.at < begin)
  // Reserve the last controller event of each route for its resting value.
  const limit = Math.floor((most - pass.length) / map.size) - 1
  if (limit < 2) return { notes, controls: original }
  for (const e of original) if (map.has(e.cc) && e.at >= begin) env.marks.add(e.at)
  const times = [...env.marks].sort((a, b) => a - b)
  const available = Math.min(Math.ceil((score.length - begin) * 16), Math.max(0, limit - times.length))
  for (let i = 1; i < available; i++) env.marks.add(begin + ((score.length - begin) * i) / available)
  // Coalesce dense passages over the entire pass instead of dropping the last beats.
  const points =
    times.length > limit
      ? Array.from({ length: limit }, (_, i) => times[Math.round((i * (times.length - 1)) / (limit - 1))]!)
      : [...env.marks].sort((a, b) => a - b)
  const values = points.map(env.sample)
  const controls: Control[] = [...pass]
  for (const [cc, gain] of map) {
    const prior = original.filter(e => e.cc === cc).sort((a, b) => a.at - b.at)
    let current = p.base!,
      index = 0,
      last = -1

    const depth = p.amount! * 0.01 * gain
    const level = (v: number) => {
      const wave = p.mode === 1 ? 2 * v - 1 : v
      const raw =
        p.mode === 2
          ? p.floor! + (p.ceiling! - p.floor!) * (depth > 0 ? v : 1 - v) * Math.abs(depth)
          : current + wave * depth * (p.mode === 1 ? 63.5 : 127)
      return Math.round(Math.max(0, Math.min(127, raw)))
    }
    for (let i = 0; i < points.length; i++) {
      const at = points[i]!
      while (index < prior.length && prior[index]!.at <= at) current = prior[index++]!.value
      const value = level(values[i]!)
      if (last !== value) controls.push({ at, cc, value })
      last = value
    }
    if (last !== level(0))
      controls.push({ at: Math.max(score.length - 1 / 64, points.at(-1)!), cc, value: level(0) })
  }
  return { notes, controls: controls.sort((a, b) => a.at - b.at).slice(0, most) }
}

function face(f: Face) {
  const { html, svg, patch: p, change, tick } = f
  const { a, d, r, read } = contour(p)
  const hold = a + d + (p.gate ? 1 : 0),
    end = Math.max(0.0625, hold + r)
  const curve = Array.from({ length: 145 }, (_, i) =>
    [8 + 2 * i, 99 - 86 * read((end * i) / 144, hold)].join(','),
  ).join(' ')
  const map = routes(p)
  const assigned = new Set(slots.map(i => p['route' + i]! - 1))
  const current = process(p, f).controls
  const values = new Map<number, number>()
  for (const c of current) if (c.at <= tick) values.set(c.cc, c.value)
  const x = (t: number) => 8 + (288 * t) / end
  const adjust = (event: PointerEvent) => {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const u = Math.max(0, Math.min(1, (((event.clientX - box.left) / box.width) * 304 - 8) / 288))
    const v = Math.max(0, Math.min(1, (99 - (112 * (event.clientY - box.top)) / box.height) / 86))
    const total = Math.max(1, p.attack! + p.decay!)
    const at = (u * end) / p.stretch!
    const sustain = Math.round(v * 100)
    // Past the fall, a tap sets only the hold level.
    if (at > total) return change({ sustain })
    const attack = Math.min(8, Math.round(at * 16) / 16)
    change({ attack, decay: Math.min(8, total - attack), sustain })
  }
  return html`<section class="tideglass">
 <style>
 .tideglass{border:1px solid #38647c;border-radius:12px;padding:10px;background:linear-gradient(#133247,#061b2d);color:#e3f5fa;font:12px ui-monospace,monospace;container-type:inline-size}
 .tideglass header{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
 .tideglass strong{font:italic 20px Georgia,serif;color:#a1fff8}
 .tideglass svg{display:block;width:100%;height:auto;cursor:crosshair;margin:8px 0;touch-action:manipulation;background:#071926;border-radius:6px}
 .tideglass nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
 .tideglass button{font:600 11px ui-monospace,monospace;border-radius:6px;min-height:45px;min-width:0;background:#0d2a3e;color:#b2d3df;border:1px solid #426579;padding:3px}
 .tideglass button[aria-pressed=true]{color:#a1fff8;border-color:#7bf7e3;background:#05444c}
 .tideglass button:focus-visible{outline:2px solid #ffd788;outline-offset:1px}
 .tideglass button b{display:block;font-size:14px;color:#ffdb91}
 @container(min-width:530px){.tideglass nav{grid-template-columns:repeat(8,minmax(0,1fr))}}
 </style>
 <header><strong>Tide Glass</strong><span>${map.size} / 8 • ${p.amount}%</span>
 <button type="button" @click=${() => change({ repeat: (p.repeat! + 1) % 3 })}>${['Once', 'Held', 'Echo'][p.repeat!]}</button></header>
 <svg viewBox="0 0 304 112" role="img" aria-label="Envelope preview. Change attack, decay and sustain on the panel." @pointerup=${adjust}>
 ${[13, 34.5, 56, 77.5, 99].map(y => svg`<path d=${'M8 ' + y + 'h288'} stroke="#356177" stroke-dasharray="2 4"/>`)}
 <polygon points=${'8,99 ' + curve + ' 296,99'} fill="#147f87" opacity=".42"/>
 <polyline points=${curve} stroke="#82fbe9" stroke-width="2" fill="none"/>
 ${[a, a + d, hold].map(t => svg`<path d=${'M' + x(t) + ' 99V' + (99 - 86 * read(t, hold))} stroke="#779bac"/><circle cx=${x(t)} cy=${99 - 86 * read(t, hold)} r="3.8" fill="#ffe292"/>`)}
 </svg>
 <nav aria-label="Controller routes">${slots.map(i => {
   const key = 'route' + i,
     cc = p[key]! - 1,
     on = cc >= 0
   const next = Array.from({ length: 120 }, (_, j) => (19 + i + j) % 120).find(k => !assigned.has(k))!
   return html`<button type="button" aria-pressed=${on} aria-label=${'Output ' + i + (on ? ' remove CC ' + cc : ' add CC ' + next)} @click=${() => change({ [key]: on ? 0 : next + 1 })}>${on ? 'CC ' + cc : 'Add ' + i}<b>${on ? (values.get(cc) ?? '–') : '+'}</b></button>`
 })}</nav></section>`
}
export const device: Device = {
  id: 'tideglass',
  title: 'Tide Glass',
  kind: 'transform',
  accent: '#81f3df',
  surface: '#10283d',
  help: 'Send a note envelope to up to eight CCs. Overlaps follow the strongest contour. The first active output owns a shared CC. Tap the curve to adjust rise, fall and hold.',
  dials,
  face,
  process,
  presets: [
    { name: 'Glint', patch: {} },
    {
      name: 'Low tide',
      patch: {
        attack: 1.5,
        attackSlope: 45,
        release: 2,
        amount: 70,
        mode: 1,
        base: 63,
        route2: 22,
        depth2: -68,
      },
    },
    {
      name: 'Harbor bells',
      patch: {
        repeat: 2,
        gate: 0,
        feedback: 68,
        interval: 1,
        attack: 0.0625,
        decay: 0.25,
        release: 0.25,
        mode: 2,
        floor: 12,
        ceiling: 107,
      },
    },
    {
      name: 'Beacon',
      patch: { align: 1, repeat: 1, interval: 0.5, velocity: 0, attack: 0, decay: 0.375, release: 0.125 },
    },
  ],
}
