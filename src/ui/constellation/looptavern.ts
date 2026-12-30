import { html, svg } from 'lit'
import { tapeDisplay } from '@waterfallsim/studio/scene/constellation/looptavern'
import type { Draw } from '@waterfallsim/studio/ui/constellation/types'

const amber = '#ffbf70'
const mint = '#8ff2cc'
const steel = 'url(#tavern-steel)'
const oxide = 'url(#tavern-oxide)'
const small = 'font:600 11px/1.3 ui-monospace,monospace;letter-spacing:.06em'
const row = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px'

function spindle(x: number, rotation: number, tint: string, wound: number) {
  return svg`<g transform="translate(${x} 84)">
    <circle cy="4" r="77" fill="#060d10" stroke="#151e22" stroke-width="4"/>
    <circle r="75" fill="#263037" stroke=${steel} stroke-width="4"/>
    <circle r="69" fill="#10171c" stroke="#080f12" stroke-width="2"/>
    <circle r=${wound} fill=${oxide} stroke="#e29668" stroke-width="1.7"/>
    ${[0, 1, 2, 3].map(i => svg`<circle r=${wound - i * 4 - 3} fill="none" stroke="#27110c" stroke-opacity=".6"/>`)}
    <g transform="rotate(${rotation})">
      ${[0, 1, 2].map(
        i => svg`<g transform="rotate(${i * 120})">
        <path d="M-15 -19 Q-6 -38 -27 -64 Q0 -75 27 -64 Q6 -38 15 -19Z"
          fill=${steel} stroke="#141d21" stroke-width="1.3"/>
        <path d="M-6 -58Q0 -62 6 -58L3 -42H-3Z" fill="#16272a"/>
        <path d="M-7 -65H7" stroke=${tint} stroke-width="5"/>
        <circle cy="-30" r="3.4" fill="#222a2a" stroke="#fbf8d5"/>
      </g>`,
      )}
      <circle r="68" fill="none" stroke="#fffad9" stroke-width="2" opacity=".68"/>
      <circle r="25" fill=${steel} stroke="#171b1d" stroke-width="2"/>
      <circle r="19" fill=${tint} stroke="#1d2424" stroke-width="2"/>
      <path d="M-10 -8 L10 8M-10 8 L10 -8" stroke="#1c282a" stroke-width="6" stroke-linecap="round"/>
    </g>
    <circle r="6.5" fill=${steel} stroke="#19272c" stroke-width="2"/>
    <path d="M-58 -37A69 69 0 0 1 26 -64" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>
  </g>`
}

