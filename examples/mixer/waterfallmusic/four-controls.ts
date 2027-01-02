import { knobKey, knobTurn } from '@waterfallsim/studio/ui/knob-response'
import type { TapeEffects } from '@waterfallmusic/sdk/tape-panel'
import { html, svg, render as draw } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/lcd-range'
import {
  RATE,
  makeBank,
  clamp,
  eqBands,
  db,
  parts,
  labels,
  eqNames,
  compNames,
  tapes,
  tapeStocks,
  studioStock,
  valves,
  type FourStrip,
  type FourConfig,
} from '@waterfallmusic/sdk/four-model'

interface FourHost {
  readonly root: ShadowRoot
  readonly cfg: FourConfig
  readonly bank: FourStrip[]
  tell(text: string): void
  sync(): void
  invalidate(): void
  push(index?: number, mixOnly?: boolean): void
}
const options = {
  eq: [
    'Flat signal path',
    '100 Hz and 10 kHz shelves • swept mid',
    'Two shelves • no mid band',
    'Drag all three bands • variable Q',
  ],
  comp: [
    'No gain reduction',
    'Transparent peak control',
    'Soft attacks • long memory',
    'Fast clamp • sharp transients',
    'Firm bus compression',
    'Soft knee • rising ratio',
    'Slow detector • warm color',
    'Iron and diode texture',
    'Firm RMS response',
    'Fast recovery • pump',
    'Dual response • level and peaks',
    'Fast feedback • catches attacks',
    'Longer hold • mix cohesion',
    'Harder hits sharpen the knee',
  ],
  tube: ['No tube stage', 'Earlier breakup • strong harmonics', 'Extra headroom • subtle color'],
  tape: [
    'Bypass the complete tape stage',
    '15 ips • thick low end',
    '15 ips • rounder attacks',
    '30 ips • gentle saturation',
    '15 ips • narrow-track color',
    '3¾ ips • four-track cassette',
    'Digital tape • 48 kHz DAT',
  ],
  stock: [
    'Follow the tape machine',
    'Soft saturation curve',
    'Earlier saturation • dense mids',
    'More headroom • clearer hits',
    'Clear detail • rounded peaks',
    'More harmonics • softer highs',
  ],
}
const namesByKey = {
  eq: eqNames,
  comp: compNames,
  tube: valves,
  tape: tapes,
  stock: tapeStocks,
}
const verbs = [
  ['Short room', 'Tight space • keeps attacks clear', 0.72, 0.42],
  ['Tile', 'Bright early reflections', 0.59, 0.83],
  ['Stairwell', 'Sharp slap with an extended tail', 0.81, 0.74],
  ['Hollow tank', 'Dark and metallic', 0.86, 0.29],
  ['Underpass', 'Low, slow reflections', 0.89, 0.19],
  ['Ice hall', 'Long, bright wash', 0.915, 0.65],
  ['Bloom', 'Soft, hazy finish', 0.93, 0.25],
] as const
const parallels = [
  ['Punch', '+12 dB • 75 ms • snappy attacks', 'Punch', 12, 75, -9],
  ['Feather', '+5 dB • 180 ms • a subtle lift', 'Adaptive', 5, 180, -8],
  ['Weight', '+14 dB • 225 ms • thicker lows', 'Classic', 14, 225, -11],
  ['Fast clamp', '+18 dB • 40 ms • hard edge', 'Punch', 18, 40, -12],
  ['Pump', '+21 dB • 340 ms • slow recovery', 'Classic', 21, 340, -14],
  ['Brickwall', '+24 dB • 55 ms • dense, flat peaks', 'Adaptive', 24, 55, -10],
] as const

type Model = keyof typeof options
type Item = [name: string, detail: string, group: string]
type EqMemory = Pick<FourStrip, 'lf' | 'mf' | 'hf' | 'q' | 'lo' | 'mid' | 'hi'>
const flat: EqMemory = { lf: 100, mf: 1000, hf: 10000, q: 0.9, lo: 0, mid: 0, hi: 0 }
const level = (value: number) => (value > 0 ? db(value).toFixed(1) + ' dB' : '−∞ dB')
const amount = (value: number) => (value ? Math.round(value * 100) + '%' : 'Off')
const arrow = (e: KeyboardEvent, action: (direction: number) => void) => {
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  e.stopPropagation()
  action(e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1)
}

