import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { opalBoard } from '@waterfallmusic/sdk/constellation/opalfall'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

const board = opalBoard()
const colors = ['#92ffd8', '#8de7ff', '#cabbff', '#ffa4db', '#ffb594', '#ffea92', '#d5fc93', '#7df5ff']
const letter = (row: number) => String.fromCharCode(65 + row)
const signed = (value: number) => (value > 0 ? '+' + value : String(value))
const paint = (row: number) => colors[row % colors.length]!
const inset = 'border:1px solid #48405e;border-radius:8px;background:#171427;padding:7px'
const line = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap'
const key =
  'padding:4px 8px;font:bold 12px/1.2 system-ui;min-height:34px;box-shadow:inset 0 1px #fff4,inset 0 -3px #0004'
const mono = 'font:bold 12px/1.4 ui-monospace,monospace'
const rails = 'url(#opal-rail)'
const pearl = 'url(#opal-pearl)'

function glass() {
  return svg`<defs>
    <linearGradient id="opal-rail" x2="90%" y2="80%">
      <stop stop-color="#c484ff"/><stop offset=".18" stop-color="#fff8cb"/>
      <stop offset=".32" stop-color="#fa99d6"/><stop offset=".45" stop-color="#ac89fd"/>
      <stop offset=".6" stop-color="#9dfcf1"/><stop offset=".77" stop-color="#ebffe4"/>
      <stop offset=".9" stop-color="#9fa7ff"/><stop offset="1" stop-color="#ff72d2"/>
    </linearGradient>
    <radialGradient id="opal-sky" cx="50%" cy="90%" r="95%">
      <stop stop-color="#603575"/><stop offset=".45" stop-color="#302350"/><stop offset="1" stop-color="#0c1228"/>
    </radialGradient>
    <radialGradient id="opal-pearl" cx="30%" cy="23%" r="81%">
      <stop stop-color="white"/><stop offset=".2" stop-color="#dbfff1"/>
      <stop offset=".45" stop-color="#90dbe8"/><stop offset=".66" stop-color="#9880d3"/>
      <stop offset=".8" stop-color="#482d79"/><stop offset=".97" stop-color="#ffb8d9"/>
    </radialGradient>
    <linearGradient id="opal-shine" x2="10%" y2="100%">
      <stop stop-color="#fff" stop-opacity=".8"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/>
      <stop offset=".5" stop-color="#130825" stop-opacity=".08"/><stop offset="1" stop-color="#271949" stop-opacity=".45"/>
    </linearGradient>
    <pattern id="opal-dots" width="11" height="11" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r=".8" fill="#c6f7ff" opacity=".28"/>
    </pattern>
  </defs>`
}

function cabinet(tick: number) {
  const sweep = Math.sin((tick * Math.PI) / 2)
  return svg`<g aria-hidden="true">
    <rect x="2" y="2" width="416" height="245" rx="27" fill="url(#opal-sky)" stroke=${rails} stroke-width="4"/>
    <rect x="5" y="6" width="410" height="238" rx="25" fill="url(#opal-dots)"/>
    ${Array.from(
      { length: 17 },
      (_, i) => svg`
      <path d="M210 222L${-250 + 56 * i} ${i < 4 || i > 12 ? 138 : 15}" stroke=${paint(i)} opacity=".10" stroke-width="5"/>`,
    )}
    ${[false, true].map(
      flip => svg`
      <g transform=${flip ? 'translate(420 0) scale(-1 1)' : ''}>
        <path d="M175 232 60 212Q15 202 15 162V55Q15 15 59 15H132L149 34"
          fill="none" stroke="#0d0c22" stroke-width="12" stroke-linecap="round"/>
        <path d="M175 232 60 212Q15 202 15 162V55Q15 15 59 15H132L149 34"
          fill="none" stroke=${rails} stroke-width="4" stroke-linecap="round"/>
        <path d="M30 52H123L140 68V104L111 122L139 146V177L114 200H69L38 179V145L59 122L29 99Z"
          fill="#603881" fill-opacity=".22" stroke="#8860bc" stroke-width="2"/>
        <path d="M28 83Q38 17 94 66T174 101Q186 94 206 80M31 160Q77 218 120 156T208 164"
          fill="none" stroke=${rails} stroke-width="6" opacity=".5"/>
        <path d="m31 29 4 8 9 2-9 4-4 9-3-9-8-4 8-2z" fill="#ffe092"/>
        <path d="m123 27 2 5 6 2-6 2-2 5-3-5-5-2 5-2z" fill="#eab5ff"/>
        ${Array.from(
          { length: 8 },
          (_, i) => svg`<circle cx="16" cy=${64 + i * 14} r="3.1"
          fill=${Math.floor(tick + i) % 4 === 0 ? '#fffed0' : paint(i)} stroke="#523664"/>`,
        )}
        <g transform="translate(91 207) rotate(${15 + (flip ? -1 : 1) * sweep * 9})">
          <path d="M0 -11 87 -5Q98 0 87 6L0 12A12 12 0 0 1 0 -11" fill="#120d24" stroke="#100d24" stroke-width="7"/>
          <path d="M0 -11 87 -5Q98 0 87 6L0 12A12 12 0 0 1 0 -11" fill=${rails} stroke="#fff3dd" stroke-width="2"/>
          <path d="M9 0H78" stroke="#873d86" stroke-width="4" stroke-linecap="round"/>
          <circle r="6" fill=${pearl} stroke="#462456" stroke-width="2"/>
        </g>
      </g>`,
    )}
    <path d="M125 9H295L269 42H151Z" fill="#190f2e" stroke=${rails} stroke-width="3"/>
    <circle cx=${210 + sweep * 12} cy=${218 - 33 * Math.abs(sweep)} r="12" stroke="#100e27" stroke-width="2" fill=${pearl}/>
  </g>`
}

