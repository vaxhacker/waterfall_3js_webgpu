import type { AudioFrame, Device, Dial, Face, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const lanes = ['Shelf', 'Shoal', 'Floor', 'Wash']
const hues = ['#67f7d9', '#ffb36e', '#b5b8ff', '#f5e47e']
const counts = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const list = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...counts(key, label, 0, choices.length - 1, value),
  choices,
})
const address = (lane: number, bank: number) => (bank === 0 ? 'near' : 'far') + (lane + 1)
const shapes = ['Divide', 'Backwash', 'Swell', 'Fall', 'Tremor', 'Shuffle']
const initial = [
  [0x33, 0x0c, 0xc0, 0xa0],
  [0x51, 0x86, 0x28, 0x1c],
]
const trios = [
  { name: 'Dry Circuit', voices: ['Kick', 'Snare', 'Hat'] },
  { name: 'Glass Current', voices: ['Pluck', 'Gong', 'Chime'] },
  { name: 'Night Air', voices: ['Bass', 'Choir', 'Wind'] },
]
const padCount = 16
const sources = [
  ...Array.from({ length: padCount }, (_, index) => 'Pad ' + (index + 1)),
  ...trios.flatMap(t => t.voices),
]

// Source numbers 1–16 retain their rack assignments. The nine
// internal voices are built on first use and read without modifying the pads.
// Drums are fixed two-second sounds. Tuned voices are written to last sixteen steps
// at the song's tempo and concert pitch, so fitting them to the grid never bends them.
const drums = 3
const voices = new Map<number, { source: Source; tempo: number; root: number }>()
function instrument(index: number, tempo: number, root: number): Source {
  const tuned = index >= drums
  const cached = voices.get(index)
  if (cached && (!tuned || (cached.tempo === tempo && cached.root === root))) return cached.source
  const seconds = tuned ? 240 / tempo : 2
  const left = new Float32Array(Math.round(24000 * seconds))
  const right = new Float32Array(left.length)
  const fundamental = [49, 183, 3170, 220, 110, 660, 55, 165, 330][index]! * (tuned ? root / 440 : 1)
  const tau = 2 * Math.PI
  let smooth = 0
  for (let i = 0; i < left.length; i++) {
    // Pitch runs in seconds. Envelopes and wobble follow the grid, two units to sixteen steps.
    const t = (i * seconds) / left.length
    const span = (i * 2) / left.length
    const noise = dice(index, i) / 2147483648 - 1
    smooth += (noise - smooth) * 0.12
    const phase = tau * fundamental * t
    let sample: number
    let side = 0
    if (!tuned) {
      const age = t % (index === 2 ? 0.125 : 0.25)
      const attack = Math.min(1, age * 1400)
      const body = Math.sin(tau * (fundamental * age + 1.48 * (1 - Math.exp(-age * 50))))
      const drum = index === 0 ? body : index === 1 ? body * 0.46 + noise * 0.54 : (noise - smooth) * 0.68
      sample = attack * drum * Math.exp(-age * [24, 30, 58][index]!)
    } else if (index < 6) {
      const fm = Math.sin(phase * (index === 4 ? 1.413 : 2.01)) * Math.exp(-span * 3)
      const ring = Math.sin(phase + 2.5 * fm) + 0.32 * Math.sin(phase * 3.03)
      sample = 0.64 * ring * Math.exp(-span * (index === 3 ? 4 : 1.45))
      side = 0.09 * Math.sin(phase * 1.004) * Math.exp(-span * 2)
    } else {
      const shimmer = Math.sin(phase + 0.51 * Math.sin(span * 5)) + 0.27 * Math.sin(phase * 2.001)
      sample = index === 8 ? 0.9 * smooth + 0.18 * shimmer : 0.52 * shimmer + 0.15 * Math.sin(phase * 1.5)
      side = 0.09 * Math.sin(phase * 1.007 + Math.sin(span * 4))
    }
    const edge = Math.min(1, span * (index < 6 ? 650 : 4), (2 - span) * 8)
    left[i] = (sample + side) * edge
    right[i] = (sample - side) * edge
  }
  const source = { id: 'voice-' + index, left, right, rate: left.length / seconds }
  voices.set(index, { source, tempo, root })
  return source
}

