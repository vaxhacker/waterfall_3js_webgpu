import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import { songEnd } from '@waterfallmusic/sdk/devices/types'
import type { AudioFrame, Device, Dial, Face, Patch, Source } from '@waterfallmusic/sdk/devices/types'

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, value, unit, step: 1 }
}
function options(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...dial(key, label, 0, choices.length - 1, value), choices }
}
const padNames = ['Model', ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const match = ['Fit span', 'Natural slice']
const dials: Dial[] = [
  options('bow', 'Bow sound', padNames),
  options('stern', 'Stern sound', padNames),
  options('bowHead', 'Bow timing', match),
  options('sternHead', 'Stern timing', match, 1),
  dial('cycle', 'Source span', 1, 32, 16, 'steps'),
  options('speed', 'Source speed', ['Half', 'Single', 'Double'], 1),
  dial('smooth', 'Edge fade', 0, 18, 2, 'ms'),
  dial('reach', 'Crossing', 1, 24, 8, 'steps'),
  options('fillMode', 'Fill timing', ['End of crossing', 'Marked steps', 'Both']),
  dial('fillMask', 'Marked steps', 0, 255, 192),
  dial('finish', 'Fill length', 0, 8, 2, 'steps'),
  dial('roll', 'Strikes per fill step', 1, 8, 3),
  options('target', 'Fill voice', ['Bow', 'Stern', 'Both'], 2),
  options('turn', 'Fill motion', ['Repeat', 'Reverse', 'Brake', 'Scatter']),
  dial('blend', 'Fill blend', 0, 100, 88, '%'),
  options('drawing', 'Drawing', ['Replace', 'Layer']),
  options('scene', 'First route', ['Out', 'Back']),
  dial('swap', 'Trade routes', 0, 24, 8, 'steps'),
  dial('outBow', 'Out bow', 0, 255, 49),
  dial('outStern', 'Out stern', 0, 255, 196),
  dial('backBow', 'Back bow', 0, 255, 73),
  dial('backStern', 'Back stern', 0, 255, 164),
  options('profile', 'Shell', ['Wood', 'Glass', 'Bronze'], 1),
  dial('strike', 'Strike', 0, 100, 38, '%'),
  dial('ring', 'Ring', 12, 420, 120, 'ms'),
  dial('damping', 'Damping', 0, 100, 44, '%'),
  dial('variation', 'Variation', 0, 100, 32, '%'),
  dial('seed', 'Seed', 0, 255, 67),
  dial('press', 'Pressure', 0, 100, 0, '%'),
]

// Both memories are patch data. Sound sources and master settings stay live.
const rows = ['Bow', 'Stern']
const settings = ['finish', 'roll', 'turn', 'blend', 'target', 'fillMask', 'fillMode']
const pages = ['out', 'back']
const memoryDefaults = [
  [69, 170, 2, 4, 3, 90, 2, 136, 2],
  [201, 52, 4, 2, 1, 100, 0, 65, 1],
]
dials.push(
  options('memory', 'Memory', ['A', 'B']),
  options('pathMode', 'Page sequence', ['Off', 'Play', 'Record']),
  dial('pathSpan', 'Sequence length', 1, 8, 8),
  dial('pathBits', 'Sequence mask', 0, 255, 204),
)
for (const [index, values] of memoryDefaults.entries()) {
  const slot = index === 0 ? 'A' : 'B'
  const keys = [...rows.map(row => pages[0]! + row), ...settings]
  for (const [i, name] of keys.entries()) {
    const field = dials.find(d => d.key === name)!
    dials.push({
      ...field,
      key: 'memory' + slot + i,
      label: slot + ' · ' + field.label.replace('Out ', ''),
      value: values[i]!,
    })
  }
}

// Direct panel edits retain their numeric counterparts for detailed entry.
for (const field of dials) {
  if (
    field.key.startsWith('memory') ||
    ['scene', 'fillMask', 'outBow', 'outStern', 'backBow', 'backStern', 'pathMode', 'pathBits'].includes(
      field.key,
    )
  )
    field.advanced = true
}

const n = (p: Patch, key: string) => Math.round(p[key]!)
const route = (p: Patch, i: number) => {
  const hop = n(p, 'swap')
  const selected = n(p, 'pathMode')
    ? (n(p, 'pathBits') >>> (i % n(p, 'pathSpan'))) & 1
    : n(p, 'scene') ^ (hop ? Math.floor(i / hop) % 2 : 0)
  return selected ? 'back' : 'out'
}
/** What sounds on one step of a song of this length. */
function plan(p: Patch, step: number, length: number) {
  const period = n(p, 'reach')
  const room = Math.min(length - step, period - (step % period))
  const timing = n(p, 'fillMode')
  const fill =
    (timing !== 1 && room <= n(p, 'finish')) ||
    (timing !== 0 && Boolean(n(p, 'fillMask') & (1 << (step % 8))))
  const scene = route(p, step)
  return {
    scene,
    fill,
    lanes: ['Bow', 'Stern'].map((name, j) => ({
      fire: Boolean(n(p, scene + name) & (1 << (step % 8))),
      wet: fill && (n(p, 'target') === 2 || n(p, 'target') === j),
    })),
  }
}
function roll(seed: number, index: number) {
  let x = Math.imul(index + 1, 0x45d9f3b) ^ Math.imul(seed + 1, 0x343fd)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

const ratios = [
  [1, 1.72, 2.48],
  [1, 2.76, 4.12],
  [1, 2.11, 3.52],
]

// Three independently damped modes share one strike. Each attack starts from zero state.
function strike(
  p: Patch,
  f: AudioFrame,
  lane: number,
  step: number,
  start: number,
  end: number,
  gain: number,
  turn: number,
  fraction: number,
  part: number,
) {
  const scatter = turn === 3 ? roll(n(p, 'seed') + step, part) : 0
  const pitch = turn === 2 ? 1 - 0.75 * fraction : turn === 3 ? 0.65 + scatter * 0.85 : 1
  const profile = n(p, 'profile')
  const variance = roll(n(p, 'seed'), Math.floor(step / n(p, 'reach')) + lane * 37) - 0.5
  const fundamental = pitch * f.root * (lane ? 1.28 : 0.27) * (1 + (variance * p.variation!) / 230)
  const body = ratios[profile]!
  const rate = f.rate
  const count = Math.min(end - start, Math.ceil((p.ring! * rate) / 1000))
  const gainL = lane ? gain * 0.7 : gain
  const gainR = lane ? gain : gain * 0.7
  const period = (2 * Math.PI) / rate
  const attack = Math.max(1, (rate * p.smooth!) / 1000)
  const impact = p.strike! / 100
  const take = recording(lane ? 8 : 4)
  const stepSize = (take.rate / rate) * pitch * (f.root / 440)
  for (let mode = 0; mode < 3; mode++) {
    const increment = period * Math.min(rate * 0.45, fundamental * body[mode]!)
    const decay = Math.exp((-(5 + (mode * p.damping!) / 10) * 1000) / (rate * p.ring!))
    const weight = mode === 0 ? 0.43 : mode === 1 ? 0.22 : 0.12
    let amp = 1
    for (let i = 0; i < count; i++) {
      const fade = Math.min(1, i / attack, (count - 1 - i) / attack)
      const time = turn === 2 ? i * (1 - (0.35 * i) / count) : i
      let v = weight * Math.sin(increment * time)
      if (mode === 0) v += impact * readTake(take, time * stepSize)
      const x = v * amp * fade
      const at = turn === 1 ? end - 1 - i : start + i
      f.left[at] = f.left[at]! + x * gainL
      f.right[at] = f.right[at]! + x * gainR
      amp *= decay
    }
  }
}

function sourceSlice(
  p: Patch,
  f: AudioFrame,
  src: Source,
  step: number,
  start: number,
  end: number,
  lane: number,
  gain: number,
  part: number,
  repeats: number,
  turn: number,
) {
  const size = Math.min(src.left.length, src.right.length)
  if (!(src.rate > 0) || !size) return
  const stretch = n(p, lane ? 'sternHead' : 'bowHead') === 0
  // The read head advances in source steps, even on rests. Tempo changes affect only
  // the local rate within each step. Subdivision edges use absolute rounded positions.
  const stride = (size * 2 ** (n(p, 'speed') - 1)) / n(p, 'cycle')
  const frames = (15 * f.rate) / f.tempo
  const slope = stretch ? stride / frames : src.rate / f.rate
  const fade = (p.smooth! * f.rate) / 1000
  const begin = turn === 3 ? roll(n(p, 'seed') + step, part) * (1 - 0.5 / repeats) : 0
  const base = stride * (step + begin)
  for (let i = start; i < end; i++) {
    const x = i - start
    const local =
      turn === 1
        ? end - 1 - i
        : turn === 2
          ? x * (1 - (0.75 * part) / repeats) * (1 - (0.35 * x) / (end - start))
          : x
    const pos = (base + local * slope + size) % size
    const a = Math.floor(pos)
    const b = (a + 1) % size
    const t = pos - a
    const level = gain * 0.46 * (fade > 0 ? Math.min(1, (i - start) / fade, (end - 1 - i) / fade) : 1)
    f.left[i] = f.left[i]! + level * (src.left[a]! * (1 - t) + src.left[b]! * t)
    f.right[i] = f.right[i]! + level * (src.right[a]! * (1 - t) + src.right[b]! * t)
  }
}

function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  const max = Math.min(f.left.length, f.right.length)
  const frames = (15 * f.rate) / f.tempo
  const pool = f.sources
  const padded = pool.some(source => /^pad-\d+$/.test(source.id))
  // A file of chosen bars has each step where the song has it, so that its crossings and
  // their fills are the ones of Play. The song can start again within the file.
  const song = f.part ? (f.length / (f.bars ?? 1)) * f.part.cycle : f.length
  for (let step = 0; step < f.length; step++) {
    const over = songEnd(f, step)
    const at = song - (over - step)
    const last = over < f.length ? Math.min(max, Math.round(over * frames)) : max
    const cells = plan(p, at, song)
    for (const [lane, cell] of cells.lanes.entries()) {
      if (!cell.fire) continue
      const slot = n(p, lane ? 'stern' : 'bow')
      const src = padded ? pool.find(source => source.id === 'pad-' + slot) : pool[slot - 1]
      if (slot && !src) continue
      // A forward shell rings until its next strike, independently of the other lane.
      let release = last
      if (!src) {
        // The last strike of a roll can start near the end of this step.
        const until = Math.min(f.length, over, step + 1 + (p.ring! * f.rate) / (1000 * frames))
        for (let next = step + 1; next < until; next++) {
          if (plan(p, at + next - step, song).lanes[lane]!.fire) {
            release = Math.min(last, Math.round(next * frames))
            break
          }
        }
      }
      const wet = cell.wet ? p.blend! / 100 : 0
      const renderLayer = (gain: number, repeats: number, turn: number) => {
        if (gain <= 0) return
        for (let part = 0; part < repeats; part++) {
          const start = Math.round(frames * (step + part / repeats))
          const end = Math.min(max, Math.round(frames * (step + (part + 1) / repeats)))
          if (end <= start) continue
          if (src) sourceSlice(p, f, src, at, start, end, lane, gain, part, repeats, turn)
          else {
            const shape = part / repeats
            const accent =
              repeats === 1
                ? 1
                : turn === 1
                  ? 0.45 + shape * 0.7
                  : turn === 2
                    ? 1 - 0.7 * shape
                    : turn === 3
                      ? 0.3 + 0.7 * roll(n(p, 'seed') + at, part)
                      : 1
            const stop = turn !== 1 && part === repeats - 1 ? release : end
            strike(p, f, lane, at, start, stop, gain * accent, turn, shape, part)
          }
        }
      }
      renderLayer(1 - wet, 1, 0)
      renderLayer(wet, n(p, 'roll'), n(p, 'turn'))
    }
  }
  // Link the gain detector so the stereo image survives asymmetric peaks.
  const amount = p.press! / 100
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
  const next: Patch = { scene: selection }
  if (step >= 0 && n(p, 'pathMode') === 2) {
    const mark = 1 << (step % n(p, 'pathSpan'))
    const path = n(p, 'pathBits')
    next.pathBits = selection ? path | mark : path & ~mark
  }
  return next
}

// Keep the return action on the captured key across live face updates.
const held = new WeakMap<EventTarget, { id: string | number; restore: () => void }>()
function memoryPanel({ html, change, patch: p }: Face, step: number) {
  const slot = n(p, 'memory') ? 'B' : 'A'
  const keys = [...rows.map(row => pages[n(p, 'scene')]! + row), ...settings]
  const store: Patch = {},
    recall: Patch = {}
  for (const [i, key] of keys.entries()) {
    const saved = 'memory' + slot + i
    store[saved] = p[key]!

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
  const span = n(p, 'pathSpan')
  const bits = n(p, 'pathBits')
  const mode = n(p, 'pathMode')
  return html`<div class="cfArchive">
    <div class="cfSockets">
      <span>Memory <output aria-live="polite">${matches ? 'Stored' : 'Edited'}</output></span>
      ${['A', 'B'].map((label, i) => html`<button type="button" aria-label=${'Memory ' + label} aria-pressed=${slot === label} @click=${() => change({ memory: i })}>${label}</button>`)}
      <button type="button" @click=${() => change(store)}>Store ${slot}</button>
      <button type="button" class="cfHold" aria-label=${'Hold to preview ' + slot} aria-pressed="false"
        @pointerdown=${begin} @pointerup=${end} @pointercancel=${end} @lostpointercapture=${end}
        @keydown=${begin} @keyup=${end} @blur=${end} @contextmenu=${(e: Event) => e.preventDefault()}>Hold ${slot}</button>
      <button type="button" @click=${() => change(recall)}>Recall ${slot}</button>
    </div>
    <div class="cfMotion">
      <button type="button" aria-pressed=${mode === 1} @click=${() => change({ pathMode: mode === 1 ? 0 : 1 })}>
        <i aria-hidden="true"></i>Play pages</button>
      <button type="button" aria-pressed=${mode === 2} @click=${() => change({ pathMode: mode === 2 ? 0 : 2 })}>
        <i aria-hidden="true"></i>Record pages</button>
    </div>
    ${
      mode
        ? html`<div class="cfRecorded">
      <span>${mode === 2 ? 'Recording' : 'Route sequence'} · ${span} steps</span>
      <div>${Array.from({ length: span }, (_, i) => {
        const page = bits & (1 << i) ? 'Back' : 'Out'
        return html`<button type="button" aria-current=${step >= 0 && step % span === i} aria-label=${'Step ' + (i + 1) + ' plays ' + page}
          aria-pressed=${page === 'Back'} @click=${() => change({ pathBits: bits ^ (1 << i) })}>${i + 1} · ${page}</button>`
      })}</div>
    </div>`
        : null
    }
  </div>`
}

// Show the independent crossing and route assignments. The craft travels
// through the current crossing and carries one lamp per striking shell.
function crossing(state: Face, active: number, pattern: ReturnType<typeof plan>[]) {
  const { html, svg, patch: p, length } = state
  const period = n(p, 'reach')
  const slot = Math.max(0, active)
  const current = pattern[slot]!
  const outbound = current.scene === 'out'
  const room = Math.min(period, length - Math.floor(slot / period) * period)
  const offset = ((slot % period) + 0.5) / room
  const dx = 512 / length
  const amber = '#ffc05a',
    blue = '#7ee8ff'
  return html`<div class="cfTransit">
    <div class="cfWindow">
      <svg viewBox="0 0 176 88" aria-hidden="true">
        <path d="M0 70H176V88H0Z" fill="#051d2ad9"/>
        <path d="M0 71H176M15 78h40m38 4h36m-22 -6h52" stroke="#94e5e4" stroke-dasharray="9 4" opacity=".7"/>
        <g transform=${'translate(' + (30 + (outbound ? offset : 1 - offset) * 116) + ' 68) scale(' + (outbound ? 1 : -1) + ' 1)'}>
          <path d="M-29 -4h-12m9 5h-15m21 4h-11" stroke="#d4fcff" stroke-width="2"/>
          <path d="M-26 -6H27L17 3H-22Z" fill="#0e2937" stroke="#ffdf94" stroke-width="1.6"/>
          <path d="M-19 -7v-10H12v10m-16-11v-8h12l3 8" fill="#f9f0dc" stroke="#213f49" stroke-width="1.6"/>
          <path d="M-15 -12H8" stroke-dasharray="4 3" stroke="#245568" stroke-width="4"/>
          <path d="M-14 -18v-6h5v6" fill="#ae5131" stroke="#291d1a"/>
          <path d="M-21 -2H20" stroke="#ff9740" stroke-width="2"/>
          <circle cx="17" cy="-10" r="3" fill=${active >= 0 && current.lanes[0]!.fire ? amber : '#503522'} stroke="#201c19"/>
          <circle cx="-23" cy="-10" r="3" fill=${active >= 0 && current.lanes[1]!.fire ? blue : '#22373e'} stroke="#112d38"/>
        </g>
      </svg>
      <div class="cfShipLabel">${outbound ? 'OUT' : 'BACK'}<b>${active < 0 ? '––' : String((slot % period) + 1).padStart(2, '0')} / ${room}</b></div>
    </div>
    <div class="cfScope">
      <div class="cfLine"><span>${period} step crossing</span><span>${pattern.filter(x => x.fill).length} fill steps</span></div>
      <svg viewBox="0 0 512 76" preserveAspectRatio="none" role="img" aria-label=${pattern.filter(x => x.fill).length + ' steps inside fill regions'}>
        <path d="M0 36H512M0 67H512" stroke="#50848c88" stroke-width="1"/>
        ${pattern.map(
          (cell, i) => svg`<g transform=${'translate(' + i * dx + ' 0)'}>
          <rect width=${dx - 1} height="76" fill=${i === active ? '#f3ffff35' : cell.fill ? '#df943625' : '#04161e40'}/>
          <path d="M0 0V69" stroke=${i % period ? '#8acad432' : '#e9efdaaa'} stroke-width=${i % period ? 1 : 2}/>
          <rect x="1" width=${dx - 2} height="4" fill=${cell.scene === 'out' ? '#e4ebe1' : '#65828b'}/>
          ${cell.lanes.map((v, j) => {
            const count = v.wet && p.blend! > 0 ? n(p, 'roll') : 1
            const width = (dx - 3) / count
            const tone = j ? blue : amber
            if (!v.fire)
              return svg`<rect x="3" y=${j ? 60 : 30} width=${dx - 6} height="2" opacity=".3" fill=${tone} />`
            return Array.from({ length: count }, (_, part) => {
              const x = 2 + width * part
              const h = count === 1 ? 23 : 21 - 6 * (part / count)
              const y = (j ? 62 : 32) - h
              return svg`<rect x=${x} y=${y} width=${width * 0.84} height=${h} fill=${tone} rx=".8"/>
                <rect x=${x} y=${y} width=${width * 0.84} height="2" fill="#edffff"/>
                <rect x=${x} y=${y + h - 6} width=${width * 0.84} height="6" fill="#021f3166"/>`
            })
          })}
          ${cell.fill ? svg`<rect x="1" width=${dx - 2} y="69" height="6" fill="#ffbb44"/>` : null}
          ${i === active ? svg`<path d=${'M1 2h' + (dx - 3) + 'v72H1Z'} fill="none" stroke="#fff9d6" stroke-width="2"/>` : null}
        </g>`,
        )}
      </svg>
      <div class="cfLine"><span>${['Repeat', 'Reverse', 'Brake', 'Scatter'][n(p, 'turn')]} ×${n(p, 'roll')}</span><span>Blend ${n(p, 'blend')}%</span></div>
    </div>
  </div>`
}

function face(state: Face) {
  const { html, patch: p, length, tick, change } = state
  const bank = n(p, 'scene') ? 'back' : 'out'
  const other = bank === 'out' ? 'back' : 'out'
  const step = () => {
    const at = state.now?.() ?? tick
    return at < 0 ? -1 : Math.floor(at) % length
  }
  const active = step()
  const pattern = Array.from({ length }, (_, i) => plan(p, i, length))
  return html`<style>
  .crossferry {
    padding:clamp(8px,1.5cqi,17px); font:700 12px/1.2 system-ui,sans-serif; color:#eef4ef;
    background:repeating-linear-gradient(0deg,#ffffff07 0 1px,transparent 1px 3px),linear-gradient(120deg,#506671,#304754 32%,#1e323f 55%,#455762);
    border:1px solid #0c1d24; border-radius:7px;
    box-shadow:inset 0 2px 1px #b7cbd0,inset 0 -3px 2px #122732,0 5px 10px #010c11a1;
    container-type:inline-size;
  }
  .crossferry .cfBridge { display:grid; grid-template-columns:108px minmax(0,1fr); gap:9px; margin-bottom:11px }
  .crossferry .cfRoutes { display:grid; gap:5px; grid-template-rows:repeat(3,1fr) }
  .crossferry button {
    color:#16242b; font:750 12px/1.2 system-ui,sans-serif; margin:0; min-width:0; min-height:39px; padding:4px 3px;
    background:linear-gradient(#f2f5ec,#c4d0d2 16%,#a8b9be 77%,#809198 78%,#9babb1);
    border-radius:4px; border:1px solid #0e1d25; text-shadow:0 1px #ffffffa3;
    box-shadow:inset 1px 0 1px #f3f1e2,0 2px 3px #041116ab;
    cursor:pointer;
  }
  .crossferry button[aria-pressed=true] {
    background:linear-gradient(#ffeb9a,#ffce68 20%,#f6b44f 78%,#b67119 81%,#de9c46);
    box-shadow:inset 0 1px #ffffd6,0 2px 2px #0d181b,0 0 5px #ffe59170;
  }
  .crossferry button[aria-current=true] { outline:2px solid #fffbdc; outline-offset:0 }
  .crossferry button:focus-visible { outline:3px dashed #fff; outline-offset:1px }
  .crossferry button:hover { filter:brightness(1.1) }
  .crossferry button:active { transform:translateY(1px) }
  .crossferry .cfRoutes button { text-transform:uppercase; letter-spacing:.07em; font-weight:850 }
  .crossferry .cfRoutes button:last-child { text-transform:none; letter-spacing:0; color:white; background:linear-gradient(#506775,#2e414d); text-shadow:0 1px #10232b; box-shadow:inset 0 1px #91a4a3,0 2px 2px #0c171a }
  .crossferry .cfRoutes button[aria-pressed=true]:before { content:""; width:7px; height:7px; border-radius:50%; display:inline-block; background:#fff9c3; box-shadow:0 0 4px #fff,0 0 0 2px #985214; margin-right:9px; vertical-align:2px }
  .crossferry .cfTransit {
    display:grid; grid-template-columns:minmax(139px,27%) minmax(0,1fr);
    gap:4px; min-width:0; background:#131f26; padding:4px; border-radius:7px;
    box-shadow:inset 0 1px 4px #020a0f,0 2px #80979c;
  }
  .crossferry .cfWindow {
    border-radius:4px; position:relative; min-height:111px; overflow:hidden;
    background:linear-gradient(180deg,#051e3088,transparent 64%,#09182580),var(--cascade,none) center/cover no-repeat,#264656;
    box-shadow:inset 0 1px 8px #071525;
  }
  .crossferry .cfWindow svg { position:absolute; left:0; bottom:0; width:100%; height:auto }
  .crossferry .cfShipLabel {
    position:absolute; top:6px; left:6px; right:6px; display:flex; justify-content:space-between;
    font:bold 12px ui-monospace,monospace; color:#ffde93; background:#081b27ed; padding:4px 6px;
  }
  .crossferry .cfShipLabel b { color:#edfdff }
  .crossferry .cfScope {
    padding:7px 8px; display:grid; gap:6px; grid-template-rows:auto 1fr auto; min-width:0;
    background:repeating-linear-gradient(#69e3e70c 0 1px,transparent 1px 4px),linear-gradient(155deg,#0b2d37,#08181e);
    box-shadow:inset 0 1px 4px #000;
  }
  .crossferry .cfLine {
    display:flex; gap:3px; justify-content:space-between; flex-wrap:wrap;
    color:#c2e7ea; font:700 11.5px ui-monospace,monospace;
  }
  .crossferry .cfLine span+span { color:#ffcd77 }
  .crossferry .cfScope svg { display:block; width:100%; height:100%; min-height:70px }
  .crossferry .cfLane {
    display:grid; grid-template-columns:108px minmax(0,1fr); align-items:center; gap:9px; margin-bottom:9px;
  }
  .crossferry .cfLane .cfID {
    display:grid; gap:3px; color:#e5edf3; border-left:4px solid var(--cf-light); padding-left:8px; text-shadow:0 1px #03080a;
    font:600 11px system-ui;
  }
  .crossferry .cfID b { color:var(--cf-light); font:900 15px/1 system-ui; text-transform:uppercase; letter-spacing:.07em }
  .crossferry .cfID output { color:white; font:700 12px ui-monospace,monospace }
  .crossferry .cfKeys,.crossferry .cfPins { display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); gap:5px }
  .crossferry .cfKeys {
    padding:6px; border-radius:5px; box-shadow:inset 0 2px 4px #010c12,0 1px #94a5a9; background:#18262d;
  }
  .crossferry .cfKeys button {
    display:grid; justify-items:center; grid-template-rows:auto auto; align-content:center; gap:6px;
    font:700 12px ui-monospace,monospace; color:#e3eff1; text-shadow:0 1px 1px #060e11;
    border-radius:4px 4px 8px 8px; padding:7px 0 9px; min-height:54px;
    background:linear-gradient(#60717a,#435561 14%,#34444d 72%,#42515a 76%,#1b2a31 83%,#253137);
    box-shadow:inset 0 1px #bac6ce,0 2px 2px #031017;
  }
  .crossferry .cfKeys button[aria-pressed=true] {
    color:#112535; text-shadow:0 1px #ffffffad;
    background:linear-gradient(#ffffff9c,transparent 20%,#1e263022 70%,#ffffff2a 76%,#14243188 83%,#10233266),var(--cf-light);
    box-shadow:inset 0 1px #fff,0 0 5px color-mix(in srgb,var(--cf-light) 53%,transparent);
  }
  .crossferry .cfKeys i {
    display:block; width:58%; max-width:38px; height:7px; border-radius:3px; background:#10202a;
    box-shadow:inset 0 2px 2px #031320,0 1px #b6d3dd7a;
  }
  .crossferry .cfKeys button[aria-pressed=true] i {
    background:#fffde0; box-shadow:0 0 5px white,inset 0 1px 2px #fff;
  }
  .crossferry .cfBase { display:grid; grid-template-columns:1.1fr 1fr; gap:9px; margin-top:12px }
  .crossferry .cfArchive,.crossferry .cfFlags {
    display:grid; gap:7px; padding:8px; min-width:0; background:#192931;
    box-shadow:inset 0 1px 3px #040f16,0 1px #ffffff44; border-radius:5px;
  }
  .crossferry .cfSockets { display:grid; grid-template-columns:repeat(2,1fr) repeat(3,1.5fr); gap:4px }
  .crossferry .cfSockets span,.crossferry .cfFlags .cfLine,.crossferry .cfRecorded span {
    display:flex; align-items:center; gap:8px; text-transform:uppercase; color:#c9e0e6; font:bold 11px ui-monospace,monospace;
    letter-spacing:.08em; grid-column:1/-1;
  }
  .crossferry .cfSockets span:after { content:""; height:1px; background:#4a646e; flex:auto }
  .crossferry .cfSockets output { color:#ffde96; font-weight:700; text-transform:none }
  .crossferry .cfSockets button:nth-of-type(-n+2) { border-radius:22px; font-size:15px }
  .crossferry .cfHold { touch-action:none; user-select:none }
  .crossferry .cfMotion { display:grid; grid-template-columns:1fr 1fr; gap:5px }
  .crossferry .cfMotion button,.crossferry .cfRecorded button {
    color:#f6f5ec; text-shadow:0 1px 1px black;
    background:linear-gradient(#4a5d66,#303f48 81%,#1f2c34 84%); box-shadow:inset 0 1px 1px #adbdc866;
  }
  .crossferry .cfMotion button[aria-pressed=true],.crossferry .cfRecorded button[aria-pressed=true] { background:#145363; box-shadow:inset 0 0 0 2px #79e8ff; color:#f4ffff }
  .crossferry .cfMotion i {
    display:inline-block; width:7px; height:7px; margin-right:6px; border-radius:8px; background:#223036; box-shadow:0 0 0 2px #14222a; vertical-align:1px;
  }
  .crossferry .cfMotion button[aria-pressed=true] i { background:#b4ffca; box-shadow:0 0 7px #7eff8a }
  .crossferry .cfMotion button+button[aria-pressed=true] { background:#7c2d21; box-shadow:inset 0 0 0 2px #ef8a6f }
  .crossferry .cfMotion button+button[aria-pressed=true] i { background:#ffbca1; box-shadow:0 0 7px #ff4931 }
  .crossferry .cfRecorded { display:grid; gap:5px }
  .crossferry .cfRecorded div { display:grid; grid-template-columns:repeat(auto-fit,minmax(65px,1fr)); gap:4px }
  .crossferry .cfFlags { align-content:center; gap:9px }
  .crossferry .cfFlags .cfLine { justify-content:space-between }
  .crossferry .cfFlags .cfLine span+span { letter-spacing:0; text-transform:none }
  .crossferry .cfFlags:after { content:""; height:5px; background:repeating-linear-gradient(-60deg,#ad8950 0 4px,#131f24 4px 8px); opacity:.8 }
  .crossferry .cfPins button {
    display:grid; justify-items:center; align-content:center; gap:3px; min-height:56px;
    border-radius:3px; background:linear-gradient(#233944,#10222b); color:#cfdee4; font:700 12px ui-monospace,monospace; text-shadow:none;
    box-shadow:inset 0 -1px #618091; border:1px solid #546773;
  }
  .crossferry .cfPins button[aria-pressed=true] { color:#ffcf7b; border-color:#bf9553; box-shadow:inset 0 -2px #efa92d }
  .crossferry .cfPins svg { display:block; width:20px; height:19px }
  .crossferry .cfPins button[aria-pressed=true] svg { filter:drop-shadow(0 0 2px #ffb02b99) }
  @container (width < 765px) {
    .crossferry .cfBase { grid-template-columns:minmax(0,1fr) }
    .crossferry .cfBridge,.crossferry .cfLane { grid-template-columns:88px minmax(0,1fr) }
    .crossferry .cfID { padding-left:5px }
  }
  @container (width < 552px) {
    .crossferry .cfBridge { grid-template-columns:minmax(0,1fr); gap:7px }
    .crossferry .cfRoutes { grid-template-columns:repeat(3,minmax(0,1fr)); grid-template-rows:auto }
    .crossferry .cfRoutes button { font-size:11px; letter-spacing:0 }
    .crossferry .cfLane { grid-template-columns:minmax(0,1fr); gap:5px }
    .crossferry .cfLane .cfID { display:flex; align-items:center; gap:9px }
    .crossferry .cfID span { margin-left:auto }
    .crossferry .cfKeys button { min-height:46px }
  }
  @container (width < 400px) {
    .crossferry .cfTransit { grid-template-columns:minmax(0,1fr) }
    .crossferry .cfWindow { min-height:84px }
    .crossferry .cfWindow svg { height:100%; width:auto; left:0; right:0; margin:auto }
    .crossferry .cfShipLabel { left:4px; right:4px; top:4px; font-size:11px }
    .crossferry .cfKeys,.crossferry .cfPins { grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px }
    .crossferry .cfKeys button { display:flex; align-items:center; justify-content:center; min-height:44px }
    .crossferry .cfKeys i { width:30% }
    .crossferry .cfPins button { min-height:44px; display:flex; align-items:center; justify-content:center }
    .crossferry .cfSockets { grid-template-columns:repeat(3,1fr) }
    .crossferry .cfSockets span { grid-column:auto; display:grid; letter-spacing:0; gap:1px; align-content:center }
    .crossferry .cfSockets span:after { display:none }
    .crossferry .cfMotion button { font-size:11px }
  }
  </style>
  <div class="crossferry">
    <div class="cfBridge">
      <div class="cfRoutes" role="group" aria-label="Route">
        ${['Out', 'Back'].map(
          (name, i) => html`<button type="button" aria-pressed=${n(p, 'scene') === i}
          @click=${() => change(choosePage(p, step(), i))}>${name}</button>`,
        )}
        <button type="button" @click=${() => change({ [other + 'Bow']: n(p, bank + 'Bow'), [other + 'Stern']: n(p, bank + 'Stern') })}>Copy to ${other}</button>
      </div>
      ${crossing(state, active, pattern)}
    </div>
    ${['Bow', 'Stern'].map((name, j) => {
      const key = bank + name
      const across = bank + (j ? 'Bow' : 'Stern')
      return html`<div class="cfLane" style=${'--cf-light:' + (j ? '#7edff8' : '#ffbd5b')}>
        <div class="cfID">
          <b>${name}</b><output>${padNames[n(p, j ? 'stern' : 'bow')]}</output>
          <span>${n(p, 'target') === 2 || n(p, 'target') === j ? 'Fill enabled' : 'Direct'}</span>
        </div>
        <div class="cfKeys">
          ${Array.from({ length: 8 }, (_, i) => {
            const bit = 1 << i
            const on = Boolean(n(p, key) & bit)
            return html`<button type="button" aria-label=${name + ' step ' + (i + 1)}
              aria-current=${active >= 0 && active % 8 === i && route(p, active) === bank}
              aria-pressed=${on} @click=${() => change({ [key]: n(p, key) ^ bit, ...(!on && !n(p, 'drawing') ? { [across]: n(p, across) & ~bit } : {}) })}>
              <i aria-hidden="true"></i>0${i + 1}
            </button>`
          })}
        </div>
      </div>`
    })}
    <div class="cfBase">
      ${memoryPanel(state, active)}
      <div class="cfFlags">
        <div class="cfLine"><span>Fill marks</span><span>${['End only', 'Marks only', 'Marks and end'][n(p, 'fillMode')]}</span></div>
        <div class="cfPins">
          ${Array.from({ length: 8 }, (_, i) => {
            const marked = Boolean(n(p, 'fillMask') & (1 << i))
            return html`<button type="button" aria-label=${'Fill mark ' + (i + 1)} aria-current=${active >= 0 && active % 8 === i}
              aria-pressed=${marked} @click=${() => change({ fillMask: n(p, 'fillMask') ^ (1 << i), fillMode: n(p, 'fillMode') || 2 })}>
              <svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="1.6" fill="none">
                <path d="M4 19V2" />
                <path d="M5 3H17L13 7 17 11H5Z" fill=${marked ? 'currentColor' : 'none'} />
              </svg>
              ${i + 1}
            </button>`
          })}
        </div>
      </div>
    </div>
  </div>`
}
export const device: Device = {
  id: 'crossferry',
  title: 'Cross Ferry',
  kind: 'instrument',
  continuous: () => true,
  accent: '#ffbf56',
  surface: '#192629',
  help: 'Two drum shells or numbered rack pads meet at the end of each crossing. Amber bands mark fill steps. Natural slices keep their pitch. Store captures one route and its fill. Hold previews it. Recall keeps it. Program changes reset both memories.',
  dials,
  render,
  face,
  presets: [
    { name: 'Dry dock', patch: {} },
    {
      name: 'Tugboat',
      patch: {
        reach: 5,
        finish: 1,
        roll: 2,
        profile: 0,
        turn: 2,
        ring: 204,
        variation: 18,
        damping: 80,
        swap: 5,
        outBow: 85,
        outStern: 170,
      },
    },
    {
      name: 'Harbour lights',
      patch: {
        reach: 7,
        finish: 3,
        roll: 5,
        profile: 2,
        turn: 3,
        blend: 100,
        ring: 204,
        variation: 77,
        seed: 38,
        outBow: 147,
        outStern: 108,
        press: 22,
      },
    },
    {
      name: 'Two decks',
      patch: {
        bow: 1,
        stern: 2,
        reach: 8,
        finish: 2,
        roll: 4,
        turn: 1,
        blend: 76,
        swap: 0,
        outBow: 51,
        outStern: 204,
      },
    },
  ],
}
