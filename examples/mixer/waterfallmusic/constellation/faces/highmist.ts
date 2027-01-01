import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import { bands, peakDefault, response, spectra } from '@waterfallmusic/sdk/constellation/highmist'

const colors = ['#7bf1de', '#ffe194', '#ffa8ce']
const ink = '#1a1027'
const repeat = (count: number, draw: (i: number) => unknown) =>
  Array.from({ length: count }, (_, i) => draw(i))
const signed = (n: number) => (n > 0 ? '+' + n : String(n))
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
const xAt = (frequency: number) => Math.log10(frequency / 20) / 3
const yAt = (gain: number) => 0.5 - clamp(gain, -18, 18) / 36
const hzAt = (x: number) => Math.round(20 * 1000 ** clamp(x, 0, 1))
type Band = (typeof bands)[number]

function hotel({ patch: p, tick }: Face) {
  const neon = p.freeze ? '#95faff' : '#ff80b5'
  const glow = p.freeze ? '#b2faff' : '#ffd891'
  return html`<svg viewBox="0 0 540 138" aria-hidden="true" style="display:block;width:100%">
    <defs>
      <linearGradient id="mist-sky" x2="0" y2="1">
        <stop stop-color="#171237"/><stop offset=".42" stop-color="#683d92"/>
        <stop offset=".8" stop-color="#ff908f"/><stop offset="1" stop-color="#ffdd99"/>
      </linearGradient>
      <linearGradient id="mist-walls" x2="0" y2="1">
        <stop stop-color="#fa86ad"/><stop offset="1" stop-color="#563469"/>
      </linearGradient>
      <linearGradient id="mist-road" x2="0" y2="1">
        <stop stop-color="#60336d"/><stop offset="1" stop-color="#190e2a"/>
      </linearGradient>
      <radialGradient id="mist-moon">
        <stop stop-color="#fff1e2"/><stop offset=".4" stop-color="#f6c1e6" stop-opacity=".53"/>
        <stop offset="1" stop-color="#f28be7" stop-opacity="0"/>
      </radialGradient>
      <path id="mist-pine" d="M0 0l-6 17 3-2-7 15 5-3-10 18 12-3v10h6V42l12 3-10-18 5 3-7-15 3 2Z"/>
      <path id="mist-light" d="M0-7Q1-1 5 0Q1 1 0 7Q-1 1-5 0Q-1-1 0-7Z"/>
    </defs>
    <rect width="540" height="138" fill="url(#mist-sky)"/>
    <circle cx="392" cy="48" r="97" fill="url(#mist-moon)"/>
    <circle cx="392" cy="48" r="31" fill="${p.freeze ? '#cffaff' : '#fff1cc'}"/>
    <path d="M304 49h99m-23 7h110m-176 3h74" stroke="#fadaee" stroke-width="2" opacity=".54"/>
    ${repeat(
      39,
      i => svg`<circle cx=${(23 + i * 109) % 537} cy=${(i * 41) % 68}
      r=${0.55 + 0.42 * (i % 3)} fill="#ffefff" opacity=${0.4 + 0.2 * (i % 4)}/>`,
    )}
    <path d="M0 46l57 21 64-27 29 13 45-34 85 56 18-18 53 22 53-38 18 10 43-29 75 47v55H0Z" fill="#8651aa"/>
    <path d="M125 87l70-68-3 25 18-4 45 39m175-28 35-29-5 28 14 4 15 32" fill="#b47fc6"/>
    <path d="M0 43l36 16 28-13 84 48 75-49 47 31 47-9 52 13 55-27 28 10 42-20 46 14v73H0Z" fill="#492768"/>
    <path d="M0 56l66 22 63 16 81-26 85 32 60-9 25-3 98-25 62 4v63H0Z" fill="#291935"/>
    ${repeat(
      30,
      i => svg`<use href="#mist-pine" fill="#28183a"
      transform="translate(${(i * 53) % 555} ${79 - ((i * 11) % 28)}) scale(${0.71 + (i % 5) * 0.09})"/>`,
    )}
    <rect y="116" width="540" height="22" fill="url(#mist-road)"/>
    <path d="M184 123h140l-10 3H184zm164 0h75l26 5h-96zM49 131h108l-29 3H29z" fill="#af5999" opacity=".5"/>
    <path d="M146 79h342v39H146Z" fill="url(#mist-walls)" stroke="#1a0f2d" stroke-width="4"/>
    <path d="M136 89l14-18h334l13 18z" fill="#28153f" stroke="#1e0e31" stroke-width="3"/>
    <path d="M139 87h356" stroke=${neon} stroke-width="3"/>
    ${repeat(9, i => {
      const lit = (i * 5 + Math.floor(tick)) % 7 < 2 + p.shimmer! * 0.04
      return svg`<g transform="translate(${151 + i * 37} 92)">
        <path d="M0 26V1h10v25m3-9V1h18v16Z" fill="#251532"/>
        <rect x="15" y="3" width="14" height="12" fill=${lit ? glow : '#935084'}/>
        <path d="M22 3v12m-7-9h14" stroke="#4c2653" stroke-width="1.7"/>
        <path d="M33-5v31" stroke="#28133b" stroke-width="3"/>
        <circle cx="7.5" cy="14" r="1" fill="#ffe087"/>
        ${lit ? svg`<path d="M15 27h14l10 11H10z" fill=${glow} opacity=".19"/>` : null}
      </g>`
    })}
    <path d="M262 118l60-68 60 68Z" fill="#2b153e" stroke="#1a0f2d" stroke-width="5"/>
    <path d="M280 114l42-50 42 50Z" fill=${glow}/>
    <path d="M298 118V89m50 29V89m-26-25v32m-35 0h70m-50 21V96h30v21" fill="none" stroke="#492051" stroke-width="4"/>
    <path d="M250 117l72-79 72 79" fill="none" stroke="#231237" stroke-width="12"/>
    <path d="M250 117l72-79 72 79" fill="none" stroke=${neon} stroke-width="4"/>
    <path d="M308 118h28l44 19h-93z" fill=${glow} opacity=".26"/>
    <path d="M92 129V64m27 65V64" stroke="#20112d" stroke-width="9"/>
    <path d="M94 128V64m27 64V64" stroke="#ed789a" stroke-width="2"/>
    <g transform="translate(34 30) rotate(-6 63 32)">
      <path d="M0 0h141l-13 56H10Z" stroke="#230e35" stroke-width="9" fill="#391548"/>
      <path d="M0 0h141l-13 56H10Z" stroke=${neon} stroke-width="4" fill="none"/>
      <path d="M7 5h127l-10 45H15Z" stroke="#febfd9" stroke-width="1.5" fill="none"/>
      <g stroke-linejoin="round" stroke-linecap="round" fill="none">
        ${[9, 4].map(
          w => svg`<path d="M29 14h14m-7 0v27m-7 0h14m13 0V14l20 27V14m15 27V14l20 27V14"
          stroke=${w === 9 ? neon : '#fff3dd'} stroke-width=${w} opacity=${w === 9 ? '.55' : '1'}/>`,
        )}
      </g>
      <path d="M19 57h100l-5 28H22Z" stroke="#160d27" stroke-width="4" fill="#21132d"/>
      <text x="69" y="79" text-anchor="middle" font-size="23" font-family="monospace" font-weight="bold" fill=${glow}>
        ${signed(p.pitch!)} st
      </text>
      <use href="#mist-light" transform="translate(129 0) scale(2.3)" fill="#fffada"/>
    </g>
    ${repeat(9, i => {
      const h = (((i / 9 + (p.freeze ? 0 : tick * 0.028 * Math.sign(p.pitch!))) % 1) + 1) % 1
      const x = 310 - 73 * h + 26 * Math.sin(i * 1.7 + h * 4)
      const y = 65 - h * 62
      const size = 0.5 + p.shimmer! * 0.008 + (i % 3) * 0.24
      return svg`<g transform="translate(${x} ${y}) scale(${size})">
        <circle r="11" fill="url(#mist-moon)"/><use href="#mist-light" fill=${glow}/>
      </g>`
    })}
    <use href="#mist-pine" transform="translate(3 49) scale(1.6)" fill=${ink}/>
    <use href="#mist-pine" transform="translate(525 24) scale(2)" fill=${ink}/>
    <use href="#mist-pine" transform="translate(496 69) scale(1.1)" fill=${ink}/>
  </svg>`
}