const dials: Dial[] = [
  ...lanes.slice(0, 3).map((name, i) => ({
    ...counts('source' + i, name + ' source', 1, sources.length, i + 1),
    choices: sources,
  })),
  counts('cycle', 'Source span', 1, 32, 16, 'steps'),
  counts('span', 'Gate span', 1, 8, 8, 'steps'),
  list('trim', 'Read span', ['Full source', 'Restart at gate span']),
  list('clocking', 'Read mode', ['Fit span', 'Natural slices']),
  list('layer', 'Drawing', ['Replace', 'Layer']),
  list('bank', 'Edit page', ['Near', 'Far']),
  counts('swap', 'Alternate pages', 0, 24, 8, 'steps'),
  counts('pinned', 'Row locks', 0, 15, 0),
  counts('seed', 'Fill seed', 0, 255, 21),
  counts('reverse', 'Reverse rows', 0, 7, 0),
  ...lanes.slice(0, 3).map((name, i) => list('speed' + i, name + ' rate', ['Half', 'Normal', 'Double'], 1)),
  counts('decay', 'Decay', 0, 100, 0, 'ms'),
  counts('sustain', 'Sustain', 0, 100, 68, '%'),
  counts('release', 'Release', 0, 100, 0, 'ms'),
  ...lanes
    .slice(0, 3)
    .flatMap((label, i) => [
      list('readMode' + i, label + ' timing', ['Follow', 'Fit span', 'Natural slices']),
      counts('resonance' + i, label + ' resonance trim', -90, 90, 0, '%'),
    ]),
  counts('attack', 'Rise', 0, 60, 3, 'ms'),
  counts('hold', 'Gate hold', 5, 100, 100, '%'),
  counts('edge', 'Boundary fade', 0, 30, 4, 'ms'),
  counts('filter', 'Tone', -100, 100, 0),
  counts('peak', 'Resonance', 0, 90, 18, '%'),
  counts('wash', 'Wash rows', 0, 7, 7),
  list('gesture', 'Wash shape', [...shapes, 'Vary']),
  ...shapes.map((label, i) => counts('blend' + i, label + ' mix', 0, 100, 100, '%')),
  counts('motion', 'Wash seed', 0, 255, 36),
  counts('wet', 'Wash blend', 0, 100, 65, '%'),
  counts('punch', 'Pressure', 0, 100, 8, '%'),
  ...initial.flatMap((row, bank) =>
    row.map((v, i) => counts(address(i, bank), (bank ? 'Far ' : 'Near ') + lanes[i], 0, 255, v)),
  ),
]

// Both memories are patch data. Sound sources and master settings stay live.
const rows = ['1', '2', '3', '4']
const settings = ['motion', 'gesture', 'wet']
const pages = ['near', 'far']
const memoryDefaults = [
  [51, 76, 128, 88, 88, 6, 80],
  [65, 42, 148, 198, 8, 3, 100],
]
dials.push(
  list('memory', 'Memory', ['A', 'B']),
  list('pathMode', 'Page sequence', ['Off', 'Play', 'Record']),
  counts('pathSpan', 'Sequence length', 1, 8, 8),
  counts('pathBits', 'Sequence mask', 0, 255, 204),
)
for (const [index, values] of memoryDefaults.entries()) {
  const slot = index === 0 ? 'A' : 'B'
  const keys = [...rows.map(row => pages[0]! + row), ...settings]
  for (const [i, name] of keys.entries()) {
    const field = dials.find(d => d.key === name)!
    dials.push({
      ...field,
      advanced: true,
      key: 'memory' + slot + i,
      label: slot + ' · ' + field.label.replace('Near ', ''),
      value: values[i]!,
    })
  }
}

const read = (p: Patch, k: string) => Math.round(p[k]!)
const bit = (v: number, n: number) => Boolean(v & (1 << n))
function page(p: Patch, step: number) {
  const hop = read(p, 'swap')
  const selected = read(p, 'pathMode')
    ? (read(p, 'pathBits') >>> (step % read(p, 'pathSpan'))) & 1
    : read(p, 'bank') ^ (hop ? Math.floor(step / hop) % 2 : 0)
  return selected
}
function draw(p: Patch, lane: number, step: number): Patch {
  const bank = read(p, 'bank')
  const locks = read(p, 'pinned')
  if (bit(locks, lane)) return {}
  const key = address(lane, bank)
  const changes: Patch = { [key]: read(p, key) ^ (1 << step) }
  if (lane < 3 && !read(p, 'layer') && bit(changes[key]!, step)) {
    for (let i = 0; i < 3; i++)
      if (lane !== i && !bit(locks, i)) {
        const other = address(i, bank)
        changes[other] = read(p, other) & ~(1 << step)
      }
  }
  return changes
}
function dice(seed: number, n: number) {
  let x = Math.imul(seed + 1, 0x343fd) ^ Math.imul(n + 1, 0x967a889b)
  x = Math.imul(x ^ (x >>> 13), 0x7feb352d)
  return (x ^ (x >>> 16)) >>> 0
}
function paint(p: Patch, copy: boolean): Patch {
  const seed = (read(p, 'seed') + 1) % 256
  const bank = read(p, 'bank')
  const changes: Patch = {}
  const locks = read(p, 'pinned')
  if (!copy) changes.seed = seed
  for (let i = 0; i < 4; i++) {
    if (bit(locks, i)) continue
    if (copy) {
      changes[address(i, 1 - bank)] = read(p, address(i, bank))
      continue
    }
    let row = 0
    for (let step = 0; step < 8; step++) {
      const draw = dice(seed, step)
      const on = i === 3 ? draw % 5 < 2 : read(p, 'layer') ? bit(draw, i) : (draw >>> 6) % 3 === i
      if (on) row |= 1 << step
    }
    changes[address(i, bank)] = row
  }
  return changes
}

