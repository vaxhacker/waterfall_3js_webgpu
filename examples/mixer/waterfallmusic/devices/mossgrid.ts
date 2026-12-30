import type { AudioFrame, Device, Dial, Face, Hit, Patch } from '@waterfallmusic/sdk/devices/types'

const tau = Math.PI * 2
const lanes = Array.from({ length: 8 }, (_, i) => i)
const names = ['Root', 'Clay', 'Ash', 'Reed', 'Bark', 'Flint', 'Dew', 'Mist']
const colors = ['#eff79a', '#c7ec7f', '#8beaba', '#67e7dc', '#89d1ff', '#b1aff9', '#ffbe98', '#ffdf6e']
const pitches = [35, 41, 46, 52, 57, 62, 69, 76]
const steps = [0.5, 1, 2]
const fractions = ['1/32', '1/16', '1/8']
const dial = (key: string, label: string, value: number, max: number, min = 0, unit = ''): Dial => ({
  key,
  label,
  value,
  max,
  min,
  unit,
  step: 1,
  advanced: max === 65535,
})
const select = (key: string, label: string, value: number, choices: string[]): Dial => ({
  ...dial(key, label, value, choices.length - 1),
  choices,
})

// The eight columns of a strip use two bits each, including the silent level.
// Whole strips survive save, automation and recall as ordinary integer values.
function read(strip: number, x: number) {
  return (strip >>> (2 * x)) & 3
}
function strip(cells: number[]) {
  return cells.reduce((word, n, i) => word | (n << (2 * i)), 0)
}
function seed(rows: number[]) {
  const edits: Patch = {}
  for (let i = 0; i < 4; i++) edits['bed' + i] = rows[i * 2]! | (rows[i * 2 + 1]! << 8)
  return edits
}
function field(p: Patch) {
  return lanes.map(y => (p['bed' + (y >> 1)]! >>> (8 * (y & 1))) & 255)
}
function grow(rows: number[], rule: number) {
  // Both seams join. Each generation reads exclusively from the previous field.
  return lanes.map(y => {
    const a = rows[(y + 7) & 7]!,
      b = rows[y]!,
      c = rows[(y + 1) & 7]!
    let row = 0
    for (let x = 0; x < 8; x++) {
      const left = (x + 7) & 7,
        right = (x + 1) & 7
      const around = (n: number) => ((n >> left) & 1) + ((n >> right) & 1)
      const count = around(a) + around(b) + around(c) + ((a >> x) & 1) + ((c >> x) & 1)
      const alive = (b >> x) & 1
      const next =
        rule === 2 ? !alive && count === 2 : count === 3 || (alive ? count === 2 : rule === 1 && count === 6)
      if (next) row |= 1 << x
    }
    return row
  })
}
function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
const garden = seed([0x04, 0x08, 0x0e, 0x00, 0x20, 0x60, 0x50, 0x00])
const strips = [
  ['tune', 'Pitch', '11012212'],
  ['drop', 'Drop', '33101200'],
  ['metal', 'FM', '01211232'],
  ['ring', 'Ring', '00102113'],
  ['decay', 'Decay', '32112110'],
  ['gain', 'Level', '32222212'],
  ['shift', 'Shift', '11210221'],
  ['window', 'Grain', '31122321'],
  ['lag', 'Delay', '31202132'],
  ['filter', 'Filter', '01321233'],
  ['trail', 'Tail', '12132021'],
  ['send', 'Send', '01232232'],
] as const
const dials: Dial[] = [
  select('division', 'Pulse', 1, fractions),
  select('rule', 'Growth', 0, ['Colony', 'Bloom', 'Sparks']),
  dial('cycle', 'Restart', 16, 24, 1, 'pulses'),
  dial('offset', 'Start phase', 0, 23, 0, 'pulses'),
  dial('west', 'Column stride', 1, 7),
  dial('south', 'Row stride', 3, 7),
  dial('rotate', 'Voice rotation', 0, 7),
  dial('density', 'Density', 40, 100, 0, '%'),
  dial('gate', 'Gate', 70, 100, 5, '%'),
  dial('transpose', 'Transpose', 0, 24, -24, 'st'),
  dial('drift', 'Pitch drift', 2, 8, -8, 'st'),
  dial('orbit', 'Drift period', 12, 32, 3, 'pulses'),
  dial('alloy', 'Metal depth', 58, 100, 0, '%'),
  dial('sustain', 'Ring time', 115, 250, 25, '%'),
  dial('drive', 'Drive', 26, 100, 0, '%'),
  dial('motion', 'Echo drift', 33, 100, 0, '%'),
  dial('tide', 'Echo period', 7, 32, 3, 'pulses'),
  dial('feedback', 'Return', 32, 86, 0, '%'),
  dial('mix', 'Echo mix', 28, 100, 0, '%'),
  select('locked', 'Source', 0, ['Field', 'Print']),
  dial('mute', 'Silent lanes', 0, 255),
  dial('dry', 'Dry lanes', 0, 255),
  ...Array.from({ length: 4 }, (_, i) =>
    dial('bed' + i, 'Rows ' + (2 * i + 1) + '–' + (2 * i + 2), garden['bed' + i]!, 65535),
  ),
  ...lanes.map(i => dial('print' + i, names[i] + ' print', 0, 65535)),
  ...strips.map(([key, label, levels]) =>
    dial(key, label + ' strip', strip(Array.from(levels, Number)), 65535),
  ),
  select(
    'edit',
    'Edit strip',
    5,
    strips.map(s => s[1]),
  ),
]
// Controller interpolation can cross between two valid integer settings.
function controls(values: Patch) {
  const patch: Patch = {}
  for (const { key, min, max, value } of dials) {
    const n = values[key]
    patch[key] = n === undefined || !Number.isFinite(n) ? value : Math.max(min, Math.min(max, Math.round(n)))
  }
  return patch
}

