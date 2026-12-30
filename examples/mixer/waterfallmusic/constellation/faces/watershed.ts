import { html, svg } from 'lit'
import {
  banks,
  cellAt,
  fields,
  envelope,
  matrixOutputs,
  matrixPeriods,
  matrixRows,
  matrixSignal,
  matrixSources,
  matrixStages,
  matrixSteps,
  matrixTargets,
  oscillator,
  sample,
  waves,
  type Bank,
} from '@waterfallmusic/sdk/constellation/watershed'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const aqua = '#68e8e2'
const rose = '#ff617c'

function strip({ patch: p, change }: Face, bank: Bank, index: number, phase: number, accent: number) {
  const osc = oscillator(p, bank)
  const selected = p.editor === index
  const color = selected ? aqua : '#91bcc6'
  const end = 1 + osc.release
  const waveform = Array.from({ length: 113 }, (_, i) => {
    const t = ((i * 2) / 112 + phase) % 1
    return `${i},${(18 - 14 * sample(osc, t, 0.014)).toFixed(1)}`
  }).join(' ')
  const segment = `M0 33 L${(116 * osc.attack) / end} 3 L${(116 * (osc.attack + osc.decay)) / end} ${33 - 30 * osc.sustain} H${116 / end} L116 33`
  const t = (phase * 100) / (p.gate ?? 83)
  const level = accent > 0 ? envelope(osc, t) : 0
  return html` <button
    type="button"
    aria-pressed=${selected}
    aria-label=${`Edit oscillator ${bank}, ${waves[osc.wave]}, ratio ${osc.ratio}`}
    @click=${() => change({ editor: index })}
    style="display:grid;align-items:center;grid-template-columns:21px minmax(0,1fr) minmax(0,1.2fr) 41px;gap:6px;border:1px solid ${selected ? aqua : '#465058'};border-radius:5px;padding:5px 6px;width:100%;background:${selected ? '#1f424a' : '#2a3136'};color:${color}"
  >
    <strong style="font:600 16px system-ui">${bank}</strong>
    <svg
      viewBox="0 0 112 36"
      width="100%"
      height="36"
      preserveAspectRatio="none"
      aria-hidden="true"
      style="background:#151a1f;border-radius:3px"
    >
      <path d="M0 18H112M28 0V36M56 0V36M84 0V36" stroke="#354147" stroke-dasharray="2 2" />
      <polyline
        points=${waveform}
        fill="none"
        stroke=${color}
        stroke-width="1.5"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <svg
      viewBox="0 0 116 36"
      width="100%"
      height="36"
      preserveAspectRatio="none"
      aria-hidden="true"
      style="background:#151a1f;border-radius:3px"
    >
      <path
        d=${segment}
        stroke=${color}
        stroke-width="1.25"
        fill=${color}
        fill-opacity="0.14"
        vector-effect="non-scaling-stroke"
      />
      ${
        accent && t < end
          ? svg`
          <line x1=${(116 * t) / end} x2=${(116 * t) / end} y1="0" y2="36" stroke="#ffffff" opacity=".45"/>
          <circle cx=${(116 * t) / end} cy=${33 - 30 * level} r="2.8" fill="#fff"/>
        `
          : null
      }
    </svg>
    <span style="font:12px system-ui;font-variant-numeric:tabular-nums"
      >${osc.ratio}×
      <svg viewBox="0 0 40 11" width="100%" height="11" aria-hidden="true">
        <path d="M0 3H40M0 9H40" stroke="#12191f" stroke-width="4" />
        <rect width=${40 * level * osc.left} height="3" y="1" fill=${aqua} />
        <rect width=${40 * level * osc.right} height="3" y="7" fill=${aqua} />
      </svg>
    </span>
  </button>`
}