function interp(channel: Float32Array, pos: number, size: number) {
  const i = Math.floor(pos)
  const a = channel[i]!
  return a + (channel[(i + 1) % size]! - a) * (pos - i)
}

function warp(shape: number, x: number) {
  if (shape === 0) return x % 0.25
  if (shape === 1) return 1 - x
  if (shape === 3) return x - 0.5 * x * x
  if (shape === 5) return (x + 0.5) % 1
  return x
}
function amplitude(shape: number, x: number) {
  return shape === 2 ? x * x : shape === 4 ? 0.5 - 0.5 * Math.cos(8 * Math.PI * x) : 1
}

// Source position comes from the absolute pulse. A closed gate never pauses the tape.
function laneAudio(f: AudioFrame, p: Patch, lane: number, source: Source, tuned: boolean) {
  const size = Math.min(source.left.length, source.right.length)
  if (!size || !(source.rate > 0)) return
  const frames = (f.rate * 15) / f.tempo
  const period = read(p, 'span')
  const steps = read(p, 'cycle')
  const speed = 2 ** (read(p, 'speed' + lane) - 1)
  const stride = (size * speed) / steps
  const mode = read(p, 'readMode' + lane)
  const slice = mode ? mode === 2 : read(p, 'clocking') === 1
  const reverse = bit(read(p, 'reverse'), lane)
  const wash = bit(read(p, 'wash'), lane)
  const max = Math.min(f.left.length, f.right.length)
  const up = (p.attack! * f.rate) / 1000
  const smooth = (p.edge! * f.rate) / 1000
  const decay = (p.decay! * f.rate) / 1000
  const release = (p.release! * f.rate) / 1000
  const sustain = p.sustain! / 100
  const tone = p.filter!
  // Topology-preserving two-pole section, one state pair per stereo channel.
  const freq = Math.min(f.rate * 0.4, tone < 0 ? 17000 * 2 ** (tone / 14) : 40 * 2 ** (tone / 14))
  const g = Math.tan((Math.PI * freq) / f.rate)
  const k = 1.9 - 0.018 * Math.max(0, Math.min(90, p.peak! + p['resonance' + lane]!))
  const norm = 1 / (1 + g * (g + k))
  for (let step = 0; step < f.length; step++) {
    const col = step % period
    const bank = page(p, step)
    if (!bit(read(p, address(lane, bank)), col)) continue
    const fx = wash && bit(read(p, address(3, bank)), col)
    const vary = read(p, 'gesture') === 6
    const pair = dice(read(p, 'motion'), step)
    const shape = vary ? pair % 6 : read(p, 'gesture')
    const second = (shape + 1 + ((pair >>> 8) % 5)) % 6
    const firstMix = p['blend' + shape]! / 100
    const secondMix = p['blend' + second]! / 100
    const wet = p.wet! / 100
    const begin = Math.round(step * frames)
    const off = Math.round((step + p.hold! / 100) * frames)
    const end = Math.min(max, Math.round((step + 1) * frames), off + Math.round(release))
    const slope = slice ? source.rate / f.rate : stride / frames
    // A step begins on a whole frame. Tuned voices carry the remainder to stay in phase.
    const drift = tuned ? (begin - step * frames) * slope : 0
    const origin = Math.max(0, (read(p, 'trim') ? col : step) * stride + drift)
    const gain = 0.31
    for (let channel = 0; channel < 2; channel++) {
      const sourceData = channel ? source.right : source.left
      const target = channel ? f.right : f.left
      const at = (x: number) => {
        const pos = (origin + x * frames * slope) % size
        return interp(sourceData, reverse ? (2 * size - 1 - pos) % size : pos, size)
      }
      let a = 0,
        b = 0
      for (let i = begin; i < end; i++) {
        const offset = i - begin
        const x = offset / frames
        const head = origin + offset * slope
        const dry = head % size
        let value = interp(sourceData, reverse ? (2 * size - 1 - dry) % size : dry, size)
        if (fx && wet > 0) {
          const u = warp(shape, x)
          const first = at(u) * amplitude(shape, x)
          let processed = value + firstMix * (first - value)
          if (vary && secondMix > 0) {
            // Crossfade each processor around its own dry path, then blend the whole chain.
            const v = warp(second, x)
            const pass = at(v)
            const both = at(warp(shape, v)) * amplitude(shape, v)
            const changed = (pass + (both - pass) * firstMix) * amplitude(second, x)
            processed += secondMix * (changed - processed)
          }
          value += wet * (processed - value)
        }
        if (tone !== 0) {
          const mid = (a + g * (value - b)) * norm
          const low = b + g * mid
          a = 2 * mid - a
          b = 2 * low - b
          value = tone > 0 ? value - k * mid - low : low
        }
        const fall = decay ? 1 - (1 - sustain) * Math.min(1, Math.max(0, (offset - up) / decay)) : 1
        const tail = i >= off && release ? Math.max(0, 1 - (i - off) / release) : 1
        const fade =
          fall * tail * Math.min(1, up ? offset / up : 1, smooth ? Math.min(offset, end - 1 - i) / smooth : 1)
        target[i] = target[i]! + value * gain * fade
      }
    }
  }
}