function route(p: Patch, x: number, y: number) {
  return (p.west! * x + p.south! * y + p.rotate!) & 7
}
function project(p: Patch, rows: number[], pulse: number) {
  const counts = lanes.map(() => 0)
  for (const y of lanes)
    for (const x of lanes)
      if (rows[y]! & (1 << x)) {
        const lane = route(p, x, y)
        const chance = hash(1 + pulse * 64 + y * 8 + x) % 100
        if (chance < p.density!) counts[lane] = Math.min(3, counts[lane]! + 1)
      }
  return counts
}
function timeline(p: Patch, count: number) {
  const initial = field(p)
  let rows = initial
  const cycle = Math.max(1, p.cycle!)
  const phase = p.offset! % cycle
  const result: { rows: number[]; hits: number[] }[] = []
  for (let i = 0; i < phase + count; i++) {
    const pulse = i % cycle
    rows = pulse === 0 ? initial : grow(rows, p.rule!)
    if (i < phase) continue
    const hits = p.locked ? lanes.map(j => read(p['print' + j]!, (i - phase) & 7)) : project(p, rows, pulse)
    result.push({ rows, hits })
  }
  return result
}
function print(p: Patch) {
  const first = timeline(p, 8)
  const patch: Patch = { locked: 1 }
  for (const lane of lanes) patch['print' + lane] = strip(first.map(s => s.hits[lane]!))
  return patch
}
function hitList(p: Patch, length: number) {
  const notes: { lane: number; hit: Hit }[] = []
  const span = steps[p.division!]!
  const score = timeline(p, Math.min(48, Math.ceil(length / span)))
  for (const [i, column] of score.entries()) {
    const at = i * span
    for (const lane of lanes) {
      const power = column.hits[lane]!
      const volume = read(p.gain!, lane)
      if (!power || !volume || p.mute! & (1 << lane)) continue
      // A shared integer drift preserves spacing and leaves no duplicate note-ons.
      const drift = Math.round(p.drift! * Math.sin((tau * i) / p.orbit!))
      const note = pitches[lane]! + p.transpose! + drift + read(p.tune!, lane) - 1
      const velocity = Math.round((43 + 27 * power) * (0.4 + 0.2 * volume))
      notes.push({
        lane,
        hit: { at, note, lane, velocity, length: Math.min(length - at, (span * p.gate!) / 100) },
      })
    }
  }
  return notes
}

