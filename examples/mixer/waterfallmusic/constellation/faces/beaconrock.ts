import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  family,
  modelAt,
  models,
  morse,
  printClip,
  readMark,
  rules,
  steps,
  transmission,
  voices,
  words,
  writeMark,
  type Mark,
  type Voice,
} from '@waterfallmusic/sdk/constellation/beaconrock'

const ink = { a: '#0a5658', b: '#a33721' }
const glass = { a: '#8de2cf', b: '#ffb294' }
const numbers = (n: number) => Array.from({ length: n }, (_, i) => i)
const pad = (n: number) => String(n).padStart(2, '0')
const two = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px'
const label = 'font:600 11px/1.3 monospace;letter-spacing:.6px;color:#e3c58e'
const field =
  'font:600 12px/1.2 system-ui;width:100%;padding:4px;min-width:0;background:#0b2428;color:#f4e8cc;border:1px solid #72837a;box-shadow:inset 0 2px 3px #0008'
const onset = (m: Mark) => m.step + m.late / 100
const sounding = (m: Mark, tick: number) => tick >= onset(m) && tick < onset(m) + m.length / 100

function harbor(tick: number, lit: boolean) {
  const angle = (tick * Math.PI) / 8
  return html`<svg viewBox="0 0 244 128" aria-hidden="true" style="display:block;width:100%;border-radius:4px">
    <defs>
      <linearGradient id="br-sky" x2="0" y2="1">
        <stop stop-color="#061b32"/><stop offset=".53" stop-color="#166173"/>
        <stop offset=".72" stop-color="#e89c71"/><stop offset="1" stop-color="#124a56"/>
      </linearGradient>
      <linearGradient id="br-beam">
        <stop stop-color="#fff9a1"/><stop offset=".95" stop-color="#ffdb88" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="br-glow">
        <stop stop-color="#fff9b5"/><stop offset="1" stop-color="#ff9e43" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="244" height="128" fill="url(#br-sky)"/>
    ${numbers(38).map(
      i => svg`<circle fill="#ffe9ba" cx=${(i * 87 + 11) % 240}
      cy=${(i * i * 37 + 6) % 63} r=${i % 6 ? 0.7 : 1.3} opacity=${0.45 + (i % 5) * 0.12}/>`,
    )}
    <path d="M182 12a14 14 0 1 0 19 18a17 17 0 1 1-19-18" fill="#ffe4a8"/>
    <path d="M2 60h47l-23 -3h-9zm110 11h78l-34 -4h-21zm84 -15h48V45l-19 5z" fill="#ffedc4" opacity=".25"/>
    <path d="M0 72l16 -5 23 12 17 -4 25 11 40 -4 10 3 37 -10 10 2 29 -14 14 4 23 -10v46H0" fill="#144854"/>
    <path d="M0 86h244v42H0z" fill="#0d3a48"/>
    <path d="M145 91h50l-8 7h-35z M170 63v27h-18z M173 70v20h13z" fill="#061e2b"/>
    <path d="M168 69v19h-13z" fill="#ffcf91"/>
    <path d="M91 34L242 1v69z" fill="url(#br-beam)" opacity=${lit ? 0.97 : 0.55}
      transform=${'rotate(' + 10 * Math.sin(angle) + ' 91 34)'}/>
    <g stroke="#102938" stroke-width="2" stroke-linejoin="round">
      <path d="M75 93l7 -48h18l8 48z" fill="#fff0bf"/>
      <path d="M81 52l20 6 2 11 -24 -7zm-3 21l27 8 1 10 -29 -8z" fill="#cf452d" stroke="none"/>
      <path d="M94 46l4 45h10l-8 -45z" fill="#562f24" opacity=".28" stroke="none"/>
      <path d="M76 41h30l-4 5H80zM83 40V27h16v13" fill="#142d34"/>
      <path d="M80 26l11 -9 11 9zM91 18v-7" fill="#fc7650"/>
      <path d="M76 41v-6h30v6M89 85v-9h4v9" fill="none"/>
      <path d="M37 91V77h26v14z" fill="#ffe4ad"/>
      <path d="M33 78l15 -12 18 12z" fill="#c44933"/>
      <path d="M43 81v5m6 -5v5m8 -5v9"/>
    </g>
    <circle cx="91" cy="34" r=${lit ? 32 : 19} fill="url(#br-glow)"/>
    <rect x="84" y="28" width="14" height="12" rx="3" fill=${lit ? '#fffedf' : '#ffcf62'}/>
    <path d="M87 28v12m8 -12v12" stroke="#a4693c" stroke-width="1.5"/>
    <path d="M0 107l29 -16 23 -3 14 2 17 -4 39 5 11 9 9 4 -31 9H0" fill="#081d2e"/>
    <path d="M42 88l-13 3 -17 13 28 -12 12 -4zm34 4 25 -2 16 3 -13 1 -16 -2 -17 10z" fill="#977057"/>
    <path d="M12 35q6 -2 10 5q0 -7 9 -10m8 14q5 -1 8 4q1 -6 7 -7"
      fill="none" stroke="#fae7c2" stroke-width="2"/>
    ${numbers(3).map(
      row => svg`<path fill=${['#267682', '#145361', '#092838'][row]}
      stroke=${['#8bd4ce', '#579894', '#4c8583'][row]} stroke-width="1.4"
      d=${
        'M' +
        (-40 + 5 * Math.sin(angle + row)) +
        ' ' +
        (107 + 8 * row) +
        'q10 -8 20 0t20 0'.repeat(8) +
        'v40h-320z'
      }/>`,
    )}
    <rect x="1" y="1" width="242" height="126" rx="5" fill="none" stroke="#ffe0a8" opacity=".4"/>
  </svg>`
}