function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  for (let i = 0; i < 3; i++) {
    const slot = read(p, 'source' + i)
    const voice = slot - padCount - 1
    const source =
      voice >= 0
        ? instrument(voice, f.tempo, f.root)
        : f.sources.some(s => /^pad-\d+$/.test(s.id))
          ? f.sources.find(s => s.id === 'pad-' + slot)
          : f.sources[slot - 1]
    if (source) laneAudio(f, p, i, source, voice >= drums)
  }
  // Link the gain detector so the stereo image survives asymmetric peaks.
  const amount = p.punch! / 100
  const attack = 1 - Math.exp(-1 / (0.003 * f.rate))
  const release = 1 - Math.exp(-1 / (0.085 * f.rate))
  const threshold = 1 - amount * 0.87
  let level = 0
  for (let i = 0; i < Math.min(f.left.length, f.right.length); i++) {
    const l = f.left[i]!
    const r = f.right[i]!
    const peak = Math.max(Math.abs(l), Math.abs(r))
    level += (peak - level) * (peak > level ? attack : release)
    const reduction = level > threshold ? (threshold / level) ** (0.85 * amount) : 1
    const gain = Math.min((1 + amount * 1.75) * reduction, 1 / Math.max(0.001, peak))
    f.left[i] = l * gain
    f.right[i] = r * gain
  }
}

function choosePage(p: Patch, step: number, selection: number): Patch {
  const next: Patch = { bank: selection }
  if (step >= 0 && read(p, 'pathMode') === 2) {
    const mark = 1 << (step % read(p, 'pathSpan'))
    const path = read(p, 'pathBits')
    next.pathBits = selection ? path | mark : path & ~mark
  }
  return next
}

