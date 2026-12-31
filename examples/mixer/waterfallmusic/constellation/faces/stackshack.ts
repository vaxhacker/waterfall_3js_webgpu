import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import {
  allRows,
  audible,
  cells,
  cutoffHz,
  filters,
  gainAt,
  layerDials,
  layerSignal,
  layers,
  rows,
  sampleTitles,
  strikeLevel,
  vary,
} from '@waterfallmusic/sdk/constellation/stackshack'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#ffad56', '#65e4ca', '#ff7d89', '#beb2ff']
const ivory = '#fff1d2'
const legend = 'font:700 12px/1.2 system-ui,sans-serif'
const steel = 'box-shadow:inset 0 2px #fff3,inset 0 -3px #140c0f50,0 2px 2px #12080a85'
const rail = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px'
const tray =
  'background:#1d1b24;border-radius:6px;border:1px solid #130f13;box-shadow:inset 0 2px 4px #0006,0 1px #ffdda04d'
function key(on: boolean, color = ivory) {
  return `${legend};min-height:38px;padding:5px 2px;overflow-wrap:anywhere;line-height:1.15;border-radius:5px;
    border:1px solid #221820;color:${on ? '#251922' : ivory};background:
    linear-gradient(#ffffff1c,transparent 60%,#0001),${on ? color : '#45424b'};${steel}`
}

// Four enamel marching drums. Each shell shares its lamp color with the
// matching column in the matrix. The sticks follow the programmed pulses.
function drum(i: number, intensity: number) {
  const height = [35, 26, 19, 12][i]!
  const y = 65 - height
  return svg`<svg viewBox="0 0 98 80" aria-hidden="true" style="display:block;width:100%;max-height:98px">
    <ellipse cx="49" cy="70" rx="42" ry="8" fill="#09070b" opacity=".5"/>
    <path fill=${colors[i]} stroke="#120e19" stroke-width="3" d=${'M10 ' + y + 'H88V64C83 80 15 80 10 64Z'}/>
    <path fill="#220e2e" opacity=".35" d=${'M10 ' + y + 'H23V71L10 66ZM67 ' + y + 'H88V65L67 73Z'}/>
    <path fill="#fff" opacity=".22" d=${'M29 ' + y + 'H40V74L29 73Z'}/>
    <path fill="#c6b7a6" stroke="#211b2a" stroke-width="2" d="M9 61Q49 79 89 61V65Q49 85 9 65Z"/>
    ${[16, 32, 49, 66, 82].map(
      (x, j) => svg`
      <path d=${'M' + x + ' ' + (y + 5) + 'V' + (71 - Math.abs(j - 2) ** 2 * 1.5)} stroke="#47303c" stroke-width="5"/>
      <path d=${'M' + (x - 0.5) + ' ' + (y + 5) + 'V' + (70 - Math.abs(j - 2) ** 2 * 1.5)} stroke="#fff2d6" stroke-width="2"/>
    `,
    )}
    <ellipse cx="49" cy=${y + 3} rx="41" ry="13" stroke="#181220" stroke-width="2" fill="#96867f"/>
    <ellipse cx="49" cy=${y} rx="41" ry="12" stroke="#332431" stroke-width="2" fill="#fff1c7"/>
    <ellipse cx="49" cy=${y} rx="35" ry="9" stroke="#a98d70" stroke-width="2" fill=${intensity > 0.4 ? '#fffef8' : '#dfcbaa'}/>
    <ellipse cx="49" cy=${y} rx="25" ry="5.5" fill=${colors[i]} opacity=${0.2 + intensity * 0.6}/>
    <g stroke-linecap="round" transform=${'translate(0 ' + (y - 2) + ') rotate(' + (20 * (1 - intensity)) + ' 86 -25)'}>
      <path d="M46 -2L87 -25" stroke="#31182b" stroke-width="7"/>
      <path d="M46 -3L87 -26" stroke="#ffc479" stroke-width="4"/>
      <circle cx="44" cy="-2" r="5" stroke="#251822" stroke-width="2" fill="#fff2c9"/>
    </g>
    <path d=${'M31 ' + (y - 14) + 'l-6 -7m14 4v-8m7 9l4 -6'} fill="none"
      stroke=${colors[i]} opacity=${intensity} stroke-width="3" stroke-linecap="round"/>
  </svg>`
}

