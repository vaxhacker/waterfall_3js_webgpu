import { keyButton } from '@waterfallmusic/sdk/choice'
import type { TimedScore } from '@waterfallmusic/sdk/devices/bank'
import type { Control, Device, Dial, Face, Patch } from '@waterfallmusic/sdk/devices/types'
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
  menu('trigger', 'Trigger', ['Layered keys', 'Retrigger', 'Sync', 'Loop']),
  menu('align', 'Start', ['Note', 'Next grid']),
  { ...menu('repeat', 'Repeat', ['Once', 'Held', 'Echo']), advanced: true },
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
  menu('wrap', 'Loop end', ['Cut', 'Carry'], 1),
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
for (const d of dials) {
  if (d.key === 'repeat') d.shown = p => !p.trigger
  if (d.key === 'feedback') d.shown = p => !p.trigger && p.repeat === 2
  if (d.key === 'interval')
    d.shown = p => p.trigger === 2 || (!p.trigger && !!p.repeat) || (!autonomous(p) && !!p.align)
  if (['align', 'gate', 'velocity'].includes(d.key)) d.shown = p => !autonomous(p)
  if (d.key === 'floor' || d.key === 'ceiling') d.shown = p => p.mode === 2
  if (d.key === 'base') d.shown = p => p.mode !== 2
  if (d.key.endsWith('Slope')) d.shown = p => !!p[d.key.slice(0, -5)]
  if (d.key.startsWith('depth')) d.shown = p => !!p['route' + d.key.slice(5)]
}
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
function aligned(p: Patch, at: number) {
  return p.align ? Math.ceil(at / p.interval!) * p.interval! : at
}
const autonomous = (p: Patch) => p.trigger === 2 || p.trigger === 3
const periodOf = (p: Patch, { a, d, r }: ReturnType<typeof contour>) =>
  p.trigger === 2 ? p.interval! : a + d + r