// Keep the return action on the captured key across live face updates.
const held = new WeakMap<EventTarget, { id: string | number; restore: () => void }>()
function memoryPanel({ html, change, patch: p }: Face, step: number) {
  const slot = read(p, 'memory') ? 'B' : 'A'
  const keys = [...rows.map(row => pages[read(p, 'bank')]! + row), ...settings]
  const store: Patch = {},
    recall: Patch = {}
  for (const [i, key] of keys.entries()) {
    const saved = 'memory' + slot + i
    store[saved] = p[key]!
    if (bit(read(p, 'pinned'), i)) continue
    recall[key] = p[saved]!
  }
  const matches = Object.keys(store).every(key => p[key] === store[key])
  const begin = (event: PointerEvent | KeyboardEvent) => {
    const button = event.currentTarget as HTMLButtonElement
    const pointer = 'pointerId' in event
    if (pointer ? event.button !== 0 : (event.key !== ' ' && event.key !== 'Enter') || event.repeat) return
    event.preventDefault()
    if (held.has(button)) return
    if (pointer) button.setPointerCapture(event.pointerId)
    const preview: Patch = { ...recall, pathMode: 0, swap: 0 }
    const previous: Patch = {}
    for (const key of Object.keys(preview)) previous[key] = p[key]!
    // If the panel closes mid-gesture, release may land outside the original button.
    const view = button.ownerDocument?.defaultView
    const id = pointer ? event.pointerId : event.key
    const release = (e: PointerEvent | KeyboardEvent | FocusEvent) => {
      if (('pointerId' in e && e.pointerId !== id) || ('key' in e && e.key !== id)) return
      held.get(button)?.restore()
    }
    const restore = () => {
      held.delete(button)
      view?.removeEventListener('pointerup', release, true)
      view?.removeEventListener('pointercancel', release, true)
      view?.removeEventListener('keyup', release, true)
      view?.removeEventListener('blur', release)
      button.setAttribute('aria-pressed', 'false')
      // A later edit or program change owns the panel once it replaces this preview.
      change(previous, preview)
    }
    held.set(button, { id, restore })
    if (pointer) {
      view?.addEventListener('pointerup', release, true)
      view?.addEventListener('pointercancel', release, true)
    } else view?.addEventListener('keyup', release, true)
    view?.addEventListener('blur', release)
    button.setAttribute('aria-pressed', 'true')
    change(preview)
  }
  const end = (event: PointerEvent | KeyboardEvent | FocusEvent) => {
    const button = event.currentTarget as HTMLButtonElement
    const audition = held.get(button)
    if (
      !audition ||
      ('pointerId' in event && audition.id !== event.pointerId) ||
      ('key' in event && audition.id !== event.key)
    )
      return
    audition.restore()
  }
  const span = read(p, 'pathSpan')
  const bits = read(p, 'pathBits')
  const mode = read(p, 'pathMode')
  return html`
 <div class="soundings-tools">
 <span>Gates and wash · <output aria-live="polite">${matches ? 'Stored' : 'Edited'}</output></span>
 ${['A', 'B'].map((label, i) => html`<button type="button" aria-label=${'Memory ' + label} aria-pressed=${slot === label} @click=${() => change({ memory: i })}>${label}</button>`)}
 <button type="button" @click=${() => change(store)}>Store ${slot}</button>
 <button type="button" style="touch-action:none;user-select:none" aria-label=${'Hold to preview ' + slot} aria-pressed="false"
 @pointerdown=${begin} @pointerup=${end} @pointercancel=${end} @lostpointercapture=${end}
 @keydown=${begin} @keyup=${end} @blur=${end} @contextmenu=${(e: Event) => e.preventDefault()}>Hold ${slot}</button>
 <button type="button" @click=${() => change(recall)}>Recall ${slot}</button>
 </div>
 <div class="soundings-tools" style="margin-top:6px">
 <button type="button" aria-pressed=${mode === 1} @click=${() => change({ pathMode: mode === 1 ? 0 : 1 })}>Play pages</button>
 <button type="button" aria-pressed=${mode === 2} @click=${() => change({ pathMode: mode === 2 ? 0 : 2 })}>Record pages</button>
 ${mode ? html`<span>${mode === 2 ? 'Tap Near or Far on the beat' : 'Page sequence'} · ${span} steps</span>` : null}
 </div>
 ${
   mode
     ? html`<div class="soundings-tools" style="margin-top:5px">
 ${Array.from({ length: span }, (_, i) => {
   const page = bits & (1 << i) ? 'Far' : 'Near'
   return html`<button type="button" aria-current=${step >= 0 && step % span === i} aria-label=${'Step ' + (i + 1) + ' plays ' + page} aria-pressed=${page === 'Far'} @click=${() => change({ pathBits: bits ^ (1 << i) })}>${i + 1} · ${page}</button>`
 })}
 </div>`
     : null
 }
 `
}