function pads({ patch: p, tick, change }: Face) {
  const pulse = strikeLevel(p, tick) * Math.max(0, 1 - (tick % 1) * 2)
  return html`<div style=${rail} role="group" aria-label="Edit layer">
    ${layers.map(i => {
      const active = p.focus === i,
        on = audible(p, i),
        color = colors[i]!
      const state = p.solo === i + 1 ? 'Solo' : p['mute' + i] ? 'Mute' : p['balance' + i]! + '%'
      const name = sampleTitles[p['sample' + i]!]
      return html`<button type="button" aria-pressed=${active} title=${name}
        aria-label=${'Edit layer ' + (i + 1) + ', ' + name + ', ' + state}
        style="display:grid;padding:1px 0 5px;align-items:center;min-width:0;
          background:linear-gradient(135deg,#38323d,#1d1723);border:2px solid ${active ? color : '#26141c'};
          border-radius:7px;${steel};color:${color}" @click=${() => change({ focus: i, page: 0 })}>
        <span style="opacity:${on ? 1 : 0.46}">${drum(i, on ? pulse : 0)}</span>
        <span style="display:flex;align-items:center;justify-content:center;gap:3px;${legend}">
          <b style="background:${color};color:#241c25;border-radius:50%;width:16px;line-height:16px">${i + 1}</b>
          <span style="font:700 11px monospace">${state}</span>
        </span>
      </button>`
    })}
  </div>`
}

const traces = new WeakMap<Float32Array, string>()
function waveform(index: number) {
  const samples = layerSignal(index)
  const saved = traces.get(samples)
  if (saved) return saved
  let path = ''
  for (let i = 0; i < 180; i++) {
    const end = Math.floor(((i + 1) * samples.length) / 180)
    let peak = 0
    for (let j = Math.floor((i * samples.length) / 180); j < end; j++)
      peak = Math.max(peak, Math.abs(samples[j]!))
    const height = Math.max(0.5, Math.round(29 * Math.sqrt(peak)))
    path += 'M' + (i * 2 + 1) + ' ' + (36 - height) + 'v' + 2 * height
  }
  traces.set(samples, path)
  return path
}

function screen({ patch: p }: Face) {
  const i = p.focus!,
    color = colors[i]!,
    index = p['sample' + i]!
  const reverse = !!p['reverse' + i]
  const from = p['start' + i]! / 100
  const x = 360 * (reverse ? 1 - from : from)
  const duration = p.gate! + p.release!
  const line = Array.from(
    { length: 181 },
    (_, j) => j * 2 + ',' + (40 - 35 * gainAt(p, (j * duration) / 180)).toFixed(1),
  ).join(' ')
  const release = (360 * p.gate!) / duration
  return html`<div style="${tray};padding:7px;color:${color};font:600 12px monospace">
    <div style="display:flex;gap:6px;align-items:baseline">
      <span style="flex:none">#${i + 1}</span>
      <span style="overflow-wrap:anywhere">${sampleTitles[index]}</span>
    </div>
    <div style="margin-top:3px;color:${ivory}">${p['stretch' + i] ? 'Stretch' : 'Repitch'} · ${reverse ? 'Reverse' : 'Forward'}</div>
    <svg viewBox="0 0 360 72" width="100%" preserveAspectRatio="none" style="display:block;height:58px;margin:5px 0 2px"
      role="img" aria-label=${'Sample waveform, ' + (reverse ? 'reverse' : 'forward') + ', start ' + p['start' + i] + ' percent'}>
      <rect width="360" height="72" fill="#100f18"/>
      ${cells.map(j => svg`<path stroke="#fff" opacity=${j % 4 ? 0.08 : 0.19} d=${'M' + j * 22.5 + ' 0V72'}/>`)}
      <path d=${waveform(index)} stroke=${color} stroke-width="1.65"/>
      <rect x=${reverse ? x : 0} width=${360 * from} height="72" fill="#110c19" opacity=".78"/>
      <path stroke="#fff2ce" stroke-width="2" d=${'M' + x + ' 0V72'}/>
      <path transform=${'translate(' + x + ' 1) scale(' + (reverse ? -1 : 1) + ' 1)'} d="M0 0H17L0 13Z" fill="#fff2ce"/>
    </svg>
    <div style="display:flex;justify-content:space-between;color:${ivory};margin-top:7px;gap:4px;flex-wrap:wrap">
      <span>Stack envelope</span><span>${duration} ms</span>
    </div>
    <svg viewBox="0 0 360 44" width="100%" preserveAspectRatio="none" style="display:block;height:34px"
      role="img" aria-label=${'Stack gate ' + p.gate + ' ms, release ' + p.release + ' ms'}>
      <path d=${'M0 40L' + line + 'V40Z'} fill="#ffb45c27"/>
      <polyline points=${line} stroke="#ffcf85" stroke-width="2" fill="none"/>
      <path d=${'M' + release + ' 0V44'} stroke="#fff7df" stroke-dasharray="3 3"/>
    </svg>
  </div>`
}

function strip(state: Face) {
  const { patch: p, change } = state
  const i = p.focus!,
    color = colors[i]!,
    bank = layerDials[i]!
  const solo = p.solo === i + 1
  const toggle = (name: string, label: string, tip: string) => {
    const field = name + i,
      on = !!p[field] && !(name === 'mute' && solo)
    return html`<button type="button" title=${tip} aria-pressed=${on}
      aria-label=${label + ', layer ' + (i + 1)} style=${key(on, color)}
      @click=${() => change(name === 'mute' && solo ? { solo: 0, [field]: 1 } : { [field]: on ? 0 : 1 })}>${label}</button>`
  }
  return html`<section style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;--accent:${color}" aria-label=${'Layer ' + (i + 1)}>
    ${screen(state)}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">
      ${toggle('mute', 'Mute', 'Silence this layer on subsequent strikes')}
      <button type="button" style=${key(solo, color)} aria-pressed=${solo} title="Hear this layer alone"
        @click=${() => change({ solo: solo ? 0 : i + 1 })}>${solo ? 'End solo' : 'Solo'}</button>
      ${toggle('reverse', 'Reverse', 'Read from the end of the sample')}
      ${toggle('stretch', 'Stretch', 'Keep pitch independent of speed')}
      ${toggle('left', 'Flip L', 'Invert left polarity')}
      ${toggle('right', 'Flip R', 'Invert right polarity')}
    </div>
    <div class="parameters" style="${tray};padding:8px;gap:7px 10px;
      grid-template-columns:repeat(auto-fit,minmax(min(100%,max(150px,30%)),1fr))">
      ${bank.slice(1, 11).map((d, j) => {
        const value = p[d.key]!,
          label = rows[j + 1]!
        const edit = (v: number) => change({ [d.key]: v })
        if (d.choices)
          return html`<label style="align-content:start">
          <span>${label}</span>
          ${
            illustratedDial(d, value, edit) ??
            choiceMenu(
              html,
              {
                label: d.label,
                style: `width:100%;background:#393640;color:${ivory};min-height:37px`,
                choices: filters,
              },
              value,
              edit,
            )
          }
        </label>`
        const text =
          label === 'Cutoff'
            ? Math.round(cutoffHz(value)) + ' Hz'
            : label === 'Pan'
              ? value
                ? Math.abs(value) + (value < 0 ? '% L' : '% R')
                : 'Center'
              : value + (d.unit ?? '')
        const tip =
          label === 'Speed'
            ? p['stretch' + i]
              ? 'Stretch duration without repitching'
              : 'Repitch with speed'
            : label === 'Formant'
              ? 'Shift the spectral envelope in semitones'
              : d.label
        return html`<div style="min-width:0"><label title=${tip}>
          <span>${label}<output>${text}</output></span>
          ${rangeInput({
            label: d.label,
            min: d.min,
            max: d.max,
            step: d.step,
            unit: d.unit ?? '',
            value,
            valueText: text,
            tip,
            change: edit,
          })}
        </label>${state.sockets?.(d.key)}</div>`
      })}
    </div>
  </section>`
}

function matrix({ patch: p, change }: Face) {
  const masks = layers.map(i => p['mask' + i]!)
  const set = (values: number[]) => change(Object.fromEntries(values.map((v, i) => ['mask' + i, v])))
  const count = masks.reduce((sum, mask) => sum + rows.filter((_, j) => mask & (1 << j)).length, 0)
  const amount = p.amount!
  const layout = 'display:grid;grid-template-columns:minmax(68px,1.4fr) repeat(4,minmax(0,1fr));gap:3px'
  const all = masks.every(mask => mask === allRows)
  return html`<section style="${tray};padding:6px;display:grid;gap:6px;grid-template-columns:minmax(0,1fr)" aria-label="Variation matrix">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap">
      <b>${count} selected</b><span style="font:12px monospace;color:#ffd28b">Draw ${p.seed}</span>
    </div>
    <div class="parameters"><label><span>Deviation<output>${amount}%</output></span>
      ${rangeInput({
        label: 'Deviation',
        min: 0,
        max: 100,
        value: amount,
        step: 1,
        unit: '%',
        tip: 'Maximum random change as a share of the full range',
        change: value => change({ amount: value }),
      })}
    </label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
      <button type="button" ?disabled=${!count || !amount}
        title=${!count ? 'Select a cell first' : !amount ? 'Raise deviation first' : 'Vary only the selected values'}
        style="${key(true, '#ffc26a')};opacity:${count && amount ? 1 : 0.55}"
        @click=${() => change(vary(p))}>Randomize</button>
      <button type="button" ?disabled=${!count} title=${count ? 'Restore selected factory defaults' : 'Select a cell first'}
        style="${key(false)};opacity:${count ? 1 : 0.55}" @click=${() => change(vary(p, true))}>Reset cells</button>
    </div>
    <div style=${layout}>
      <button type="button" style=${key(false)} @click=${() => set(layers.map(() => (all ? 0 : allRows)))}>${all ? 'Clear' : 'All'}</button>
      ${layers.map(
        i => html`<button type="button" style=${key(true, colors[i])}
        aria-label=${(masks[i] === allRows ? 'Clear' : 'Select') + ' layer ' + (i + 1)}
        @click=${() => change({ ['mask' + i]: masks[i] === allRows ? 0 : allRows })}>${i + 1}</button>`,
      )}
      ${rows.map((label, j) => {
        const bit = 1 << j,
          selected = masks.every(mask => mask & bit)
        return html`
          <button type="button" aria-label=${(selected ? 'Clear ' : 'Select ') + label + ' row'}
            style=${key(selected)} @click=${() => set(masks.map(mask => (selected ? mask & ~bit : mask | bit)))}>${label}</button>
          ${layers.map(i => {
            const mask = masks[i]!,
              chosen = !!(mask & bit)
            return html`<button type="button" aria-pressed=${chosen} aria-label=${'Layer ' + (i + 1) + ' ' + label}
              style="${key(chosen, colors[i])};font-size:17px" @click=${() => change({ ['mask' + i]: mask ^ bit })}>
              ${chosen ? '✓' : '·'}</button>`
          })}
        `
      })}
    </div>
  </section>`
}

function pattern({ patch: p, tick, change }: Face) {
  const at = Math.floor(tick) % 16
  return html`<section aria-label="Strike rhythm" style="${tray};padding:7px">
    <div style="display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap;margin:0 0 6px;${legend}">
      <span>Sixteenths</span><span style="font-weight:500">Rest · Light · Full</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));gap:6px">
      ${layers.map(
        group => html`<div style="${rail};gap:2px">
        ${cells.slice(group * 4, group * 4 + 4).map(i => {
          const level = p['hit' + i]!,
            next = (level + 1) % 3
          const labels = ['Rest', 'Light', 'Full']
          const description = 'Step ' + (i + 1) + ' · ' + labels[level] + ' → ' + labels[next]
          return html`<button type="button" style="${key(!!level, level === 2 ? '#ffae56' : '#ffdfab')};
            display:grid;gap:4px;justify-items:center;border-color:${at === i ? '#fff8d7' : '#170f16'}"
            title=${description} aria-label=${description} @click=${() => change({ ['hit' + i]: next })}>
            <span style="background:${at === i ? '#fff9e3' : '#231c24'};height:4px;width:65%;border-radius:2px;
              box-shadow:0 0 0 1px #25131a55"></span>${i + 1}
          </button>`
        })}
      </div>`,
      )}
    </div>
  </section>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  return html`<section aria-label="Four-layer drum editor" style="display:grid;gap:7px;grid-template-columns:minmax(0,1fr);
      color:${ivory};padding:7px;border-radius:9px;border:1px solid #d77846;background:
      repeating-linear-gradient(115deg,#0000 0 2px,#1a061408 2px 3px),linear-gradient(145deg,#d75c39,#8a342e 65%,#b94730);
      box-shadow:inset 0 2px #fff2c766,inset 0 -4px #52132659">
    ${pads(state)}
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px">
      <button type="button" style=${key(!p.page, colors[p.focus!])} aria-pressed=${!p.page}
        @click=${() => change({ page: 0 })}>Layer ${p.focus! + 1}</button>
      <button type="button" style=${key(!!p.page)} aria-pressed=${!!p.page}
        @click=${() => change({ page: 1 })}>Matrix</button>
      <button type="button" style="${key(true, '#ffdf91')};border-radius:16px;letter-spacing:1px"
        title="Strike the stack during playback" @click=${() => change({ tap: 1 + (p.tap! % 65535) })}>STRIKE</button>
    </div>
    ${p.page ? matrix(state) : strip(state)}
    ${pattern(state)}
  </section>`
}