// The closed selector draws just the current sound. The list creates the other pictures on demand.
function soundPicture(model: Model | 'space' | 'parallel', i: number) {
  const body = () => {
    if (model === 'space' || model === 'parallel') {
      const reverb = model === 'space'
      const decay = reverb ? verbs[i]![2] : 1 - parallels[i]![3] / 32
      return svg`<path d="M2 20H38" stroke="#586d7b"/>
        ${Array.from(
          { length: 9 },
          (
            _,
            j,
          ) => svg`<path d="M${4 + 4 * j} 20v${-Math.round(16 * (reverb ? decay ** j : Math.min(decay, 0.5 + 0.5 * Math.cos(j * 3.25))))}"
        stroke=${reverb ? '#8edbca' : '#ffbc75'} stroke-width="2.6"/>`,
        )}`
    }
    if (
      (!i && model !== 'stock') ||
      (model === 'stock' && i === tapeStocks.length) ||
      (model === 'tape' && i === 7)
    )
      return svg`<path d="M4 12H36m-6 -5 6 5-6 5" stroke="#99b1bf" fill="none" stroke-width="1.7"/>`
    if (model === 'eq')
      return svg`<path d="M3 12H37" stroke="#506372"/>
        <path d=${['', 'M3 6H9Q12 6 13 12Q19 23 25 12Q27 7 31 7H37', 'M3 6H9Q13 6 15 12H25Q27 18 31 18H37', 'M3 13Q7 3 11 11T20 11T29 10T37 13'][i]}
          stroke="#f6bc75" stroke-width="2" fill="none"/>`
    if (model === 'tube')
      return svg`<rect x="13" y="3" width="14" height="16" rx="5" fill="#253c49" stroke="#c4d6d9"/>
        <path d="M16 19V22M20 19V22M24 19V22" stroke="#f4dfaf"/><path d="M16 15L18 8L22 15L24 8" stroke=${i === 1 ? '#ff835e' : '#ffd280'} stroke-width="2" fill="none"/>`
    if (model === 'comp')
      return svg`<path d="M5 3V20H36" stroke="#526875" fill="none"/><path d="M6 20L33 3" stroke="#476074" stroke-dasharray="2 2"/>
        <path d="M6 20L19 12Q23 10 34 9" stroke="#8bd8cc" stroke-width="2" fill="none"/>`
    if (model === 'tape' && i < 5)
      return svg`<rect x="2" y="2" width="36" height="20" rx="2" fill=${['', '#75787a', '#476975', '#6b5745', '#454e61'][i]}/>
        <path d="M5 10L12 20H28L35 10" fill="none" stroke="#201b18" stroke-width="2"/>
        ${[12, 28].map(
          x => svg`<circle cx=${x} cy="10" r="7" fill="#d7d6c9" stroke="#19232c"/>
          <circle cx=${x} cy="10" r="3" fill="#22333f" stroke="#656560"/>`,
        )}`
    const digital = model === 'tape' ? i === 6 : i === tapeStocks.length + 1
    return svg`<rect x="3" y="2" width="34" height="20" rx="3" fill=${digital ? '#9cb5c8' : model === 'tape' ? '#fc4986' : ['#cfccb3', '#93dcbd', '#d6986c', '#e8bf64', '#77d6df', '#f38459'][i]}/>
      <rect x="7" y="6" width="26" height="9" rx="4" fill="#191b22"/>
      <path d="M9 22L12 18H28L31 22" fill="#303541"/>
      <circle cx="12" cy="10.5" r="2.6" fill="#ece2c7"/><circle cx="28" cy="10.5" r="2.6" fill="#ece2c7"/>`
  }
  return html`<svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true">
    <rect width="40" height="24" rx="3" fill="#0c1721"/>${body()}</svg>`
}