function face(state: Face) {
  const { html, svg, tick, length, patch: p, change } = state
  const bank = read(p, 'bank')
  const stepAt = (time: number) => (Number.isFinite(time) && time >= 0 ? Math.floor(time) % length : -1)
  const playhead = () => stepAt(state.now?.() ?? tick)
  const now = playhead()
  // The panel refreshes more slowly than the score at fast tempos.
  const selectPage = (i: number) => change(choosePage(p, playhead(), i))
  const span = read(p, 'span')
  const cols = Array.from({ length: 8 }, (_, i) => i)
  const current = now < 0 ? -1 : page(p, now)
  const scan = now < 0 ? bank * 180 : (now * 360) / length
  const marks = Array.from({ length }, (_, n) => {
    const column = n % span
    const selected = page(p, n)
    return hues.map((_, lane) => bit(read(p, address(lane, selected)), column))
  })
  return html`<style>
 .soundings{--soundings-ink:#91f4ee;container-type:inline-size;color:#d7f8fc;font:650 12px/1.25 system-ui,sans-serif;
  padding:clamp(7px,1.5cqi,14px);border-radius:17px 17px 9px 9px;border:1px solid #09131f;
  background:linear-gradient(105deg,#6d94a7aa,transparent 8% 93%,#27557566),
    repeating-linear-gradient(0deg,#b4ecff08 0 1px,transparent 1px 3px),
    linear-gradient(#42647e,#223a53 31%,#182b42 85%,#3d5971);
  box-shadow:inset 0 2px #bbe7fe91,inset 0 -3px #0a1725,inset 2px 0 4px #c2f0ff82,inset -3px 0 3px #031522,0 3px 8px #001520ae}
 .soundings *{min-width:0;box-sizing:border-box}
 .soundings .soundings-tools{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
 .soundings button{position:relative;border:1px solid #091422;border-radius:6px;
  background:linear-gradient(#49677f,#2c465d 45%,#1d3247 52%,#29485c);
  box-shadow:inset 0 1px #e6ffff66,0 2px #0009,0 3px #bddcff29;
  color:#ecf9ff;font:inherit;min-height:36px;min-width:0;margin:0;padding:4px;cursor:pointer}
 .soundings .soundings-tools button{flex:1 0 58px}
 .soundings .soundings-crown{display:grid;grid-template-columns:minmax(180px,30%) 1fr;gap:9px;margin-bottom:10px}
 .soundings .soundings-sets{display:grid;grid-template-columns:1fr 1fr;gap:5px;align-items:stretch}
 .soundings .soundings-sets button{display:grid;justify-items:center;align-content:center;gap:4px;min-height:59px;
   color:#b8e7ef;border-radius:8px;background:linear-gradient(#334852,#17263b 65%,#132036)}
 .soundings .soundings-sets svg{width:60px;height:23px;max-width:90%;filter:drop-shadow(0 0 4px #81e8ed66)}
 .soundings .soundings-glass{display:grid;grid-template-columns:min(29%,134px) 1fr;align-items:center;gap:9px;
  background:linear-gradient(168deg,#15394d,#061828 50%,#072330 85%,#123442);
  border:3px solid;border-color:#0d1720 #233447 #6b8fa2 #2d445c;border-radius:14px;padding:6px 9px;
  box-shadow:inset 0 0 12px #001019,0 0 0 1px #071b26}
 .soundings .soundings-port{position:relative;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle,#0929340d 25%,#05223566 60%,#021924 80%),var(--cascade) center/cover;
  box-shadow:inset 0 0 4px 3px #030e1bed,0 0 0 1px #91f4ee88,0 0 8px #7be6e45e}
 .soundings .soundings-port svg{display:block;width:100%;height:100%}
 .soundings .soundings-trace{display:block;width:100%;height:98px;background:repeating-linear-gradient(#0001 0 1px,transparent 1px 3px)}
 .soundings .soundings-status{display:flex;justify-content:space-between;gap:3px;flex-wrap:wrap;
  color:#aff7ed;letter-spacing:.03em;padding:1px 0 3px;font:700 11px/1.2 ui-monospace,monospace;text-transform:uppercase}
 .soundings .soundings-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;align-items:stretch;margin:6px 0}
 .soundings .soundings-row button{color:var(--soundings-ink);font:700 12px ui-monospace,monospace;
   box-shadow:inset 0 1px #ffffff4a,inset 0 -2px #07111e,0 1px 2px #000b;
   background:linear-gradient(#344e64,#192f45 56%,#172a3d);padding:3px 1px;min-height:38px}
 .soundings .soundings-label{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;
   gap:4px;padding-inline:8px!important;text-align:left}
 .soundings .soundings-label small{font:600 11px system-ui,sans-serif}
 .soundings .soundings-label i{position:relative;width:23px;height:11px;flex:0 0 23px;
   border-radius:10px;background:#0b1b2e;box-shadow:0 1px #c3e7fe77,inset 0 2px #0009}
 .soundings .soundings-label i::after{content:'';position:absolute;left:1px;top:1px;width:9px;height:9px;border-radius:50%;
   background:linear-gradient(#e9fbff,#92a6bf);box-shadow:0 1px 2px #000b}
 .soundings .soundings-label[aria-pressed=true] i::after{left:13px;background:var(--soundings-ink);box-shadow:0 0 5px var(--soundings-ink)}
 .soundings button[aria-pressed=true]{background:var(--soundings-ink);color:#071928;
  box-shadow:inset 0 2px #fff8,inset 0 -4px #144b6255,0 1px #011628,0 0 6px color-mix(in srgb,var(--soundings-ink) 42%,transparent)}
 .soundings .soundings-row button:not(.soundings-label)::before{content:'';display:block;width:min(21px,60%);height:4px;
  border-radius:4px;margin:0 auto 4px;background:#0d1a2c;box-shadow:0 1px #def9ff42}
 .soundings .soundings-row button:not(.soundings-label)[aria-pressed=true]::before{background:#fff;box-shadow:0 0 4px white}
 .soundings .soundings-row button:not(.soundings-label):disabled{opacity:.52;cursor:default}
 .soundings .soundings-row button[data-at=true],.soundings button[aria-current=true]{outline:2px solid white;outline-offset:-2px}
 .soundings button:hover:enabled{border-color:white}
 .soundings button:focus-visible{outline:2px dashed #fff;outline-offset:1px}
 .soundings .soundings-bed{background:linear-gradient(100deg,#071723,#101e2c);border-radius:8px;
  margin:9px 0 8px;padding:1px 6px;border-bottom:1px solid #a4c9de77;box-shadow:inset 0 2px 6px #0009}
 .soundings .soundings-memory{border-top:1px solid #bcdfff55;padding-top:8px}
 .soundings .soundings-memory output{color:var(--soundings-ink)}
 .soundings .soundings-memory .soundings-tools:first-child button:nth-child(-n+3){flex:0.3 0 33px}
 .soundings .soundings-memory [aria-label^="Hold"][aria-pressed=true]{--soundings-ink:#ffbd78}
 @container (min-width:535px){.soundings .soundings-row{grid-template-columns:minmax(138px,1.85fr) repeat(8,minmax(0,1fr))}}
 @container (min-width:535px){.soundings .soundings-label{grid-column:auto}}
 @container (width<600px){.soundings .soundings-crown{grid-template-columns:1fr}
 .soundings .soundings-sets{grid-template-columns:repeat(4,1fr)}
 .soundings .soundings-sets button{font-size:11px;min-height:51px}
 .soundings .soundings-trace{height:72px}}
 @container (width<410px){.soundings .soundings-sets{grid-template-columns:1fr 1fr}
 .soundings .soundings-sets button{display:flex;align-items:center;gap:4px;min-height:40px}
 .soundings .soundings-sets svg{width:32px}
 .soundings .soundings-row{gap:3px}
 .soundings .soundings-row .soundings-label{min-height:31px}
 .soundings .soundings-status{font-size:10px;letter-spacing:0}
 .soundings .soundings-memory .soundings-tools:first-child{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 1fr 1fr 1fr}
 .soundings .soundings-memory .soundings-tools:first-child span{grid-column:span 4}
 .soundings .soundings-memory .soundings-tools:first-child button:nth-child(n+4){grid-column:span 2}
 .soundings .soundings-glass{padding:5px;gap:7px}
 .soundings .soundings-bed{padding-inline:3px}
 .soundings .soundings-pages{display:grid;grid-template-columns:repeat(6,1fr)}
 .soundings .soundings-pages button{grid-column:span 2}
 .soundings .soundings-pages button:nth-child(-n+2){grid-column:span 3}}
 </style>
 <div class="soundings">
 <div class="soundings-crown">
 <div class="soundings-tools soundings-sets" role="group" aria-label="Sound sets">
 ${[...trios, { name: 'Pads 1–3' }].map(({ name }, i) => {
   const first = i === trios.length ? 1 : padCount + 1 + i * 3
   const active = [0, 1, 2].every(lane => read(p, 'source' + lane) === first + lane)
   return html`<button type="button" aria-pressed=${active} @click=${() => change({ source0: first, source1: first + 1, source2: first + 2 })}>
    <svg aria-hidden="true" viewBox="0 0 60 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
     <path d=${
       [
         'M1 19H5V4H12V19H23V9H30V19H34V13H41V19H55V5H59',
         'M1 12H5L8 1 11 23 14 3 17 21 20 5 23 19 26 7 29 16 32 9 35 15 38 10 41 13 44 11 47 12H59',
         'M1 13Q9 -9 18 13T35 13T52 13L59 13M1 14Q11 3 21 14T41 14T59 14',
         'M10 3h9v8h-9zM25 3h9v8h-9zM40 3h9v8h-9zM10 15h9v6h-9zM25 15h9v6h-9zM40 15h9v6h-9z',
       ][i]
     }></path></svg>${name}</button>`
 })}
 </div>
 <div class="soundings-glass">
 <div class="soundings-port">
 <svg viewBox="0 0 128 128" aria-label="Loop position and open gates" role="img">
 <g fill="none" stroke="#affff1" stroke-width=".7">
   ${[14, 27, 40, 53, 61].map(r => svg`<circle cx="64" cy="64" r=${r} opacity=".65"></circle>`)}
   <path d="M3 64H125M64 3V125" opacity=".5"></path>
   ${Array.from({ length: 48 }, (_, i) => svg`<path d=${i % 4 ? 'M64 3v3' : 'M64 3v7'} transform=${'rotate(' + 7.5 * i + ' 64 64)'}></path>`)}
 </g>
 ${marks.map((lanes, n) => svg`<g transform=${'rotate(' + (360 * n) / length + ' 64 64)'}>${lanes.map((on, i) => (on ? svg`<circle cx="64" cy=${15 + i * 11} r=${n === now ? 3 : 2} stroke="#061825" stroke-width=".7" fill=${hues[i]}></circle>` : null))}</g>`)}
 <g transform=${'rotate(' + scan + ' 64 64)'}><path d="M64 64L33 17A56 56 0 0 1 64 8Z" fill="#9affdf33"></path><path d="M64 64V7" stroke="#ccffe4" stroke-width="1.5"></path></g>
 <circle cx="64" cy="64" r="3.5" fill="#d8ffee"></circle>
 </svg></div>
 <div>
 <div class="soundings-status"><span>${span} steps</span><span>${current < 0 ? 'Stopped' : current ? 'Playing far' : 'Playing near'}</span></div>
 <svg class="soundings-trace" viewBox="0 0 384 80" preserveAspectRatio="none" role="img" aria-label="Active lanes across the full score">
 ${marks.map((lanes, n) => {
   const dx = 384 / length
   return svg`<g transform=${'translate(' + dx * n + ',0)'}>
     <rect width=${dx - 1} height="80" fill=${n === now ? '#2e5f74' : '#123441'} opacity=${n === now ? 1 : n % 2 ? 0.5 : 0.15}></rect>
     ${lanes.map((on, j) => {
       const y = 17 + j * 19
       const h = j === 3 ? 7 : 13
       return svg`<path d=${'M0 ' + y + 'H' + dx} stroke=${hues[j]} opacity=".35" stroke-width=".8"></path>
       ${
         on
           ? svg`<path d=${'M0 ' + y + 'q ' + dx * 0.12 + ' ' + -h * 1.65 + ' ' + dx * 0.43 + ' ' + -h * 0.6 + ' T' + dx + ' ' + y + 'Z'} fill=${hues[j]} fill-opacity=".52"></path>
       <path d=${'M0 ' + y + 'q ' + dx * 0.12 + ' ' + -h * 1.65 + ' ' + dx * 0.43 + ' ' + -h * 0.6 + ' T' + dx + ' ' + y} stroke=${hues[j]} fill="none" stroke-width="2.1" vector-effect="non-scaling-stroke"></path>`
           : null
       }`
     })}
   </g>`
 })}
 </svg>
 </div></div></div>
 <div class="soundings-tools soundings-pages">

 ${['Near', 'Far'].map((label, i) => html`<button type="button" aria-pressed=${bank === i} @click=${() => selectPage(i)}>${label}</button>`)}
 <button type="button" @click=${() => change(paint(p, true))}>Copy to ${bank ? 'near' : 'far'}</button>
 <button type="button" @click=${() => change(paint(p, false))}>Reseed</button>
 <button type="button" @click=${() => change({ motion: (read(p, 'motion') + 1) % 256, gesture: 6 })}>New wash</button>
 </div>
 <div class="soundings-bed">${lanes.map((name, i) => {
   const key = address(i, bank)
   const locked = bit(read(p, 'pinned'), i)
   return html`<div class="soundings-row" style=${'--soundings-ink:' + hues[i]}>
 <button class="soundings-label" type="button" aria-label=${'Lock ' + name} aria-pressed=${locked} @click=${() => change({ pinned: read(p, 'pinned') ^ (1 << i) })}><i aria-hidden="true"></i><span>${name}</span><small>${i < 3 ? sources[read(p, 'source' + i) - 1] : (shapes[read(p, 'gesture')] ?? 'Vary')}</small></button>
 ${cols.map(
   c => html`<button type="button" ?disabled=${locked || c >= span} aria-label=${name + ' gate ' + (c + 1)}
 aria-pressed=${bit(read(p, key), c)} data-at=${current === bank && now % span === c} @click=${() => change(draw(p, i, c))}>${c + 1}</button>`,
 )}
 </div>`
 })}
 </div><div class="soundings-memory">${memoryPanel(state, now)}</div>
 </div>`
}

