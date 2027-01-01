import { html } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { registerSliceScope } from '@waterfallmusic/sdk/slice-scope'
import { registerStepLane } from '@waterfallmusic/sdk/step-lane'
import { registerStepRules } from '@waterfallmusic/sdk/step-rules'
import {
  diceModes,
  editedCells,
  lanes,
  laneNames,
  setLink,
  resetLane,
} from '@waterfallmusic/sdk/devices/riffle-state'
import { control } from '@waterfallmusic/sdk/constellation/faces/controls'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import { readTrace } from '@waterfallmusic/sdk/constellation/rifflelive'
import type { Trace } from '@waterfallmusic/sdk/constellation/riffle-kernel'
import {
  dials,
  gridWaveform,
  laneIndex,
  maskKey,
  masks,
  copyPattern,
  pastePattern,
  rangeFor,
  laneScale,
  nearestRow,
  resizeLane,
  resetLive,
  rollEdit,
  rowCount,
  rowsFor,
  selectPattern,
  stereoScope,
  writeRows,
} from '@waterfallmusic/sdk/constellation/riffle-map'

const fields = new Map(dials.map(d => [d.key, d]))
const arrows = [
  { label: 'Forward', path: 'M2 1v14l12-7Z', color: 'var(--ink)' },
  { label: 'Reverse', path: 'M14 1v14L2 8Z', color: 'var(--hot,#ffc074)' },
  { label: 'Mute', path: 'M2 4l2-2 4 4 4-4 2 2-4 4 4 4-2 2-4-4-4 4-2-2 4-4Z', color: '#ff8999' },
]
const laneTools: Record<string, string[]> = {
  stutter: ['tail', 'rollFade', 'ampVar', 'pitchVar'],
  gate: ['gateMin', 'gateMax', 'gateFade'],
  pitch: ['pitchMin', 'pitchMax', 'pitchFade'],
  shift: ['shiftMin', 'shiftMax', 'shiftFade'],
  pan: ['panMin', 'panMax', 'panFade'],
  amp: ['curve', 'ampFade'],
}
const pad = (n: number) => String(n).padStart(2, '0')
const indices = (n: number) => Array.from({ length: n }, (_, j) => j)
const laneTitles = [
  'Left',
  'Right',
  'L direction',
  'R direction',
  'Stutter',
  'Gate',
  'Pitch',
  'Shift',
  'Pan',
  'Amp',
]

// Reorder the existing scope peaks on the UI thread. The playing pattern
// can differ from the editor during recall, Freeze or a length change.
function sequencePeaks({ input, rows, hold }: Trace, lane: number) {
  const bins = input.length / 2
  const steps = rows[0]?.length
  if (!steps) return
  const peaks = new Float32Array(bins)
  for (let side = 0; side < 2; side++) {
    if (lane < 4 && side !== lane % 2) continue
    for (let b = 0; b < bins; b++) {
      const pos = ((b + 0.5) * steps) / bins
      const column = hold >= 0 ? hold : Math.floor(pos)
      const slice = rows[side]![column]
      const direction = rows[side + 2]![column]
      if (slice === undefined || direction === 2) continue
      const fraction = pos - Math.floor(pos)
      const x = slice + (direction === 1 ? 1 - fraction : fraction)
      const index = Math.min(bins - 1, Math.floor((x * bins) / steps))
      peaks[b] = Math.max(peaks[b]!, input[side * bins + index]!)
    }
  }
  return peaks
}

