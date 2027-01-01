import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const control = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const menu = (key: string, label: string, choices: string[], value: number): Dial => ({
  ...control(key, label, 0, choices.length - 1, value),
  choices,
})

function patchFor(input: Patch) {
  const p: Patch = {}
  for (const d of dials) {
    const raw = input[d.key]
    p[d.key] =
      raw !== undefined && Number.isFinite(raw) ? Math.min(d.max, Math.max(d.min, Math.round(raw))) : d.value
  }
  return p
}

// Keep all untouched pitches and times. A crossing note gives up only its
// occupied intervals, retaining its original velocity and expression.
function combine(score: Score, generated: Hit[]) {
  const source = new Map<number, Hit[]>()
  let count = 0
  for (const input of score.notes.slice(0, 512)) {
    const from = input.at
    const end = Math.min(score.until ?? score.length, from + input.length)
    if (
      !(
        from >= 0 &&
        from < score.length &&
        from < end &&
        input.velocity >= 1 &&
        input.velocity <= 127 &&
        Number.isInteger(input.velocity) &&
        Number.isInteger(input.note) &&
        input.note >= 0 &&
        input.note <= 127
      )
    )
      continue
    const pitches = source.get(input.note) ?? []
    pitches.push({ ...input, length: end - from })
    source.set(input.note, pitches)
    count++
  }
  // Commit a cut and its replacement together. If the split would exceed
  // the host budget, the original note and its expression remain intact.
  const notes: Hit[] = []
  for (const hit of generated) {
    // A generated attack must not steal a key from an earlier bar or
    // displace a sustained remainder outside this bar's attack window.
    if (score.held?.some(h => h.note === hit.note && h.at + h.length > hit.at)) continue
    const held = source.get(hit.note)
    if (!held?.length) {
      if (count < 512) {
        notes.push(hit)
        count++
      }
      continue
    }
    const remainder: Hit[] = []
    const release = hit.at + hit.length
    if (release >= score.length && held.some(h => h.at + h.length > release)) continue
    for (const old of held) {
      const end = old.at + old.length
      if (old.at >= release || end <= hit.at) {
        remainder.push(old)
      } else {
        if (old.at < hit.at) remainder.push({ ...old, length: hit.at - old.at })
        if (end > release) remainder.push({ ...old, at: release, length: end - release })
      }
    }
    const next = count + 1 + remainder.length - held.length
    if (next > 512) continue
    source.set(hit.note, remainder)
    notes.push(hit)
    count = next
  }
  for (const row of source.values()) notes.push(...row)
  return { notes: notes.sort((a, b) => a.at - b.at || a.note - b.note) }
}

// Each draw is addressed by its position. A changed earlier result cannot
// advance the random stream for later cells.
function draw(seed: number, i: number, lane: number) {
  let n = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(lane + 1, 0xc2b2ae35)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const pitchNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const pitchName = (n: number) => pitchNames[n % 12]! + (Math.floor(n / 12) - 1)
const scales = ['All keys', 'Major', 'Minor', 'Dorian', 'Pentatonic', 'From notes']
function pitches(p: Patch, score: Score) {
  const low = Math.min(p.low!, p.high!),
    high = Math.max(p.low!, p.high!)
  const classes = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    [0, 2, 4, 5, 7, 9, 11],
    [0, 2, 3, 5, 7, 8, 10],
    [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 4, 7, 9],
  ][p.scale!]
  const allowed = new Set(
    classes ? classes.map(n => (n + p.tonic!) % 12) : score.notes.slice(0, 512).map(n => n.note % 12),
  )
  const keys = Array.from({ length: high - low + 1 }, (_, i) => i + low).filter(
    n => low === high || allowed.has(n % 12),
  )
  return { low, high, keys }
}