function paddle({ patch: p, change }: Face, voice: Voice, down: boolean) {
  const first = voice === 'a'
  const value = (Math.ceil(p.tap! / 2) % 32767) * 2 + (first ? 1 : 2)
  const recent = p.tap && p.tap % 2 === (first ? 1 : 0)
  const id = 'br-key-' + voice
  return html`<button type="button" aria-label=${first ? 'Tap A, dot' : 'Tap B, dash'}
    title="Strike during playback" @click=${() => change({ tap: value })}
    style="display:grid;align-content:center;gap:2px;justify-items:center;min-width:0;padding:3px;
    background:linear-gradient(#233d40,#08191f);border:1px solid ${recent ? glass[voice] : '#a17b48'};
    box-shadow:inset 0 1px #fff3,0 2px 3px #0009;border-radius:7px;color:${glass[voice]}">
    <svg viewBox="0 0 100 84" aria-hidden="true" style="display:block;width:100%">
      <defs>
        <linearGradient id=${id} x2=".18" y2="1">
          <stop stop-color="#fff8cb"/><stop offset=".35" stop-color="#dca552"/>
          <stop offset=".56" stop-color="#83522b"/><stop offset=".8" stop-color="#f1c878"/>
          <stop offset="1" stop-color="#6b3b21"/>
        </linearGradient>
      </defs>
      <g stroke="#2e2117" stroke-width="1.5" fill=${'url(#' + id + ')'}>
        <rect x="4" y="64" width="92" height="13" rx="5"/>
        <rect x="14" y="30" width="19" height="36" rx="6"/>
        <path d="M68 64V51h13v13z"/>
        <g transform=${'rotate(' + (down ? 5 : -6) + ' 24 38)'}>
          <rect x="8" y="34" width="82" height="10" rx="3"/>
          <path d="M66 34v-9h16v9zm5 10v4h7v-4z"/>
          <rect x="51" y="14" width="44" height="14" rx="6"/>
          <ellipse cx="73" cy="14" rx="22" ry="8" fill=${down ? glass[voice] : ink[voice]} stroke="#e6b76c"/>
          <path d="M59 13q9 -6 24 -2" stroke="#fff6df" stroke-linecap="round" fill="none" opacity=".8"/>
        </g>
        <circle cx="24" cy="38" r="13"/><circle cx="24" cy="38" r="8"/>
        <path d="M20 42l8 -8" stroke-width="3"/>
      </g>
      <circle cx="50" cy="56" r=${down ? 9 : 5} fill=${glass[voice]} opacity=${down ? 0.4 : 0.1}/>
      <circle cx="50" cy="56" r="3" fill=${down ? '#fff5c6' : glass[voice]}/>
    </svg>
    <span style="font:700 clamp(11px,2.55cqw,14px) monospace">TAP ${voice.toUpperCase()}</span>
  </button>`
}

function selector(name: string, options: string[], selected: number, edit: (i: number) => void) {
  return html`<select aria-label=${name} style=${field}
    @change=${(event: Event) => edit(Number((event.currentTarget as HTMLSelectElement).value))}>
    ${options.map((s, i) => html`<option value=${i} .selected=${i === selected}>${s}</option>`)}
  </select>`
}