function stepControl({ patch: p, change }: Face, i: number, active: boolean) {
  const hit = p[`hit${i}`] ?? 0
  const pitch = p[`pitch${i}`] ?? 0
  const action = ['Enable', 'Accent', 'Mute'][hit]
  const state = ['rest', 'hit', 'accent'][hit]
  const tint = hit === 2 ? rose : hit === 1 ? '#b94760' : '#3a434b'
  const height = ((pitch + 12) / 36) * 57 + 5
  return html` <div
    style="min-width:0;background:${active ? '#573945' : '#20252c'};border-radius:4px;box-shadow:${active ? 'inset 0 0 0 1px #fff' : 'none'}"
  >
    <div style="text-align:center;font:11px/18px system-ui;color:${active ? 'white' : '#cad4db'}">
      ${pitch > 0 ? '+' : ''}${pitch}
    </div>
    <label style="display:block;position:relative;height:72px">
      <span
        style="position:absolute;bottom:3px;opacity:.38;height:${height}px;left:14%;right:14%;background:${tint};border-radius:3px 3px 0 0"
      ></span>
      <input
        type="range"
        aria-label=${`Step ${i + 1} interval in semitones`}
        min="-12"
        max="24"
        step="1"
        .value=${String(pitch)}
        @input=${(event: Event) => change({ [`pitch${i}`]: (event.currentTarget as HTMLInputElement).valueAsNumber })}
        style="writing-mode:vertical-lr;direction:rtl;outline-offset:-2px;accent-color:${hit ? '#ffb8c2' : '#a9b5c0'};position:absolute;inset:0;width:100%;height:100%;min-width:0;margin:0;padding:0;background:transparent;cursor:ns-resize"
      />
    </label>
    <button
      type="button"
      title=${`${action} step ${i + 1}`}
      aria-label=${`${action} step ${i + 1}, currently ${state}`}
      @click=${() => change({ [`hit${i}`]: (hit + 1) % 3 })}
      style="width:100%;min-width:0;border-radius:3px;min-height:36px;padding:0;background:${tint};color:${hit === 2 ? '#140c10' : '#fff'};font-weight:700"
    >
      ${hit === 2 ? '›' : ''}${i + 1}
    </button>
  </div>`
}

function modulator({ patch: p, change }: Face, number: number, selected: boolean) {
  const id = 'mod' + number
  const source = p[id + 'source'] ?? number - 1
  const period = matrixPeriods[p[id + 'period'] ?? 3] ?? 8
  const color = selected ? aqua : '#b4c9d5'
  const points = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64
    const signal = matrixSignal(p, number, Math.min(t, 0.9999) * period, t * 2)
    return i + ',' + (source < 2 ? 12 - 10 * signal : 22 - 20 * signal).toFixed(1)
  }).join(' ')
  return html`<button
    type="button" aria-pressed=${selected} aria-label=${`Edit modulator ${number}, ${matrixSources[source]}`}
    style="min-width:0;font:12px system-ui;padding:4px;border-radius:4px;color:${color};background:${selected ? '#1f424a' : '#2a3136'};border:1px solid ${selected ? aqua : '#465058'}"
    @click=${() => change({ editorMod: number })}
  >
    ${number} ${matrixSources[source]}
    <svg viewBox="0 0 64 24" width="100%" height="24" preserveAspectRatio="none" aria-hidden="true"
      style="display:block;background:#151a1f;margin:4px 0 0;border-radius:2px">
      <path d=${source < 2 ? 'M0 12H64' : 'M32 0V24'} stroke="#495860" stroke-dasharray="2 2" />
      <polyline points=${points} fill="none" stroke=${color} stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    </svg>
  </button>`
}