// No fictitious notes are needed in the score for a clocked envelope.
// Sync restarts on each grid line. Loop waits for the end of release.
function clocked(p: Patch, score: TimedScore) {
  const env = contour(p)
  const period = periodOf(p, env)
  const hold = env.a + env.d
  const marks = new Set<number>()
  if (period > 0) {
    // Respect the same output budget as the note-driven contour. A very
    // short loop can repeat many times between samples.
    const count = Math.ceil(score.length / period)
    const step = Math.max(1, Math.ceil(count / controlLimit(score)))
    for (let i = 0; i < count; i += step) {
      const start = i * period
      for (const t of [0, env.a, hold, hold + env.r])
        if (t < period && start + t < score.length) marks.add(start + t)
    }
  } else marks.add(0)
  const sample = (at: number) => (period ? env.read(at - Math.floor(at / period) * period, hold) : 0)
  return { notes: [{ start: 0 }], marks, sample }
}
function data(p: Patch, score: TimedScore) {
  if (autonomous(p)) return clocked(p, score)
  const env = contour(p),
    interval = p.interval!
  const carry = p.wrap && !score.first
  const strikes = score.strikes ?? [{ notes: inputNotes(score), includes: (age: number) => !age || !!carry }]
  const notes = strikes
    .flatMap(({ notes, includes }) => {
      // A chord with one length is a single envelope at its strongest velocity.
      const chords = new Map<string, { start: number; length: number; hold: number; velocity: number }>()
      for (const h of notes) {
        const start = aligned(p, h.at)
        // Keep the absolute grid date until we know which turns can contribute.
        if (start < 0 || (start >= score.length && !p.wrap)) continue
        const velocity = p.velocity ? h.velocity / 127 : 1
        // The end of the pass lets every key go. Only the release rings on into the next one.
        const length = Math.min(h.length, score.length - h.at)
        const id = start + '/' + length
        const chord = chords.get(id)
        if (chord) chord.velocity = Math.max(chord.velocity, velocity)
        else chords.set(id, { start, length, hold: p.gate ? length : env.a + env.d, velocity })
      }
      // How long after its strike a note can still be heard, with all its echoes.
      const ring = (h: { length: number; hold: number }) =>
        (p.repeat === 2 ? 8 * interval : p.repeat === 1 && !p.gate ? h.length : 0) + h.hold + env.r
      // A long grid can postpone the onset by several passes. Check the
      // actual source of the onset and each older release separately.
      return [...chords.values()].flatMap(h => {
        if (!p.wrap) return [h]
        const due = Math.floor(h.start / score.length)
        const end = Math.ceil((h.start + ring(h)) / score.length)
        const sounding = []
        for (let age = due; age < Math.max(due + 1, end); age++)
          if (includes(age)) sounding.push({ ...h, start: h.start - age * score.length })
        return sounding
      })
    })
    .sort((a, b) => a.start - b.start)
  if (p.trigger === 1 && p.gate) {
    // Any key-up after the newest strike releases this one shared envelope.
    // A simultaneous key-up belongs to the previous strike.
    const ends = notes.map(h => h.start + h.length).sort((a, b) => a - b)
    let i = 0
    for (const h of notes) {
      while (i < ends.length && ends[i]! <= h.start) i++
      h.hold = Math.min(h.hold, (ends[i] ?? Infinity) - h.start)
    }
  }
  // Ordered note and stage landmarks survive fractional start times, even between regular samples.
  const marks = new Set<number>()
  const put = (at: number) => {
    if (at >= 0 && at < score.length) marks.add(at)
  }
  if (carry) put(0)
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
    while (next < notes.length && notes[next]!.start <= at) {
      const h = notes[next++]!
      if (p.trigger === 1 && sounding[0]?.start !== h.start) sounding.length = 0
      sounding.push(h)
    }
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
function process(p: Patch, score: TimedScore) {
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
  if (!map.size || (!autonomous(p) && !notes.length && !score.strikes)) return { notes, controls: original }
  const env = data(p.trigger ? { ...p, repeat: 0 } : p, score)
  if (!env.notes.length) return { notes, controls: original }
  // Carried tails own their controllers from the start of the pass.
  const carry = p.wrap && !score.first
  const begin = carry ? 0 : env.notes[0]!.start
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
    limit === 1
      ? [begin]
      : times.length > limit
        ? Array.from({ length: limit }, (_, i) => times[Math.round((i * (times.length - 1)) / (limit - 1))]!)
        : [...env.marks].sort((a, b) => a - b)
  const values = points.map(env.sample)
  const end = points.at(-1)!
  const rest = score.length - Math.min(1 / 64, (score.length - end) / 2)
  // Resolve the final resting level through the same range, polarity and
  // upstream CC path as all earlier points. Repeated values are coalesced.
  if (rest < score.length && !p.wrap) {
    points.push(rest)
    values.push(0)
  }
  const controls: Control[] = [...pass]
  for (const [cc, gain] of map) {
    const prior = original.filter(e => e.cc === cc).sort((a, b) => a.at - b.at)
    let current = (carry ? prior.at(-1)?.value : undefined) ?? p.base!,
      index = 0,
      last = -1

    for (let i = 0; i < points.length; i++) {
      const at = points[i]!,
        v = values[i]!
      while (index < prior.length && prior[index]!.at <= at) current = prior[index++]!.value
      const depth = p.amount! * 0.01 * gain
      const wave = p.mode === 1 ? 2 * v - 1 : v
      const raw =
        p.mode === 2
          ? p.floor! + (p.ceiling! - p.floor!) * (depth > 0 ? v : 1 - v) * Math.abs(depth)
          : current + wave * depth * (p.mode === 1 ? 63.5 : 127)
      const value = Math.round(Math.max(0, Math.min(127, raw)))
      if (last !== value) controls.push({ at, cc, value })
      last = value
    }
  }
  return { notes, controls: controls.sort((a, b) => a.at - b.at).slice(0, most) }
}

let preview: { key: string; controls: Control[] } | undefined
function face(f: Face) {
  const { html, svg, patch: p, change, tick } = f
  const { a, d, r, s, read } = contour(p)
  const hold = a + d + (!autonomous(p) && p.gate ? 1 : 0)
  const end = Math.max(0.0625, hold + r)
  const x = (t: number) => 8 + (288 * t) / end
  const y = (level: number) => 99 - 86 * level
  const path = Array.from({ length: 145 }, (_, i) => {
    const t = (end * i) / 144
    return x(t) + ',' + y(read(t, hold))
  }).join(' ')
  const map = routes(p)
  const assigned = new Set(slots.map(i => p['route' + i]! - 1))
  const values = new Map<number, number>()
  const key = JSON.stringify([
    p,
    f.length,
    f.bars,
    f.first,
    f.controls,
    f.notes.map(h => [h.at, h.length, h.velocity]),
  ])
  if (preview?.key !== key) preview = { key, controls: process(p, f).controls }
  for (const c of preview.controls) if (c.at <= tick) values.set(c.cc, c.value)
  const period = periodOf(p, { a, d, r, s, read })
  const latest = autonomous(p)
    ? period
      ? Math.floor(tick / period) * period
      : -1
    : inputNotes(f).reduce((most, note) => {
        const at = aligned(p, note.at)
        return at <= tick ? Math.max(at, most) : most
      }, -1)
  const elapsed = tick - latest
  const peak = (position: number, sustain: number) => {
    const span = p.attack! + p.decay!
    // X covers the entire stretched trace. Only the rising and falling
    // parts can move the peak. The plateau and tail edit level alone.
    if (position > span + 1e-8 || !span) return change({ sustain })
    const attack = Math.min(8, Math.max(0, span - 8, Math.round(position * 16) / 16))
    change({ attack, decay: span - attack, sustain })
  }
  // Lit can replace the listeners on a transport refresh while the same
  // SVG keeps capture. Keep the initiating pointer on that element.
  const endDrag = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    if (el.dataset.dragPointer !== String(e.pointerId)) return
    delete el.dataset.dragPointer
    el.querySelector('.tg-cursor')?.setAttribute('transform', 'translate(-400 -400)')
  }
  const adjust = (e: PointerEvent) => {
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
    const u = Math.min(1, Math.max(0, (((e.clientX - box.left) * 304) / box.width - 8) / 288))
    const v = Math.min(1, Math.max(0, (99 - ((e.clientY - box.top) * 112) / box.height) / 86))
    if (e.type === 'pointerdown' || e.type === 'pointermove')
      el.querySelector('.tg-cursor')?.setAttribute('transform', `translate(${x(u * end)} ${y(v)})`)
    else peak((u * end) / p.stretch!, Math.round(v * 100))
  }
  const nudge = (e: KeyboardEvent) => {
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    peak(Math.min(p.attack! + p.decay!, p.attack! + dx / 16), Math.max(0, Math.min(100, p.sustain! + dy)))
  }
  const stages = [
    ['Rise', a],
    ['Fall', d],
    ['Hold', s * 100],
    ['Release', r],
  ] as const
  return html`<section class="tideglass" aria-label="Envelope and controller outputs">
    <style>
      .tideglass {font:700 12px/1.3 Arial,sans-serif;color:#dbf8f7;border:1px solid #07171f;
        padding:clamp(8px,1.4cqi,15px);border-radius:9px;
        background:repeating-linear-gradient(0deg,#05212e13 0 1px,#ffffff08 1px 2px,transparent 2px 4px),
          linear-gradient(116deg,#193b51,#34627a 24%,#1c485d 61%,#183346);
        box-shadow:inset 0 2px 1px #b7e7f590,inset 0 -3px #102532,0 3px 6px #0007}
      .tideglass * {box-sizing:border-box;min-width:0}
      .tideglass .tg-head,.tideglass .tg-scale {display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap}
      .tideglass .tg-head {margin:0 0 8px;letter-spacing:.08em;font-weight:700}
      .tideglass .tg-head strong {color:#d8fdff;font:italic 700 15px/1.2 Arial,sans-serif;text-shadow:0 1px 2px #0a1e2b}
      .tideglass .tg-head strong:before {content:"";display:inline-block;width:18px;height:12px;margin-right:7px;
        background:repeating-linear-gradient(-58deg,#aff7e8 0 3px,transparent 3px 5px)}
      .tideglass .tg-head span {margin-left:auto;font:700 11px monospace;color:#fbebbb;letter-spacing:0}
      .tideglass :is(button, music-key) {padding:5px 8px;border-radius:5px;color:#d3e9ed;min-height:35px;cursor:pointer;
        font:700 12px/1.2 Arial,sans-serif;box-shadow:inset 0 1px #fff4,inset 0 -2px #02111c,0 1px 2px #86b6c680;
        border:1px solid #0e232f;background:linear-gradient(#48616d,#243d4a 59%,#18323f)}
      .tideglass :is(button, music-key):hover {filter:brightness(1.18);border-color:#75fff2}
      .tideglass :is(button:focus-visible, music-key[data-ring]),.tideglass .tg-trace:focus-visible {outline:2px solid #ffdf87;outline-offset:1px}
      .tideglass .tg-head :is(button, music-key) {min-width:64px;color:#153443;background:linear-gradient(#f0fffd,#8dbfc5);
        box-shadow:inset 0 -3px #678b96,0 1px #111a}
      .tideglass .tg-glass {background:#06181f;border:3px solid #101e2a;border-radius:7px;
        box-shadow:0 -2px 2px #051b28,0 2px #91c0c6a6,inset 0 0 5px #000}
      .tideglass .tg-field {isolation:isolate;position:relative;background:linear-gradient(100deg,#0c3139,#095367 72%,#153346)}
      .tideglass .tg-field:before {content:"";position:absolute;inset:0;z-index:-1;
        background:linear-gradient(96deg,#081526bd,#08152655 66%,#061a27b8),var(--cascade) center 55%/cover;
        filter:grayscale(1) contrast(1.26);mix-blend-mode:luminosity;opacity:.64}
      .tideglass .tg-field:after {content:"";position:absolute;inset:0;pointer-events:none;
        background:repeating-linear-gradient(0deg,#040b131e 0 1px,transparent 1px 3px);
        box-shadow:inset 0 0 14px #061721bf}
      .tideglass .tg-trace {display:block;cursor:crosshair;touch-action:none;width:100%;height:clamp(137px,26cqi,215px)}
      .tideglass .tg-scale {font:700 11px/1.2 monospace;color:#97d8d5;padding:5px 8px;letter-spacing:.06em}
      .tideglass .tg-scale b {color:#fadc9d}
      .tideglass .tg-data,.tideglass nav {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
      .tideglass .tg-data {padding:6px 4px 1px;margin-bottom:8px;font:700 11px/1.4 monospace;color:#b9d9e5}
      .tideglass .tg-data span {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-around;gap:2px}
      .tideglass .tg-data b {font-size:13px;color:#fff0bd;letter-spacing:.02em}
      .tideglass nav {grid-template-columns:repeat(8,minmax(0,1fr));border-top:1px solid #aed0de5e;padding-top:8px}
      .tideglass nav :is(button, music-key) {min-height:54px;padding:5px 3px}
      .tideglass nav :is(button, music-key)[aria-pressed=true] {background:linear-gradient(#315961,#19454d);color:#a1ffdd;
        border-color:#091f29;box-shadow:inset 0 2px 3px #001320b3,0 1px #c6f8fb9c}
      .tideglass nav b {display:block;font:700 15px/1.4 monospace;color:#ffe5aa}
      .tideglass nav i {display:block;height:5px;margin:1px 3px 2px;background:
        repeating-linear-gradient(to right,transparent 0 calc(10% - 1px),#112633 calc(10% - 1px) 10%),
        linear-gradient(to right,#6dffdc var(--tg-level),#102c37 var(--tg-level));box-shadow:0 1px #fff3}
      @container (width < 580px) {
        .tideglass nav {grid-template-columns:repeat(4,minmax(0,1fr))}
        .tideglass .tg-data span {flex-direction:column}
        .tideglass .tg-head strong {font-size:13px}
        .tideglass .tg-head {gap:4px}
      }
      @container (width < 344px) {
        .tideglass .tg-head strong {width:100%}
        .tideglass .tg-head span {margin:0}
        .tideglass .tg-data {grid-template-columns:repeat(2,minmax(0,1fr))}
        .tideglass .tg-data span {flex-direction:row}
      }
    </style>
    <div class="tg-head">
      <strong>ENV / 08</strong><span>${map.size} ACTIVE · ${p.amount}%</span>
      ${
        p.trigger
          ? ['Layered keys', 'Retrigger', 'Sync', 'Loop'][p.trigger]
          : keyButton(
              html,
              { label: 'Repeat · ' + ['Once', 'Held', 'Echo'][p.repeat!] },
              ['Once', 'Held', 'Echo'][p.repeat!],
              () => change({ repeat: (p.repeat! + 1) % 3 }),
            )
      }
    </div>
    <div class="tg-glass">
      <div class="tg-field">
        <svg class="tg-trace" viewBox="0 0 304 112" preserveAspectRatio="none" role="group" tabindex="0"
          aria-label="Envelope. Left and right move the peak, up and down set the hold level."
          @pointerdown=${adjust} @pointermove=${adjust} @pointerup=${adjust} @keydown=${nudge}
          @pointercancel=${endDrag} @lostpointercapture=${endDrag}>
          ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(
            i => svg`<path d=${`M8 ${13 + i * 10.75}h288M${8 + i * 36} 13v86`}
            stroke="#aff5fc" stroke-opacity=${i % 2 ? 0.19 : 0.4} stroke-width=".5" stroke-dasharray="1 2"/>`,
          )}
          <path d=${`M8 13H${x(a + d)}V99H8Z`} fill="#87efe8" opacity=".08"/>
          <polygon points=${`8,99 ${path} 296,99`} fill="#20cfbe" opacity=".32"/>
          ${latest >= 0 && elapsed < end ? svg`<path d=${`M${x(elapsed)} 8v96`} stroke="#ffb665" stroke-width="1.2"/>` : null}
          <polyline points=${path} stroke="#0a3335" stroke-width="4" fill="none"/>
          <polyline points=${path} stroke="#7cffe4" stroke-width="1.75" fill="none"/>
          ${[a, a + d, hold].map(
            (
              t,
              i,
            ) => svg`<path d=${`M${x(t)} 99V${y(i === 0 ? 1 : s)}`} stroke="#c2fffa" stroke-width=".8" stroke-dasharray="2 2"/>
            <circle cx=${x(t)} cy=${y(i === 0 ? 1 : s)} r="3.9" fill="#ffdc87" stroke="#153343" stroke-width="1.5"/>`,
          )}
          <path class="tg-cursor" transform="translate(-400 -400)" d="M-304 0H304M0 -112V112" stroke="#fff" stroke-dasharray="2 1"/>
        </svg>
      </div>
      <div class="tg-scale"><span>0</span><b>${p.stretch}×</b><span>${Number(end.toFixed(3))} STEPS</span></div>
    </div>
    <div class="tg-data">${stages.map(([label, v], i) => html`<span>${label}<b>${Number(v.toFixed(3))}${i === 2 ? '%' : ''}</b></span>`)}</div>
    <nav aria-label="Controller routes">${slots.map(i => {
      const key = 'route' + i,
        cc = p[key]! - 1,
        on = cc >= 0
      const next = Array.from({ length: 120 }, (_, j) => (19 + i + j) % 120).find(k => !assigned.has(k))!
      const value = values.get(cc)
      const level = (100 * (value ?? 0)) / 127
      return keyButton(
        html,
        { label: 'Output ' + i + (on ? ' remove CC ' + cc : ' add CC ' + next), pressed: on },
        html`${on ? 'CC ' + cc : 'Add ' + i}<b>${on ? (value ?? '–') : '+'}</b><i style=${`--tg-level:${level}%`}></i>`,
        () => change({ [key]: on ? 0 : next + 1 }),
      )
    })}</nav>
  </section>`
}
export const device: Device = {
  id: 'tideglass',
  title: 'Tide Glass',
  kind: 'transform',
  accent: '#81f3df',
  surface: '#10283d',
  help: 'Layered keys follow the strongest contour. Retrigger starts over on each strike and releases at the first key up. Sync follows the grid. Loop starts again when release ends.',
  dials,
  face,
  process,
  wraps: p => !!p.wrap && !autonomous(p),
  presets: [
    { name: 'Glint', patch: { wrap: 1 } },
    {
      name: 'Low tide',
      patch: {
        wrap: 1,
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
        wrap: 1,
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
      patch: {
        wrap: 1,
        align: 1,
        repeat: 1,
        interval: 0.5,
        velocity: 0,
        attack: 0,
        decay: 0.375,
        release: 0.125,
      },
    },
  ],
}