function band({ patch: p, change }: Face, hits: Mark[], tick: number) {
  const rule = family(p.signal!)
  const word = words[p.signal!]
  const explanations = [
    '',
    'Mirrored bytes',
    'Primes from 2',
    'Two pulse rates',
    'Paired flashes',
    'Short clusters',
    'Sliding beats',
    'Motif recall',
  ]
  const signal = (value: number) => change({ source: 0, signal: value })
  const caption =
    p.source === 1
      ? 'PRINTED CLIP'
      : p.source === 2
        ? 'KEYS ONLY'
        : word
          ? morse(word).replaceAll('-', '−').replaceAll('.', '•')
          : rules[rule]!.toUpperCase()
  return html`<div style="${two};align-items:end">
      <label style=${label}>RULE
        ${selector('Signal rule', rules, rule, n => signal(n ? words.length + n - 1 : 1))}
      </label>
      ${
        word
          ? html`<label style=${label}>WORD
        ${selector('Morse word', words, p.signal!, signal)}</label>`
          : html`<span style="text-align:center;color:#b4d7d2;font:12px monospace;padding:6px 0">${explanations[rule]}</span>`
      }
    </div>
    <div style="border-radius:3px;background:linear-gradient(90deg,#bd9962,#f3dca8 6%,#fae7bf 63%,#eed6a1 95%,#ab895a);
      box-shadow:0 0 0 2px #091518,0 3px 3px #0008,inset 0 1px #fff6;padding:4px 2px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:2px;
        padding:1px 4% 3px;color:#302c23;font:700 clamp(11px,2.5cqw,14px)/1.25 monospace">
        <span style="white-space:pre">${caption}</span>
        <span>${hits.length} hits · ${pad(Math.floor(tick) + 1)}/64</span>
      </div>
      ${[0, 32].map(start =>
        tapeRow(p.cursor!, p.source === 1, hits, start, tick, cursor => change({ cursor })),
      )}
    </div>`
}

function tapeRow(
  cursor: number,
  editing: boolean,
  hits: Mark[],
  start: number,
  tick: number,
  edit: (cursor: number) => void,
) {
  const choose = (e: MouseEvent) => {
    if (!editing) return
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    const step = Math.max(0, Math.min(31, Math.floor((32 * (e.clientX - rect.left)) / rect.width)))
    edit(start + step + (e.clientY - rect.top > rect.height / 2 ? steps : 0))
  }
  return html`<div style="display:grid;grid-template-columns:auto minmax(0,1fr);align-items:stretch;padding:0 3%">
    <div style="display:grid;align-items:center;padding-right:4px;font:700 11px monospace">
      <span style="color:${ink.a}">A</span><span style="color:${ink.b}">B</span>
    </div>
    <svg role="img" viewBox="0 0 384 52" preserveAspectRatio="none"
      aria-label=${'Signal strip, steps ' + (start + 1) + ' to ' + (start + 32)}
      @click=${choose}
      style="width:100%;display:block;height:clamp(44px,11cqw,62px);cursor:${editing ? 'crosshair' : 'default'}">
      ${numbers(32).map(
        i => svg`
        <path d=${'M' + (12 * i) + ' 4v44'} stroke="#6c4a21" stroke-opacity=${i % 4 === 0 ? 0.4 : 0.13}/>
        <rect x=${12 * i + 4} y="1" width="5" height="2.6" rx="1" fill="#735d3e" opacity=".82"/>`,
      )}
      <path d="M0 26h384M0 48h384" stroke="#7c603d" stroke-opacity=".35"/>
      ${hits
        .filter(m => onset(m) + m.length / 100 > start && m.step < start + 32)
        .map(m => {
          const h = 4 + m.velocity / 9
          const x = (onset(m) - start) * 12
          const y = m.voice === 'a' ? 15 : 37
          return svg`<rect x=${x} y=${y - h / 2} width=${Math.max(3.5, m.length * 0.12 - 0.5)} height=${h} rx="2.3"
          fill=${ink[m.voice]} opacity=${m.velocity < 45 ? 0.55 : 1}
          stroke=${sounding(m, tick) ? '#fff' : 'none'} stroke-width="2"/>`
        })}
      ${
        editing && cursor % steps >= start && cursor % steps < start + 32
          ? svg`
        <rect x=${((cursor % steps) - start) * 12} y=${cursor >= steps ? 27 : 5} height="20" width="12"
          stroke="#232124" fill="none" stroke-width="2"/>`
          : null
      }
      ${
        tick >= start && tick < start + 32
          ? svg`
        <path d=${'M' + (tick - start) * 12 + ' 1v49'} stroke="#e43e22" stroke-width="2.5"/>
        <path d=${'M' + (tick - start) * 12 + ' 8l-5 -8h10z'} fill="#e43e22"/>`
          : null
      }
    </svg>
  </div>`
}