const times = [0.125, 0.25, 0.5, 1, 2, 4, 8, 16]
const grids = ['1/128', '1/64', '1/32', '1/16', '1/8', '1/4', '1/2', '1/1']
const dials: Dial[] = [
  { ...control('low', 'Low key', 0, 127, 48, 'MIDI'), advanced: true },
  { ...control('high', 'High key', 0, 127, 72, 'MIDI'), advanced: true },
  menu('scale', 'Pitch pool', scales, 3),
  menu('tonic', 'Tonic', pitchNames, 2),
  menu('short', 'Shortest', grids, 2),
  menu('long', 'Longest', grids, 4),
  control('soft', 'Softest', 1, 127, 45),
  control('loud', 'Loudest', 1, 127, 109),
  control('voices', 'Voices', 1, 8, 3),
  control('density', 'Density', 0, 100, 42, '%'),
  menu('grid', 'Onset grid', grids, 3),
  control('seed', 'Draw', 1, 9999, 113),
  control('first', 'Start step', 1, 24, 1),
  control('span', 'Span', 1, 24, 24, '× 1/16'),
]

function springs(p: Patch, score: Score) {
  const { keys, low, high } = pitches(p, score)
  const from = p.first! - 1,
    stop = Math.min(score.length, from + p.span!)
  const short = Math.min(p.short!, p.long!),
    long = Math.max(p.short!, p.long!)
  const soft = Math.min(p.soft!, p.loud!),
    loud = Math.max(p.soft!, p.loud!)
  const rows = Array.from({ length: p.voices! }, () => 0)
  const free = new Float64Array(128)
  const pulses: Hit[] = []
  const lanes: number[] = []
  const unit = times[p.grid!]!
  // Only a free voice can request an attack. Rotate the pitch pool past
  // sounding keys so no two generated notes require the same release.
  if (keys.length)
    for (let i = 0; i < 192 && pulses.length < 512; i++) {
      const at = from + unit * i
      if (at >= stop) break
      for (let lane = 0; lane < rows.length && pulses.length < 512; lane++) {
        const address = 4 * lane
        if (rows[lane]! > at || 100 * draw(p.seed!, i, address) >= p.density!) continue
        const index = Math.floor(draw(p.seed!, i, address + 1) * keys.length)
        let k = 0
        while (k < keys.length && free[keys[(k + index) % keys.length]!]! > at) k++
        if (k === keys.length) break
        const note = keys[(k + index) % keys.length]!
        const length = Math.min(
          stop - at,
          times[short + Math.floor(draw(p.seed!, i, address + 2) * (long - short + 1))]!,
        )
        const velocity = soft + Math.floor(draw(p.seed!, i, address + 3) * (loud - soft + 1))
        rows[lane] = at + length
        free[note] = at + length
        pulses.push({ at, note, velocity, length })
        lanes.push(lane)
      }
    }
  return { pulses, lanes, keys, low, high }
}