export const face: Draw = ({ patch: p, change, tick }) => {
  const row = p.edit! % p.chords!,
    live = board.chord(p, tick),
    tap = p.tap!
  const pitch = 'pitch' + row + '_' + tap,
    chance = 'chance' + tap
  const active = tap < p.notes!,
    accent = paint(tap)
  const chords = Array.from({ length: p.chords! }, (_, i) => i)
  const sum = chords.reduce((total, i) => total + board.weight(p, row, i), 0)
  const home = p.home! % p.chords!
  const value = (e: Event) => Number((e.currentTarget as HTMLSelectElement | HTMLInputElement).value)
  function choose(i: number) {
    change({ tap: i, notes: Math.max(p.notes!, i + 1) })
  }
  function bumper(i: number) {
    const on = i < p.notes!,
      selected = i === tap,
      tint = paint(i)
    const x = 74 + 90.5 * (i % 4),
      y = i < 4 ? 80 : 159
    const offset = signed(p['pitch' + row + '_' + i]!)
    const odds = p['chance' + i]!
    const caption =
      (on ? 'Edit' : 'Enable through') +
      ' tap ' +
      (i + 1) +
      ', ' +
      offset +
      ' semitones, ' +
      odds +
      '% chance'
    return svg`<g transform="translate(${x} ${y})" role="button" tabindex="0" aria-label=${caption}
        aria-pressed=${String(selected && on)} style="cursor:pointer;touch-action:manipulation"
        @click=${() => choose(i)}
        @keydown=${focusedKey((e: KeyboardEvent) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault()
          e.stopPropagation()
          choose(i)
        })}>
      <title>${caption}</title>
      <circle r="39" fill="transparent"/>
      <circle r="36" cy="3" fill="#070913"/>
      <circle r="35" fill="#211934" stroke=${selected && on ? '#fffcdd' : on ? '#af91d2' : '#5a4a76'}
        stroke-width=${selected && on ? 4 : 1.5}/>
      <circle r="30" fill="#181227" stroke="#433552" stroke-width="4"/>
      ${
        on
          ? svg`<circle r="30" fill="none" stroke=${tint} stroke-width="4" pathLength="100"
        stroke-dasharray="${odds} 100" transform="rotate(-90)"/>`
          : null
      }
      <circle r="24.5" cy="1.5" fill=${on ? tint : '#302a47'} stroke="#100b23" stroke-width="1.5"/>
      <circle r="24.5" cy="-1.5" fill=${on ? 'url(#opal-shine)' : '#332942'}/>
      <path d="M-18 -12Q-7 -27 11 -19" stroke="#fff" opacity=${on ? 0.82 : 0.25} stroke-width="2.5" fill="none"/>
      <text y="8" text-anchor="middle" font-weight="900" font-size="22" fill=${on ? '#150f27' : '#b3a6c8'}>
        ${on ? offset : '＋'}</text>
      <rect x="-11" y="-40" width="22" height="17" rx="7" fill=${on ? tint : '#39334d'} stroke="#1b1131" stroke-width="2"/>
      <text text-anchor="middle" y="-26.5" font-size="15" font-weight="900" fill=${on ? '#170e2b' : '#e8e2f6'}>${i + 1}</text>
    </g>`
  }
  function slider(label: string, name: string, min: number, max: number, reading: string) {
    return html`<label style="display:grid;gap:5px;grid-template-columns:auto minmax(0,1fr) 5ch;align-items:center;${mono}">
      ${label}
      <input type="range" min=${min} max=${max} step="1" .value=${String(p[name])}
        aria-label=${'Tap ' + (tap + 1) + (name === pitch ? ' pitch in chord ' + letter(row) : ' chance')}
        aria-valuetext=${reading} style="width:100%;margin:0;height:28px;accent-color:${accent}"
        @input=${(e: Event) => change({ [name]: value(e) })}/>
      <output style="text-align:right;color:${accent}">${reading}</output>
    </label>`
  }
  function weight(to: number) {
    const score = board.weight(p, row, to)
    const weighted = sum ? score / sum : Number(to === row)
    const percent = Math.round((100 - p.bias!) * weighted + (to === home ? p.bias! : 0))
    const label = 'Transition weight from ' + letter(row) + ' to ' + letter(to)
    return html`<label style="display:grid;gap:2px;min-width:0;align-items:center;${mono};color:${paint(to)}">
      <span style="display:flex;gap:1ch">${letter(to)} <span>${percent}%</span></span>
      <input aria-label=${label} aria-valuetext=${score + ' of 9, ' + percent + '% chance'} title=${label + ' · ' + score + ' / 9'} type="range"
        style="accent-color:${paint(to)};width:100%;height:28px;margin:0" min="0" max="9" step="1"
        .value=${String(score)} @input=${(e: Event) => change(board.setWeight(p, row, to, value(e)))}>
    </label>`
  }
  function next() {
    const seed = (p.seed! + 1) % 1000
    const to = board.next(p, live, seed)
    change({ walk: 0, home: to, edit: to, seed })
  }
  return html`<div style="display:grid;gap:7px;color:#f5edff;min-width:0;font:12px/1.4 system-ui">
    <svg viewBox="0 0 420 249" role="group" aria-label="Echo bumpers"
      style="display:block;width:100%;max-width:530px;height:auto;margin:auto;font-family:ui-monospace,monospace">
      ${glass()}${cabinet(tick)}
      <g font-size="17" font-weight="900" text-anchor="middle">
        <text x="80" y="38" fill="#ffecaf">${p.notes ? p.notes + ' TAP' + (p.notes === 1 ? '' : 'S') : 'PLAIN'}</text>
        <text x="210" y="32" font-size="21" letter-spacing="2" fill=${paint(live)}>CHORD ${letter(live)}</text>
        <text x="340" y="38" font-size=${p.algorithm ? 14 : 15} fill="#ffecaf">${p.algorithm ? 'SPECTRAL' : 'DOPPLER'}</text>
      </g>
      ${colors.map((_, i) => bumper(i))}
    </svg>
    <div style="${line};justify-content:space-between">
      <button type="button" style="${key};flex:1;background:${p.latch ? '#8bf8df' : '#163344'};color:${p.latch ? '#102434' : '#e1faff'};border-color:#4a928f"
        aria-pressed=${String(!!p.latch)} @click=${() => change({ latch: 1 - p.latch! })}>
        ${p.latch ? 'Release loop' : 'Latch interval'}</button>
      <button type="button" style="${key};flex:1;background:#491e3b;color:#ffccd3;border-color:#9a4970"
        aria-label="Clear echoes and latch memory" title="Clear echoes and latch memory" @click=${() => change({ latch: 0, panic: (p.panic! + 1) % 256 })}>
        Clear echoes</button>
    </div>
    <div style="${inset}">
      <div style="${line};justify-content:space-between">
        <label style="${line};flex:1">Edit
          <select style="padding:3px;flex:1" aria-label="Edit chord"
            @change=${(e: Event) => change({ edit: value(e) })}>
            ${chords.map(i => html`<option value=${i} .selected=${i === row}>${letter(i)}</option>`)}
          </select>
        </label>
        <button type="button" style="${key}" title="Play this chord and stop Walk" aria-label=${'Hold ' + letter(row) + ' and stop Walk'}
          aria-pressed=${String(!p.walk && row === home)}
          @click=${() => change({ walk: 0, home: row })}>Hold ${letter(row)}</button>
        <button type="button" style="${key}" title="Hold the next chord and stop Walk" aria-label="Next chord and stop Walk" @click=${next}>Next</button>
      </div>
      ${
        active
          ? html`
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:0 12px;margin-top:6px">
          ${slider('Pitch ' + (tap + 1), pitch, -24, 24, signed(p[pitch]!) + 'st')}
          ${slider('Chance', chance, 0, 100, p[chance]! + '%')}
        </div>`
          : html`<div style="margin:8px 0;color:#c8bad9">${p.notes ? 'Inactive tap' : 'Plain delay'}</div>`
      }
    </div>
    <div style="${inset}">
      <div style="${line};justify-content:space-between">
        <label style="${line};flex:1">Walk
          <select style="padding:4px;flex:1" aria-label="Change chord every"
            @change=${(e: Event) => change({ walk: value(e) })}>
            ${['Hold', '2 steps', '4 steps', '8 steps', '16 steps', '32 steps'].map(
              (label, i) => html`<option value=${i} .selected=${i === p.walk}>${label}</option>`,
            )}
          </select>
        </label>
        <label style="${line}">Repeat ${letter(row)}
          <select style="padding:3px" aria-label=${'Repeat chord ' + letter(row)}
            @change=${(e: Event) => change({ ['repeat' + row]: value(e) })}>
            ${colors.map((_, i) => html`<option value=${i + 1} .selected=${p['repeat' + row] === i + 1}>${i + 1}×</option>`)}
          </select>
        </label>
      </div>
      <div style="${line};margin:7px 0 2px;justify-content:space-between;color:#d9cce9">
        <strong>Odds from ${letter(row)}</strong><span>Home ${letter(home)} · ${p.bias}% bias</span>
      </div>
      <div style="display:grid;gap:4px 12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))">
        ${chords
          .filter(i => i % 2 === 0)
          .map(
            i => html`<div style="display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))">
          ${chords.slice(i, i + 2).map(weight)}
        </div>`,
          )}
      </div>
    </div>
  </div>`
}