export const face: Draw = ({ patch: p, readPatch = () => p, change, context, running }) => {
  if (typeof customElements !== 'undefined') {
    registerSliceScope()
    registerStepLane()
    registerStepRules()
  }
  const t = running ? readTrace(context) : undefined
  const steps = p.steps!,
    slot = p.slot!,
    chosen = p.lane!,
    i = laneIndex(p, chosen),
    id = lanes[i]!
  const n = rowCount(p, i),
    auto = 'auto' + i,
    mode = 'mode' + i
  // Link can change between a tap on the stereo switch and the next edit.
  const target = (current: typeof p) => laneIndex(current, chosen)
  const values = (j: number, current = p) => {
    const live = t && t.pattern === current.slot && current['auto' + j] ? t.rows[j] : undefined
    const authored = rowsFor(current, j)
    if (!live || live.length !== current.steps || !live.every(v => v < rowCount(current, j))) return authored
    // A second tap can arrive before the processor reports the first one.
    if (current !== p && (current.seed !== p.seed || rowsFor(p, j).some((v, k) => v !== authored[k])))
      return authored
    return live
  }
  const side = chosen % 2
  // Modulation can play a different memory from the one being edited.
  const playingSteps = t?.rows[0]?.length ?? steps
  const step = t && t.step >= 0 ? (playingSteps === steps ? t.step : Math.floor(t.phase * steps)) : -1
  const frozen = t ? t.hold >= 0 : !!p.freeze
  const locked = t ? t.lock : !!p.lock
  const source = t ? (frozen ? t.hold : t.step) : -1
  const silent = t?.count && !t.input.some(v => v > 1e-5)
  const status = !running
    ? 'Stopped'
    : !t
      ? 'Listening'
      : t.clipped
        ? 'Full'
        : !t.count
          ? 'Filling ' + Math.floor(t.phase * 100) + '%'
          : frozen
            ? 'Frozen · ' + pad(source + 1)
            : locked
              ? 'Buffer held'
              : silent
                ? 'No signal'
                : 'Live · ' + pad(t.count)
  const [lo, hi] = rangeFor(p, id)
  const scale = laneScale(p, i)
  const format = (row: number) => {
    if (i < 2) return 'Slice ' + (row + 1)
    if (i < 4) return arrows[row]!.label
    const value = Number(scale[row]!.toFixed(2))
    if (i === 8) {
      const pan = lo + hi - value
      return pan === 0 ? 'Center' : Math.abs(pan) + (pan < 0 ? ' L' : ' R')
    }
    return value + (i === 4 ? '×' : i === 6 ? ' st' : i === 7 ? ' Hz' : '%')
  }
  const button = (key: string, title: string, hint: string) =>
    html`<button type="button" aria-pressed=${!!p[key]} title=${hint} @click=${() => {
      const current = readPatch()
      const field = key === auto ? 'auto' + target(current) : key
      change({ [field]: +!current[field] })
    }}>${title}</button>`
  const view = (flag: number, title: string, hint: string) =>
    html`<button type="button" aria-pressed=${!!(p.scope! & flag)} title=${hint} @click=${() => change({ scope: readPatch().scope! ^ flag })}>${title}</button>`
  const menu = (key: string, label: string, choices: string[], min = 0) =>
    choiceMenu(html, { label, choices, min, setting: key }, p[key]!, v => {
      const current = readPatch()
      const field = key === mode ? 'mode' + target(current) : key
      change(key === 'rows' + i ? resizeLane(current, i, key, v) : { [field]: v })
    })
  const count = (key: string, label: string) => {
    const d = fields.get(key)!
    return menu(
      key,
      label,
      indices(d.max - d.min + 1).map(j => {
        const value = j + d.min
        if (key !== 'beats') return value + ' ' + label.toLowerCase()
        if (value % 4 === 0) return value === 4 ? '1 bar' : value / 4 + ' bars'
        return value === 1 ? '1 beat' : value + ' beats'
      }),
      d.min,
    )
  }
  const enable = i < 4 ? {} : { [id + 'On']: 1 }
  const rules = (next: number[], clear = false) => {
    const current = readPatch()
    const lane = target(current)
    const before = masks(current, lane)
    // A shorter grid may show an extra allowed row. Never store that
    // fallback in another column just because its neighbour was edited.
    const edit: Record<string, number> = {}
    next.forEach((value, j) => {
      if (clear || before[j] !== value) edit[maskKey(lane, j)] = value
    })
    change(edit)
  }
  const beginEdit = () => {
    const current = readPatch()
    const lane = target(current)
    const before = values(lane, current)
    return {
      values: before,
      commit: (row: number[]) => {
        const latest = readPatch()
        if (latest.slot !== current.slot || latest.link !== current.link || latest.steps !== current.steps)
          return
        change({ ...enable, ...writeRows(latest, lane, editedCells(before, row)) })
      },
    }
  }
  const reset = () => {
    const current = readPatch()
    if (current.rules) return rules(Array(current.steps!).fill(0), true)
    if (id === 'shift' || id === 'pitch' || id === 'pan') {
      const zero = id === 'pan' ? current.panMin! + current.panMax! : 0
      const row = nearestRow(laneScale(current, i), zero)
      return change(writeRows({ ...current, steps: 32 }, i, Array(32).fill(row)))
    }
    change(resetLane(current, lanes[target(current)]!))
  }
  const toggleDir = (j: number, muted = false) => {
    const current = readPatch()
    const lane = laneIndex(current, 2 + side)
    const row = values(lane, current).slice()
    if (j >= row.length) return
    row[j] = muted ? (row[j] === 2 ? 0 : 2) : (row[j]! + 1) % 3
    change(writeRows(current, lane, row))
  }
  const roll = (m?: number) => {
    const current = readPatch()
    const lane = target(current)
    change({ ...enable, ...rollEdit(current, lane, m, values(lane, current)) })
  }
  const link = () => {
    const current = readPatch()
    change(setLink(current, !current.link))
  }
  const directions = values(laneIndex(p, 2 + side))
  const marker = (v: number, column: number) => arrows[i < 2 ? directions[column]! : v]!
  return html`${finish}
 <div class="rf" data-passes=${t?.count ?? 0}>
  <div class="rf-head">
    <div class="rf-name">
      <span class="rf-falls" aria-hidden="true"></span>
      <div>Riffle<small>Waterfall Co.</small></div>
    </div>
    <div class="rf-status" data-state=${!t || silent ? 'idle' : t.count && !frozen && !locked ? 'live' : 'busy'}>${status}</div>
    <div class="rf-row">${count('steps', 'Steps')}${count('beats', 'Beats')}</div>
    <div class="rf-row">
     ${button('lock', 'Hold', 'Keep playing this entire buffer while new sound passes through the strip')}
     <button type="button" aria-pressed=${!!p.freeze} title="Repeat the current step until released"
      @click=${() => change({ freeze: readPatch().freeze ? 0 : Math.max(1, step + 1) })}>Freeze</button>
     ${button('freezeFx', 'FX', 'Freeze the effect lanes with the step')}
    </div>
    <div class="rf-row rf-view">${view(stereoScope, 'Scope', 'Show stereo capture and wet output before Mix')}${view(gridWaveform, 'Waveform', 'Show sequenced peaks before effects on the step grid')}</div>
  </div>
  ${
    p.scope! & stereoScope
      ? html`<music-slice-scope .input=${t?.input} .output=${t?.output} .steps=${playingSteps}
   .phase=${t?.phase ?? -1} .left=${t?.rows[0]?.[source] ?? -1} .right=${t?.rows[1]?.[source] ?? -1}></music-slice-scope>`
      : null
  }
  <div class="rf-work">
   <div class="rf-lanes">
    <button type="button" class="rf-link" aria-pressed=${!!p.link} title="Mirror left order and direction to the right"
     @click=${link}>${p.link ? '⇆ Linked' : '⇄ Split'}</button>
    ${[0, 1, 4, 5, 6, 7, 8, 9].map(j => {
      const key = lanes[j]!,
        on = key + 'On'
      return html`<div class="rf-tab" ?data-lit=${(chosen < 4 ? side : chosen) === j}>
        ${
          j < 2
            ? null
            : html`<button type="button" class="rf-led" aria-pressed=${!!p[on]} aria-label=${laneNames[key] + ' enabled'}
         title=${'Enable ' + laneNames[key]} @click=${() => change({ [on]: +!readPatch()[on] })}></button>`
        }
        <button class="rf-pick" type="button" aria-pressed=${chosen === j} @click=${() => change({ lane: j })}>${laneTitles[j]}</button>
       </div>`
    })}
   </div>
   <div class="rf-editor">
    <div class="rf-line">
     <span class="rf-label">${laneNames[lanes[chosen]!]}</span>
     ${i < 4 ? html`<button type="button" aria-pressed=${i >= 2} @click=${() => change({ lane: readPatch().lane! >= 2 ? side : side + 2 })}>Direction</button>` : count('rows' + i, 'Rows')}
     ${button('rules', 'Rules', 'Set which cells may be chosen by dice')}
     <button type="button" title="Restore this lane or clear its dice rules" @click=${reset}>${p.rules ? 'Allow all' : 'Reset lane'}</button>
    </div>
    ${
      p.rules
        ? html`<music-step-rules .label=${laneNames[id] + ' rules'} .rows=${n} .masks=${masks(p, i)} .readMasks=${() => masks(readPatch(), chosen)} .commit=${rules}></music-step-rules>`
        : html`<music-step-lane .beginEdit=${beginEdit} .matrix=${true} .label=${laneNames[lanes[chosen]!]} .values=${values(i)} .min=${0} .max=${n - 1} .step=${1}
       .owner=${[slot, chosen, p.link, p[auto], ...rowsFor(p, i)].join('-')} .rolling=${!!p[auto]} .position=${step} .format=${format}
       .waveform=${p.scope! & gridWaveform && t ? sequencePeaks(t, chosen) : undefined}
       .marker=${i < 4 ? marker : undefined}
       .commit=${(row: number[]) => change({ ...enable, ...writeRows(p, i, row) })}></music-step-lane>`
    }
    ${
      i < 4
        ? html`<div class="rf-dir" style=${'--columns:' + steps}>${directions.map(
            (v, j) => html`
      <button type="button" data-dir=${v} ?data-head=${step === j} aria-label=${'Step ' + (j + 1) + ' ' + arrows[v]!.label}
       title=${'Step ' + (j + 1) + ' · ' + arrows[v]!.label + ' · Click to cycle, right-click to mute'}
       @click=${() => toggleDir(j)} @contextmenu=${(e: Event) => {
         e.preventDefault()
         toggleDir(j, true)
       }}>
       <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d=${arrows[v]!.path}/></svg>
      </button>`,
          )}</div>`
        : // A finger can hold a slider while the lane changes. New sliders end that drag.
          keyed(
            slot + '-' + i,
            html`<div class="rf-options">${laneTools[id]!.map(k => control(fields.get(k)!, p[k]!, v => change(/(Min|Max)$/.test(k) ? resizeLane(readPatch(), i, k, v) : { [k]: v })))}</div>`,
          )
    }
    <div class="rf-dice">
     <button type="button" class="rf-roll" @click=${() => roll()}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" fill="none" stroke="currentColor"/><path d="M4 4h.01M8 8h.01M12 12h.01" stroke="currentColor" stroke-linecap="round" stroke-width="2.6"/></svg>Roll</button>
     ${menu(mode, 'Dice mode', diceModes)}${button(auto, 'Auto', 'Roll this lane at every buffer boundary')}
     <span class="rf-nudge">${[5, 6, 7, 8].map(
       (
         m,
         k,
       ) => html`<button type="button" title=${'Shift ' + diceModes[m]} aria-label=${'Shift ' + diceModes[m]}
      @click=${() => roll(m)}>${'←↑↓→'[k]}</button>`,
     )}</span>
    </div>
   </div>
   <div class="rf-memory">
    <div class="rf-label">Patterns</div>
    <div class="rf-keys">${indices(10).map(
      j => html`<button type="button" aria-pressed=${j + 1 === slot} ?data-playing=${t?.pattern === j + 1} aria-label=${'Pattern ' + (j + 1)}
       @click=${() => change({ ...selectPattern(readPatch(), j + 1), recall: 0 })}>${pad(j + 1)}</button>`,
    )}</div>
    <div class="rf-clipboard">
     <button type="button" title="Copy from this pattern" @click=${() => change(copyPattern(readPatch()))}>Copy</button>
     <button type="button" ?disabled=${!p.copyFrom || p.copyFrom === slot} title=${p.copyFrom ? 'Paste pattern ' + p.copyFrom : 'Copy a pattern first'} @click=${() => change(pastePattern(readPatch()))}>Paste</button>
    </div>
    <button type="button" title="Reset this pattern to a straight pass" @click=${() => change(resetLive())}>Init pattern</button>
    <div class="rf-shortcuts" title="Steps">${[8, 16, 32].map(v => html`<button type="button" aria-label=${v + ' steps'} aria-pressed=${steps === v} @click=${() => change({ steps: v })}>${v}</button>`)}</div>
   </div>
  </div>
 </div>`
}

