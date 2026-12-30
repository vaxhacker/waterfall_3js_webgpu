import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  contour,
  device,
  divisions,
  envelope,
  lfo,
  models,
  period,
  routes,
  signal,
  sources,
} from '@waterfallmusic/sdk/constellation/facets'

const pearl = '#fff5d6'
const mint = '#87ffdd'
const brass = '#ffdb86'
const jewels = [
  ['#31efc1', '#005d55', '#a4ffe7'],
  ['#ff837e', '#900e37', '#ffc7b6'],
  ['#79baff', '#3b328f', '#d3eeff'],
  ['#ffcc58', '#95341e', '#fff5ba'],
] as const
const tile = 'linear-gradient(100deg,#194f52,#14353c 60%,#244a4c)'
const row = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(92px,100%),1fr));gap:6px'
const font = 'font:600 clamp(11px,2.6cqi,13px)/1.3 system-ui'
const labelStyle =
  'display:flex;align-items:baseline;justify-content:space-between;gap:2px 5px;flex-wrap:wrap'
const fieldStyle = 'display:grid;flex:1 1 96px;align-content:end;min-width:0;color:#ddece8;gap:1px'
const selectStyle =
  'width:100%;color:#ffecbc;background:#102a30;border-color:#63878a;padding:3px;font:12px system-ui'
const field = (key: string) => device.dials.find(d => d.key === key)!

function enamel(active: boolean, color = mint) {
  const fill = active
    ? 'linear-gradient(#fff7dd,#e2d9bc 59%,#b9b398)'
    : 'linear-gradient(#214950,#15313a 56%,#0e282e)'
  return `${font};background:${fill};border:1px solid ${active ? '#fff6d6' : '#587377'};
    color:${active ? '#132d35' : color};padding:4px 1px;box-shadow:inset 0 1px #fff3,0 2px 2px #06191b;min-width:0`
}

function choose({ patch, change }: Face, key: string, caption: string) {
  const d = field(key)
  return html`<label style=${fieldStyle}>
    ${caption}
    ${
      illustratedDial(d, patch[key]!, v => change({ [key]: v })) ??
      html`<select aria-label=${d.label} style=${selectStyle}
      @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${d.choices!.map((name, i) => html`<option value=${i} .selected=${patch[key] === i}>${name}</option>`)}
    </select>`
    }
  </label>`
}

function slider({ patch, change }: Face, key: string, caption: string, color = mint) {
  const d = field(key)
  const value = patch[key]!
  const text = (value > 0 && d.min < 0 ? '+' : '') + value + (d.unit ?? '')
  return html`<label style=${fieldStyle}>
    <span style=${labelStyle}>${caption}<output style=${`color:${color};font:12px monospace`}>${text}</output></span>
    <input type="range" min=${d.min} max=${d.max} step=${d.step} .value=${String(value)}
      aria-label=${d.label} aria-valuetext=${text}
      style=${`width:100%;height:27px;accent-color:${color};margin:0;cursor:pointer`}
      @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
  </label>`
}