// Each strike excites a swept resonator. Its initial grain feeds a short stereo
// echo train. Four bounces bound the work even on a fully populated field.
function render(values: Patch, f: AudioFrame) {
  const p = controls(values)
  const { rate, root, left, right, opening } = f
  const size = Math.min(left.length, right.length)
  // A repeating pass rings on past its end, for at most one more pass.
  const end = opening ? 2 * size : size
  const wetL = opening ? new Float32Array(end) : left
  const wetR = opening ? new Float32Array(end) : right
  left.fill(0)
  right.fill(0)
  const step = (rate * 15) / f.tempo
  const span = steps[p.division!]!
  const drive = 1 + p.drive! * 0.048
  const transient = Math.exp(-1 / (rate * 0.012))
  const grain = new Float32Array(Math.ceil(rate * 0.068))
  const hits = f.scheduled
    ? f.notes.map(hit => ({ lane: (hit.lane ?? 0) % lanes.length, hit }))
    : hitList(p, f.length)
  for (const { lane, hit } of hits) {
    const start = Math.round(hit.at * step)
    if (start >= size) continue
    const angle = (tau * root * 2 ** ((hit.note + (hit.bend ?? 0) - 69) / 12)) / rate
    const drop = read(p.drop!, lane) * 0.8
    const fm = read(p.metal!, lane) * p.alloy! * 0.014
    const ring = read(p.ring!, lane) * 0.27
    const ratio = 1.503 + lane * 0.168
    const turn = (Math.sin((tau * hit.at) / (span * p.tide!)) * p.motion!) / 100
    const duration = ((0.06 + 0.047 * read(p.decay!, lane)) * p.sustain!) / 100
    const voiceFrames = Math.ceil(rate * duration + step * hit.length * 0.34)
    const body = Math.min(end - start, voiceFrames)
    const fade = Math.exp(-5 / Math.max(1, voiceFrames))
    const width = Math.min(body, Math.round(rate * (0.011 + 0.018 * read(p.window!, lane))))
    const send = p.dry! & (1 << lane) ? 0 : read(p.send!, lane) / 3
    const trim = (hit.velocity / 127) * 0.38
    const wet = send * p.mix! * 0.01
    const pan = lane === 0 ? 0.5 : (((lane * 5) % 8) + 2) / 11
    const dryGain = (1 - wet) * trim
    const dryL = dryGain * Math.sqrt(1 - pan),
      dryR = dryGain * Math.sqrt(pan)
    let phase = 0
    let env = 1,
      bend = 1
    for (let k = 0; k < body; k++) {
      const attack = Math.min(1, ((k + 1) * 2400) / rate, ((body - 1 - k) * 450) / rate)
      phase += Math.min(1.25, angle * (1 + drop * bend))
      const partial = Math.sin(phase * ratio)
      const tone = Math.sin(phase + fm * partial * (0.15 * env + 1.7 * bend)) * (1 - ring + ring * partial)
      const value = tone * drive
      const sound = (attack * env * value) / Math.sqrt(1 + value * value)
      const t = start + k
      wetL[t] = wetL[t]! + sound * dryL
      wetR[t] = wetR[t]! + sound * dryR
      if (k < width) grain[k] = sound
      bend *= transient
      env *= fade
    }
    if (wet === 0 || width < 2) continue
    const lag = Math.max(1, Math.round(step * (0.5 + 0.5 * read(p.lag!, lane))))
    const speed = 2 ** ((read(p.shift!, lane) - 1) * 0.5 + turn * 0.18)
    const grainFrames = Math.ceil((width - 1) / speed)
    const cutoff = 460 * 2 ** (read(p.filter!, lane) + turn)
    const alpha = 1 - Math.exp((-tau * cutoff) / rate)
    const decay = (1 + read(p.trail!, lane)) * 0.25 * p.feedback! * 0.01
    let gain = wet * trim
    for (let echo = 1; echo <= 4 && gain > 0.0001; echo++) {
      const origin = start + lag * echo
      if (origin >= end) break
      const side = echo % 2 ? 1 - pan : pan
      const gainL = Math.sqrt(1 - side) * gain,
        gainR = Math.sqrt(side) * gain
      let lp = 0
      for (let j = 0; j < grainFrames && origin + j < end; j++) {
        const index = j * speed
        const a = Math.min(width - 2, Math.floor(index))
        const sample = grain[a]! + (grain[a + 1]! - grain[a]!) * (index - a)
        lp += alpha * (sample - lp)
        const value = lp * Math.min(1, ((grainFrames - j - 1) * 6) / grainFrames)
        const t = origin + j
        wetL[t] = wetL[t]! + value * gainL
        wetR[t] = wetR[t]! + value * gainR
      }
      gain *= decay
    }
  }
  for (let i = 0; i < size; i++) {
    let l = wetL[i]!,
      r = wetR[i]!
    if (opening) {
      const gain = 1 / Math.sqrt(1 + l ** 2 + r ** 2)
      opening.left[i] = l * gain
      opening.right[i] = r * gain
      l += wetL[size + i]!
      r += wetR[size + i]!
    }
    const edge = opening ? 1 : Math.min(1, ((size - 1 - i) * 350) / rate)
    const gain = edge / Math.sqrt(1 + l ** 2 + r ** 2)
    left[i] = l * gain
    right[i] = r * gain
  }
}