const finish = html`<style>
article[data-instrument=rifflelive]{background:#0b171f;color:#dde9ef}
.riffle-deck{
 --signal:#69f3d0;--hot:#ffc074;--base:#102530;--light:var(--signal);--accent:var(--signal);
 --rim:color-mix(in srgb,var(--signal) 20%,#263541);--hull:var(--base);
 padding:12px;container-type:inline-size;
 background:radial-gradient(ellipse at 15% -70%,color-mix(in srgb,var(--signal) 37%,transparent),transparent 70%),
 linear-gradient(140deg,var(--base),#0a151e 80%);border:1px solid var(--rim);box-shadow:inset 0 1px #ffffff2b
}
.riffle-deck .scope{padding:0;margin:0;background:none;box-shadow:none;overflow:visible}
.rf-programs,.rf-head,.rf-line,.rf-row,.rf-dice,.rf-nudge,.rf-clipboard,.rf-options{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rf-programs{margin-bottom:8px}
.rf-programs:has(.in-titlebar){display:none}
.rf{font:600 12px/1.2 system-ui,sans-serif;display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
.rf-head{gap:8px 12px;justify-content:space-between}
.rf-name{display:flex;align-items:center;gap:7px;letter-spacing:-.045em;font:italic 900 29px/1 system-ui;color:#f2fffe}
.rf-falls{display:block;width:112px;height:52px;background:var(--cascade-3) center/cover;border-radius:4px;border:1px solid #7bd8cc75}
.rf-name small{display:block;font:750 10px/1.4 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--signal)}
.rf-status,.rf-label{letter-spacing:.09em;text-transform:uppercase;font:700 11px/1.25 ui-monospace,monospace}
.rf-label{color:var(--signal);margin-right:auto}
.rf-status{display:flex;gap:8px;align-items:center;color:#dbebf4}
.rf-status::before,.rf-led::before{content:'';display:inline-block;background:#68828d;width:7px;height:7px;border-radius:50%}
.rf-status[data-state=live]::before,.rf .rf-led[aria-pressed=true]::before{background:var(--signal);box-shadow:0 0 7px var(--signal)}
.rf-status[data-state=busy]::before{background:var(--hot);box-shadow:0 0 6px var(--hot)}
.rf :is(button,select,music-dropdown){min-height:30px;border:1px solid #415666;border-radius:5px;font:inherit;padding:5px 9px;
 background:linear-gradient(#ffffff0c,#0001),var(--base);color:#d5e5ef;box-shadow:inset 0 1px #fff1,0 1px 2px #0003}
.rf :is(button,select,music-dropdown):hover:enabled,.rf music-dropdown:hover{border-color:var(--signal);color:white;filter:brightness(1.2)}
.rf button[aria-pressed=true],.rf .rf-roll{background:var(--signal);border-color:transparent;color:#091d25;font-weight:750}
.rf button:disabled{opacity:.45;cursor:default}
.rf button:focus-visible{outline:2px solid var(--hot);outline-offset:1px}
.rf-work{display:grid;grid-template-columns:110px minmax(0,1fr) 128px;gap:10px;align-items:stretch}
.rf-lanes,.rf-memory,.rf-editor{display:grid;gap:5px;min-width:0;grid-template-columns:minmax(0,1fr);align-content:start}
.rf-lanes{grid-template-rows:repeat(9,minmax(30px,1fr))}
.rf-tab{display:flex;align-items:stretch;background:#07121c85;border-radius:4px;border:1px solid #ffffff19;overflow:hidden}
.rf-tab[data-lit]{background:color-mix(in srgb,var(--signal) 17%,#0c151d);border-color:var(--signal)}
.rf .rf-tab button,.rf .rf-tab button[aria-pressed]{border:none;box-shadow:none;color:#c2d0db;background:none;padding:2px 6px;border-radius:0}
.rf .rf-tab button:hover{background:#ffffff17}
.rf .rf-tab[data-lit] .rf-pick{color:var(--signal)}
.rf .rf-pick{flex:1 1 auto;text-align:left}
.rf .rf-tab .rf-pick:only-child{padding-left:13px}
.rf .rf-tab .rf-led{width:27px}
.rf .rf-tab .rf-led[aria-pressed=false]+button{opacity:.65}
.rf-editor{gap:6px;--lane-height:clamp(184px,31cqi,224px)}
.rf-editor:has(.rf-dir){--lane-height:224px}
.rf-dir{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:2px}
.rf-dir button{display:flex;align-items:center;justify-content:center;padding:0;color:var(--signal);min-height:32px;border-radius:3px}
.rf-dir [data-dir="1"]{color:var(--hot);background:color-mix(in srgb,var(--hot) 12%,var(--base))}
.rf-dir [data-dir="2"]{color:#ff8999;background:#3c202b}
.rf-dir [data-head]{border-color:white}
.rf-options .channel{flex:1 1 105px}
.rf .rf-roll{display:flex;align-items:center;gap:6px;padding-inline:14px;background:var(--hot)}
.rf-nudge{gap:3px;margin-left:auto}
.rf-nudge button{font:700 16px/1 system-ui;width:34px;padding:2px}
.rf-memory{gap:8px;text-align:center;background:#07111a80;padding:9px;border:1px solid #ffffff21;border-radius:6px}
.rf-memory .rf-label{margin:1px auto 4px}
.rf-keys{display:grid;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}
.rf-keys button{font:600 14px/1 ui-monospace,monospace;border-radius:20px;min-height:36px}
.rf-keys button[aria-pressed=true]{box-shadow:0 0 12px color-mix(in srgb,var(--signal) 28%,transparent)}
.rf-keys button[data-playing]{border-color:var(--hot);box-shadow:0 0 0 1px var(--hot)}
.rf-shortcuts{display:flex;gap:3px}
.rf-shortcuts button,.rf-clipboard button{flex:1;padding:4px}
.riffle-deck .rf-mix .cluster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:10px 0 0;gap:5px}
.riffle-deck :is(.rf-mix,.rf-options) .channel{padding:6px 10px 2px;background:#08151f80;border:1px solid #ffffff1c;border-radius:5px}
.riffle-deck :is(.rf-mix,.rf-options) .channel label{gap:0}
@container (width < 720px){
 .rf-work{grid-template-columns:95px minmax(0,1fr);gap:7px}
 .rf-memory{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center}
 .rf-keys{grid-template-columns:repeat(10,minmax(0,1fr));width:100%;order:-1}
 .rf-keys button{padding:0}
 .rf-memory .rf-label{margin:0 auto 0 0}
 .rf-clipboard button{padding:6px 10px}
}
@container (width < 520px){
 .rf-work{grid-template-columns:minmax(0,1fr);gap:4px}
 .rf-lanes{display:flex;overflow-x:auto;scrollbar-width:thin;scroll-snap-type:x proximity}
 .rf-lanes>*{flex:none;min-height:36px;scroll-snap-align:start}
 .rf-lanes .rf-tab .rf-pick{padding-inline:9px}
 .rf-keys{grid-template-columns:repeat(5,minmax(0,1fr))}
 .rf-head,.rf,.rf-editor{gap:4px}
 .rf-editor{--lane-height:144px}
 .rf-editor:has(.rf-dir){--lane-height:clamp(88px,100dvh - 754px,144px)}
 .rf-editor:has(.rf-dir) :is(music-step-lane,music-step-rules,.rf-dir){order:-1}
 .rf music-slice-scope{--trace-height:24px}
 .rf-name{font-size:23px}
 .rf-falls{width:75px;height:40px}
 .rf-name small{font-size:9px}
 .rf .rf-row{gap:4px}
 .rf .rf-row :is(button,music-dropdown,select){padding:4px 6px}
 .rf button{padding-inline:5px}
 .rf-dir button{padding:0}
 .rf-nudge{margin:0}
 .rf .rf-tab .rf-led{min-width:25px}
 .rf-shortcuts button{min-width:30px}
 .riffle-deck .rf-mix .channel{padding:6px}
 .rf-status{letter-spacing:.02em}
 .rf-head{display:grid;grid-template-columns:minmax(0,1fr) auto;row-gap:3px}
 .rf-name{grid-row:1/3}
 .rf-status,.rf-view{grid-column:2;justify-self:end}
 .rf-status{grid-row:1}
 .rf-view{grid-row:2}
 .rf-head .rf-row{justify-content:space-between;min-width:0}
 .rf-head .rf-row:nth-child(4){justify-self:end}
}
@container (width < 320px){
 .rf-falls{width:54px}
 .rf-name small{letter-spacing:.06em}
 .rf .rf-row :is(button,music-dropdown,select){padding-inline:3px}
 .rf .rf-row{gap:2px}
 .rf .rf-row music-dropdown{min-width:0;flex:1}
}
@media (pointer: coarse){
 .rf :is(button,music-dropdown,select),.rf-dir button,.rf-keys button{min-height:44px}
 .rf .rf-tab .rf-led{min-width:32px}
 .rf .rf-tab .rf-pick{padding-inline:2px}
 .rf-shortcuts button,.rf-nudge button{min-width:44px}
 .rf-dir{display:flex;flex-wrap:wrap;column-gap:clamp(.5px,(100cqi - 256px)/7,2px)}
 .rf-dir button{flex:1 1 32px;min-width:32px}
}
@media (max-height:839px){
 @container (width < 520px){
  .rf{grid-template-columns:minmax(0,1fr) auto}
  .rf-head,.rf-work{display:contents}
  .rf .rf-head>*{grid-area:auto}
  .rf music-slice-scope,.rf-lanes,.rf-editor,.rf-head .rf-view{grid-column:1/-1}
  .rf music-slice-scope{--trace-height:20px}
  .rf-editor:has(.rf-dir){--lane-height:clamp(88px,100dvh - 680px,144px)}
  .rf-head .rf-row{order:2}
  .rf-memory{order:3}
  /* Keep the last direction clear of the window's touch resize handle. */
  @media (max-height:767px){
   .rf-lanes{order:1}
   .rf-editor:has(.rf-dir){--lane-height:clamp(88px,100dvh - 632px,144px)}
  }
 }
}
</style>`