// The cross handle, ferrule, aerator and water belong to the same button.
function tap({ patch, change, tick }: Face, i: number) {
  const [color, shadow, light] = jewels[i]!
  const active = patch.model === i
  const steel = `url(#ff-stem-${i})`
  const ring = `url(#ff-ring-${i})`
  const cut = [8, 6, 7, 10][i]!
  const rotate = 180 / cut
  const point = (j: number, radius: number) => {
    const angle = ((j + 0.5) * Math.PI * 2) / cut
    return [Math.sin(angle) * radius, -Math.cos(angle) * radius].map(x => x.toFixed(2)).join(',')
  }
  const polygon = (radius: number) => Array.from({ length: cut }, (_, j) => point(j, radius)).join(' ')
  const flow = signal(patch, 0, tick)
  const motion = tick - Math.floor(tick)
  return html`<button type="button" aria-label=${models[i]! + ' model'} aria-pressed=${active}
    style="display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;min-width:0;border:none;padding:0 0 5px;background:transparent;box-shadow:none;outline-offset:-2px"
    @click=${() => change({ model: i })}>
    <svg viewBox="0 0 140 156" aria-hidden="true" style="width:100%;display:block;min-width:0">
      <defs>
        <linearGradient id=${'ff-stem-' + i}>
          <stop stop-color="#0a1c2a"/><stop offset=".12" stop-color="#91aabe"/>
          <stop offset=".26" stop-color="#fff"/><stop offset=".44" stop-color="#bccdd4"/>
          <stop offset=".5" stop-color="#4d6675"/><stop offset=".68" stop-color="#203c52"/>
          <stop offset=".94" stop-color="#dfe7d9"/><stop offset="1" stop-color="#435969"/>
        </linearGradient>
        <linearGradient id=${'ff-ring-' + i} x1=".2" y1="0" x2=".7" y2="1">
          <stop stop-color="#fffdf4"/><stop offset=".18" stop-color="#b8d4de"/>
          <stop offset=".28" stop-color="#586f83"/><stop offset=".39" stop-color="#e4f2ff"/>
          <stop offset=".53" stop-color="#657e8a"/><stop offset=".54" stop-color="#162d44"/>
          <stop offset=".73" stop-color="#536a71"/><stop offset=".88" stop-color="#f5f0dc"/>
          <stop offset="1" stop-color="#607886"/>
        </linearGradient>
      </defs>
      <g transform="translate(70 60)">
        <ellipse cy="81" rx="46" ry="9" fill="#0a242c" stroke="#649892" stroke-width="2"/>
        <ellipse cy="81" rx=${active ? 31 + 11 * motion : 20} ry="5" stroke=${active ? color : '#527176'} fill="none" stroke-width="2"/>
        <circle r="52" cy="5" fill="#03191cc4" stroke="#061b1f" stroke-width="3"/>
        <circle r="51" fill=${ring} stroke="#091e26" stroke-width="2"/>
        <circle r="46" fill="#172f38" stroke="#dcedf8" stroke-width="1.5"/>
        <rect x="-17" y="20" width="34" height="39" fill=${steel} stroke="#081217" stroke-width="2"/>
        <rect x="-22" y="45" width="44" height="16" rx="3" fill=${steel} stroke="#031a21" stroke-width="2"/>
        <path d="M-21 48H21M-19 57H18" stroke="#fff9"/>
        ${
          active
            ? svg`<g>
          <path d=${`M-9 62H9L${7 + 5 * flow} 81Q0 86 ${-7 - 5 * flow} 81Z`}
            fill=${color} opacity=${0.55 + 0.38 * flow}/>
          <path d="M-6 61L-7 81 M0 61V81 M6 61L7 81" fill="none" stroke=${light}
            stroke-width="2" stroke-dasharray="5 3" stroke-dashoffset=${-motion * 16}/>
          <ellipse cy="81" rx="17" ry="3" fill=${light} opacity=".8"/>
        </g>`
            : svg`<path d="M0 63Q-9 74 0 74Q9 74 0 63" fill="#77cbd5" opacity=".64"/>`
        }
        <g transform=${`rotate(${active ? 0 : 36})`}>
          ${[0, 90, 180, 270].map(
            angle => svg`<g transform=${`rotate(${angle})`}>
            <path d="M-8-25V-47Q0-59 8-47V-25Z" fill=${steel} stroke="#16313a" stroke-width="2"/>
            <circle cy="-48" r="9" stroke="#244451" fill=${ring}/>
            <path d="M-6-49Q-5-55 2-54" stroke="#fff" stroke-width="2" fill="none"/>
          </g>`,
          )}
        </g>
        <circle r="39" fill=${ring} stroke=${active ? brass : '#294253'} stroke-width=${active ? 4 : 2}/>
        <circle r="34" fill=${shadow} stroke="#021c2a" stroke-width="2"/>
        <polygon points=${polygon(32)} fill=${color}/>
        ${Array.from(
          { length: cut },
          (_, j) => svg`<g>
          <polygon points=${`${point(j, 32)} ${point(j + 1, 32)} ${point(j + 0.5, 17)}`}
            fill=${[shadow, light, color][j % 3]} opacity=".95"/>
          <polygon points=${`${point(j - 0.5, 17)} ${point(j, 32)} ${point(j + 0.5, 17)}`}
            fill=${j % 2 ? shadow : light} opacity=".5"/>
        </g>`,
        )}
        <polygon points=${polygon(17)} transform=${`rotate(${rotate})`} fill=${shadow} opacity=".61"/>
        <path d="M-12 10L12-10 M-15-1L-5-11" stroke="#fff" stroke-opacity=".47" stroke-width="2"/>
        <path d="M-17-33L-15-21 -5-18 -15-16 -17-6 -19-16 -29-18 -19-21Z" fill="#fff"/>
        ${active ? svg`<path d="M33-50L35-39 45-37 35-35 33-25 31-35 21-37 31-39Z" fill="#fff8da"/>` : null}
      </g>
    </svg>
    <span style=${`${font};display:block;width:91%;padding:4px 0;background:${active ? brass : '#082b30'};color:${active ? '#19313b' : pearl};border:1px solid ${active ? '#fffaec' : '#7fa598'};border-radius:12px;box-shadow:0 2px 2px #0007`}>${models[i]}</span>
  </button>`
}

function plot({ patch: p, tick }: Face) {
  const i = p.tab!
  const isEnv = i < 3
  const span = isEnv ? period(p) : divisions[p['cycle' + i]!]!
  const t = isEnv && p.held ? Math.min(1, tick / span) : (tick / span) % 1
  const value = (x: number) => (isEnv ? envelope(p, i, x) : lfo(p, i, x * span))
  const points = () => {
    if (!isEnv) return Array.from({ length: 129 }, (_, j) => j / 128)
    const { peak, decay, gate, end } = contour(p, i)
    return [0, peak, decay, gate, end, 1]
  }
  const series = points()
  const x = (v: number) => 9 + 382 * v
  const y = (v: number) => 68 - 58 * value(v)
  const line = 'M' + series.map(v => x(v) + ',' + y(v).toFixed(2)).join('L')
  const color = isEnv ? mint : brass
  return html`<svg viewBox="0 0 400 77" preserveAspectRatio="none" role="img"
    aria-label=${sources[i]! + (isEnv ? ' envelope' : ' waveform') + ' over ' + span + ' sixteenths'}
    style="display:block;width:100%;height:clamp(57px,15cqi,87px);background:#061d25;border:1px solid #4e7472;border-radius:6px;box-shadow:inset 0 2px 4px #000,0 1px #faf1">
    <defs>
      <linearGradient id="ff-glass" x2="0" y2="1">
        <stop stop-color=${color} stop-opacity=".5"/><stop offset="1" stop-color=${color} stop-opacity=".05"/>
      </linearGradient>
    </defs>
    <path d="M9 10H391M9 39H391M9 68H391" stroke="#ffffff38" stroke-dasharray="1 2"/>
    ${Array.from(
      { length: 17 },
      (_, j) => svg`<path d=${`M${x(j / 16)} 8v61`}
      stroke=${j % 4 ? '#ffffff14' : '#ffffff38'}/>`,
    )}
    <path d=${line + 'V68H9Z'} fill="url(#ff-glass)"/>
    <path d=${line} fill="none" stroke=${color} stroke-linejoin="round" stroke-width="2.1"/>
    ${
      isEnv
        ? series.slice(1, -1).map(
            v => svg`<rect x=${x(v) - 3} y=${y(v) - 3}
      width="6" height="6" stroke=${brass} fill="#153744"/>`,
          )
        : null
    }
    <path d=${`M${x(t)} 4V72`} stroke=${pearl} stroke-width="1.5"/>
    <circle cx=${x(t)} cy=${y(t)} r="5" fill=${pearl} stroke="#0b3d43" stroke-width="2"/>
  </svg>`
}

function editor(state: Face) {
  const i = state.patch.tab!
  return html`<div style="display:grid;gap:6px">
    ${plot(state)}
    ${
      i < 3
        ? html`<div style=${row}>
      ${['Attack', 'Decay', 'Sustain', 'Release'].map(s => slider(state, s[0]! + i, s))}
    </div>`
        : html`<div style=${row}>
      ${choose(state, 'cycle' + i, 'Cycle')}
      ${choose(state, 'shape' + i, 'Wave')}
      ${slider(state, 'phase' + i, 'Phase', brass)}
    </div>`
    }
  </div>`
}

function matrix(state: Face) {
  const { patch, change, tick, targets } = state
  const selected = patch.cell!
  const key = 'm' + Math.floor(selected / routes.length) + (selected % routes.length)
  return html`<div style="display:grid;gap:8px">
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;text-align:center;gap:4px 3px;font-size:11px">
      <span style="color:#b4ceca">± %</span>
      ${['Pitch', 'Cut A', 'Cut B', 'Pan'].map(s => html`<span>${s}</span>`)}
      ${sources.map(
        (name, i) => html`
        <span style="display:grid;gap:3px">${name}
          <span aria-hidden="true" style=${`background:linear-gradient(to right,${mint} ${100 * signal(patch, i, tick)}%,#305a5e 0);height:3px`}></span>
        </span>
        ${routes.map((_, j) => {
          const cell = i * routes.length + j
          const d = field('m' + i + j)
          const v = patch[d.key]!
          return html`<button aria-label=${d.label + ', ' + v + '%'} aria-pressed=${cell === selected}
            style=${enamel(cell === selected, v === 0 ? '#a1b7ba' : v > 0 ? mint : brass)}
            @click=${() => change({ cell })}>${v === 0 ? '·' : v > 0 ? '+' + v : v}</button>`
        })}
      `,
      )}
    </div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:8px;align-items:center">
      ${slider(state, key, field(key).label)}
      <button style=${enamel(false, brass)} @click=${() => change({ [key]: 0 })} aria-label="Clear selected route">Clear</button>
    </div>
    <div style="padding-top:7px;border-top:1px solid #7d978c;color:#b6d8cc;font-size:11px">
      Modulation sources
    </div>
    <div style=${row}>
      ${[0, 1, 2, 3].map(
        i => html`<div style="min-width:0">
        ${choose(state, 'out' + i, 'Output ' + (i + 1))}
        <div style="color:#b6d8cc;font-size:11px;overflow-wrap:anywhere">${targets[i]?.name ?? 'Unassigned'}</div>
      </div>`,
      )}
    </div>
  </div>`
}

function blend(state: Face, i: number) {
  const { patch: p, change } = state
  const key = 'mute' + i
  const muted = !!p[key]
  const name = field('mix' + i).label
  const color = [mint, '#ffc79a', '#b4cbff'][i]!
  const caption = (muted ? 'Unmute ' : 'Mute ') + name
  return html`<div style="display:grid;min-width:0;gap:1px">
    ${slider(state, 'mix' + i, name, color)}
    <button aria-label=${caption} aria-pressed=${muted} title=${caption} style=${enamel(muted, color)}
      @click=${() => change({ [key]: Number(!muted) })}>
      ${muted ? 'Unmute' : 'Mute'}
    </button>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change } = state
  const grid = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr))'
  const tabs = [...sources, 'Map']
  return html`<div style=${`background:${tile};border:2px solid #abc2bd;border-radius:9px;box-shadow:inset 0 1px #fff9,inset 0 -3px #09252a;color:${pearl};font-size:12px`}>
    <div style="padding:6px 4px 5px;border-bottom:2px solid #89a7a6;border-radius:7px 7px 0 0;background:linear-gradient(#d2ebdf14,transparent 68%),repeating-linear-gradient(90deg,transparent 0 40px,#0e253144 40px 41px,#c6ffff16 41px 42px),repeating-linear-gradient(0deg,#ffffff11 0 1px,#071e3544 1px 2px,transparent 2px 42px)">
      <div role="group" aria-label="Voice model" style=${`${grid};position:relative;isolation:isolate`}>
        <div aria-hidden="true" style="position:absolute;z-index:-1;top:calc((100% - 30px) * .33);width:100%;height:11%;background:linear-gradient(#425761,#fff,#acbfc2 30%,#53818b 43%,#0e1d2d 51%,#526272 78%,#b9d1cb);box-shadow:0 4px 4px #0007;border:1px solid #092130;border-radius:4px"></div>
        ${models.map((_, i) => tap(state, i))}
      </div>
    </div>
    <div style="padding:9px;display:grid;gap:10px">
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px">
        ${[0, 1, 2].map(i => blend(state, i))}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:end;border-top:1px solid #729697;padding-top:7px">
        <div role="group" aria-label="Gate mode" style="display:grid;flex:1 1 102px;grid-template-columns:1fr 1fr;gap:2px">
          ${['Strike', 'Hold'].map(
            (s, i) => html`<button aria-pressed=${p.held === i}
            style=${enamel(p.held === i, pearl)} @click=${() => change({ held: i })}>${s}</button>`,
          )}
        </div>
        ${choose(state, 'every', p.held ? 'Rise interval' : 'Strike every')}
        ${slider(state, 'gate', 'Gate', brass)}
      </div>
      <div style="display:grid;gap:8px;padding:7px;background:#102a32;border-radius:7px;border:1px solid #091b20;box-shadow:0 1px #a6c1c1,inset 0 2px 3px #0006">
        <div role="group" aria-label="Modulation editor" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(176px,100%),1fr));gap:4px">
          ${[
            [0, 1, 2],
            [3, 4, 5],
          ].map(
            group => html`
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">
              ${group.map(
                i => html`<button aria-pressed=${p.tab === i}
                style=${enamel(p.tab === i, i < 3 ? mint : brass)} @click=${() => change({ tab: i })}>${tabs[i]}</button>`,
              )}
            </div>`,
          )}
        </div>
        ${p.tab === 5 ? matrix(state) : editor(state)}
      </div>
    </div>
  </div>`
}
