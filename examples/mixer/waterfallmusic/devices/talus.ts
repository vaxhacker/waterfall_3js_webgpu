import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const layers = [
  { key: 'edge', title: 'Edge', tint: '#ffd683', span: 0.18, rise: 0.002 },
  { key: 'body', title: 'Body', tint: '#ed9b7e', span: 0.64, rise: 0.045 },
  { key: 'trail', title: 'Trail', tint: '#b1e3ba', span: 1, rise: 0.17 },
]
const tau = Math.PI * 2
const sourceChoices = ['Resonator', ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const fits = ['Free', 'Rate fit', 'Grain fit']
const destinations = ['Pitch', 'Start', 'Delay', 'Level', 'Drive', 'Echo']
const lanes = ['arcA', 'arcB']
const beats = [1, 2, 3, 4]
const arcDials = lanes.flatMap((key, i): Dial[] => {
  const label = 'Wrap ' + key.slice(-1)
  return [
    {
      key: key + 'Target',
      label: label + ' to',
      min: 0,
      max: 5,
      step: 1,
      value: i ? 2 : 0,
      choices: [...destinations],
    },
    { key: key + 'Offset', label: label + ' shift', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    { key: key + 'Depth', label: label + ' depth', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    { key: key + 'Step', label: label + ' step', min: 1, max: 8, step: 1, value: i ? 3 : 2, unit: 'steps' },
    {
      key: key + 'Shape',
      label: label + ' shape',
      min: 0,
      max: 1,
      step: 1,
      value: i,
      choices: ['Hold', 'Glide'],
    },
    ...beats.map((n, j) => ({
      key: key + n,
      label: label + ' · ' + n,
      min: -100,
      max: 100,
      step: 1,
      value: (i ? [7, -4, 11, -8] : [-25, 0, 50, 12])[j]!,
      unit: '%',
    })),
  ]
})
const layerDials = layers.flatMap(({ key, title }, i): Dial[] => [
  {
    key: key + 'Source',
    label: title + ' source',
    min: 0,
    max: 16,
    step: 1,
    value: 0,
    choices: [...sourceChoices],
  },
  { key: key + 'Fit', label: title + ' pad time', min: 0, max: 2, step: 1, value: 0, choices: [...fits] },
  { key: key + 'Insert', label: title + ' drive', min: 0, max: 100, step: 1, value: 0, unit: '%' },
  { key: key + 'Send', label: title + ' echo', min: 0, max: 100, step: 1, value: 0, unit: '%' },
  {
    key: key + 'Level',
    label: title + ' level',
    min: 0,
    max: 100,
    step: 1,
    value: [78, 91, 58][i]!,
    unit: '%',
  },
  {
    key: key + 'Delay',
    label: title + ' delay',
    min: 0,
    max: 1000,
    step: 1,
    value: [0, 8, 35][i]!,
    unit: 'ms',
  },
  { key: key + 'Start', label: title + ' start', min: 0, max: 95, step: 1, value: 0, unit: '%' },
  {
    key: key + 'Tune',
    label: title + ' pitch',
    min: -24,
    max: 24,
    step: 1,
    value: [12, -12, 7][i]!,
    unit: 'st',
  },
  {
    key: key + 'Read',
    label: title + ' read',
    min: 0,
    max: 3,
    step: 1,
    value: 0,
    choices: ['Forward', 'Invert', 'Reverse', 'Reverse inverted'],
  },
  {
    key: key + 'Lock',
    label: title + ' variation',
    min: 0,
    max: 1,
    step: 1,
    value: i === 0 ? 1 : 0,
    choices: ['Free', 'Pinned'],
  },
])

function draw(index: number) {
  let x = Math.imul(index ^ (index >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 2147483648 - 1
}

// Sample both lanes at note onset. Sum them before wrapping, including
// negative shifts and exact endpoint crossings on integer controls.
function offsets(p: Patch, at: number) {
  const totals = destinations.map(() => 0)
  for (const key of lanes) {
    const slot = p[key + 'Target']!
    const step = at / p[key + 'Step']!
    const index = Math.floor(step)
    const fraction = p[key + 'Shape'] ? step - index : 0
    const a = p[key + (1 + (index % 4))]!
    const b = p[key + (1 + ((index + 1) % 4))]!
    totals[slot] = totals[slot]! + p[key + 'Offset']! + ((a + (b - a) * fraction) * p[key + 'Depth']!) / 100
  }
  return totals
}

function alignment(p: Patch, i: number, event: number, shifts: number[]) {
  const layer = layers[i]!
  const get = (suffix: string) => p[layer.key + suffix]!
  const locked = get('Lock') >= 0.5
  const depth = locked ? 0 : p.variation! / 100
  const wrap = (key: string, index: number, min: number, max: number) => {
    const size = max - min + 1
    const offset = locked ? 0 : Math.round((shifts[index]! * (max - min)) / 200)
    return min + ((((get(key) - min + offset) % size) + size) % size)
  }
  const hash = Math.round(p.seed!) * 8192 + i * 2048 + event * 4
  return {
    locked,
    delay: Math.min(1000, Math.max(0, wrap('Delay', 2, 0, 1000) + depth * draw(hash) * 45)),
    span: p.decay! * layer.span,
    start: Math.min(0.99, Math.max(0, wrap('Start', 1, 0, 95) / 100 + depth * draw(hash + 1) * 0.22)),
    pitch: p.tune! + wrap('Tune', 0, -24, 24) + depth * draw(hash + 2) * 2,
    pan: ((i === 0 ? 0 : (i === 1 ? -1 : 1) * (0.68 + 0.32 * depth * draw(hash + 3))) * p.width!) / 100,
    gain: wrap('Level', 3, 0, 100) / 100,
    insert: wrap('Insert', 4, 0, 100) / 100,
    send: wrap('Send', 5, 0, 100) / 100,
    fit: Math.round(get('Fit')),
    source: Math.round(get('Source')),
    read: Math.round(get('Read')),
  }
}

// Numeric pad handles survive a gap in the occupied slot list.
function lookup(pool: readonly Source[], slot: number) {
  if (!slot) return undefined
  const source = pool.find(s => s.id === 'pad-' + slot)
  return source && source.rate > 0 && source.left.length && source.right.length ? source : undefined
}

function sample(data: Float32Array, at: number) {
  const n = Math.floor(at)
  return data[n]! + (data[Math.min(n + 1, data.length - 1)]! - data[n]!) * (at - n)
}

function ordered(notes: readonly Hit[], limit: number) {
  // The last simultaneous key wins. Only one composite strike sounds at a time.
  const sorted = notes.slice(0, limit).sort((a, b) => a.at - b.at)
  return sorted.filter((note, i) => note.at !== sorted[i + 1]?.at)
}

function render(p: Patch, frame: AudioFrame) {
  const { rate, root, left, right, sources } = frame
  left.fill(0)
  right.fill(0)
  const notes = ordered(frame.notes, noteLimit(frame))
  const frames = Math.min(left.length, right.length)
  const step = (15 * rate) / frame.tempo
  const cycle = Math.max(1, Math.round(step * p.fitSpan!))
  const hop = Math.max(1, Math.round(rate * 0.012))
  const echo = Math.max(1, Math.round(step * p.echoSteps!))
  // One delay line. Feedback is recycled in place after each echo.
  const sendL = new Float32Array(frames),
    sendR = new Float32Array(frames)
  const bank = layers.map(({ key }) => lookup(sources, Math.round(p[key + 'Source']!)))
  const cutoff = Math.min(rate * 0.4, 1900)
  const coefficient = 1 - Math.exp((-tau * cutoff) / rate)
  const blend = Math.abs(p.filter!) / 100
  const release = Math.max(1, Math.round(rate * 0.003))
  for (const [index, hit] of notes.entries()) {
    const ordinal = p.mode ? hit.note : index
    const shifts = offsets(p, hit.at)
    const strike = layers.map((_, i) => alignment(p, i, ordinal, shifts))
    const active = strike.filter((s, i) => s.gain > 0 && (!s.source || bank[i])).length
    if (!active) continue
    const level =
      ((p.level! / 100) * (1 + ((hit.velocity / 127 - 1) * p.velocity!) / 100)) / Math.sqrt(active)
    const trigger = Math.round(hit.at * step)
    const stop = Math.min(frames, Math.round((notes[index + 1]?.at ?? frame.length) * step))
    for (const [i, s] of strike.entries()) {
      const src = bank[i]
      const contact = recording([8, 1, 9][i]!)
      if (!s.gain || (s.source && !src)) continue
      const offset = trigger + Math.round((s.delay * rate) / 1000)
      const span = Math.max(1, Math.round((s.span * rate) / 1000))
      const reverse = s.read >= 2
      const sign = s.read % 2 ? -1 : 1
      const leftGain = sign * level * s.gain * Math.sqrt(1 - s.pan)
      const rightGain = sign * level * s.gain * Math.sqrt(1 + s.pan)
      const key = (p.mode ? 60 : hit.note) + s.pitch
      const hz = Math.min(rate * 0.095, root * 2 ** ((key - 69) / 12))
      const nativeRate = src ? ((src.rate / rate) * 2 ** ((key - 60) / 12) * root) / 440 : 1
      const size = src ? Math.min(src.left.length, src.right.length) : span
      const fit = src ? s.fit : 0
      const from = fit ? 0 : Math.floor(s.start * (size - 1))
      const room = size - from
      const advance = fit ? room / cycle : nativeRate
      const loop = Boolean(src && p.repeat)
      const duration = loop ? Math.max(1, Math.round(hit.length * step)) : fit ? cycle : span
      const count = Math.min(stop - offset, duration, loop || fit ? duration : Math.ceil(room / advance))
      const rise = layers[i]!.rise * span
      const address = (position: number) => {
        const index = Math.min(size - 1, loop ? ((position % size) + size) % size : Math.max(0, position))
        return reverse ? size - 1 - index : index
      }
      let lpL = 0,
        lpR = 0
      for (let j = 0; j < count; j++) {
        const cursor = Math.min(size - 1, from + ((j * advance) % room))
        const position = reverse ? size - 1 - cursor : cursor
        let l: number, r: number
        if (src && fit === 2) {
          // Grain centers track the fitted cycle while each grain reads
          // at the played pitch. Complementary windows keep the gain steady.
          const age = j % hop
          const anchor = (j - age) * advance
          const a = address(anchor + age * nativeRate)
          const b = address(anchor + hop * advance + (age - hop) * nativeRate)
          const weight = 0.5 - 0.5 * Math.cos((Math.PI * age) / hop)
          l = sample(src.left, a) * (1 - weight) + sample(src.left, b) * weight
          r = sample(src.right, a) * (1 - weight) + sample(src.right, b) * weight
        } else if (src) {
          l = sample(src.left, position)
          r = sample(src.right, position)
        } else {
          // Three materials share one note. Their strike, displacement and
          // ringing components occupy different parts of the spectrum.
          const t = position / rate
          const a = t * tau * hz
          const grain = readTake(contact, t * contact.rate * (root / 440) * 2 ** ((key - 60) / 12))
          let value: number
          if (i === 0) value = 0.58 * Math.sin(a * 2.93) + 0.3 * Math.sin(a * 4.31) + 0.19 * grain
          else if (i === 1)
            value = 0.74 * Math.sin(a + 0.86 * (1 - Math.exp(-65 * t))) + 0.18 * Math.sin(a * 1.995)
          else value = 0.42 * Math.sin(a) + 0.32 * Math.sin(a * 1.008) + 0.2 * Math.sin(a * 2.46)
          value = value * 0.45 + grain
          l = value
          r = i === 2 ? value * 0.84 + 0.16 * Math.sin(a * 0.993) : value
        }
        // The first recorded sample is retained. Only synthesized strikes
        // get an extra attack ramp, so a delayed recording keeps its edge.
        const attack = src ? 1 : Math.min(1, j / rise)
        const u = j / duration
        const env = attack * (1 - u) * (1 - u) * Math.min(1, (count - 1 - j) / release)
        lpL += coefficient * (l - lpL)
        lpR += coefficient * (r - lpR)
        const outL = l + blend * (p.filter! < 0 ? lpL - l : -lpL)
        const outR = r + blend * (p.filter! < 0 ? lpR - r : -lpR)
        const at = offset + j
        const dryL = env * leftGain * (s.insert ? outL + s.insert * (Math.tanh(3 * outL) - outL) : outL)
        const dryR = env * rightGain * (s.insert ? outR + s.insert * (Math.tanh(3 * outR) - outR) : outR)
        left[at] = left[at]! + dryL
        right[at] = right[at]! + dryR
        if (s.send) {
          sendL[at] = sendL[at]! + s.send * dryL
          sendR[at] = sendR[at]! + s.send * dryR
        }
      }
    }
  }
  // Protect both channels by the same ratio and preserve low-level cancellation.
  for (let i = 0; i < frames; i++) {
    if (i >= echo) {
      // This shared return outlives a voice cut, within the render frame.
      const l = sendR[i - echo]!,
        r = sendL[i - echo]!
      left[i] = left[i]! + l
      right[i] = right[i]! + r
      sendL[i] = sendL[i]! + 0.38 * l
      sendR[i] = sendR[i]! + 0.38 * r
    }
    const peak = Math.max(1, Math.abs(left[i]!), Math.abs(right[i]!))
    left[i] = left[i]! / peak
    right[i] = right[i]! / peak
  }
}

function face(state: Face) {
  const { html, svg, patch: p, change, tick } = state
  const notes = ordered(state.notes, noteLimit(state))
  const current = notes.findLastIndex(note => note.at <= tick)
  const event = Math.max(0, current)
  const selected = notes[event]
  const shifts = offsets(p, selected?.at ?? 0)
  const plans = layers.map((_, i) => {
    const s = alignment(p, i, p.mode ? (selected?.note ?? 60) : event, shifts)
    if (s.source && (s.fit || (p.repeat && selected)))
      s.span = ((p.repeat && selected ? selected.length : p.fitSpan!) * 15000) / state.tempo
    return s
  })
  const end = Math.ceil(Math.max(...plans.map(s => s.delay + s.span)) / 50) * 50
  const elapsed = selected ? ((tick - selected.at) * 15000) / state.tempo : -1
  const ridges = layers.map(({ tint, rise }, index) => {
    const s = plans[index]!
    const x = (400 * s.delay) / end
    const w = (400 * s.span) / end
    const h = s.gain * 41
    const y = 52 + index * 52
    const points = Array.from({ length: 65 }, (_, j) => {
      const t = j / 64
      const shape = Math.min(1, t / rise) * (1 - t) ** 2
      const peaks = 0.83 + draw((s.read >= 2 ? 65 - j : j + 1) + index * 67) * 0.17
      return (x + w * t).toFixed(2) + ',' + (y - h * shape * peaks).toFixed(2)
    }).join(' ')
    const ink = ['#995111', '#9d3949', '#1c6856'][index]
    return svg`<g>
      <rect x="0" y=${y - 49} width="400" height="49" fill=${tint} opacity=".12"></rect>
      <path d=${'M0 ' + y + 'H400'} stroke="#4c5943" stroke-width=".7" vector-effect="non-scaling-stroke"></path>
      <polygon points=${x + ',' + y + ' ' + points + ' ' + (x + w) + ',' + y} fill=${ink} fill-opacity=".52" stroke=${ink} stroke-width="1.7" vector-effect="non-scaling-stroke"></polygon>
      <polyline points=${points} fill="none" stroke=${ink} stroke-width="1.2" vector-effect="non-scaling-stroke"></polyline>
      <path d=${'M' + x + ' ' + (y - 45) + 'V' + y} stroke=${ink} stroke-width="2" vector-effect="non-scaling-stroke"></path>
      <path d=${'M' + (x - 3.5) + ' ' + (y - 47) + 'h7l-3.5 6Z'} fill=${ink}></path>
      <path d=${'M' + (x + w) + ' ' + (y - 7) + 'v7'} stroke=${ink} stroke-width="1.6"></path>
    </g>`
  })
  const roll = (key: string) => {
    const values: Patch = {}
    const seed = beats.reduce((total, n) => total * 211 + p[key + n]! + 101, key === 'arcA' ? 5 : 23)
    for (const n of beats) values[key + n] = Math.round(100 * draw(seed + n))
    if (!p[key + 'Depth']) values[key + 'Depth'] = 25
    change(values)
  }
  return html`<style>
  .talus-face{container-type:inline-size;position:relative;color:#fff1d2;
    font:600 12px/1.3 system-ui,sans-serif;padding:clamp(8px,1.25cqi,14px);border:1px solid #081e17;border-radius:7px;
    background:repeating-linear-gradient(89deg,#fff9d507 0 1px,transparent 1px 4px),
    linear-gradient(125deg,#527258,#2b493f 14%,#1c342d 43%,#355446 68%,#203a30 91%,#51634e);
    box-shadow:inset 0 2px 2px #d2edbb77,inset 0 -3px 2px #0c2019,0 4px 8px #010e0e98}
  .talus-face *{box-sizing:border-box;min-width:0}
  .talus-face button{position:relative;cursor:pointer;min-height:42px;border:1px solid #0b1f1b;
    border-radius:5px;font:inherit;color:#f6efd3;padding:6px;
    background:linear-gradient(#496250,#294637 58%,#213729);box-shadow:inset 0 1px #e8f7d667,inset 0 -3px #101f19,0 2px 2px #0e1f1c88}
  .talus-face button:hover{border-color:#e9ce86}
  .talus-face button:focus-visible{outline:2px dashed #fff5c3;outline-offset:2px}
  .talus-face .talus-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .talus-face .talus-banner{margin-bottom:10px;background:#142a23;border-radius:6px;padding:4px 9px;
    box-shadow:inset 0 1px 3px #001808,0 1px #c1d6a44f}
  .talus-face .talus-banner b{font:italic 700 clamp(17px,2.6cqi,25px)/1 Georgia,serif;color:#f9df9e;
    letter-spacing:.01em;text-shadow:0 1px #081512}
  .talus-face .talus-banner button,.talus-face .talus-arc button:first-child{
    color:#342514;border-color:#291f0f;background:linear-gradient(115deg,#b78647,#f1d290 24%,#f9dfa1 38%,#c69b59 70%,#f9dda5);
    box-shadow:inset 0 2px #fff4c799,inset 0 -3px #805627,0 2px 4px #0a1510;text-shadow:0 1px #fff1b075}
  .talus-face .talus-banner button{flex:none;padding-inline:12px;min-width:86px}
  .talus-face .talus-contour{position:relative;flex:1;height:70px;overflow:hidden;
    background:linear-gradient(90deg,#142a23,transparent 29% 70%,#142a23),linear-gradient(#355f4026,#08251e42),var(--cascade) center 56%/cover;
    border-radius:4px}
  .talus-face .talus-contour svg {display:block;width:100%;height:100%}
  .talus-face .talus-display{display:grid;grid-template-columns:minmax(165px,24%) minmax(0,1fr);gap:8px;align-items:start}
  .talus-face .talus-graph{grid-column:2;grid-row:1}
  .talus-face .talus-plot{display:block;width:100%;height:219px;border:3px solid;
    border-color:#17201a #63705c #82967b #334b3b;border-radius:5px;
    background:repeating-linear-gradient(90deg,#79523121 0 1px,transparent 1px 2.5%),
      repeating-linear-gradient(0deg,#805d3820 0 1px,transparent 1px 8.125%),
      linear-gradient(100deg,#c9c5a1,#f6e8c2 18%,#f1e7c9 46%,#e3ddba 93%,#cac59f);
    box-shadow:inset 0 3px 7px #54462799,0 0 0 1px #101f1a}
  .talus-face .talus-scale{margin:6px 1px 0;font:650 11px ui-monospace,monospace;color:#e6e6c8}
  .talus-face .talus-pins{grid-row:1;display:grid;grid-template-rows:repeat(3,69px);gap:6px}
  .talus-face .talus-pins button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;
    gap:3px 7px;padding:5px 7px 8px;align-content:center;align-items:center;text-align:left;
    border-left:5px solid var(--mineral);background:linear-gradient(#263e36,#152920 63%,#1c3327);color:#f4ecce}
  .talus-face .talus-pins strong{font:800 15px/1.1 system-ui,sans-serif;color:var(--mineral)}
  .talus-face .talus-pins small{grid-column:1/-1;display:block;font:600 11px/1.2 ui-monospace,monospace}
  .talus-face .talus-pins span{display:flex;gap:4px;align-items:center;justify-content:center;justify-self:end;text-transform:uppercase;
    font:750 11px/1.1 ui-monospace,monospace;color:#b2cbb8}
  .talus-face .talus-pins svg{height:15px;width:14px}
  .talus-face .talus-pins button[aria-pressed=true]{color:#1f2417;border-left-color:#233526;
    background:linear-gradient(175deg,#fff4d8,var(--mineral) 50%,color-mix(in srgb,var(--mineral),#806345 25%));
    box-shadow:inset 0 2px #ffffff99,inset 0 -4px #50372c80,0 0 9px #e1ca763d}
  .talus-face .talus-pins button[aria-pressed=true] strong{color:#17231d}
  .talus-face .talus-pins button[aria-pressed=true] span{color:#fff6e1;background:#1f3026;padding:4px;border-radius:4px}
  .talus-face .talus-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
  .talus-face .talus-arc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;
    padding:7px;background:linear-gradient(105deg,#152c23,#183126);border-radius:9px;
    box-shadow:inset 0 2px 6px #0a1914,0 1px #c8deb552}
  .talus-face .talus-arc button:first-child{grid-column:1/-1;min-height:35px}
  .talus-face .talus-arc button:not(:first-child){display:flex;align-items:center;justify-content:center;gap:6px;
    flex-wrap:wrap;font:700 12px ui-monospace,monospace;padding:6px 3px 8px}
  .talus-face .talus-arc button[aria-current=true]{color:#fff3b2;border-color:#f8d789;
    background:linear-gradient(#354939,#182a20);box-shadow:inset 0 0 5px #effd9369}
  .talus-face .talus-arc i{display:block;position:relative;width:27px;height:27px;border-radius:50%;flex:none;
    background:radial-gradient(circle at 40% 35%,#eee7bf 10%,#c3bc98 58%,#746d50 65%,#422e1a);
    box-shadow:0 2px 2px #030c0acc,0 0 0 2px #0b1c13,inset 1px 1px 1px #fff7d9}
  .talus-face .talus-arc i::before{content:'';position:absolute;inset:2px;
    transform:rotate(var(--bearing));background:linear-gradient(#33291c 0 33%,transparent 33%) center/3px 100% no-repeat}
  .talus-face .talus-arc button[aria-current=true] i{background:radial-gradient(circle at 40% 35%,#fff9c9,#f5bc63 60%,#67421a);
    box-shadow:0 0 6px #ffc676,0 0 0 2px #2d1a0e}
  @container (width<650px){
    .talus-face .talus-pair{grid-template-columns:1fr}
    .talus-face .talus-display{grid-template-columns:1fr}
    .talus-face .talus-graph{grid-column:auto;grid-row:auto}
    .talus-face .talus-pins{grid-row:auto;grid-template-rows:auto;grid-template-columns:repeat(3,1fr);gap:4px}
    .talus-face .talus-pins button{grid-template-columns:1fr;grid-template-rows:auto auto 1fr;text-align:center;justify-items:center;
      border-left:1px solid #121e16;border-top:4px solid var(--mineral);padding:4px 2px 7px}
    .talus-face .talus-pins span{justify-self:center;min-height:23px}
    .talus-face .talus-plot{height:158px}
    .talus-face .talus-contour{height:56px}}
  @container (width<365px){
    .talus-face .talus-banner{padding-inline:5px;gap:4px}
    .talus-face .talus-banner b{max-width:60px}
    .talus-face .talus-banner button{padding-inline:4px;min-width:72px}
    .talus-face .talus-arc i{height:23px;width:23px}
    .talus-face .talus-arc button:not(:first-child){flex-direction:column}
    .talus-face .talus-pins span{font-size:10px;gap:2px}}
 </style>
 <section class="talus-face" aria-label="Talus layer timing">
  <div class="talus-row talus-banner"><b>Strike profile</b>
  <div class="talus-contour">
   <svg aria-hidden="true" viewBox="0 0 480 70" preserveAspectRatio="none" fill="none" stroke="#ffebbb" stroke-width=".8">
   ${Array.from(
     { length: 12 },
     (
       _,
       i,
     ) => svg`<path d=${'M0 ' + (3 + 6 * i) + ' C48 ' + (-15 + 4 * i) + ' 88 ' + (52 + 2 * i) + ' 122 ' + (31 + 4 * i) + ' S181 ' + (24 + 5 * i) + ' 202 ' + (92 + i)}
       stroke-opacity=${0.65 - 0.03 * i} vector-effect="non-scaling-stroke"></path>
      <path d=${'M480 ' + 4 * i + ' Q421 ' + (30 + i * 4) + ' 384 ' + (15 + i * 4) + ' T330 ' + (30 + i * 3) + ' L' + (282 + i * 4) + ' 70'} stroke-opacity=".44" vector-effect="non-scaling-stroke"></path>`,
   )}
   </svg>
  </div>
  <button type="button" @click=${() => change({ seed: (p.seed! % 997) + 1 })}>Vary · ${p.seed}</button></div>
  <div class="talus-display">
  <div class="talus-graph">
  <svg class="talus-plot" viewBox="-3 0 406 160" preserveAspectRatio="none" role="img" aria-label="Delay and decay in milliseconds for edge, body and trail">
    ${[100, 200, 300].map(x => svg`<path d=${'M' + x + ' 0V160'} stroke="#534d35" stroke-opacity=".6" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"></path>`)}
    ${ridges}
    ${elapsed >= 0 && elapsed <= end ? svg`<path d=${'M' + (elapsed * 400) / end + ' 0V160'} stroke="#302428" stroke-width="2" vector-effect="non-scaling-stroke"></path>` : null}
  </svg>
  <div class="talus-row talus-scale"><span>0 ms</span><span>${Math.round(end / 2)} ms</span><span>${end} ms</span></div>
  </div>
  <div class="talus-pins">${layers.map(({ key, title, tint }, i) => {
    const s = plans[i]!
    const label = s.source ? 'Pad ' + s.source + ' · ' + fits[s.fit] : 'Tone'
    return html`<button type="button" style=${'--mineral:' + tint} aria-pressed=${String(s.locked)} aria-label=${'Pin ' + title + ' against variation'} @click=${() => change({ [key + 'Lock']: s.locked ? 0 : 1 })}>
      <strong>${title}</strong><span><svg aria-hidden="true" viewBox="0 0 16 18" stroke="currentColor" stroke-width="2" fill="none">
       <path d=${s.locked ? 'M4 8V5A4 4 0 0 1 12 5V8' : 'M4 8V5A4 4 0 0 1 12 5'}></path>
       <rect x="2" y="8" width="12" height="9" rx="2"></rect>
       <path d="M8 11V14"></path></svg>${s.locked ? 'Pinned' : 'Free'}</span>
      <small>${label} · ${Math.round(s.delay)} ms</small>
    </button>`
  })}</div></div>
  <div class="talus-pair">${lanes.map(key => {
    const title = 'Wrap ' + key.slice(-1)
    const slot = Math.floor((selected?.at ?? 0) / p[key + 'Step']!) % 4
    return html`<div class="talus-arc">
      <button type="button" @click=${() => roll(key)}>Roll ${title} · ${destinations[p[key + 'Target']!]} · ${p[key + 'Depth']}%</button>
      ${beats.map((n, i) => {
        const v = p[key + n]!
        return html`<button type="button" aria-label=${title + ' step ' + n + ', ' + v + ' percent'} aria-current=${String(i === slot)} @click=${() => change({ [key + n]: v >= 100 ? -100 : Math.min(100, v + 25), [key + 'Depth']: p[key + 'Depth']! || 25 })}><i aria-hidden="true" style=${'--bearing:' + v * 1.28 + 'deg'}></i><span>${v > 0 ? '+' : ''}${v}</span></button>`
      })}
    </div>`
  })}</div>
 </section>`
}

export const device: Device = {
  id: 'talus',
  title: 'Talus',
  kind: 'instrument',
  surface: '#16221f',
  accent: '#ffd683',
  help: 'Each note strikes three layers. Pin a layer to keep its alignment and pitch steady when you vary the rest.',
  dials: [
    ...layerDials,
    { key: 'fitSpan', label: 'Fit length', min: 1, max: 16, step: 1, value: 4, unit: 'steps' },
    { key: 'echoSteps', label: 'Echo time', min: 1, max: 8, step: 1, value: 3, unit: 'steps' },
    ...arcDials,
    { key: 'variation', label: 'Variation', min: 0, max: 100, step: 1, value: 32, unit: '%' },
    { key: 'seed', label: 'Seed', min: 1, max: 997, step: 1, value: 15 },
    {
      key: 'mode',
      label: 'Key action',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Transpose', 'Vary by key'],
    },
    { key: 'decay', label: 'Decay', min: 60, max: 1500, step: 5, value: 510, unit: 'ms' },
    { key: 'tune', label: 'Transpose', min: -24, max: 24, step: 1, value: 0, unit: 'st' },
    { key: 'filter', label: 'Low / high pass', min: -100, max: 100, step: 1, value: -12, unit: '%' },
    { key: 'width', label: 'Spread', min: 0, max: 100, step: 1, value: 50, unit: '%' },
    {
      key: 'repeat',
      label: 'Pad sustain',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Single', 'Repeat to gate'],
    },
    { key: 'velocity', label: 'Velocity depth', min: 0, max: 100, step: 1, value: 85, unit: '%' },
    { key: 'level', label: 'Strike level', min: 0, max: 100, step: 1, value: 80, unit: '%' },
  ],
  presets: [
    { name: 'Scree', patch: { seed: 15, variation: 32, decay: 510 } },
    {
      name: 'Deep quarry',
      patch: {
        edgeSource: 1,
        edgeFit: 2,
        edgeTune: -7,
        edgeSend: 20,
        bodyInsert: 46,
        bodySend: 32,
        trailSend: 54,
        arcADepth: 61,
        arcBDepth: 54,
        fitSpan: 2,
        decay: 610,
        echoSteps: 2,
      },
    },
    {
      name: 'Pumice',
      patch: {
        bodyTune: 0,
        edgeTune: 19,
        trailTune: 12,
        trailLevel: 73,
        filter: 28,
        variation: 18,
        edgeLevel: 49,
        decay: 860,
        seed: 66,
      },
    },
    {
      name: 'Hollow shale',
      patch: {
        edgeRead: 2,
        bodyDelay: 23,
        trailDelay: 67,
        bodyTune: -19,
        trailTune: -7,
        decay: 340,
        variation: 54,
        width: 86,
        seed: 7,
      },
    },
    {
      name: 'Pad 1 and stone',
      patch: {
        edgeSource: 1,
        bodyTune: -5,
        trailLevel: 92,
        trailDelay: 40,
        repeat: 1,
        variation: 22,
        decay: 725,
      },
    },
  ],
  render,
  face,
}