function deck(turns: number, reverse: boolean, armed: boolean, tick: number) {
  return html`<svg viewBox="0 0 512 201" style="display:block;width:100%;border-radius:4px"
    role="img" aria-label=${`Tape direction ${reverse ? 'backward' : 'forward'}. Falls ${armed ? 'armed' : 'off'}.`}>
    <defs>
      <linearGradient id="tavern-steel" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#ffefd2"/><stop offset=".22" stop-color="#8d9c9f"/>
        <stop offset=".49" stop-color="#f9f6dc"/><stop offset=".7" stop-color="#91a3a8"/>
        <stop offset="1" stop-color="#ece5c9"/>
      </linearGradient>
      <radialGradient id="tavern-oxide">
        <stop stop-color="#32190f"/><stop offset=".6" stop-color="#733c2c"/>
        <stop offset=".87" stop-color="#46201c"/><stop offset="1" stop-color="#a35435"/>
      </radialGradient>
      <linearGradient id="tavern-baffle" x2="0" y2="1">
        <stop stop-color="#344649"/><stop offset=".55" stop-color="#1c292d"/>
        <stop offset="1" stop-color="#11181a"/>
      </linearGradient>
    </defs>
    <rect width="512" height="201" fill="url(#tavern-baffle)"/>
    ${[0, 1].map(
      side => svg`<g transform=${side ? 'translate(512 0) scale(-1 1)' : ''}>
      <rect x="1" y="1" width="16" height="199" rx="3" fill="#763921" stroke="#bf7f55"/>
      <path d="M6 2Q13 50 5 102T11 199M15 0V200" fill="none" stroke="#2b1611" stroke-width="2.5"/>
      ${[15, 185].map(
        y => svg`<circle cx="32" cy=${y} r="6" fill=${steel} stroke="#101b20"/>
        <path d="M28 ${y - 2}l8 4" stroke="#122328" stroke-width="2"/>`,
      )}
      ${Array.from(
        { length: 10 },
        (_, i) =>
          svg`<rect x="27" y=${45 + 11 * i} width="19" height="5" rx="2" fill="#0a1519" stroke="#49585a"/>`,
      )}
      <path d="M77 88L68 164Q65 185 88 182L164 167 206 178" fill="none" stroke="#160f0f" stroke-width="7"/>
      <path d="M77 88L68 164Q65 185 88 182L164 167 206 178" fill="none" stroke="#ca7b52" stroke-width="3"/>
      <circle cx="83" cy="167" r="14" fill=${steel} stroke="#071216" stroke-width="3"/>
      <circle cx="83" cy="167" r="6" fill="#172126"/>
      <circle cx="163" cy="178" r="10" fill=${steel} stroke="#111a1d" stroke-width="2"/>
      <circle cx="163" cy="178" r="4" fill="#142429"/>
    </g>`,
    )}
    ${spindle(137, turns, amber, 60)}
    ${spindle(375, turns * 1.25 + 40, mint, 48)}
    <rect x="224" y="14" width="64" height="118" rx="7" fill="#0b1416" stroke="#677273" stroke-width="2"/>
    <circle cx="256" cy="36" r="10" stroke="#030808" stroke-width="4" fill=${armed ? '#ff6d50' : '#354044'}/>
    <path transform=${reverse ? 'translate(512 0) scale(-1 1)' : ''} d="M243 58L274 76 243 94Z" fill=${mint}/>
    ${[0, 1, 2, 3].map(
      i => svg`<rect x=${232 + i * 13} y="107" width="9" height="12"
      rx="2" fill=${Math.floor(tick) % 4 === i ? amber : '#604b34'}/>`,
    )}
    <rect x="199" y="147" width="114" height="42" rx="8" fill="#0c1617" stroke="#728082" stroke-width="2"/>
    <rect x="206" y="152" width="100" height="27" rx="4" fill=${steel}/>
    ${[222, 256, 290].map(x => svg`<path d="M${x} 158v21" stroke="#212b2c" stroke-width="7"/>`)}
    <path d="M198 180H314" stroke="#da8961" stroke-width="3"/>
  </svg>`
}

// One peak envelope per immutable card, independent of playback or patch edits.
const traces = new WeakMap<Float32Array, string>()
function trace(signal: Float32Array) {
  const cached = traces.get(signal)
  if (cached) return cached
  const bins = 128
  let d = ''
  for (let i = 0; i < bins; i++) {
    let peak = 0
    const end = Math.floor(((i + 1) * signal.length) / bins)
    for (let j = Math.floor((i * signal.length) / bins); j < end; j++)
      peak = Math.max(peak, Math.abs(signal[j]!))
    const h = Math.max(1, Math.round(35 * Math.min(1, peak)))
    d += 'M' + (i * 4 + 2) + ' ' + (38 - h) + 'v' + 2 * h
  }
  traces.set(signal, d)
  return d
}