export const device: Device = {
  id: 'springbox',
  title: 'Spring Box',
  kind: 'generator',
  surface: '#102d29',
  accent: '#b7f766',
  help: 'Each free voice draws a key, duration and strength. Narrow the key range or pin a single pitch. From notes uses pitch classes already on this channel.',
  dials,
  presets: [
    {
      name: 'Loose springs',
      patch: { voices: 4, short: 0, long: 3, grid: 2, density: 25, scale: 4, seed: 586 },
    },
    {
      name: 'Still room',
      patch: {
        low: 41,
        high: 69,
        voices: 3,
        short: 5,
        long: 7,
        grid: 4,
        scale: 2,
        density: 57,
        soft: 32,
        loud: 81,
        seed: 2769,
      },
    },
    {
      name: 'Pinhole',
      patch: {
        low: 72,
        high: 87,
        voices: 1,
        short: 0,
        long: 1,
        grid: 1,
        scale: 0,
        density: 71,
        soft: 55,
        loud: 125,
        seed: 812,
      },
    },
  ],
  process: (patch, score) => combine(score, springs(patchFor(patch), score).pulses),
  face(state) {
    const { html, svg, change } = state
    const tick = state.now?.() ?? state.tick
    const p = patchFor(state.patch)
    const { pulses: proposed, lanes: assigned, keys, low, high } = springs(p, state)
    const accepted = new Set(state.notes.length ? combine(state, proposed).notes : proposed)
    const pulses = proposed.filter(hit => accepted.has(hit))
    const lanes = assigned.filter((_, i) => accepted.has(proposed[i]!))
    const springsOn = Array.from({ length: p.voices! }, () => 0)
    pulses.forEach((n, i) => {
      if (tick >= n.at && tick < n.at + n.length) springsOn[lanes[i]!] = n.velocity
    })
    const left = 12
    const dx = 376 / state.length
    const y = (midi: number) => (high === low ? 65 : 108 - (86 * (midi - low)) / (high - low))
    const pin = state.notes[0]?.note ?? keys[Math.floor(keys.length / 2)] ?? low
    const move = (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement
      const box = el.getBoundingClientRect()
      if (box.width <= 0) return
      const midi = Math.max(0, Math.min(127, Math.round((127 * (e.clientX - box.left)) / box.width)))
      if (e.type === 'pointerdown') {
        if (e.button !== 0 || !e.isPrimary) return
        el.dataset.side = Math.abs(midi - low) <= Math.abs(midi - high) ? 'low' : 'high'
        if (low === high && midi > high) el.dataset.side = 'high'
        el.setPointerCapture(e.pointerId)
      } else if (!el.hasPointerCapture(e.pointerId)) return
      if (el.dataset.side === 'low') change({ low: Math.min(midi, high), high })
      else change({ low, high: Math.max(low, midi) })
    }
    const adjust = (e: KeyboardEvent, upper: boolean) => {
      const amount = e.shiftKey ? 12 : 1
      const current = upper ? high : low
      const values: Patch = {
        ArrowRight: current + amount,
        ArrowUp: current + amount,
        ArrowLeft: current - amount,
        ArrowDown: current - amount,
        Home: 0,
        End: 127,
      }
      if (!Object.hasOwn(values, e.key)) return
      e.preventDefault()
      e.stopPropagation()
      const step = Math.min(127, Math.max(0, values[e.key]!))
      change(upper ? { low, high: Math.max(low, step) } : { low: Math.min(high, step), high })
    }
    const wires = ['#96de7c', '#ffbb75', '#7ddfd8', '#ffe284', '#e5a4c9', '#bad2ff', '#a5d4a9', '#ff9c85']
    const label =
      p.scale! > 0 && p.scale! < 5 ? pitchNames[p.tonic!] + ' ' + scales[p.scale!] : scales[p.scale!]
    const black = new Set([1, 3, 6, 8, 10])
    const inRange = new Set(keys)
    return html`
      <style>
        .springbox-case {
          container-type:inline-size; padding:clamp(9px,1.7cqi,17px); color:#25371e;
          text-shadow:0 1px #fffac3a6; font:700 12px/1.25 system-ui,sans-serif; font-variant-numeric:tabular-nums;
          border:1px solid #4c3e1c; border-radius:15px 15px 9px 9px;
          background:repeating-linear-gradient(176deg,#68370a09 0 2px,transparent 3px 7px),
            linear-gradient(123deg,#eacf90,#b4884f 21%,#ddbe79 29%,#e1c888 60%,#ae7a3e);
          box-shadow:inset 0 2px #fff4c6,inset 0 -4px 3px #604322,0 4px 8px #061708a3;
        }
        .springbox-case .sb-board {
          display:grid; grid-template-columns:minmax(202px,33%) minmax(0,1fr); gap:10px;
          border-radius:8px; padding:7px; background:linear-gradient(126deg,#344831,#213729); box-shadow:0 1px #fff6c7,inset 0 2px 3px #192012;
        }
        .springbox-case .sb-pond {
          background:linear-gradient(120deg,#15281465,#183d2475),var(--cascade,none) center/cover no-repeat,#30573b;
          display:flex; align-items:center; justify-content:space-evenly; gap:2px;
          border-radius:4px; min-width:0; padding:8px 5px; position:relative; box-shadow:inset 0 1px 6px #071007;
        }
        .springbox-case .sb-pond:before,.springbox-case .sb-pond:after {
          content:""; position:absolute; top:12px; left:4px; right:4px; height:8px; border-radius:3px;
          background:linear-gradient(#484334,#aca183,#fff0cd,#907c51,#493725); box-shadow:0 2px 3px #161f18;
        }
        .springbox-case .sb-pond:after { top:auto; bottom:12px }
        .springbox-case .sb-coil {
          min-width:0; display:grid; align-items:center; justify-items:center; position:relative;
          z-index:1; color:#fff7d2; text-shadow:none; flex:1 1 auto;
        }
        .springbox-case .sb-coil svg { display:block; width:100%; max-width:54px; height:141px; overflow:visible }
        .springbox-case .sb-coil output {
          width:100%; max-width:58px; background:#1b221e; color:var(--spring-ink); border:1px solid #8a7857;
          min-height:19px; padding:2px 0; text-align:center; box-shadow:inset 0 1px 1px black;
          font:bold 11px ui-monospace,monospace;
        }
        .springbox-case .sb-coil[data-fired] output {
          color:#0b2214; background:var(--spring-ink); border-color:#fff7c7; box-shadow:0 0 5px var(--spring-ink);
        }
        .springbox-case .sb-bed { display:grid; grid-template-rows:auto minmax(120px,1fr) auto; min-width:0; gap:5px; color:#d9edc7; text-shadow:none }
        .springbox-case .sb-ledger { display:flex; align-items:center; justify-content:space-between; gap:3px; flex-wrap:wrap }
        .springbox-case .sb-ledger output { font:bold 12px ui-monospace,monospace; padding:0 3px; color:#fff4c3 }
        .springbox-case .sb-screen {
          display:block; width:100%; min-height:125px; height:100%; border-radius:3px;
          background:repeating-linear-gradient(0deg,#fffece05 0 1px,transparent 1px 3px),
            radial-gradient(ellipse at 32% -10%,#295640,#112d21 58%,#102319);
          box-shadow:inset 0 2px 5px #091709,0 1px #68815b;
        }
        .springbox-case .sb-roll { margin-top:10px; padding:7px 11px 9px; border-radius:5px; background:#efe8bc; box-shadow:0 2px 2px #56301386,inset 0 1px #fffddd }
        .springbox-case .sb-range {
          display:flex; justify-content:space-between; align-items:center; gap:5px; color:#263920; margin-bottom:6px;
          font-size:12px; flex-wrap:wrap;
        }
        .springbox-case .sb-range output { font:800 13px ui-monospace,monospace; color:#26482c }
        .springbox-case .sb-span {
          height:57px; position:relative; cursor:ew-resize; touch-action:none; box-sizing:border-box; user-select:none;
          background:#d5d4a2; box-shadow:0 0 0 2px #625936,inset 0 2px 3px #2b270d88;
        }
        .springbox-case .sb-span svg { display:block; width:100%; height:100%; pointer-events:none }
        .springbox-case .sb-zone {
          position:absolute; inset-block:1px; pointer-events:none; min-width:2px;
          background:linear-gradient(to top,#7cbb3f8f,#d1ff622e 66%);
          border-top:3px solid #abd351; border-bottom:5px solid #496620;
        }
        .springbox-case .sb-pin {
          position:absolute; top:-3px; bottom:10px; width:13px; margin-left:-6.5px; pointer-events:none;
          border-radius:4px 4px 7px 7px; border:1px solid #183524; box-shadow:1px 3px 3px #0d231370,inset 0 1px #edffc1;
          background:linear-gradient(90deg,#34623e,#92ca76 50%,#507545);
        }
        .springbox-case .sb-pin:last-child {
          top:10px; bottom:-3px; border-radius:7px 7px 4px 4px;
          background:linear-gradient(90deg,#ac471a,#ffb264 50%,#c16323); border-color:#7d320d;
        }
        .springbox-case .sb-pin:before {
          content:""; position:absolute; inset:6px 2px auto; height:10px; border-radius:1px;
          background:repeating-linear-gradient(#172518b3 0 1px,#fffcbe80 1px 2px,transparent 2px 4px);
        }
        .springbox-case .sb-pin:last-child:before { top:auto; bottom:6px }
        .springbox-case .sb-pin:focus-visible { outline:3px solid #183976; outline-offset:1px; z-index:1 }
        .springbox-case .sb-buttons { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; margin-top:10px }
        .springbox-case button {
          display:flex; justify-content:center; align-items:center; gap:6px; color:#fff5cb; min-width:0; min-height:44px;
          background:linear-gradient(#557b4d,#3b5b36 22%,#283d25 79%,#172514 82%,#21301b);
          box-shadow:inset 0 1px #f9ffd073,0 2px 3px #4425009e;
          cursor:pointer; border-radius:7px; border:1px solid #353a1c; text-shadow:0 1px #1d2a16;
          font:bold 13px/1.15 system-ui; padding:5px 2px 7px;
        }
        .springbox-case button svg { width:19px; height:19px; flex-shrink:0 }
        .springbox-case .sb-draw {
          color:#352007; text-shadow:0 1px #fff9be; border-color:#81551d;
          background:linear-gradient(#ffed9a,#f9c25b 23%,#e9a036 79%,#9d571d 82%,#c07d2a);
        }
        .springbox-case button:hover { filter:brightness(1.16) }
        .springbox-case button:active { transform:translateY(1px) }
        .springbox-case button:focus-visible { outline:3px solid #123959; outline-offset:2px }
        .springbox-case .sb-missing { color:#572b02; font-weight:750; margin:7px auto; text-align:center }
        @container (width < 560px) {
          .springbox-case .sb-board { grid-template-columns:minmax(0,1fr); gap:6px }
          .springbox-case .sb-coil svg { height:89px; max-width:38px }
          .springbox-case .sb-pond { padding-block:6px }
          .springbox-case .sb-pond:before { top:6px }
          .springbox-case .sb-pond:after { bottom:10px }
          .springbox-case .sb-bed { grid-template-rows:auto 112px auto }
          .springbox-case .sb-screen { min-height:112px }
          .springbox-case button { font-size:12px }
          .springbox-case .sb-ledger,.springbox-case .sb-range { font-size:11px }
        }
        @container (width < 340px) {
          .springbox-case button svg { display:none }
          .springbox-case .sb-coil output { font-size:10px }
          .springbox-case .sb-ledger output,.springbox-case .sb-range output { font-size:11px }
        }
      </style>
      <section class="springbox-case" aria-label="Spring Box pitch and timing">
        <div class="sb-board">
          <div class="sb-pond" role="group" aria-label="Voice activity">
            ${springsOn.map((velocity, i) => {
              const color = wires[i]!
              const compression = velocity / 127
              const tip = 95 - 45 * compression
              const pitch = pulses.find(
                (n, j) => lanes[j] === i && tick >= n.at && tick < n.at + n.length,
              )?.note
              const gap = (tip - 15) / 8
              return html`<div class="sb-coil" ?data-fired=${velocity > 0} style=${'--spring-ink:' + color}>
                <svg viewBox="0 0 34 119" preserveAspectRatio="none" role="img"
                  aria-label=${'Voice ' + (i + 1) + (velocity ? ', velocity ' + velocity : ', free')}>
                  <rect x="4" width="26" height="117" fill="#102b1b73" rx="6" stroke="#fff4bb70"/>
                  <rect x="7" y="1" width="20" height="9" stroke="#2f2916" fill="#bb925f" rx="2"/>
                  <rect x="8" y="2" width="18" height="2.5" fill="#fff1b3"/>
                  <path d="M17 8V116" stroke="#292312" stroke-width="7"/>
                  <path d="M17 8V116" stroke="#a67a3f" stroke-width="4"/>
                  <path d="M16 9V116" stroke="#f7d197" stroke-width="1.5"/>
                  ${Array.from({ length: 8 }, (_, j) => {
                    const center = 13 + j * gap
                    const path = 'M6 ' + center + 'Q19 ' + (center - 3) + ' 28 ' + (center + gap * 0.5)
                    return svg`<path d=${'M28 ' + (center + gap * 0.5) + 'L6 ' + (center + gap)} stroke="#755431" stroke-width="3"/>
                      <path d=${path} stroke="#35220f" stroke-width="5" fill="none" stroke-linecap="round"/>
                      <path d=${path} stroke=${velocity ? color : '#d7b179'} stroke-width="3.2" fill="none" stroke-linecap="round"/>
                      <path d=${path} stroke="#ffffc8" stroke-width=".85" fill="none"/>`
                  })}
                  <g transform=${'translate(0 ' + (tip - 1) + ')'}>
                    <rect x="5" y="-2" width="24" height="6" fill="#4a371b" stroke="#fbe5a7"/>
                    <rect x="8" y="4" width="18" height="10" rx="4" stroke="#11231b" fill=${color}/>
                    <path d="M11 6H22" stroke="#fff5c3" stroke-width="1.8"/>
                  </g>
                </svg>
                <output>${pitch === undefined ? 'V' + (i + 1) : pitchName(pitch)}</output>
              </div>`
            })}
          </div>
          <div class="sb-bed">
            <div class="sb-ledger"><span>${p.voices} voices</span><output>${pulses.length} hits</output></div>
            <svg class="sb-screen" role="img" aria-label=${keys.length + ' eligible pitches, ' + pulses.length + ' hits'} viewBox="0 0 400 130" preserveAspectRatio="none">
              ${Array.from({ length: state.length + 1 }, (_, i) => svg`<path d=${'M' + (left + i * dx) + ' 5v120'} stroke="#a8d995" opacity=${i % 4 ? 0.14 : 0.48}/>`)}
              ${keys.map(n => svg`<path d=${'M12 ' + y(n) + 'h376'} stroke="#a4dc80" stroke-dasharray="2 4" opacity=".15"/>`)}
              ${pulses.map((n, i) => {
                const x = left + n.at * dx
                const line = y(n.note)
                const active = n.at <= tick && n.at + n.length > tick
                const tone = wires[lanes[i]!]!
                const path = 'M' + x + ' ' + line + 'h' + n.length * dx
                return svg`<path d=${path} stroke="#161b0f" stroke-linecap="round" stroke-width=${3 + n.velocity / 31} />
                  <path d=${path} stroke=${active ? '#ffffff' : tone} stroke-linecap="round" stroke-width=${1 + n.velocity / 31}/>
                  <circle cx=${x} cy=${line} r=${active ? 4.3 : 2.5} fill=${tone} stroke="#fff9ce"/>`
              })}
              ${tick >= 0 ? svg`<path d=${'M' + (left + tick * dx) + ' 0v130'} stroke="#f9ffe4" opacity=".82"/>` : null}
            </svg>
            <div class="sb-ledger"><span>${label}</span><output>${keys.length} keys</output></div>
          </div>
        </div>
        <div class="sb-roll">
          <div class="sb-range"><span>Low <output>${pitchName(low)}</output></span>
            <span>${low === high ? 'Pinned' : 'Pitch range'}</span><span>High <output>${pitchName(high)}</output></span></div>
          <div class="sb-span" role="group" aria-label="Pitch range" @pointerdown=${move} @pointermove=${move}>
            <svg viewBox="0 0 127 52" aria-hidden="true" preserveAspectRatio="none">
              ${Array.from(
                { length: 128 },
                (_, n) => svg`<path d=${'M' + n + ' 0v' + (black.has(n % 12) ? 23 : 13)}
                  stroke=${black.has(n % 12) ? '#233022' : '#978765'} stroke-width=${black.has(n % 12) ? 0.85 : 0.18} />
                ${n % 12 === 0 ? svg`<path d=${'M' + n + ' 22V52'} stroke="#806642" stroke-width=".26"/>` : null}
                ${inRange.has(n) ? svg`<rect x=${n - 0.37} y="29" width=".74" height="14" rx=".25" fill="#184827"/>` : null}`,
              )}
            </svg>
            <span class="sb-zone" style=${'left:' + (100 * low) / 127 + '%;width:' + (100 * (high - low)) / 127 + '%'}></span>
            ${[low, high].map((n, i) => html`<span class="sb-pin" role="slider" tabindex="0" aria-label=${i ? 'Upper key' : 'Lower key'} aria-valuetext=${pitchName(n)} aria-valuenow=${n} aria-valuemin=${i ? low : 0} aria-valuemax=${i ? 127 : high} @keydown=${(e: KeyboardEvent) => adjust(e, i === 1)} style=${'left:' + (100 * n) / 127 + '%'}></span>`)}
          </div>
        </div>
        ${keys.length ? null : html`<div class="sb-missing" role="status">No matching keys in range.</div>`}
        <div class="sb-buttons">
          <button type="button" @click=${() => change({ low: pin, high: pin })}>
            <svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none"><path d="M6 3H14L13 8 16 13H4L7 8Z M10 13v6"/></svg>
            Pin ${pitchName(pin)}
          </button>
          <button type="button" @click=${() => change({ low: Math.max(0, low - 6), high: Math.min(127, high + 6) })}>
            <svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2"><path d="M2 3v14M18 3v14M5 10h10"/></svg>
            Widen
          </button>
          <button type="button" class="sb-draw" @click=${() => change({ seed: (p.seed! % 9999) + 1 })}>
            <svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 5h3q5 0 7 10h6M2 15h3q5 0 7 -10h6"/></svg>
            Redraw
          </button>
        </div>
      </section>`
  },
}