function dropdown(
  id: string,
  label: string,
  items: Item[],
  choice: number,
  model: Model | 'space' | 'parallel',
  pick: (n: number) => void,
  locked = false,
) {
  const [text, detail] = items[choice]!
  const rows = () =>
    items.map(([label, detail, group], i) => ({
      id: String(i),
      label,
      detail,
      group,
      preview: soundPicture(model, i),
      reselect: true,
    }))
  return html`<music-dropdown data-tape id=${id} .label=${label} .rows=${rows}
    .value=${String(choice)} .text=${text} .disabled=${locked}
    .hint=${locked ? 'Parallel tape bypassed to keep the dry path aligned' : label + ' · ' + detail}
    @drop-choose=${(event: CustomEvent<string>) => {
      event.stopPropagation()
      const id = Number(event.detail)
      if (!locked && items[id]) pick(id)
    }}>
    ${guard([model, choice], () => html`<i slot="icon" aria-hidden="true">${soundPicture(model, choice)}</i>`)}
  </music-dropdown>`
}
function group(key: Model, n: number) {
  if (!n && key !== 'stock') return 'Bypass'
  switch (key) {
    case 'comp':
      return n <= 7 ? 'Circuits' : 'Hardware voices'
    case 'tape':
      return n < 5 ? 'Open reel' : n === 5 ? 'Cassette' : 'Digital'
    case 'eq':
      return n === 3 ? 'Waterfall' : 'Cassette'
    case 'stock':
      return n >= studioStock ? 'Calibrated' : 'Coating'
    case 'tube':
      return 'Valves'
  }
}

const parameters = [
  ['heat', 'Valve drive dB', 0, 36, 0.5, 'tube'],
  ['cathode', 'Cathode %', 50, 200, 1, 'tube'],
  ['sag', 'Valve sag %', 0, 100, 1, 'tube'],
  ['ratio', 'Ratio', 1, 16, 0.5, 'comp'],
  ['attack', 'Attack ms', 0.5, 80, 0.5, 'comp'],
  ['q', 'Mid Q', 0.2, 6, 0.1, 'eq'],
  ['drive', 'Saturation ×', 0, 2, 0.02, 'tape'],
  ['wow', 'Motion ×', 0, 2, 0.02, 'tape'],
  ['bias', 'Bias %', -100, 100, 1, 'tape'],
  ['wear', 'Wear %', 0, 100, 1, 'tape'],
] as const
const sendRows = [
  ['a', 'Reverb', 'saveda', 0.45],
  ['b', 'Parallel', 'savedb', 0.85],
] as const
const decayTime = (percent: number) => (-0.135 / Math.log10(percent / 100)).toFixed(1)
const driveDb = (db: number) => '+' + db
const monitors = [
  'Full mix · four tracks plus both returns.',
  'Reverb only · room without the dry tracks.',
  'Parallel only · limited copy.',
  'Dry tracks · both effects removed from monitoring.',
]
const knobs = [
  ['hi', 'HIGH', -10, 10, '#eda75e'],
  ['mf', 'FREQ', 250, 5000, '#e48961'],
  ['mid', 'MID', -12, 12, '#efab60'],
  ['lo', 'LOW', -10, 10, '#efad65'],
  ['sq', 'COMP', 0, 1, '#8ec7d5'],
  ['pan', 'PAN', -1, 1, '#82c7a6'],
] as const
const gainKeys = ['lo', 'mid', 'hi'] as const
const frequencyKeys = ['lf', 'mf', 'hf'] as const
const logX = (frequency: number) => Math.log10(frequency / 20) / 3
const dbY = (gain: number) => 0.5 - gain / 30

/** Capture only the pointer which started this drag. A second finger can turn another dial. */
export function gesture(
  el: HTMLElement,
  begin: (e: PointerEvent) => void,
  move: (e: PointerEvent) => void,
  up = () => {},
  sampleRelease = true,
) {
  let id: number | undefined
  let x = 0,
    y = 0
  const end = (event: PointerEvent | FocusEvent) => {
    if (id === undefined || ('pointerId' in event && event.pointerId !== id)) return
    id = undefined
    window.removeEventListener('blur', end)
    try {
      if (
        sampleRelease &&
        'pointerId' in event &&
        event.type === 'pointerup' &&
        (event.clientX !== x || event.clientY !== y)
      )
        move(event)
    } finally {
      up()
    }
  }
  el.onpointerdown = e => {
    if (id !== undefined || e.button !== 0) return
    e.preventDefault()
    id = e.pointerId
    x = e.clientX
    y = e.clientY
    el.setPointerCapture(id)
    window.addEventListener('blur', end)
    begin(e)
  }
  el.onpointermove = e => {
    if (e.pointerId !== id) return
    x = e.clientX
    y = e.clientY
    move(e)
  }
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = end
}