function matrixEditor(state: Face) {
  const { patch: p, change, sockets } = state
  const row = p.editorMod ?? 1
  const id = 'mod' + row
  const source = p[id + 'source'] ?? row - 1
  const label = 'Mod ' + row + ' '
  const select = (key: string, name: string, options: string[], fallback: number) =>
    html`<select aria-label=${label + name} style="width:100%;min-width:0;min-height:36px;padding:3px;color:#f2f3f4;background:#25343c"
      @change=${(event: Event) => change({ [key]: Number((event.currentTarget as HTMLSelectElement).value) })}>
      ${options.map((option, i) => html`<option value=${i} .selected=${(p[key] ?? fallback) === i}>${option}</option>`)}
    </select>`
  const slider = (
    key: string,
    name: string,
    min: number,
    max: number,
    fallback: number,
    vertical = false,
  ) => {
    const value = p[key] ?? fallback
    const text = (value > 0 && min < 0 ? '+' : '') + value
    const color = value < 0 ? '#ff91a5' : aqua
    return html`<label style="display:block;min-width:0">
      <span style="display:flex;justify-content:${vertical ? 'center' : 'space-between'};color:#bfced4">
        ${vertical ? null : name}
        <span style="color:${color};font-variant-numeric:tabular-nums;font-size:${vertical ? 10 : 12}px">
          ${text}${vertical ? '' : '%'}
        </span>
      </span>
      <input type="range" aria-label=${label + name} min=${min} max=${max} step="1" .value=${String(value)}
        @input=${(event: Event) => change({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}
        style="width:100%;min-width:0;margin:0;padding:0;accent-color:${color};${vertical ? 'writing-mode:vertical-lr;direction:rtl;height:66px;cursor:ns-resize' : 'height:30px'}"/>
    </label>`
  }
  return html`<div style="display:grid;gap:6px;margin-top:5px;border-top:1px solid #465058;padding-top:7px">
    <div style="display:flex;justify-content:space-between;color:${aqua};font-size:11px;letter-spacing:.9px">
      <b>MODULATION</b><span>${source < 2 ? 'Transport cycle' : 'Note gate'}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${matrixRows.map(number => modulator(state, number, number === row))}
    </div>
    <div style="display:flex;gap:5px">
      ${select(id + 'source', 'source', matrixSources, row - 1)}
      ${
        source < 2
          ? select(
              id + 'period',
              'cycle in sixteenths',
              matrixPeriods.map(n => n + ' × 1/16'),
              3,
            )
          : null
      }
    </div>
    ${
      source === 0
        ? html`<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:1px">
      ${matrixSteps.map((v, i) => slider(id + 'step' + i, 'step ' + (i + 1), -100, 100, v, true))}
    </div>`
        : source >= 2
          ? html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(46%,110px),1fr));gap:3px 9px">
      ${matrixStages.map(({ adsr, dahr, min, max, value }, i) =>
        slider(id + 'stage' + i, source === 2 ? adsr : dahr, min, max, value),
      )}
    </div>`
          : null
    }
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:5px">
      ${matrixOutputs.map(out => {
        const depth = id + 'depth' + out
        return html`<div style="display:grid;min-width:0;gap:4px;padding:6px;background:#20252c;border-radius:4px">
          ${select(id + 'to' + out, 'destination ' + out, matrixTargets, 0)}
          ${slider(depth, 'Depth ' + out, -100, 100, 0)}
          ${sockets?.(depth)}
        </div>`
      })}
    </div>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const bank = banks[p.editor ?? 1] ?? 'B'
  const cell = cellAt(p, tick)
  const phase = (Math.max(tick, 0) / (p.stride ?? 2)) % 1
  const accent = tick < 0 ? 0 : (p[`hit${cell}`] ?? 0)
  return html` <div
    style="color:#f2f3f4;font:12px system-ui;display:grid;gap:5px;min-width:0;background:#151a1f;padding:7px;border-radius:8px"
  >
    <div
      style="display:flex;justify-content:space-between;gap:6px;font-size:11px;letter-spacing:.9px;color:${aqua}"
    >
      <b>OSCILLATORS</b><span>FM · A + C to B</span><span>${p.stack}× STACK</span>
    </div>
    ${banks.map((name, i) => strip(state, name, i, phase, accent))}
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:3px 0">
      <strong style="margin-right:3px;color:${aqua}">${bank}</strong>
      ${waves.map((name, wave) => {
        const on = p[`${bank}wave`] === wave
        return html`<button
          type="button"
          aria-pressed=${on}
          aria-label=${`Oscillator ${bank} · ${name}`}
          style="flex:1;min-width:0;min-height:36px;font-size:12px;padding:3px;background:${on ? aqua : '#303b42'};color:${on ? '#0f2226' : '#f2f3f4'}"
          @click=${() => change({ [`${bank}wave`]: wave })}
        >
          ${name}
        </button>`
      })}
    </div>
    <div
      style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(46%,125px),1fr));gap:5px 9px;padding-bottom:4px"
    >
      ${fields.map(({ key, label, min, max, step, unit }) => {
        const id = bank + key
        const value = p[id] ?? min
        return html`<label style="min-width:0">
          <span style="display:flex;justify-content:space-between;align-items:baseline;gap:3px;color:#bfced4">
            ${label}<span style="font-variant-numeric:tabular-nums;color:${aqua}">${value}${unit}</span>
          </span>
          <input
            type="range"
            aria-label=${`Oscillator ${bank} ${label}`}
            min=${min}
            max=${max}
            step=${step}
            .value=${String(value)}
            @input=${(event: Event) => change({ [id]: (event.currentTarget as HTMLInputElement).valueAsNumber })}
            style="width:100%;min-width:0;height:28px;margin:0;padding:0;accent-color:${aqua}"
          />
        </label>`
      })}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;color:#ff91a5">
      <strong style="font-size:11px;letter-spacing:1px">INTERVALS</strong>
      <span style="font-size:11px">Rest · Hit · › Accent</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px">
      ${Array.from({ length: 8 }, (_, i) => stepControl(state, i, tick >= 0 && cell === i))}
    </div>
    ${matrixEditor(state)}
  </div>`
}
