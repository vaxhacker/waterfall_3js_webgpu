import { html, render as draw } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { live } from 'lit/directives/live.js'
import '@waterfallmusic/sdk/dropdown'
import {
  RATE,
  makeBank,
  clamp,
  coefs,
  db,
  parts,
  labels,
  eqNames,
  compNames,
  tapes,
  valves,
  type FourStrip,
  type FourConfig,
} from '@waterfallmusic/sdk/four-model'

interface FourHost {
  readonly root: ShadowRoot
  readonly cfg: FourConfig
  readonly bank: FourStrip[]
  readonly printing: boolean
  readonly needed: boolean
  tell(text: string): void
  sync(): void
  push(): void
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
    '30 ips • gentle stereo print',
    '15 ips • narrow-track color',
    '3¾ ips • four-track cassette',
    'Digital tape • 48 kHz DAT',
  ],
  stock: [
    'Follow the tape machine',
    'Soft saturation curve',
    'Earlier saturation • dense mids',
    'More headroom • clearer hits',
  ],
}
const namesByKey = {
  eq: eqNames,
  comp: compNames,
  tube: valves,
  tape: tapes,
  stock: ['Machine default', 'Original', 'Ferric', 'High output'],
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

function dropdown(
  id: string,
  label: string,
  items: Item[],
  choice: number,
  pick: (n: number) => void,
  locked = false,
) {
  const [text, detail] = items[choice]!
  const rows = () =>
    items.map(([label, detail, group], i) => ({ id: String(i), label, detail, group, reselect: true }))
  return html`<music-dropdown data-tape id=${id} .label=${label} .rows=${rows}
    .value=${String(choice)} .text=${text} .disabled=${locked}
    .hint=${locked ? 'Parallel tape bypassed to keep the dry path aligned' : label + ' · ' + detail}
    @drop-choose=${(event: CustomEvent<string>) => {
      event.stopPropagation()
      const id = Number(event.detail)
      if (!locked && items[id]) pick(id)
    }}></music-dropdown>`
}
function group(key: Model, n: number) {
  if (!n && key !== 'stock') return 'Bypass'
  switch (key) {
    case 'comp':
      return n <= 7 ? 'Circuits' : 'Hardware voices'
    case 'tape':
      return n < 5 ? 'Open reel' : n === 5 ? 'Cassette' : 'Digital'
    case 'eq':
      return n === 3 ? 'Waterfall' : 'Portastudio'
    case 'stock':
      return 'Coating'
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
const monitors = [
  'Full mix · four tracks plus both returns.',
  'Reverb only · room without the dry tracks.',
  'Parallel only · limited copy.',
  'Dry tracks · both effects removed from monitoring.',
]
const switches = {
  motor: 'Motor sag · uneven tape speed',
  rep: 'Repeat · loops a tiny slice until switched off',
  selector: 'Selector · one filtered track at a time',
  od: 'Overdrive · pushes the whole mix into the filter',
  ladder: 'Four-pole ladder · closed at zero',
  sub: 'PHATCAMP · 50 Hz low cut before overdrive',
  mods: 'Bypass retains the switch and dial positions',
}
const dials = [
  ['sag', 'Depth', 0, 1, 0.01],
  ['rate', 'Rate', 0.5, 20, 0.5],
  ['repeat', 'Length', 20, 320, 1],
  ['grind', 'Drive', 0, 30, 0.5],
  ['res', 'Resonance', 0, 1, 0.01],
] as const
const knobs = [
  ['hi', 'HIGH', -10, 10, '#97c0dc'],
  ['mf', 'FREQ', 250, 5000, '#b99ece'],
  ['mid', 'MID', -12, 12, '#94bedb'],
  ['lo', 'LOW', -10, 10, '#93bad6'],
  ['sq', 'COMP', 0, 1, '#f3ba77'],
  ['pan', 'PAN', -1, 1, '#e0e1d8'],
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
) {
  let id: number | undefined
  const end = (event: PointerEvent | FocusEvent) => {
    if (id === undefined || ('pointerId' in event && event.pointerId !== id)) return
    id = undefined
    window.removeEventListener('blur', end)
    up()
  }
  el.onpointerdown = e => {
    if (id !== undefined || e.button !== 0) return
    e.preventDefault()
    id = e.pointerId
    el.setPointerCapture(id)
    window.addEventListener('blur', end)
    begin(e)
  }
  el.onpointermove = e => {
    if (e.pointerId === id) move(e)
  }
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = end
}

export function fourControls(host: FourHost) {
  const { root } = host
  const el = (id: string) => root.getElementById(id) as HTMLElement
  const input = (id: string) => el(id) as HTMLInputElement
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
    if (i === 6 && key === 'tape' && n === tapes.length) {
      for (const channel of host.bank) channel.tape = 0
      host.tell('Tape stages bypassed on all seven channels.')
    } else if (key === 'stock' && n === 4) {
      s.tape = 0
      host.tell(parts[i] + ' · Tape bypassed')
    } else {
      if (key === 'stock' && (!s.tape || s.tape === 6)) s.tape = lastAnalog.get(s) ?? 5
      if (key === 'tape' && n > 0 && n !== 6) lastAnalog.set(s, n)
      s[key] = n
      host.tell(parts[i] + ' · ' + namesByKey[key][n] + ' · ' + options[key][n])
    }
    host.push()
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
      if (!s.tape) value = 4
      else if (s.tape === 6) {
        value = 5
        items.push(['Digital', 'Switch stock to return to analog', 'DAT'])
      } else items[0]![0] = 'Auto · ' + ([1, 3].includes(s.tape) ? 'High output' : 'Ferric')
    }
    const locked = i === 5 && (key === 'tape' || key === 'stock')
    const menu = dropdown(
      id,
      parts[i] + ' ' + title,
      items,
      value,
      n => {
        if (n !== 5 || key !== 'stock') setSound(i, key, n)
      },
      locked,
    )
    return html`<div class="unit"><span>${title}</span>${menu}</div>`
  }

  function detail() {
    draw(
      html`${unit(6, 'tape', 'Tape machine', 'mainTape')}${unit(6, 'stock', 'Tape type', 'mainStock')}
      ${unit(6, 'tube', 'Post valve', 'mainTube')}`,
      el('post'),
    )
    draw(
      html`<b>${labels[active]} · ${parts[active]}</b>
      ${unit(active, 'tube', active === 6 ? 'Post valve' : 'Pre valve', 'seltube')}
      ${unit(active, 'eq', 'EQ model', 'seleq')}${unit(active, 'comp', 'Compressor', 'selcomp')}
      ${unit(active, 'tape', 'Tape machine', 'seltape')}${unit(active, 'stock', 'Tape type', 'selstock')}`,
      el('settings'),
    )
    const channel = host.bank[active]!
    draw(
      parameters.map(([key, label, min, max, step, model]) => {
        const disabled =
          model === 'eq'
            ? channel.eq !== 3
            : model === 'tape'
              ? !channel.tape || channel.tape === 6
              : !channel[model]
        return html`<label><span>${label} · <output>${channel[key]}</output></span>
        <input type="range" min=${min} max=${max} step=${step} ?disabled=${disabled} .value=${String(channel[key])}
          @input=${(e: Event) => {
            channel[key] = (e.currentTarget as HTMLInputElement).valueAsNumber
            host.push()
            detail()
          }}></label>`
      }),
      el('params'),
    )
  }

  function updateMonitor() {
    el('fx').dataset.monitor = String(host.cfg.solo)
    for (const key of Array.from(el('fx').querySelectorAll<HTMLButtonElement>('[data-solo]'))) {
      const on = Number(key.dataset.solo) === host.cfg.solo
      key.classList.toggle('on', on)
      key.setAttribute('aria-pressed', String(on))
      key.disabled = host.printing || host.needed
    }
  }

  function monitor(n: number) {
    if (host.printing || host.needed) return
    const mode = host.cfg.solo === n ? 0 : n
    host.cfg.solo = mode
    host.sync()
    refreshSends()
    host.tell(monitors[mode]!)
  }

  function sends(b: number) {
    const [key, title, saved, initial] = sendRows[b]!
    const s = host.bank[4 + b]!
    const sources = host.bank.slice(0, 4)
    const state = s.mute
      ? 'Muted'
      : !s.level
        ? 'Fader down'
        : !sources.some(u => u[key])
          ? 'No sends'
          : !sources.some(u => u[key] && u.level && !u.mute)
            ? 'Tracks muted'
            : level(s.level)
    const presets = b ? parallels : verbs
    const items: Item[] = presets.map(([name, detail], j) => [
      name,
      detail,
      b ? (j < 3 ? 'Parallel limiter' : 'Heavy limiting') : j < 3 ? 'Small spaces' : 'Long tails',
    ])
    const menu = dropdown('fxmenu' + key, title + ' preset', items, s.fx, n => {
      s.fx = n
      if (b) {
        const [, , algo, push, release, ceiling] = parallels[n]!
        Object.assign(s, { algo, push, release, ceiling })
      } else {
        const [, , decay, tone] = verbs[n]!
        Object.assign(s, { decay, tone })
      }
      host.push()
      refreshSends()
      host.tell(title + ' · ' + presets[n]![1])
    })
    const solo = host.cfg.solo === b + 1
    return html`<div class="sendbox fx${key}">
      <div class="bushead"><strong>${title}</strong>${menu}</div>
      ${sources.map((u, i) => {
        const val = u[key]
        const change = (v: number) => {
          if (u[key]) u[saved] = u[key]
          u[key] = v
          host.push()
          refreshSends()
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
            class=${val ? 'used' : ''} aria-pressed=${val > 0}
            title=${val ? 'Remove this send' : 'Send ' + parts[i] + ' to ' + title}
            @click=${() => change(val ? 0 : u[saved] || initial)}>
            <span>${parts[i]}</span><output>${val ? amount(val) : '+ Add'}</output>
          </button>
          <input type="range" min="0" max="100" id="kn${key}${i}" aria-label="${parts[i]} ${title} amount"
            .value=${String(Math.round(val * 100))}
            @input=${(e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber / 100)}>
        </div>`
      })}
      <div class="sendend">
        <button data-solo=${b + 1} id="solo${key}" @click=${() => monitor(b + 1)}
          aria-label=${solo ? 'Return to full mix' : 'Solo ' + title}
          title=${solo ? 'Return to full mix' : 'Hear only ' + title}>${solo ? 'Full mix' : 'Solo'}</button>
        <output id="wet${key}">${state}</output>
      </div>
    </div>`
  }

  function refreshSends() {
    const decay = host.bank[4]!.decay
    const push = host.bank[5]!.push
    function trim(e: Event) {
      const field = e.currentTarget as HTMLInputElement
      if (field.id === 'decay') host.bank[4]!.decay = field.valueAsNumber / 100
      else host.bank[5]!.push = field.valueAsNumber
      refreshSends()
      host.push()
    }
    draw(
      html`<div class="fxhead"><strong>Effects sends</strong><span>Monitor</span>
      <button data-solo="0" @click=${() => monitor(0)}>Full mix</button>
      <button data-solo="3" @click=${() => monitor(3)}>Dry</button></div>
      ${sends(0)}${sends(1)}
      <div class="effectTrim">
        <label>Decay <input id="decay" type="range" min="25" max="93" step=".5"
          .value=${String(decay * 100)} @input=${trim}>
          <output id="tailval">${(-0.135 / Math.log10(decay)).toFixed(1)} s</output></label>
        <label>Parallel drive <input type="range" id="push" min="0" max="24" step=".5"
          .value=${String(push)} @input=${trim}>
          <output id="dBval">+${push} dB</output></label>
      </div>`,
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
  const switchesOnBoard = Array.from(el('retro').querySelectorAll<HTMLButtonElement>('[data-switch]'))
  function paintMods() {
    const { cfg } = host
    el('retro').classList.toggle('bypassed', !cfg.mods)
    for (const button of switchesOnBoard) {
      const key = button.dataset.switch as keyof typeof switches
      button.setAttribute('aria-pressed', String(cfg[key]))
      button.classList.toggle('lit', cfg[key])
      if (key === 'mods') button.textContent = cfg.mods ? 'Mods on' : 'Bypassed'
    }
    for (const [key, , min, max] of dials) {
      const knob = el('pot' + key)
      const value = cfg[key]
      knob.style.setProperty('--turn', ((value - min) / (max - min)) * 276 - 138 + 'deg')
      knob.ariaValueNow = String(value)
      const out =
        key === 'repeat'
          ? value + ' ms'
          : key === 'rate'
            ? value + ' Hz'
            : key === 'grind'
              ? '+' + value + ' dB'
              : Math.round(value * 100) + '%'
      knob.querySelector('output')!.textContent = out
      knob.setAttribute('aria-valuetext', out)
    }
    const f = Math.round(32 * (18000 / 32) ** cfg.freq)
    const text = !cfg.mods
      ? 'Bypassed'
      : !cfg.ladder
        ? 'Off'
        : !cfg.freq
          ? 'MUTED'
          : f >= 1000
            ? (f / 1000).toFixed(2) + ' kHz'
            : f + ' Hz'
    el('hz').textContent = text
    input('sweep').value = String(cfg.freq * 1000)
    input('sweep').setAttribute('aria-valuetext', text)
  }

  function installMods() {
    for (const button of switchesOnBoard) {
      const key = button.dataset.switch as keyof typeof switches
      button.title = switches[key]
      button.onclick = () => {
        const { cfg } = host
        cfg[key] = !cfg[key]
        if (key !== 'mods' && cfg[key]) cfg.mods = true
        paintMods()
        host.sync()
        host.tell(switches[key] + ' · ' + (cfg[key] ? 'On' : 'Off'))
      }
    }
    const slider = input('sweep')
    slider.oninput = () => {
      host.cfg.freq = slider.valueAsNumber / 1000
      host.cfg.ladder = true
      host.cfg.mods = true
      paintMods()
      host.sync()
    }
    for (const [key, label, min, max, step] of dials) {
      const knob = el('pot' + key)
      draw(html`<i class="dial"></i><span>${label}</span><output></output>`, knob)
      knob.setAttribute('role', 'slider')
      knob.setAttribute('aria-label', label)
      knob.ariaValueMin = String(min)
      knob.ariaValueMax = String(max)
      knob.dataset.dial = key
      knob.tabIndex = 0
      const initial = host.cfg[key]
      const turn = (v: number) => {
        host.cfg[key] = Number(clamp(Math.round(v / step) * step, min, max).toFixed(2))
        paintMods()
        host.sync()
      }
      let y = 0,
        base = 0
      gesture(
        knob,
        e => {
          y = e.clientY
          base = host.cfg[key]
        },
        e => turn(base + ((y - e.clientY) * (max - min)) / 132),
      )
      knob.onkeydown = e => arrow(e, direction => turn(host.cfg[key] + direction * step))
      knob.ondblclick = () => turn(initial)
    }
    paintMods()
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
    const scale = () =>
      key === 'mf' ? Math.log(s[key] / min) / Math.log(max / min) : (s[key] - min) / (max - min)
    const style = '--ink:' + color + ';--turn:' + (clamp(scale(), 0, 1) * 280 - 140) + 'deg'
    function turn(knob: HTMLElement, n: number) {
      if (s !== host.bank[i]) return
      if (disabled) {
        host.tell('Choose an EQ with this band.')
        return
      }
      if (!s.comp && key === 'sq') {
        s.comp = 3
        if (active === i) detail()
      }
      const v = clamp(n, 0, 1)
      s[key] = key === 'mf' ? Math.round(min * (max / min) ** v) : Number((min + v * (max - min)).toFixed(2))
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
      host.push()
    }
    function bind(element?: Element) {
      if (!element) return
      const knob = element as HTMLElement
      let y = 0,
        base = 0
      gesture(
        knob,
        e => {
          if (active !== i) select(i)
          y = e.clientY
          base = scale()
        },
        e => turn(knob, base + (y - e.clientY) / 140),
      )
      knob.ondblclick = () => {
        const reset = defaults[i]![key]
        turn(knob, key === 'mf' ? Math.log(reset / min) / Math.log(max / min) : (reset - min) / (max - min))
      }
      knob.onkeydown = e => arrow(e, direction => turn(knob, scale() + direction * 0.02))
    }
    return html`<div ${ref(bind)} class="rot" role="slider" tabindex="0" aria-label="${labels[i]} ${label}"
      aria-valuenow=${live(String(s[key]))} aria-valuemin=${min} aria-valuemax=${max} aria-disabled=${disabled}
      data-key=${key} data-i=${i} style=${live(style)}><i class="dial"></i><span>${label}</span></div>`
  }

  function render() {
    draw(
      host.bank.map((s, i) => {
        const mark = i < 4 ? '#d5e1e1' : i === 6 ? '#ff997b' : i === 5 ? '#ffbd70' : '#91dac1'
        const mute = () => {
          s.mute = !s.mute
          const button = el('strips').querySelector<HTMLButtonElement>('.mute[data-i="' + i + '"]')!
          button.classList.toggle('on', s.mute)
          button.setAttribute('aria-pressed', String(s.mute))
          refreshSends()
          host.push()
        }
        const fader = (e: Event) => {
          s.level = (e.currentTarget as HTMLInputElement).valueAsNumber
          refreshSends()
          host.tell(labels[i] + ' level · ' + level(s.level))
          host.push()
        }
        return html`<div class=${live('strip' + (i >= 4 ? ' ret' : '') + (active === i ? ' sel' : ''))} style="--mark:${mark}">
        <button class="tag" data-i=${i} aria-pressed=${live(String(active === i))} @click=${() => {
          select(i)
          el('settings').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }}>${labels[i]}</button>
        <div class="group">${knobs.slice(0, 4).map(k => rotary(i, k))}</div>
        ${rotary(i, knobs[4])}<div class="lamp"><i id="gr${i}"></i></div>${rotary(i, knobs[5])}
        <button data-i=${i} class=${live(s.mute ? 'mute on' : 'mute')} aria-pressed=${live(String(s.mute))}
          aria-label="Mute ${parts[i]}" @click=${mute}>MUTE</button>
        <div class="fader"><input id="f${i}" aria-label="${labels[i]} level" type="range" min="0" max="1.4"
          step=".01" .value=${String(s.level)} @input=${fader}><div class="bar"><i id="m${i}"></i></div></div>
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
      const f = Math.round(20 * 1000 ** clamp((e.clientX - r.x) / r.width, 0.01, 0.992))
      if (s.eq === 3) s[hz] = clamp(f, 30, 18000)
      else if (selected === 1) s.mf = clamp(f, 250, 5000)
      const max = selected === 1 ? 12 : 10
      s[gain] = Number(clamp(30 * (0.5 - (e.clientY - r.y) / r.height), -max, max).toFixed(1))
      host.push()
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
    const filters = coefs(s)
    for (let x = 0; x < w; x += 2) {
      const p = (2 * Math.PI * 20 * 1000 ** (x / w)) / RATE
      const c = Math.cos(p),
        d = Math.cos(2 * p),
        u = Math.sin(p),
        v = Math.sin(2 * p)
      let sum = 0
      for (const b of filters) {
        const numerator = Math.hypot(b[0]! + b[1]! * c + b[2]! * d, b[1]! * u + b[2]! * v)
        const denominator = Math.hypot(1 + b[3]! * c + b[4]! * d, b[3]! * u + b[4]! * v)
        sum += db(numerator / denominator)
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

  return { render, installMods, graph, refreshSends, updateMonitor, clearRepeat, paintMods }
}