function lamp({ patch, change }: Face, key: string, label: string, color: string, name = label) {
  const on = !!patch[key]
  const trace = key === 'dry' || key === 'wet'
  const theme = on
    ? `color:${color};border-color:${color}ad;background:linear-gradient(${color}25,${color}0d)`
    : 'color:#c0b5cb;background:#231830;border-color:#4b385d'
  return html`<button type="button" aria-label=${name} aria-pressed=${on}
    style="display:flex;align-items:center;justify-content:center;gap:4px;padding:3px 1px;
      font:600 clamp(11px,2.5cqi,13px) system-ui;box-shadow:inset 0 1px #fff2,0 2px 2px #0d0617;${theme}"
    @click=${() => change({ [key]: +!on })}>
    <span style="flex:none;${trace ? 'width:16px;height:2px' : 'width:6px;height:6px;border-radius:50%'};
      background:${on ? color : '#645470'};box-shadow:${on ? '0 0 7px ' + color : 'inset 0 1px 2px #000'}"></span>
    ${label}
  </button>`
}

function handle({ patch: p, change }: Face, band: Band, color: string) {
  const { key, label } = band
  const hz = key + 'Hz',
    q = key + 'Q',
    bell = key === 'bell'
  const frequency = p[hz]!,
    resonance = p[q]!,
    gain = bell ? p.gain! : 20 * Math.log10(resonance)
  const setQ = (v: number) => clamp(Math.round(v * 100) / 100, 0.25, 8)
  const setGain = (v: number) => clamp(Math.round(v * 10) / 10, -18, 18)
  const x = xAt(frequency),
    y = yAt(gain)
  function press(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const el = e.currentTarget as HTMLElement
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    // The element survives Lit updates during a sweep. Keep the initial grip local to it.
    el.dataset.grip = [e.clientX, e.clientY, x, gain, resonance].join(',')
  }
  function move(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement
    if (!el.hasPointerCapture(e.pointerId) || !el.dataset.grip) return
    const box = el.parentElement!.getBoundingClientRect()
    if (!box.width || !box.height) return
    const [ox, oy, start, level, quality] = el.dataset.grip.split(',').map(Number)
    const dy = (oy! - e.clientY) / box.height
    if (e.altKey) change({ [q]: setQ(quality! * 2 ** (dy * 5)) })
    else {
      const next = hzAt(start! + (e.clientX - ox!) / box.width)
      if (bell) change({ [hz]: next, gain: setGain(level! + dy * 36) })
      else change({ [hz]: next, [q]: setQ(quality! * 10 ** (dy * 1.8)) })
    }
  }
  function reset(full: boolean) {
    const values = full ? { [hz]: band.hz, [q]: band.q } : {}
    change(bell ? { ...values, gain: full ? peakDefault : 0 } : values)
  }
  function keyboard(e: KeyboardEvent) {
    const k = e.key
    const up = k === 'ArrowUp' || k === 'ArrowRight' || k === 'PageUp'
    const sign = up ? 1 : -1
    if (k === 'Home' || k === 'End') change({ [hz]: k === 'Home' ? 20 : 20000 })
    else if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'PageUp' || k === 'PageDown') {
      const ratio = 2 ** (sign * (k.startsWith('Page') ? 1 : 1 / 12))
      change({ [hz]: clamp(Math.round(e.shiftKey ? frequency + sign : frequency * ratio), 20, 20000) })
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (bell && !e.altKey) change({ gain: setGain(gain + sign * (e.shiftKey ? 0.1 : 1)) })
      else change({ [q]: setQ(resonance + sign * (e.shiftKey ? 0.01 : 0.1)) })
    } else if (k === 'Delete' || k === 'Backspace') reset(true)
    else return
    e.stopPropagation()
    e.preventDefault()
  }
  const summary = `${frequency} Hz, ${bell ? signed(gain) + ' dB, ' : ''}Q ${resonance}`
  return html`<span role="slider" tabindex="0" aria-label=${label + ' frequency'}
    aria-valuemin="20" aria-valuemax="20000" aria-valuenow=${frequency} aria-valuetext=${summary}
    aria-description=${bell ? 'Up and down adjust gain. Alt adjusts Q.' : 'Up and down adjust Q.'}
    title=${label + ' · ' + summary + ' · Alt-drag for Q'}
    @pointerdown=${press} @pointermove=${move} @keydown=${focusedKey(keyboard)}
    @dblclick=${(e: MouseEvent) => reset(e.metaKey || e.ctrlKey || !bell)}
    style="position:absolute;left:${100 * x}%;top:${100 * y}%;width:34px;height:34px;transform:translate(-50%,-50%);
      cursor:move;touch-action:none;display:grid;place-items:center;user-select:none;border-radius:50%;
      color:${p[key] ? color : '#9e94aa'}">
    <span style="pointer-events:none;display:grid;place-items:center;border:2px solid;border-radius:50%;
      background:#1c112e;width:23px;height:23px;box-shadow:0 0 7px currentColor,0 2px 3px #000">
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <path d=${
          bell ? 'M1 8H4L8 3L12 8H15M4 8L8 13L12 8' : key === 'hp' ? 'M2 13Q4 3 9 3H15' : 'M1 3H7Q12 3 14 13'
        }
          fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    </span>
  </span>`
}