export const face: Draw = ({ patch: p, tick, tempo = 120, change, sockets }) => {
  const { signal, start, length, cycle, rate } = tapeDisplay(p)
  const x = (512 * start) / signal.length,
    w = (512 * length) / signal.length
  const parked = p.feed === 2
  const backwards = !parked && !!p.reverse
  const speed = parked ? 1 : p.speed! / 100
  const turns = ((tick * 15) / tempo) * 180 * speed * (backwards ? -1 : 1)
  const slider = (key: 'cue' | 'span', name: string, lo: number, hi: number) => html`
    <div style="display:grid;gap:4px;min-width:0">
      <label style="display:grid;min-width:0">
        <span style=${row}>${name}<b style="color:${amber}">${p[key]}%</b></span>
        <input type="range" aria-label=${name} min=${lo} max=${hi} step="1" .value=${String(p[key])}
          style="margin:0;width:100%;min-width:0;height:34px;accent-color:${amber}"
          @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      </label>
      ${sockets?.(key)}
    </div>`
  const keyStyle = 'min-width:0;min-height:40px;padding:4px 3px;font:600 12px/1.2 system-ui;border-radius:4px'
  return html`<section style="display:grid;gap:9px;padding:8px;background:#192427;color:#ffeacc;border:1px solid #596066;border-radius:6px">
    <div style="${row};${small};color:${mint}">
      <span>${backwards ? '◀' : '▶'} ${speed.toFixed(2)}×</span>
      <span>HEAD ${Math.round((15000 * p.head!) / tempo)} ms</span>
      <span style="color:${p.feed ? '#ff9777' : amber}">${['CARD', 'CARD + FALLS', 'FALLS'][p.feed!]}</span>
    </div>
    ${deck(turns, backwards, !!p.feed, tick)}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px" role="group" aria-label="Record source">
      ${['Card', 'Both', 'Falls'].map(
        (name, i) => html`<button type="button" aria-pressed=${p.feed === i}
        title=${['Loop the prepared card', 'Layer the card with the Falls strip', 'Record the Falls strip alone'][i]}
        style=${keyStyle} @click=${() => change({ feed: i })}>${name}</button>`,
      )}
    </div>
    <div style="background:#071517;border:1px solid #415451;border-radius:4px;padding:6px">
      <div style="${row};${small};color:${parked ? '#cccecc' : mint}">
        <span>${parked ? 'CARD PARKED' : 'CARD LOOP'}</span>
        <span>${(cycle / rate).toFixed(3)} s @ 1×</span>
      </div>
      <svg viewBox="0 0 512 76" preserveAspectRatio="none" style="display:block;width:100%;height:60px;margin-top:4px"
        role="img" aria-label="Card waveform and selected loop">
        <defs><clipPath id="tavern-selection"><rect x=${x} width=${w} height="76"/></clipPath></defs>
        <rect x=${x} width=${w} height="76" fill="#173832"/>
        ${Array.from({ length: 15 }, (_, i) => svg`<path d="M${32 * (i + 1)} 0V76" stroke="#68847e" opacity=".22"/>`)}
        <path d=${trace(signal)} stroke="#5d7677" stroke-width="2.5" fill="none"/>
        <path d=${trace(signal)} clip-path="url(#tavern-selection)" stroke=${parked ? '#9fb8b2' : mint} stroke-width="3" fill="none"/>
        <path d="M${x} 0V76M${x + w} 0V76" stroke=${amber} stroke-width="3"/>
        <path d="M${x} 0h14l-14 12ZM${x + w} 76h-14l14 -12Z" fill=${amber}/>
      </svg>
    </div>
    ${
      parked
        ? html`<span style="color:#ead9c6;font:12px system-ui">
      Falls feeds the head directly. Choose Card or Both to run the loop.
    </span>`
        : html`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
      <button type="button" style=${keyStyle} @click=${() => change({ reverse: backwards ? 0 : 1 })}>
        ${backwards ? 'Play forward' : 'Reverse'}</button>
      <button type="button" style=${keyStyle} title="Return the card to its loop splice"
        @click=${() => change({ rewind: (p.rewind! + 1) % 65536 })}>Rewind</button>
    </div>`
    }
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,196px),1fr));gap:10px;font:12px system-ui">
      ${slider('cue', 'Cue point', 0, 95)}
      ${slider('span', 'Loop length · remaining tape', 5, 100)}
    </div>
  </section>`
}