export function fourControls(host: FourHost) {
  const { root } = host
  const el = (id: string) => root.getElementById(id) as HTMLElement
  const editor = el('channel') as HTMLDetailsElement
  const savedEQ = new WeakMap<FourStrip, Map<number, EqMemory>>()
  const lastAnalog = new WeakMap<FourStrip, number>()
  let active = 6
  let selected = 1

  function setSound(i: number, key: Model, n: number) {
    const s = host.bank[i]!
    if (key === 'eq' && n !== s.eq) {
      const saved = savedEQ.get(s) ?? new Map<number, EqMemory>()
      const { lf, mf, hf, q, lo, mid, hi } = s
      saved.set(s.eq, { lf, mf, hf, q, lo, mid, hi })
      savedEQ.set(s, saved)
      if (n) Object.assign(s, saved.get(n) ?? flat)
    }
    if (key === 'comp' && n && !s.sq) s.sq = 0.52
    active = i
    const all = i === 6 && key === 'tape' && n === tapes.length
    if (all) {
      for (const channel of host.bank) channel.tape = 0
      host.tell('Tape stages bypassed on all seven channels.')
    } else if (key === 'stock' && n === tapeStocks.length) {
      s.tape = 0
      host.tell(parts[i] + ' · Tape bypassed')
    } else {
      if (key === 'stock' && (!s.tape || s.tape === 6)) s.tape = lastAnalog.get(s) ?? 5
      if (key === 'tape' && n > 0 && n !== 6) lastAnalog.set(s, n)
      s[key] = n
      host.tell(parts[i] + ' · ' + namesByKey[key][n] + ' · ' + options[key][n])
    }
    host.push(all ? undefined : i)
    render()
  }

  function unit(i: number, key: Model, title: string, id: string) {
    const s = host.bank[i]!
    const items: Item[] = namesByKey[key].map((name, n) => [name, options[key][n]!, group(key, n)])
    if (key === 'tape' && i === 6)
      items.push(['No tape anywhere', 'Turn off every tape insert on this desk', 'Clean'])
    let value = s[key]
    if (key === 'stock') {
      items.push(['None', 'Bypass the complete tape stage', 'Clean'])
      if (!s.tape) value = tapeStocks.length
      else if (s.tape === 6) {
        value = tapeStocks.length + 1
        items.push(['Digital', 'Switch stock to return to analog', 'DAT'])
      } else items[0]![0] = 'Auto · ' + ([1, 3].includes(s.tape) ? 'High output' : 'Ferric')
    }
    const locked = i === 5 && (key === 'tape' || key === 'stock')
    const menu = dropdown(
      id,
      parts[i] + ' ' + title,
      items,
      value,
      key,
      n => {
        if (n !== tapeStocks.length + 1 || key !== 'stock') setSound(i, key, n)
      },
      locked,
    )
    return html`<div class="unit"><span>${title}</span>${menu}</div>`
  }

  function detail() {
    host.invalidate()
    el('channelName').textContent =
      (active < 4 ? parts[active] : active === 6 ? 'Stereo mix' : labels[active] + ' return') + ' sound'
    const channel = host.bank[active]!
    canvas.hidden = !channel.eq
    draw(
      html`
      ${unit(active, 'tube', active === 6 ? 'Post valve' : 'Pre valve', 'seltube')}
      ${unit(active, 'eq', 'EQ model', 'seleq')}${unit(active, 'comp', 'Compressor', 'selcomp')}
      ${unit(active, 'tape', 'Tape machine', 'seltape')}${unit(active, 'stock', 'Tape type', 'selstock')}`,
      el('settings'),
    )
    // Keep the native drag and its readout together. Changing the strip or
    // cassette ends the old gesture before it can write to the new channel.
    const sliders = parameters.map(([key, label, min, max, step, model]) => {
      const disabled =
        model === 'eq'
          ? channel.eq !== 3
          : model === 'tape'
            ? !channel.tape || channel.tape === 6
            : !channel[model]
      if (disabled) return null
      const value = String(channel[key])
      return html`<label><span>${label} · <output .value=${live(value)}></output></span>
        <input type="range" data-response="slider" min=${min} max=${max} step=${step} .value=${live(value)}
          @input=${(e: Event) => {
            if (channel !== host.bank[active]) return
            const slider = e.currentTarget as HTMLInputElement
            channel[key] = slider.valueAsNumber
            slider.parentElement!.querySelector('output')!.value = String(channel[key])
            host.push(active)
          }}></label>`
    })
    draw(keyed(channel, sliders), el('params'))
  }

  function updateMonitor() {
    el('fx').dataset.monitor = String(host.cfg.solo)
    for (const key of Array.from(el('fx').querySelectorAll<HTMLButtonElement>('[data-solo]'))) {
      const on = Number(key.dataset.solo) === host.cfg.solo
      key.classList.toggle('on', on)
      key.setAttribute('aria-pressed', String(on))
    }
  }

  function monitor(n: number) {
    const mode = host.cfg.solo === n ? 0 : n
    host.cfg.solo = mode
    host.sync()
    updateMonitor()
    host.tell(monitors[mode]!)
  }

  function returnLevel(b: number) {
    const [key] = sendRows[b]!
    const s = host.bank[4 + b]!
    if (s.mute) return 'Muted'
    if (!s.level) return 'Fader down'
    let routed = false
    for (let i = 0; i < 4; i++) {
      const track = host.bank[i]!
      if (!track[key]) continue
      if (track.level && !track.mute) return level(s.level)
      routed = true
    }
    return routed ? 'Tracks muted' : 'No sends'
  }

  function sends(b: number) {
    const [key, title, saved, initial] = sendRows[b]!
    const s = host.bank[4 + b]!
    const sources = host.bank.slice(0, 4)
    const presets = b ? parallels : verbs
    const items: Item[] = presets.map(([name, detail], j) => [
      name,
      detail,
      b ? (j < 3 ? 'Parallel limiter' : 'Heavy limiting') : j < 3 ? 'Small spaces' : 'Long tails',
    ])
    const menu = dropdown('fxmenu' + key, title + ' preset', items, s.fx, b ? 'parallel' : 'space', n => {
      s.fx = n
      if (b) {
        const [, , algo, push, release, ceiling] = parallels[n]!
        Object.assign(s, { algo, push, release, ceiling })
      } else {
        const [, , decay, tone] = verbs[n]!
        Object.assign(s, { decay, tone })
      }
      host.push(4 + b)
      refreshSends()
      host.tell(title + ' · ' + presets[n]![1])
    })
    const trim = (event: CustomEvent<number>) => {
      if (b) s.push = event.detail
      else s.decay = event.detail / 100
      host.push(4 + b)
    }
    return html`<div class="sendbox fx${key}" role="group" aria-label=${b ? 'B · Parallel limiter' : 'A · Reverb'}>
      <div class="bushead"><strong>${b ? 'Parallel limiter' : title}</strong>${menu}
        <output id="wet${key}" .textContent=${live('Return · ' + returnLevel(b))}></output>
      </div>
      ${sources.map((u, i) => {
        const val = u[key]
        const change = (v: number) => {
          if (u !== host.bank[i] || u[key] === v) return
          const enabled = !!u[key]
          u[key] = v
          host.push(i, true)
          // The fader owns its moving readout. Update the matrix when routing changes.
          if (enabled !== !!v) refreshSends()
          const status = s.mute
            ? ' · Return muted'
            : !s.level
              ? ' · Raise ' + title + ' fader'
              : u.mute
                ? ' · Track muted'
                : ''
          host.tell(parts[i] + ' · ' + title + ' ' + amount(v) + status)
        }
        return html`<div class="send">
          <button id="add${key}${i}" aria-label="${parts[i]} send to ${title}"
            aria-pressed=${val > 0} title=${val ? 'Turn off this send' : 'Send ' + parts[i] + ' to ' + title}
            @click=${() => {
              if (u[key]) u[saved] = u[key]
              change(u[key] ? 0 : u[saved] || initial)
            }}>${parts[i]}</button>
          <music-lcd-range id="kn${key}${i}" label="${parts[i]} ${title} amount"
            .value=${live(Math.round(val * 100))}
            @lcd-input=${(e: CustomEvent<number>) => change(e.detail / 100)}></music-lcd-range>
        </div>`
      })}
      <div class="trim">
        <b>${b ? 'Limiter drive' : 'Reverb decay'}</b>
        <music-lcd-range id=${b ? 'push' : 'decay'} label=${b ? 'Parallel drive' : 'Reverb decay'}
          .min=${b ? 0 : 25} .max=${b ? 24 : 93} .step=${0.5} .unit=${b ? 'dB' : 's'}
          .value=${live(b ? s.push : s.decay * 100)} .format=${b ? driveDb : decayTime}
          @lcd-input=${trim}></music-lcd-range>
      </div>
    </div>`
  }

  function refreshSends() {
    draw(
      html`<div class="fxhead"><strong>Effect sends</strong>
        <div class="audition" role="group" aria-label="Monitor effects">
          <span>Listen</span>
          <button data-solo="0" @click=${() => monitor(0)}>Full mix</button>
          <button data-solo="3" @click=${() => monitor(3)}>Dry</button>
          <button data-solo="1" id="soloa" aria-label="Reverb only" @click=${() => monitor(1)}>A only</button>
          <button data-solo="2" id="solob" aria-label="Parallel limiter only" @click=${() => monitor(2)}>B only</button>
        </div>
      </div>
      ${sends(0)}${sends(1)}`,
      el('fx'),
    )
    updateMonitor()
  }

  function clearRepeat() {
    if (!host.cfg.rep) return
    host.cfg.rep = false
    paintMods()
    host.sync()
  }
  const effects = el('retro') as TapeEffects
  effects.addEventListener('tape-effects-change', () => host.sync())
  function paintMods() {
    effects.cfg = host.cfg
    effects.requestUpdate()
  }

  function select(i: number) {
    active = i
    el('strips')
      .querySelectorAll('.strip')
      .forEach((strip, k) => {
        strip.classList.toggle('sel', k === active)
        strip.querySelector('.tag')!.setAttribute('aria-pressed', String(k === active))
      })
    detail()
  }
  const defaults = makeBank(false)
  function rotary(i: number, [key, label, low, high, color]: (typeof knobs)[number]) {
    const s = host.bank[i]!
    const full = key === 'mf' && s.eq === 3
    const min = full ? 30 : low,
      max = full ? 18000 : high
    const disabled =
      key !== 'sq' && key !== 'pan' && (!s.eq || (s.eq === 2 && (key === 'mf' || key === 'mid')))
    const scale = (value = s[key]) =>
      key === 'mf' ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min)
    const style = '--ink:' + color + ';--turn:' + (clamp(scale(), 0, 1) * 280 - 140) + 'deg'
    function turn(knob: HTMLElement, n: number) {
      if (s !== host.bank[i]) return
      if (disabled) {
        host.tell('Choose an EQ with this band.')
        return
      }
      const enable = !s.comp && key === 'sq'
      if (enable) {
        s.comp = 3
        if (active === i) detail()
      }
      const v = clamp(n, 0, 1)
      const next =
        key === 'mf' ? Math.round(min * (max / min) ** v) : Number((min + v * (max - min)).toFixed(2))
      if (!enable && s[key] === next) return
      s[key] = next
      knob.style.setProperty('--turn', v * 280 - 140 + 'deg')
      knob.ariaValueNow = String(s[key])
      const output =
        key === 'mf'
          ? s[key] + ' Hz'
          : key === 'sq'
            ? s.sq
              ? (-6 - 52 * s.sq).toFixed(1) + ' dB threshold'
              : 'Off'
            : key === 'pan'
              ? String(s.pan)
              : s[key] + ' dB'
      host.tell(labels[i] + ' · ' + label + '  ' + output)
      host.push(i, key === 'pan')
    }
    function bind(element?: Element) {
      if (!element) return
      const knob = element as HTMLElement
      let y = 0,
        base = 0
      let sweep: ReturnType<typeof knobTurn>
      const domain = { min, max, step: key === 'mf' ? 1 : 0.01, unit: key === 'mf' ? 'Hz' : '' }
      gesture(
        knob,
        e => {
          if (active !== i) select(i)
          y = e.clientY
          base = scale()
          // The printed frequency dial already measures octaves. Turn on its
          // own scale and keep real Hz for the arrow keys.
          sweep =
            key === 'mf'
              ? knobTurn(knob, e, base, { min: 0, max: 1, step: 0.001 })
              : knobTurn(knob, e, s[key], domain)
        },
        e => {
          if (!sweep) return turn(knob, base + (y - e.clientY) / 140)
          const n = sweep(e)
          if (n !== undefined) turn(knob, key === 'mf' ? n : scale(n))
        },
      )
      knob.ondblclick = () => {
        const reset = defaults[i]![key]
        turn(knob, scale(reset))
      }
      knob.onkeydown = e => {
        if (knobKey(knob, e, s[key], domain, n => turn(knob, scale(n)))) e.stopPropagation()
        else arrow(e, direction => turn(knob, scale() + direction * 0.02))
      }
    }
    return html`<div ${ref(bind)} class="rot" role="slider" tabindex="0" aria-label="${labels[i]} ${label}"
      aria-valuenow=${live(String(s[key]))} aria-valuemin=${min} aria-valuemax=${max} aria-disabled=${disabled}
      data-key=${key} data-i=${i} style=${live(style)}><i class="dial"></i><span>${label}</span></div>`
  }

  function render() {
    draw(
      html`${unit(6, 'tape', 'Tape machine', 'mainTape')}${unit(6, 'stock', 'Tape type', 'mainStock')}
      ${unit(6, 'tube', 'Post valve', 'mainTube')}`,
      el('post'),
    )
    draw(
      host.bank.map((s, i) => {
        const mark = i < 4 ? '#d5e1e1' : i === 6 ? '#ff997b' : i === 5 ? '#ffbd70' : '#91dac1'
        const mute = () => {
          if (s !== host.bank[i]) return
          s.mute = !s.mute
          host.push(i, true)
          const button = el('strips').querySelector<HTMLButtonElement>('.mute[data-i="' + i + '"]')!
          button.classList.toggle('on', s.mute)
          button.setAttribute('aria-pressed', String(s.mute))
          refreshSends()
        }
        const fader = (e: Event) => {
          if (s !== host.bank[i]) return
          const raised = !!s.level
          s.level = (e.currentTarget as HTMLInputElement).valueAsNumber
          host.push(i, true)
          if (i < 4 && raised !== !!s.level) refreshSends()
          if (i === 4 || i === 5) el(i === 4 ? 'weta' : 'wetb').textContent = 'Return · ' + returnLevel(i - 4)
          host.tell(labels[i] + ' level · ' + level(s.level))
        }
        return html`<div class=${live('strip' + (i >= 4 ? ' ret' : '') + (active === i ? ' sel' : ''))} style="--mark:${mark}">
        <button class="tag" data-i=${i} aria-pressed=${live(String(active === i))} @click=${() => {
          select(i)
          editor.open = true
          editor.scrollIntoView({ block: 'nearest' })
        }}>${labels[i]}</button>
        <div class="group">${knobs.slice(0, 4).map(k => rotary(i, k))}</div>
        ${rotary(i, knobs[4])}<div class="lamp"><i id="gr${i}"></i></div>${rotary(i, knobs[5])}
        <button data-i=${i} class=${live(s.mute ? 'mute on' : 'mute')} aria-pressed=${live(String(s.mute))}
          aria-label="Mute ${parts[i]}" @click=${mute}>MUTE</button>
        <div class="fader"><input id="f${i}" aria-label="${labels[i]} level" type="range" data-response="slider" min="0" max="1.4"
          step=".01" .value=${live(String(s.level))} @input=${fader}><div class="bar"><i id="m${i}"></i></div></div>
        <div class="name">${parts[i]}</div>
      </div>`
      }),
      el('strips'),
    )
    refreshSends()
    detail()
  }

  const canvas = el('graph') as HTMLCanvasElement
  let moving: { strip: FourStrip; eq: number } | undefined
  gesture(
    canvas,
    e => {
      const r = canvas.getBoundingClientRect(),
        s = host.bank[active]!
      if (!s.eq) return
      let best = 22
      for (const [j, key] of frequencyKeys.entries()) {
        if (j === 1 && s.eq === 2) continue
        const distance = Math.hypot(
          e.clientX - r.x - logX(s[key]) * r.width,
          e.clientY - r.y - dbY(s[gainKeys[j]!]) * r.height,
        )
        if (distance < best) {
          best = distance
          selected = j
          host.invalidate()
          moving = { strip: s, eq: s.eq }
        }
      }
    },
    e => {
      const s = host.bank[active]!
      if (!moving || moving.strip !== s || moving.eq !== s.eq) return
      const r = canvas.getBoundingClientRect()
      const hz = frequencyKeys[selected]!,
        gain = gainKeys[selected]!
      const previousHz = s[hz],
        previousGain = s[gain]
      const f = Math.round(20 * 1000 ** clamp((e.clientX - r.x) / r.width, 0.01, 0.992))
      if (s.eq === 3) s[hz] = clamp(f, 30, 18000)
      else if (selected === 1) s.mf = clamp(f, 250, 5000)
      const max = selected === 1 ? 12 : 10
      s[gain] = Number(clamp(30 * (0.5 - (e.clientY - r.y) / r.height), -max, max).toFixed(1))
      // In particular, moving along a fixed shelf does not edit its frequency.
      if (s[hz] === previousHz && s[gain] === previousGain) return
      host.push(active)
      host.tell(labels[active] + ' · ' + s[hz] + ' Hz   ' + s[gain] + ' dB')
    },
    () => {
      if (!moving) return
      moving = undefined
      render()
    },
  )

  // The curve needs a fresh frequency response only when the EQ or the plot size changes.
  let previous = ''
  function graph() {
    if (!editor.open || canvas.hidden) return
    const s = host.bank[active]!
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const current = [w, h, s.eq, s.q, s.lo, s.mid, s.hi, s.lf, s.mf, s.hf, selected].join('/')
    if (previous === current) return
    const g = canvas.getContext('2d')
    if (!g) return
    previous = current
    if (canvas.width !== w * 2 || canvas.height !== h * 2) {
      canvas.width = w * 2
      canvas.height = h * 2
    }
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.clearRect(0, 0, w, h)
    g.font = '10px monospace'
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
      const x = w * logX(f)
      g.fillStyle = '#283944'
      g.fillRect(x, 0, 1, h)
      g.fillStyle = '#91a7b0'
      if (w > 390 || [100, 1000, 10000].includes(f))
        g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 3, h - 5)
    }
    g.fillStyle = '#283944'
    for (const y of [-10, -5, 0, 5, 10]) g.fillRect(0, h * dbY(y), w, 1)
    g.beginPath()
    const filters = eqBands(s)
    for (let x = 0; x < w; x += 2) {
      const hz = 20 * 1000 ** (x / w)
      let sum = 0
      for (const [g, k, high, band, low] of filters as [number, number, number, number, number][]) {
        const f = Math.tan((Math.PI * hz) / RATE) / g
        const numerator = Math.hypot(1 + low - (1 + high) * f * f, (k + band) * f)
        sum += db(numerator / Math.hypot(1 - f * f, k * f))
      }
      g.lineTo(x, h * dbY(sum))
    }
    g.strokeStyle = '#7edeb6'
    g.lineWidth = 2
    g.stroke()
    if (s.eq)
      for (const [j, key] of frequencyKeys.entries()) {
        if (s.eq === 2 && j === 1) continue
        g.beginPath()
        g.arc(logX(s[key]) * w, dbY(s[gainKeys[j]!]) * h, 6, 0, Math.PI * 2)
        g.fillStyle = j === selected ? '#ff5197' : '#ffcf84'
        g.fill()
        g.strokeStyle = '#0b1823'
        g.stroke()
      }
    g.fillStyle = '#e7dfb4'
    g.fillText(s.eq ? 'DRAG  /  Hz × dB' : 'BYPASS', 7, 13)
  }

  return { render, graph, refreshSends, updateMonitor, clearRepeat, paintMods }
}