export const device: Device = {
  id: 'soundings',
  title: 'Soundings',
  kind: 'instrument',
  continuous: () => true,
  accent: '#67f7d9',
  surface: '#09232e',
  help: 'Pick a sound set or use three built-in pads. Each lane keeps moving behind closed gates. Row names lock drawing. Wash marks processed steps. Store captures one page and its wash. Hold previews it. Recall keeps it. Program changes reset both memories.',
  dials,
  face,
  render,
  presets: [
    { name: 'Survey', patch: {} },
    {
      name: 'Night buoy',
      patch: {
        near1: 85,
        near2: 34,
        near3: 136,
        near4: 68,
        far1: 73,
        far2: 144,
        far3: 38,
        far4: 33,
        span: 7,
        reverse: 2,
        swap: 7,
        gesture: 1,
        edge: 1,
        filter: -46,
        peak: 43,
      },
    },
    {
      name: 'Parallel tide',
      patch: {
        near1: 255,
        near2: 51,
        near3: 68,
        near4: 85,
        layer: 1,
        swap: 0,
        clocking: 1,
        speed2: 0,
        attack: 14,
        edge: 17,
        hold: 85,
        gesture: 4,
        wet: 83,
      },
    },
    {
      name: 'Breakwater',
      patch: {
        near1: 145,
        near2: 42,
        near3: 68,
        near4: 148,
        span: 6,
        trim: 1,
        swap: 6,
        speed0: 2,
        gesture: 6,
        decay: 32,
        sustain: 55,
        blend1: 69,
        blend3: 72,
        filter: 35,
        wet: 82,
        punch: 35,
      },
    },
  ],
}
