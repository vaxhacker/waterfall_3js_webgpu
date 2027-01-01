import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Patch, Source } from '@waterfallmusic/sdk/devices/types'

function dial(key: string, label: string, value: number, min: number, max: number, unit = ''): Dial {
  return { key, label, min, max, value, step: 1, unit }
}
function menu(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...dial(key, label, value, 0, choices.length - 1), choices }
}
const sources = ['Resonator', ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const modes = ['Strike', 'Fit span', 'Natural slice']
const dials: Dial[] = [
  menu('anchor', 'Anchor sound', sources),
  menu('answer', 'Reply sound', sources),
  menu('anchorMode', 'Anchor head', modes),
  menu('answerMode', 'Reply head', modes),
  menu('inverted', 'Resonators', ['Deep anchor', 'Deep reply']),
  dial('color', 'Pad tone', 0, -100, 100, '%'),
  dial('span', 'Mask width', 8, 1, 8, 'steps'),
  dial('cycle', 'Source span', 16, 1, 32, 'steps'),
  menu('rate', 'Source speed', ['Half', 'Normal', 'Double'], 1),
  menu('trim', 'Read head', ['Continuous', 'Restart at mask']),
  dial('offset', 'Rotate reply', 1, 0, 7, 'steps'),
  dial('fill', 'Reply chance', 86, 0, 100, '%'),
  dial('seed', 'Seed', 9, 0, 255),
  dial('tail', 'Release', 165, 15, 470, 'ms'),
  dial('glint', 'Metal edge', 43, 0, 100, '%'),
  dial('interval', 'Reply offset', 12, -12, 24, 'st'),
  dial('width', 'Separation', 42, 0, 100, '%'),
  menu('bank', 'First mask', ['Coral', 'Pearl']),
  dial('switchAt', 'Trade masks', 0, 0, 24, 'steps'),
  menu('lock', 'Anchor edit', ['Open', 'Locked']),
  dial('coralA', 'Coral anchor', 73, 0, 255),
  dial('coralB', 'Coral reply', 207, 0, 255),
  dial('pearlA', 'Pearl anchor', 37, 0, 255),
  dial('pearlB', 'Pearl reply', 246, 0, 255),
]

// Both memories are patch data. Sound sources and master settings stay live.
const rows = ['A', 'B']
const settings = ['fill', 'offset', 'seed', 'interval', 'glint', 'color']
const pages = ['coral', 'pearl']
const memoryDefaults = [
  [37, 247, 70, 2, 83, 7, 66, 33],
  [131, 94, 100, 0, 18, -5, 4, -50],
]
dials.push(
  menu('memory', 'Memory', ['A', 'B']),
  menu('pathMode', 'Page sequence', ['Off', 'Play', 'Record']),
  dial('pathSpan', 'Sequence length', 8, 1, 8),
  dial('pathBits', 'Sequence mask', 204, 0, 255),
)
for (const [index, values] of memoryDefaults.entries()) {
  const slot = index === 0 ? 'A' : 'B'
  const keys = [...rows.map(row => pages[0]! + row), ...settings]
  for (const [i, name] of keys.entries()) {
    const field = dials.find(d => d.key === name)!
    dials.push({
      ...field,
      key: 'memory' + slot + i,
      label: slot + ' · ' + field.label.replace('Coral ', ''),
      value: values[i]!,
    })
  }
}

// Direct panel edits retain their numeric counterparts for detailed entry.
for (const field of dials) {
  if (
    field.key.startsWith('memory') ||
    ['bank', 'lock', 'coralA', 'coralB', 'pearlA', 'pearlB', 'pathMode', 'pathBits'].includes(field.key)
  )
    field.advanced = true
}

const val = (p: Patch, k: string) => Math.round(p[k]!)
const on = (bits: number, i: number) => Boolean(bits & (1 << i))
const page = (p: Patch, step: number) => {
  const hop = val(p, 'switchAt')
  const selected = val(p, 'pathMode')
    ? (val(p, 'pathBits') >>> (step % val(p, 'pathSpan'))) & 1
    : val(p, 'bank') ^ (hop ? Math.floor(step / hop) % 2 : 0)
  return selected ? 'pearl' : 'coral'
}
function rotate(p: Patch, col: number) {
  const span = val(p, 'span')
  return (col - (val(p, 'offset') % span) + span) % span
}

function choose(p: Patch, step: number) {
  const bank = page(p, step)
  const col = step % val(p, 'span')
  if (on(val(p, bank + 'A'), col)) return 1
  if (!on(val(p, bank + 'B'), rotate(p, col))) return 0
  let draw = Math.imul(val(p, 'seed') + 1, 0x5bd1e995) ^ Math.imul(step + 1, 0x9e3779b1)
  draw = Math.imul(draw ^ (draw >>> 16), 0x7feb352d)
  return ((draw ^ (draw >>> 15)) >>> 0) / 4294967296 < p.fill! / 100 ? 2 : 0
}

function resolve(pool: readonly Source[], slot: number) {
  if (!slot) return
  if (pool.some(x => /^pad-\d+$/.test(x.id))) return pool.find(s => s.id === 'pad-' + slot)
  return pool[slot - 1]
}

// A removed pad leaves a hole. A later populated pad never inherits its attacks.
export function missingPads(p: Patch, pool: readonly Source[]) {
  return [
    ...new Set(
      [val(p, 'anchor'), val(p, 'answer')].filter(slot => {
        if (!slot) return false
        const item = resolve(pool, slot)
        return !item || !item.left.length || !item.right.length || !(item.rate > 0)
      }),
    ),
  ]
}

function sample(data: Float32Array, index: number, size: number) {
  const a = Math.floor(index)
  return data[a]! + (data[(a + 1) % size]! - data[a]!) * (index - a)
}

function render(p: Patch, f: AudioFrame) {
  const { left, right, rate } = f
  left.fill(0)
  right.fill(0)
  const sources = f.sources
  const missed = missingPads(p, sources)
  const pulse = (rate * 15) / f.tempo
  const speed = 2 ** (val(p, 'rate') - 1)
  const events = Array.from({ length: f.length }, (_, i) => choose(p, i))
  for (const [step, voice] of events.entries()) {
    if (!voice) continue
    const reply = voice === 2
    const key = reply ? 'answer' : 'anchor'
    const slot = val(p, key)
    if (missed.includes(slot)) continue
    const src = resolve(sources, slot)
    const size = src ? Math.min(src.left.length, src.right.length) : 0
    const mode = val(p, key + 'Mode')
    const pitch = reply ? 2 ** (p.interval! / 12) : 1
    const stride = (size / val(p, 'cycle')) * speed
    const origin = mode === 0 ? 0 : stride * (val(p, 'trim') ? step % val(p, 'span') : step)
    const slope = src
      ? (mode === 1 ? stride / pulse : (src.rate / rate) * (mode === 0 ? speed : 1)) * pitch
      : 0
    const start = Math.round(step * pulse)
    const next = events.findIndex((x, j) => j > step && x !== 0)
    const end = Math.min(
      left.length,
      right.length,
      Math.round((next === -1 ? f.length : next) * pulse),
      start + Math.ceil((rate * p.tail!) / 1000),
      src && mode === 0 ? start + Math.ceil(size / slope) : Infinity,
    )
    const fade = Math.max(1, rate * 0.003)
    const pan = (((reply ? 1 : -1) * p.width!) / 100) * 0.8
    const gain = reply ? 0.52 : 0.68
    const L = gain * Math.sqrt(1 - pan)
    const R = gain * Math.sqrt(1 + pan)
    const bright = reply !== Boolean(val(p, 'inverted'))
    const base = f.root * 2 ** ((bright ? -19 : -34) / 12) * pitch
    const increment = (2 * Math.PI * Math.min(base, rate / 10)) / rate
    const color = p.glint! / 100
    const damp = Math.exp(-5500 / (rate * p.tail!))
    const colorMix = p.color! / 100
    const contact = recording(bright ? 8 : 4)
    const speedRatio = (contact.rate / rate) * (f.root / 440) * pitch
    const alpha = 1 - Math.exp((-2 * Math.PI * 1400) / rate)
    let lowL = 0,
      lowR = 0
    let env = 1
    for (let i = start; i < end; i++) {
      const n = i - start
      const fadeGain = Math.min(1, n / (rate * 0.0007), (end - 1 - i) / fade)
      if (src) {
        const at = (origin + n * slope) % size
        const l = sample(src.left, at, size),
          r = sample(src.right, at, size)
        lowL += alpha * (l - lowL)
        lowR += alpha * (r - lowR)
        const toneL = colorMix > 0 ? l - colorMix * lowL : l + colorMix * (l - lowL)
        const toneR = colorMix > 0 ? r - colorMix * lowR : r + colorMix * (r - lowR)
        left[i] = Math.max(-1, Math.min(1, L * fadeGain * toneL))
        right[i] = Math.max(-1, Math.min(1, R * fadeGain * toneR))
      } else {
        const angle = increment * n
        const fundamental = Math.sin(angle + color * env * Math.sin(angle * 1.61))
        const partial = Math.sin(angle * (bright ? 3.73 : 2.12))
        const mix = color * env * 0.6
        const hit =
          fadeGain *
          env *
          (readTake(contact, n * speedRatio) + 0.46 * ((1 - mix) * fundamental + mix * partial))
        left[i] = L * hit
        right[i] = R * hit
        env *= damp
      }
    }
  }
}

function swapSounds(p: Patch) {
  const swaps: Patch = { anchor: val(p, 'answer'), answer: val(p, 'anchor') }
  if (val(p, 'anchorMode') !== val(p, 'answerMode')) {
    swaps.anchorMode = val(p, 'answerMode')
    swaps.answerMode = val(p, 'anchorMode')
  }
  if (!val(p, 'answer') || !val(p, 'anchor')) swaps.inverted = 1 - val(p, 'inverted')
  return swaps
}

function choosePage(p: Patch, step: number, selection: number): Patch {
  const next: Patch = { bank: selection }
  if (step >= 0 && val(p, 'pathMode') === 2) {
    const mark = 1 << (step % val(p, 'pathSpan'))
    const path = val(p, 'pathBits')
    next.pathBits = selection ? path | mark : path & ~mark
  }
  return next
}

// Keep the return action on the captured key across live face updates.
const held = new WeakMap<EventTarget, { id: string | number; restore: () => void }>()
function memoryPanel({ html, change, patch: p }: Face, step: number) {
  const slot = val(p, 'memory') ? 'B' : 'A'
  const keys = [...rows.map(row => pages[val(p, 'bank')]! + row), ...settings]
  const store: Patch = {},
    recall: Patch = {}
  for (const [i, key] of keys.entries()) {
    const saved = 'memory' + slot + i
    store[saved] = p[key]!
    if (i === 0 && val(p, 'lock')) continue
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
    const preview: Patch = { ...recall, pathMode: 0, switchAt: 0 }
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
  const span = val(p, 'pathSpan')
  const bits = val(p, 'pathBits')
  const mode = val(p, 'pathMode')
  return html`
  <div class="irFooter">
    <div class="irCapsule" role="group" aria-label="Pattern memory">
      <div class="irStatus">Memory <output aria-live="polite">${matches ? 'Stored' : 'Edited'}</output></div>
      ${['A', 'B'].map((label, i) => html`<button type="button" class="irSlot" aria-label=${'Memory ' + label} aria-pressed=${slot === label} @click=${() => change({ memory: i })}>${label}</button>`)}
      <button type="button" @click=${() => change(store)}>Store ${slot}</button>
      <button type="button" class="irHold" aria-label=${'Hold to preview ' + slot} aria-pressed="false"
        @pointerdown=${begin} @pointerup=${end} @pointercancel=${end} @lostpointercapture=${end}
        @keydown=${begin} @keyup=${end} @blur=${end} @contextmenu=${(e: Event) => e.preventDefault()}>Hold ${slot}</button>
      <button type="button" @click=${() => change(recall)}>Recall ${slot}</button>
    </div>
    <div class="irTransport" role="group" aria-label="Page sequence">
      <button type="button" aria-pressed=${mode === 1} @click=${() => change({ pathMode: mode === 1 ? 0 : 1 })}>
        <i aria-hidden="true"></i>Play pages</button>
      <button type="button" aria-pressed=${mode === 2} @click=${() => change({ pathMode: mode === 2 ? 0 : 2 })}>
        <i aria-hidden="true"></i>Record pages</button>
    </div>
    ${
      mode
        ? html`<div class="irRibbon">
      <span>${mode === 2 ? 'Recording' : 'Page sequence'} · ${span} steps</span>
      <div>${Array.from({ length: span }, (_, i) => {
        const page = bits & (1 << i) ? 'Pearl' : 'Coral'
        return html`<button type="button" aria-current=${step >= 0 && step % span === i}
          aria-label=${'Step ' + (i + 1) + ' plays ' + page} aria-pressed=${page === 'Pearl'}
          @click=${() => change({ pathBits: bits ^ (1 << i) })}>${i + 1} · ${page}</button>`
      })}</div>
    </div>`
        : null
    }
  </div>`
}

function reefScope(state: Face, events: number[], active: number) {
  const { html, svg } = state
  const anchors = events.filter(x => x === 1).length
  const replies = events.filter(x => x === 2).length
  const step = 360 / events.length
  const rotation = (i: number) => 'rotate(' + i * step + ')'
  return html`<div class="irPool">
    <div class="irSeal">
      <svg viewBox="-115 -115 230 230" role="img" aria-label=${anchors + ' anchors and ' + replies + ' replies'}>
        <g fill="none" stroke="#efcaff">
          <circle r="108" stroke-opacity=".53"/>
          <circle r="89" stroke-dasharray="1 3" stroke-opacity=".65"/>
          <circle r="65" stroke-opacity=".2"/>
          <circle r="37" stroke-opacity=".65"/>
          ${Array.from(
            { length: 72 },
            (_, i) => svg`<path transform=${'rotate(' + i * 5 + ')'}
            d=${i % 3 ? 'M0 -108v4' : 'M0 -108v7'} opacity=${i % 3 ? '.5' : '.95'} />`,
          )}
        </g>
        ${events.map((voice, i) => {
          const color = voice === 1 ? '#ff9d8b' : voice === 2 ? '#9effdb' : '#dcbde8'
          return svg`<g transform=${rotation(i)} fill=${color}>
            ${
              voice
                ? svg`<path d=${voice === 1 ? 'M-3 -35 Q-24 -61 0 -88 Q-14 -63 4 -35Z' : 'M4 -35 Q20 -51 0 -66 Q10 -51 -3 -35Z'}
              opacity=${i === active ? '1' : '.63'} />`
                : null
            }
            ${
              voice === 1
                ? svg`<circle cy="-89" r="7" stroke="#ffd3c6" stroke-width="1.6"/>
              <ellipse cx="-2" cy="-91" rx="2.2" ry="1.2" fill="#fff6d3"/>`
                : voice === 2
                  ? svg`<path d="M0 -75L7 -65 0 -55 -7 -65Z" stroke="#c5ffe9" stroke-width="1.3"/>
                <path d="M0 -73L-5 -65H0Z" fill="#fff"/>`
                  : svg`<circle cy="-89" r="2.5"/>`
            }
          </g>`
        })}
        ${
          active >= 0
            ? svg`<g transform=${rotation(active)} fill="none" stroke="#fff9ca" stroke-width="2">
          <path d="M0 -37V-104" opacity=".7"/>
          <circle cy=${events[active] === 2 ? -65 : -89} r="11"/>
          <path d="M-6 -110L0 -103 6 -110Z" fill="#fff9ca"/>
        </g>`
            : null
        }
        <circle r="33" fill="#200f35" stroke="#fae3ff" stroke-opacity=".65"/>
        <text text-anchor="middle" y="4" fill="#fff7fd" font-size="26" font-weight="700">${active < 0 ? '–' : String(active + 1).padStart(2, '0')}</text>
        <text y="19" fill="#e5c6e7" font-size="10" text-anchor="middle">STEP</text>
      </svg>
    </div>
    <div class="irCounts" aria-hidden="true">
      <span>● ${anchors} anchors</span><span>◆ ${replies} replies</span>
    </div>
  </div>`
}

function face(state: Face) {
  const { html, svg, patch: p, tick, length, change } = state
  const span = val(p, 'span')
  const first = val(p, 'bank') ? 'pearl' : 'coral'
  const locked = Boolean(val(p, 'lock'))
  const step = () => {
    const at = state.now?.() ?? tick
    return at < 0 ? -1 : Math.floor(at) % length
  }
  const active = step()
  const events = Array.from({ length }, (_, i) => choose(p, i))
  const other = first === 'coral' ? 'pearl' : 'coral'
  const a = first + 'A',
    b = first + 'B'
  const pairs = [
    ['Anchor', 'anchor'],
    ['Reply', 'answer'],
  ] as const
  return html`<style>
  .inkreef {
    padding:clamp(8px,1.6cqi,16px); color:#ffedff; border-radius:24px 24px 14px 14px;
    background:linear-gradient(142deg,#80528d 0%,#522e6b 18%,#251239 56%,#593064);
    box-shadow:inset 0 2px 1px #ffedf294,inset 0 -3px 3px #180c25,0 5px 9px #1207199c;
    font:650 12px/1.25 system-ui,sans-serif; font-variant-numeric:tabular-nums;
    container-type:inline-size;
  }
  .inkreef .irStage { display:grid; grid-template-columns:minmax(200px,32%) minmax(0,1fr); gap:14px }
  .inkreef .irPool {
    display:grid; align-content:center; justify-items:center; gap:8px; padding:10px 4px;
    border-radius:19px 19px 12px 12px; border:1px solid #e6c6ed66;
    box-shadow:inset 0 4px 12px #180b27,inset 0 -26px 21px #190f28b8;
    background:linear-gradient(120deg,#290c397d,#66376921 47%,#1b133eaa),var(--cascade) center/cover no-repeat,#261a33;
  }
  .inkreef .irSeal {
    width:min(96%,254px); border-radius:50%; padding:6px;
    background:conic-gradient(from .1turn,#462d4a,#cb9ac9,#fff0f0,#8d5c91,#41284b,#e7c8e5,#57375a,#462d4a);
    box-shadow:1px 3px 6px #100617df,inset 0 1px #fff7f5;
  }
  .inkreef .irSeal svg {
    display:block; width:100%; aspect-ratio:1; border-radius:50%; border:3px solid #170c20;
    background:radial-gradient(ellipse 100% 80% at 44% -25%,#ffe4ffa6,transparent 83%),
      radial-gradient(circle at 58% 65%,#512858,#27183e 62%,#130820);
    box-shadow:inset 0 0 10px #150620;
    font-family:ui-monospace,monospace;
  }
  .inkreef .irCounts { display:flex; gap:3px; flex-wrap:wrap; justify-content:center }
  .inkreef .irCounts span { padding:4px 7px; background:#1f0f2e; color:#ffb396; border-radius:13px; font-size:11px }
  .inkreef .irCounts span+span { color:#99ffde }
  .inkreef .irConsole { display:grid; gap:9px; align-content:space-between; min-width:0 }
  .inkreef button {
    padding:5px 4px; color:#fff0ff; cursor:pointer; min-height:40px; margin:0; min-width:0;
    border-radius:12px; border:1px solid #160c21; font:inherit;
    text-shadow:0 1px 2px #110b20;
    background:linear-gradient(#714e7e,#553360 46%,#3e234e 48%,#583466);
    box-shadow:inset 0 1px 1px #f3b9ff99,inset 0 -2px 1px #20153288,0 2px 2px #140b1b99;
  }
  .inkreef button[aria-pressed=true] {
    background:linear-gradient(#ffe8fd,#e0b0eb 49%,#c990d9 50%,#f6cef6); color:#2b1032; text-shadow:0 1px #fff7;
    box-shadow:inset 0 1px 3px #fff8fa,inset 0 -2px 3px #77497caa,0 0 7px #e99dff80;
  }
  .inkreef button:disabled { opacity:.6; cursor:default; box-shadow:none }
  .inkreef button:enabled:hover { filter:brightness(1.15) }
  .inkreef button:active:enabled { transform:translateY(1px) }
  .inkreef button[aria-current=true] { outline:2px solid #ffe895; outline-offset:0 }
  .inkreef button:focus-visible { outline:3px dashed white; outline-offset:1px }
  .inkreef .irPages,.inkreef .irButtons { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px }
  .inkreef .irPages button { border-radius:18px 18px 7px 7px; font-size:13px }
  .inkreef .irPages button small { display:block; margin:auto; width:min(90%,86px); height:10px }
  .inkreef .irPages svg { display:block; width:100%; height:100% }
  .inkreef .irButtons button { border-radius:22px; min-height:37px }
  .inkreef .irVoice { padding:6px 7px 8px; border-radius:12px; background:#200f2fbf; box-shadow:inset 0 2px 5px #0a0415,0 1px #edb5f736 }
  .inkreef .irVoice > div:first-child { display:flex; align-items:center; justify-content:space-between; gap:4px; color:var(--ink-hue); padding:0 3px 5px }
  .inkreef .irVoice output { font:650 11px/1.2 ui-monospace,monospace; color:#fbeaf8 }
  .inkreef .irPads { display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); gap:5px }
  .inkreef .irPads button {
    position:relative; border-radius:14px; overflow:hidden; min-height:54px; padding:4px 0 2px;
    display:grid; align-content:center; justify-items:center; gap:1px;
    background:radial-gradient(ellipse at 50% 0,#654476,transparent 72%),linear-gradient(#302039,#3d294f);
    box-shadow:inset 0 1px 1px #dbace586,inset 0 -3px 3px #1b0d25,0 2px 4px #0b0414;
    color:#dec6e4; font:700 11px ui-monospace,monospace;
  }
  .inkreef .irPads button:before {
    content:""; position:absolute; top:2px; left:9%; width:82%; height:27%; border-radius:10px;
    background:linear-gradient(#ffffff52,transparent);
  }
  .inkreef .irPads button[aria-pressed=true] {
    background:radial-gradient(ellipse at 50% 130%,#ffffffad,transparent 61%),linear-gradient(#ffffff55,#ffffff11 42%,#1803231a 45%,#ffffff22),var(--ink-hue);
    color:#260f2f; box-shadow:inset 0 1px 2px #ffffffee,inset 0 -3px 3px #17031980,0 0 8px color-mix(in srgb,var(--ink-hue) 50%,transparent);
  }
  .inkreef .irPads button[data-covered=true] { background:repeating-linear-gradient(120deg,#ffffff16 0 3px,transparent 4px 6px),#444364; color:var(--ink-hue); box-shadow:inset 0 0 0 1px var(--ink-hue) }
  .inkreef .irPads b { font:800 18px/1.1 system-ui }
  .inkreef .irFooter { display:grid; grid-template-columns:minmax(0,1.83fr) minmax(0,1fr); margin-top:12px; gap:9px }
  .inkreef .irCapsule,.inkreef .irTransport,.inkreef .irRibbon {
    background:linear-gradient(#35213f,#210f30); border:1px solid #b86cb663; padding:7px; border-radius:13px;
    display:grid; gap:5px; align-items:center;
  }
  .inkreef .irCapsule { grid-template-columns:1.17fr repeat(2,minmax(34px,.6fr)) repeat(3,1fr) }
  .inkreef .irCapsule .irStatus { text-align:center; color:#e4b9f5 }
  .inkreef .irStatus output { display:block; color:#fff4ff; font:11px ui-monospace,monospace; margin-top:2px }
  .inkreef .irCapsule button { font-size:12px; border-radius:6px }
  .inkreef .irCapsule .irSlot { border-radius:22px; font-size:15px }
  .inkreef .irCapsule .irHold { touch-action:none; user-select:none }
  .inkreef .irTransport { grid-template-columns:1fr 1fr; background:#241731 }
  .inkreef .irTransport button { border-radius:20px; font-size:12px }
  .inkreef .irTransport i { display:inline-block; width:9px; height:9px; margin-right:5px; background:#a9ffd8; clip-path:polygon(0 0,100% 50%,0 100%) }
  .inkreef .irTransport button+button i { background:#fa7769; border-radius:50%; clip-path:none }
  .inkreef .irTransport button[aria-pressed=true] i { background:#351244 }
  .inkreef .irRibbon { grid-column:1/-1 }
  .inkreef .irRibbon > div { display:grid; gap:5px; grid-template-columns:repeat(auto-fit,minmax(73px,1fr)) }
  @container (width < 705px) {
    .inkreef .irStage { gap:8px; grid-template-columns:minmax(160px,30%) minmax(0,1fr) }
    .inkreef .irFooter { grid-template-columns:minmax(0,1fr) }
  }
  @container (width < 558px) {
    .inkreef .irStage { grid-template-columns:minmax(0,1fr) }
    .inkreef .irPool { grid-template-columns:minmax(0,1fr) minmax(88px,.72fr); align-items:center; padding:7px 9px }
    .inkreef .irSeal { width:min(100%,159px); padding:4px }
    .inkreef .irCounts { flex-direction:column; gap:6px }
    .inkreef .irPages button,.inkreef .irButtons button { font-size:11.5px; min-height:42px }
    .inkreef .irCapsule { grid-template-columns:repeat(3,minmax(0,1fr)) }
  }
  @container (width < 380px) {
    .inkreef .irPads { grid-template-columns:repeat(4,minmax(0,1fr)) }
    .inkreef .irPads button { min-height:44px; display:flex; justify-content:center; gap:6px; align-items:center }
    .inkreef .irVoice { padding-inline:4px }
  }
  </style>
  <div class="inkreef">
    <div class="irStage">${reefScope(state, events, active)}
      <div class="irConsole">
        <div class="irPages" role="group" aria-label="Mask pages">
          ${['Coral', 'Pearl'].map((name, i) => {
            const bank = pages[i]!
            return html`<button type="button" aria-pressed=${val(p, 'bank') === i} @click=${() => change(choosePage(p, step(), i))}>
              ${name}
              <small aria-hidden="true"><svg viewBox="0 0 88 10" fill="currentColor">
                ${Array.from({ length: span }, (_, t) => {
                  const hit = on(val(p, bank + 'A'), t)
                  const reply = on(val(p, bank + 'B'), rotate(p, t))
                  return svg`<g transform=${'translate(' + (6 + t * 11) + ' 5)'}>
                    ${hit ? svg`<circle r="3.2"/>` : reply ? svg`<path d="M0 -4L3 0 0 4 -3 0Z"/>` : svg`<circle r="1"/>`}
                  </g>`
                })}
              </svg></small>
            </button>`
          })}
          <button type="button" @click=${() => change({ ...(locked ? {} : { [other + 'A']: val(p, a) }), [other + 'B']: val(p, b) })}>Copy to ${other}</button>
        </div>
        <div class="irButtons">
          <button type="button" aria-pressed=${locked} @click=${() => change({ lock: locked ? 0 : 1 })}>${locked ? 'Unlock' : 'Lock'} anchor</button>
          <button type="button" @click=${() => change(swapSounds(p))}>Swap sounds</button>
          <button type="button" @click=${() => change({ offset: (val(p, 'offset') + 1) % span })}>Shift reply</button>
        </div>
        ${pairs.map(([title, key], row) => {
          const mask = row ? b : a
          return html`<div class="irVoice" style=${'--ink-hue:' + (row ? '#91ffdc' : '#ff9984')}>
            <div><span>${row ? '◆' : '●'} ${title}</span>
              <output>${val(p, key) ? sources[val(p, key)] : row === val(p, 'inverted') ? 'Deep shell' : 'Bright shell'}</output>
            </div>
            <div class="irPads">
              ${Array.from({ length: 8 }, (_, i) => {
                const index = row && i < span ? rotate(p, i) : i
                const enabled = on(val(p, mask), index)
                const blocked = Boolean(row && enabled && on(val(p, a), i))
                return html`<button type="button" ?disabled=${i >= span || (!row && locked)} data-covered=${String(blocked)}
                  aria-pressed=${enabled} aria-current=${active >= 0 && active % span === i && page(p, active) === first}
                  aria-label=${title + ' at step ' + (i + 1) + (blocked ? ', covered by anchor' : '')}
                  @click=${() => change({ [mask]: val(p, mask) ^ (1 << index) })}>
                  <b>${blocked ? '×' : enabled ? (row ? '◆' : '●') : '·'}</b>0${i + 1}
                </button>`
              })}
            </div>
          </div>`
        })}
      </div>
    </div>
    ${memoryPanel(state, active)}
  </div>`
}
export const device: Device = {
  id: 'inkreef',
  title: 'Ink Reef',
  kind: 'instrument',
  continuous: () => true,
  accent: '#ff957e',
  surface: '#281338',
  help: 'Anchor always wins. Crosses keep a reply waiting underneath. Each sound uses its own resonator or a numbered rack pad. Store captures one mask pair and reply settings. Hold previews it. Recall keeps it. Program changes reset both memories.',
  dials,
  render,
  face,
  presets: [
    { name: 'Lagoon', patch: {} },
    {
      name: 'Limestone',
      patch: {
        span: 7,
        offset: 4,
        fill: 100,
        glint: 12,
        coralA: 17,
        coralB: 79,
        interval: -5,
        tail: 340,
        width: 16,
      },
    },
    {
      name: 'Cuttlefish',
      patch: {
        switchAt: 5,
        fill: 63,
        seed: 20,
        offset: 2,
        glint: 88,
        tail: 83,
        interval: 19,
        width: 91,
        coralA: 133,
        pearlA: 133,
      },
    },
    {
      name: 'Pad exchange',
      patch: {
        anchor: 1,
        answer: 2,
        anchorMode: 1,
        answerMode: 2,
        offset: 0,
        fill: 100,
        coralA: 153,
        coralB: 102,
        switchAt: 8,
        tail: 275,
      },
    },
  ],
}