function scatter(p: Patch) {
  const base = field(p).reduce((n, row) => hash(n + row + 1), 73)
  const rows = lanes.map(y => hash(base + y) & hash(base + 37 + y) & 255)
  return seed(rows)
}
function tweak(p: Patch) {
  return Object.fromEntries(
    strips.map(([key], i) => {
      const bits = hash(p[key]! + i + 1)
      return [key, key === 'gain' ? (bits & 0xffff) | 0x5555 : bits & 0xffff]
    }),
  )
}

function face({ html, svg, patch, change, tick, length }: Face) {
  const p = controls(patch)
  const frozen = !!p.locked
  const board = field(p)
  const hasPrint = lanes.some(i => p['print' + i])
  const count = Math.min(48, Math.ceil(length / steps[p.division!]!))
  const cursor = Math.floor(Math.max(0, tick) / steps[p.division!]!) % count
  const frames = timeline(p, count)
  const live = frames[cursor]!
  const [key, label] = strips[p.edit!]!
  const blank = () =>
    change(frozen ? Object.fromEntries(lanes.map(i => ['print' + i, 0])) : seed(lanes.map(() => 0)))
  function cell(x: number, y: number) {
    const value = frozen ? read(p['print' + y]!, x) : (board[y]! >> x) & 1
    const color = colors[frozen ? y : route(p, x, y)]
    const active = frozen ? x === (cursor & 7) : !!(live.rows[y]! & (1 << x))
    const name = frozen
      ? names[y] + ' pulse ' + (x + 1) + ' · ' + ['Rest', 'Soft', 'Hit', 'Accent'][value]
      : 'Seed row ' + (y + 1) + ', column ' + (x + 1) + ' · ' + names[route(p, x, y)]
    const edit = () => {
      if (frozen) {
        const row = 'print' + y
        const next = (value + 1) & 3
        change({ [row]: p[row]! + ((next - value) << (2 * x)) })
      } else {
        const row = 'bed' + (y >> 1)
        change({ [row]: p[row]! ^ (1 << (8 * (y & 1) + x)) })
      }
    }
    return html`<button type="button" style=${'--leaf:' + color} title=${name} aria-label=${name}
      tabindex=${x === 0 && y === 0 ? 0 : -1} aria-pressed=${value > 0} class=${active ? 'mg-live' : ''} @click=${edit}>
      <i style=${'width:' + (frozen ? 20 + value * 19 : 69) + '%'}></i></button>`
  }
  function steer(e: KeyboardEvent) {
    const delta: Record<string, number> = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }
    const offset = delta[e.key]
    if (!offset) return
    const cells = Array.from((e.currentTarget as HTMLElement).querySelectorAll('button'))
    const index = cells.indexOf(e.target as HTMLButtonElement)
    if (index < 0) return
    e.preventDefault()
    e.stopPropagation()
    cells[(index + offset + 64) % 64]!.focus()
  }
  function bar(lane: number) {
    const level = read(p[key]!, lane)
    const silent = !!(p.mute! & (1 << lane))
    const dry = !!(p.dry! & (1 << lane))
    const title = names[lane] + ' · ' + label + ' ' + level + ' of 3'
    const playing = !!(live.hits[lane] && !silent && read(p.gain!, lane))
    return html`<div class="mg-voice" style=${'--leaf:' + colors[lane]}>
      <button type="button" class="mg-bar" title=${title} aria-label=${title}
        @click=${() => change({ [key]: p[key]! + ((((level + 1) & 3) - level) << (lane * 2)) })}>
        <b>${level}</b><i style=${'height:' + (5 + level * 19) + '%'}></i>
      </button>
      <button type="button" aria-label=${'Mute ' + names[lane]} title=${'Mute ' + names[lane]}
        class=${playing ? 'mg-strike' : 'mg-lane'} aria-pressed=${silent}
        @click=${() => change({ mute: p.mute! ^ (1 << lane) })}>${silent ? 'M' : lane + 1}</button>
      <button type="button" aria-label=${names[lane] + ' echo'} title=${names[lane] + ' echo'} aria-pressed=${!dry}
        @click=${() => change({ dry: p.dry! ^ (1 << lane) })}>FX</button>
    </div>`
  }
  const activeHits = frames.reduce(
    (n, s) => n + s.hits.filter((v, l) => v && read(p.gain!, l) && !(p.mute! & (1 << l))).length,
    0,
  )
  const w = 288 / count
  return html`
    <style>
      .mossgrid-face{container-type:inline-size;font:600 12px/1.3 system-ui,sans-serif;color:#effabc;
        background:radial-gradient(90% 120% at 28% 0%,#2b4836,transparent),#10241f;
        border:1px solid #426351;padding:10px;border-radius:13px;box-sizing:border-box;min-width:0}
      .mossgrid-face *{box-sizing:border-box}
      .mossgrid-face .mg-heading,.mossgrid-face .mg-strip{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
      .mossgrid-face .mg-heading{margin-bottom:9px;font:600 11px/1.3 ui-monospace,monospace;letter-spacing:.06em;color:#bfd5c6}
      .mossgrid-face strong{font:italic bold 17px/1.1 Georgia,serif;color:#d6ff98}
      .mossgrid-face .mg-columns{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);align-items:center}
      @container(min-width:470px){.mossgrid-face .mg-columns{grid-template-columns:minmax(0,1fr) minmax(0,1.06fr)}}
      .mossgrid-face .mg-grid,.mossgrid-face .mg-bank{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px}
      .mossgrid-face .mg-grid{grid-template-rows:repeat(8,minmax(0,1fr));background:#081c17;border-radius:9px;padding:4px;width:100%;aspect-ratio:1;max-width:328px;margin:auto}
      .mossgrid-face button,.mossgrid-face select{display:block;appearance:auto;cursor:pointer;border-radius:6px;
        min-width:0;width:100%;border:1px solid #537362;color:#e5f5d5;background:#203c30;font:inherit;
        margin:0;line-height:1.2;padding:4px 1px;min-height:32px;box-shadow:none;touch-action:manipulation}
      .mossgrid-face button:hover,.mossgrid-face select:hover{border-color:#ddffa3}
      .mossgrid-face button:focus-visible,.mossgrid-face select:focus-visible{outline:2px solid white;outline-offset:1px;z-index:1}
      .mossgrid-face .mg-grid button{display:grid;place-items:center;border:1px solid transparent;background:#1d362c;
        height:100%;min-height:0;padding:0;position:relative;border-radius:22%}
      .mossgrid-face .mg-grid button:hover{border-color:white}
      .mossgrid-face .mg-grid button.mg-live{background:#365b43;box-shadow:inset 0 0 0 1.5px var(--leaf)}
      .mossgrid-face .mg-grid button i{display:block;aspect-ratio:1;border-radius:65% 8%;transform:scale(.2);background:#587965}
      .mossgrid-face .mg-grid button[aria-pressed=true] i{background:var(--leaf);transform:none}
      .mossgrid-face .mg-grid button:nth-child(even) i{border-radius:8% 65%}
      .mossgrid-face .mg-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(60px,1fr));gap:4px;margin-top:7px}
      .mossgrid-face .mg-actions button{font-size:11px}
      .mossgrid-face .mg-trace{display:block;background:#081c17;border-radius:6px;width:100%;margin:8px 0}
      .mossgrid-face .mg-strip{font-size:11px}
      .mossgrid-face .mg-strip select{width:auto;flex:1;padding-inline:6px}
      .mossgrid-face .mg-strip button{width:auto;padding-inline:9px}
      .mossgrid-face .mg-bank{margin-top:6px}
      .mossgrid-face .mg-voice{display:grid;gap:3px;min-width:0}
      .mossgrid-face .mg-voice button{font:600 11px/1 ui-monospace,monospace;padding:0;position:relative}
      .mossgrid-face .mg-voice .mg-bar{height:63px;background:#0c211c;color:var(--leaf)}
      .mossgrid-face .mg-bar i{position:absolute;left:20%;width:60%;bottom:8%;border-radius:5px 5px 2px 2px;background:var(--leaf)}
      .mossgrid-face .mg-bar b{position:absolute;top:7%;left:0;width:100%;text-align:center}
      .mossgrid-face .mg-voice button[aria-pressed=true]{background:var(--leaf);border-color:var(--leaf);color:#132019}
      .mossgrid-face .mg-voice button:nth-child(2)[aria-pressed=true]{color:#ffbd9a;background:#392b27;border-color:#8c5b48}
      .mossgrid-face .mg-voice .mg-strike{box-shadow:inset 0 -4px var(--leaf)}
    </style>
    <div class="mossgrid-face">
      <div class="mg-heading"><strong>${frozen ? 'Pulse print' : 'Seed field'}</strong>
        <span>${fractions[p.division!]} · ${cursor + 1}/${count} · ${activeHits} hits</span></div>
      <div class="mg-columns">
        <div>
          <div class="mg-grid" role="group" aria-label=${frozen ? 'Printed hits' : 'Seed cells'} @keydown=${steer}>
            ${lanes.map(y => lanes.map(x => cell(x, y)))}
          </div>
          <div class="mg-actions">
            ${
              frozen
                ? html`<button type="button" @click=${() => change({ locked: 0 })}>Field</button>`
                : html`
              <button type="button" title="Advance the seed once" @click=${() => change(seed(grow(board, p.rule!)))}>Next</button>
              <button type="button" title="Use the live generation as the seed" @click=${() => change({ ...seed(live.rows), offset: 0 })}>Take live</button>
              <button type="button" @click=${() => change(scatter(p))}>Scatter</button>`
            }
            <button type="button" @click=${blank}>Clear</button>
            ${!frozen && hasPrint ? html`<button type="button" @click=${() => change({ locked: 1 })}>Recall 8</button>` : null}
          </div>
        </div>
        <div>
          <div class="mg-strip"><span>${activeHits ? 'Voice strikes' : 'No active hits'}</span>
            ${
              frozen
                ? html`<span>8 pulses held</span>`
                : html`
               <button type="button" title="Capture the first eight pulses for editing" @click=${() => change(print(p))}>Print 8</button>`
            }
          </div>
          <svg class="mg-trace" viewBox="0 0 300 84" role="img" aria-label=${activeHits + ' strikes across ' + count + ' pulses'}>
            <rect x=${6 + cursor * w} y="2" width=${w} height="80" fill="#3c5941" rx="2"/>
            ${frames.map((s, i) =>
              s.hits.map(
                (v, j) => svg`
              <rect x=${6 + (i + 0.1) * w} y=${5 + j * 9.6} rx="2" width=${0.8 * w} height="6.4"
                fill=${v ? colors[j] : '#3c5749'} opacity=${!v ? 0.55 : p.mute! & (1 << j) || !read(p.gain!, j) ? 0.2 : 0.4 + v * 0.2}/>`,
              ),
            )}
          </svg>
          <div class="mg-strip">
            <select aria-label="Voice strip" @change=${(e: Event) => change({ edit: Number((e.target as HTMLSelectElement).value) })}>
              ${strips.map(([, title], index) => html`<option value=${index} .selected=${p.edit === index}>${title}</option>`)}
            </select>
            <button type="button" title="Vary the tone and echo strips" @click=${() => change(tweak(p))}>Vary kit</button>
          </div>
          <div class="mg-bank">${lanes.map(bar)}</div>
        </div>
      </div>
    </div>`
}