function trace(bins: Float32Array, color: string) {
  const points = Array.from(bins, (v, i) => `${(i + 0.5) * 4} ${(100 * (1 - v)).toFixed(2)}`).join(' L')
  return svg`<path d="M0 100L${points}L512 100Z" fill=${color} fill-opacity=".22" stroke=${color}
    stroke-opacity=".86" vector-effect="non-scaling-stroke"/>`
}

function plot(state: Face) {
  const p = state.patch
  const bins = spectra(p),
    eq = response(p, bins?.rate)
  const curve = Array.from({ length: 193 }, (_, i) => {
    const y = yAt(eq(20 * 1000 ** (i / 192)))
    return `${((512 * i) / 192).toFixed(1)},${(100 * y).toFixed(2)}`
  }).join(' ')
  return html`<div style="background:linear-gradient(#140d21,#291439);border:1px solid #58426f;border-radius:6px;
    padding:7px 18px 0 26px;box-shadow:inset 0 3px 8px #0009">
    <div role="group" aria-label="Spectrum traces" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      gap:6px;margin:0 0 17px">
      ${lamp(state, 'dry', 'Dry trace', '#ddc6ff', 'Dry spectrum')}
      ${lamp(state, 'wet', 'Wet trace', '#7eeafa', 'Wet spectrum')}
    </div>
    ${
      p.freeze
        ? html`<div role="status" style="color:#97f6ff;font:12px system-ui;margin-bottom:6px">
      Freeze · On reload, capture the first 50 ms of sound · ${!bins || !p.wet ? 'Wet trace unavailable' : bins.wet.some(v => v > 0) ? 'Tail held' : 'Wet trace silent'}
    </div>`
        : null
    }
    <div style="position:relative;height:clamp(96px,23cqi,138px)">
      <svg aria-hidden="true" viewBox="0 0 512 100" preserveAspectRatio="none"
        style="position:absolute;width:100%;height:100%;overflow:hidden">
        <g stroke="#b795dc" stroke-width="1">
          ${[0, 1, 2].map(d =>
            repeat(9, i => {
              const x = xAt((i + 2) * 10 ** (d + 1)) * 512
              return svg`<path opacity=${i === 0 || i === 8 ? 0.26 : 0.11} d="M${x} 0v100"/>`
            }),
          )}
          ${repeat(7, i => svg`<path d="M0 ${(i * 100) / 6}h512" opacity=${i === 3 ? 0.47 : 0.15}/>`)}
        </g>
        ${bins && p.dry ? trace(bins.dry, '#ddc6ff') : null}
        ${bins && p.wet ? trace(bins.wet, '#7eeafa') : null}
        <polyline points=${curve} fill="none" stroke="#ffe3a6" stroke-width="2.2"
          vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      </svg>
      ${[18, 0, -18].map(
        g => html`<span aria-hidden="true"
        style="position:absolute;top:${yAt(g) * 100}%;right:calc(100% + 4px);transform:translateY(-50%);
          font:10px monospace;color:#d9bce7;text-shadow:0 1px #000">${signed(g)}</span>`,
      )}
      <span aria-hidden="true" style="position:absolute;right:calc(100% + 4px);top:8px;font:10px monospace;color:#d9bce7">dB</span>
      ${bands.map((b, i) => handle(state, b, colors[i]!))}
    </div>
    <div style="position:relative;height:30px;font:11px monospace;color:#cfb9e6">
      ${[20, 100, 1000, 10000].map(
        f => html`<span style="position:absolute;bottom:5px;
        left:${xAt(f) * 100}%;transform:translateX(-50%)">${f >= 1000 ? f / 1000 + 'k' : f}</span>`,
      )}
      <span style="position:absolute;bottom:5px;right:-12px">Hz</span>
    </div>
  </div>`
}

function strip(state: Face, band: Band, color: string) {
  const { patch: p, change } = state
  const q = band.key + 'Q',
    hz = band.key + 'Hz'
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:3px;accent-color:${color}">
    ${lamp(state, band.key, band.label, color)}
    <label style="display:flex;justify-content:center;align-items:center;gap:2px;background:#140f20;
      color:${color};font:clamp(11px,2.3cqi,12px) monospace;border-radius:4px;padding:1px 2px;box-shadow:inset 0 1px 2px #050209">
      <input type="number" aria-label=${band.label + ' Hz'} min="20" max="20000" step="1"
        style="padding:1px 0;border:none;background:none;color:inherit;width:8ch;text-align:right;height:26px"
        .value=${String(p[hz])} @change=${(e: Event) => {
          const field = e.currentTarget as HTMLInputElement
          const value = Number.isFinite(field.valueAsNumber)
            ? clamp(Math.round(field.valueAsNumber), 20, 20000)
            : p[hz]!
          field.value = String(value)
          change({ [hz]: value })
        }}/>Hz
    </label>
    <label style="display:grid;grid-template-columns:minmax(0,1fr);color:#e0cfe9;text-align:center;font:12px monospace">
      <output>Q ${p[q]!.toFixed(2)}</output>
      ${rangeInput({
        label: band.label + ' Q',
        value: p[q]!,
        min: 0.25,
        max: 8,
        step: 0.01,
        unit: '',
        tip: band.label + ' resonance',
        change: v => change({ [q]: v }),
      })}
    </label>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  return html`<div style="background:linear-gradient(155deg,#483055,#271932 76%);border-radius:9px;
    border:1px solid #9f72b3;overflow:hidden;box-shadow:inset 0 -2px 0 #150c20">
    ${hotel(state)}
    <div style="display:grid;gap:7px;padding:6px">
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
        ${lamp(state, 'freeze', p.freeze ? 'Thaw' : 'Freeze', '#97f6ff')}
        ${lamp(state, 'limit', 'Limit', '#ffbc86')}
      </div>
      ${plot(state)}
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
        ${bands.map((b, i) => strip(state, b, colors[i]!))}
      </div>
      <label style="display:grid;grid-template-columns:auto minmax(0,1fr) 8ch;align-items:center;
        gap:6px;font:12px monospace;color:#ffe194;accent-color:#ffe194;padding:0 6px 5px">
        Peak gain
        ${rangeInput({
          label: 'Peak gain',
          value: p.gain!,
          min: -18,
          max: 18,
          step: 0.1,
          unit: 'dB',
          tip: 'Cut or boost the wet peak',
          change: gain => change({ gain }),
        })}
        <output style="text-align:right">${signed(p.gain!)} dB</output>
      </label>
    </div>
  </div>`
}