function receiver({ patch: p, change }: Face, voice: Voice, hits: Mark[], tick: number) {
  const channel = hits.filter(m => m.voice === voice)
  const current = channel.findLast(m => onset(m) <= tick) ?? channel[0]
  const model = modelAt(p, voice, current?.step ?? Math.floor(tick))
  const key = voice + 'Model'
  return html`<div style="min-width:0;color:${glass[voice]}">
    <div style="display:grid;grid-template-columns:clamp(28px,8cqw,44px) minmax(0,1fr);gap:4px;align-items:center">
      <svg viewBox="0 0 44 44" aria-hidden="true" style="display:block;width:100%">
        <circle cx="22" cy="22" r="21" fill="#08171c" stroke="#987047"/>
        ${numbers(12).map(
          i => svg`<path d="M22 3v6" stroke-width=${i === model ? 4.2 : 2.3}
          transform=${'rotate(' + 30 * i + ' 22 22)'}
          stroke=${i === model ? glass[voice] : i === p[key] ? '#ffefc5' : '#3d575c'}/>`,
        )}
        <text x="22" y="28" text-anchor="middle" fill="currentColor" font-family="monospace"
          font-weight="bold" font-size="17">${voice.toUpperCase()}</text>
      </svg>
      <label style="${label};min-width:0">BASE
        ${selector(voice.toUpperCase() + ' model', models, p[key]!, value => change({ [key]: value }))}
      </label>
    </div>
    <div style="display:flex;gap:1px 10px;flex-wrap:wrap;justify-content:space-between;font:12px/1.4 monospace;padding-top:4px">
      <span>Scan <b>${models[model]}</b></span>
      <span title="Delay as a percentage of one step">Delay <b>${current ? '+' + current.late + '%' : '—'}</b></span>
    </div>
  </div>`
}

function clipEditor({ patch: p, change }: Face) {
  const step = p.cursor! % steps
  const voice = p.cursor! >= steps ? 'b' : 'a'
  const mark = readMark(p, step, voice)
  const edit = (updates: Partial<Mark>) => change(writeMark(p, { ...mark, ...updates }))
  function slider(name: string, value: number, min: number, max: number, apply: (n: number) => void) {
    return html`<label style="min-width:0">${name} <strong style="color:#ffdaa0">${value}</strong>
      <input type="range" style="margin:0;width:100%;height:29px" aria-label=${name} .value=${String(value)}
        min=${min} max=${max} step="1" @input=${(e: Event) => apply((e.currentTarget as HTMLInputElement).valueAsNumber)}/>
    </label>`
  }
  return html`<div style="font:12px/1.4 system-ui;color:#e8f1dd;background:#081d23;border-radius:4px;padding:7px">

    <div style="${two};align-items:center;margin-top:5px">
      ${selector('Clip voice', ['Voice A', 'Voice B'], Number(voice === 'b'), n => change({ cursor: step + n * steps }))}
      ${slider('Step', step + 1, 1, 64, n => change({ cursor: n - 1 + (voice === 'b' ? steps : 0) }))}
      ${slider('Velocity', mark.velocity, 0, 127, n => edit({ velocity: n, length: !mark.velocity && mark.length === 1 ? 75 : mark.length }))}
      ${slider('Length %', mark.length, 1, 300, n => edit({ length: n }))}
      ${slider('Delay %', mark.late, 0, 30, n => edit({ late: n }))}
      <button type="button" @click=${() => edit({ velocity: mark.velocity ? 0 : 98, length: mark.velocity ? mark.length : 100 })}>
        ${mark.velocity ? 'Clear hit' : 'Add hit'}
      </button>
    </div>

  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const tick = Math.max(0, state.tick) % steps
  const hits = transmission(p)
  const lit = hits.filter(m => sounding(m, tick))
  const choices = p.printed ? ['Signal + keys', 'Clip + keys', 'Keys only'] : ['Signal + keys', 'Keys only']
  return html`<div style="display:grid;gap:10px;padding:8px;
    background:linear-gradient(122deg,#1e4348,#142e34 55%,#102429);border-radius:6px;
    border:1px solid #866d48;box-shadow:inset 0 1px #e8ddb153,inset 0 -3px #0005">
    <div style="display:grid;grid-template-columns:minmax(0,2.6fr) repeat(2,minmax(0,1fr));gap:5px;align-items:stretch">
      ${harbor(tick, !!lit.length)}
      ${voices.map(v =>
        paddle(
          state,
          v,
          lit.some(m => m.voice === v),
        ),
      )}
    </div>
    ${band(state, hits, tick)}
    <div style="${two};gap:15px;background:linear-gradient(#a17b48,#a17b48) center/1px 100% no-repeat">
      ${voices.map(v => receiver(state, v, hits, tick))}
    </div>
    <div style="${two};border-top:1px solid #9b8d665f;padding-top:8px">
      ${selector('Playback', choices, p.printed ? p.source! : Number(p.source === 2), n =>
        change({ source: p.printed ? n : n * 2 }),
      )}
      <button type="button" style="background:linear-gradient(#ffe8af,#d7a55c);border:1px solid #ffe1a7;
        color:#332819;box-shadow:0 2px 2px #0009;font:700 12px system-ui;padding:3px"
        title="Print the current signal into the four-bar editor"
        @click=${() => change(printClip(p))}>${p.printed ? 'Replace clip' : 'Print 4 bars'}</button>
    </div>
    ${p.source === 1 ? clipEditor(state) : null}
  </div>`
}