export const device: Device = {
  id: 'mossgrid',
  title: 'Moss Grid',
  kind: 'generator',
  rings: true,
  surface: '#10241f',
  accent: '#c7ec7f',
  help: 'Replaces this channel’s step notes. Leaves seed eight percussion voices. Outlines track live growth. Print 8 holds the first eight pulses for accent edits. Lane numbers mute individual voices.',
  dials,
  presets: [
    { name: 'Woodland', patch: { ...garden } },
    {
      name: 'Frost petals',
      patch: {
        ...seed([0x0, 0x66, 0x42, 0x18, 0x18, 0x42, 0x66, 0]),
        division: 2,
        rule: 1,
        west: 3,
        south: 1,
        cycle: 7,
        transpose: 9,
        density: 30,
        drift: -5,
        mix: 57,
        sustain: 218,
      },
    },
    {
      name: 'Spore rain',
      patch: {
        ...seed([0x08, 0x10, 0, 0x22, 0x40, 0x01, 0x10, 0]),
        division: 0,
        rule: 2,
        cycle: 11,
        west: 1,
        south: 2,
        density: 27,
        transpose: 3,
        alloy: 95,
        drive: 60,
        sustain: 53,
        feedback: 54,
      },
    },
    {
      name: 'Stone arch',
      patch: {
        ...seed([0, 0x18, 0x24, 0x24, 0, 0x42, 0x42, 0]),
        division: 1,
        rule: 0,
        cycle: 5,
        west: 0,
        south: 1,
        rotate: 7,
        density: 63,
        transpose: -5,
        drift: 0,
        mix: 13,
        sustain: 88,
      },
    },
  ],
  process: (p, s) => ({ notes: hitList(controls(p), s.length).map(({ hit, lane }) => ({ ...hit, lane })) }),
  render,
  face,
}
