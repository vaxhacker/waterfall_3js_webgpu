import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { intervals, scatter, spans, taps, tapTime } from '@waterfallmusic/sdk/constellation/bloomtap'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const colors = ['#ff7998', '#ff827e', '#ff945f', '#ffa64c', '#ffb855', '#ffc568', '#ffda8a', '#ffe9ae']
const tapRows = [taps.slice(0, 4), taps.slice(4)]
const clamp = (n: number) => Math.max(-100, Math.min(100, Math.round(n)))

function pad({ patch: p, change }: Face, right: boolean) {
  const side = right ? 'Right' : 'Left'
  const x = right && !p.link ? 'rightBias' : 'bias'
  const y = right && !p.link ? 'rightBend' : 'bend'
  const px = 50 + p[x]! * 0.42
  const py = 50 - p[y]! * 0.42
  const move = (a: number, b: number) => change({ [x]: clamp(a), [y]: clamp(b) })
  function steer(event: PointerEvent) {
    const button = event.currentTarget as HTMLButtonElement
    if (event.type === 'pointerdown') {
      if (!event.isPrimary || event.button !== 0) return
      button.setPointerCapture(event.pointerId)
    } else if (!button.hasPointerCapture(event.pointerId)) return
    const bounds = button.getBoundingClientRect()
    move(
      (((event.clientX - bounds.left) / bounds.width) * 100 - 50) / 0.42,
      (50 - ((event.clientY - bounds.top) / bounds.height) * 100) / 0.42,
    )
  }
  function key(event: KeyboardEvent) {
    const step = event.shiftKey ? 1 : 5
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
    if (!dx && !dy) return
    event.preventDefault()
    event.stopPropagation()
    move(p[x]! + dx * step, p[y]! + dy * step)
  }
  return html`<div style="display:grid;justify-items:center;gap:4px">
    <strong style="color:#ffb585">${side}</strong>
    <button type="button" style="display:block;padding:0;width:100%;max-width:116px;aspect-ratio:1;touch-action:none;background:#13181e;cursor:crosshair;line-height:0"
      aria-label=${`${side} timing. Bias ${p[x]}, bend ${p[y]}.${p.link ? ' Both sides linked.' : ''}`}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter"
      @keydown=${focusedKey(key)} @pointerdown=${steer} @pointermove=${steer}
      @click=${(event: MouseEvent) => {
        if (event.detail === 0) move(0, 0)
      }}>
      <svg viewBox="0 0 100 100" style="width:100%;pointer-events:none" aria-hidden="true">
        <path d="M8 16V8H16 M84 8H92V16 M92 84V92H84 M16 92H8V84 M8 50H92 M50 8V92"
          fill="none" stroke="#59606b" stroke-width="1.3"/>
        <path d=${`M 8 ${py} H 92 M ${px} 8 V 92`} stroke="#ff927d" stroke-dasharray="2 3"/>
        <circle cx=${px} cy=${py} r="8" fill="#ff795c" opacity="0.27"/>
        <circle cx=${px} cy=${py} r="4.8" fill="#ffb36b" stroke="#ffdbb0"/>
      </svg>
    </button>
    <span style="font-size:11px;font-variant-numeric:tabular-nums">${p[x]} / ${p[y]}</span>
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const span = spans[p.span!]!
  const phase = (((tick / span) % 1) + 1) % 1
  const count = taps.filter(i => p['tap' + i]).length
  return html`<div style="border-radius:11px;background:radial-gradient(ellipse at top,#32252c,#15191f 72%);padding:8px;display:grid;gap:8px;color:#f2f3f4;font-size:12px">
    <div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <strong style="color:#ffc493">Bias / bend</strong>
      <button type="button" aria-pressed=${Boolean(p.link)}
        @click=${() => change({ link: 1 - p.link! })}>${p.link ? 'Unlink timing' : 'Link timing'}</button>
      <button type="button" @click=${() => change({ bias: 0, bend: 0, rightBias: 0, rightBend: 0 })}>Even</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 2.2fr 1fr;align-items:center;gap:5px">
      ${pad(state, false)}
      <svg viewBox="0 0 240 210" style="display:block;width:100%" role="img"
        aria-label=${`${count} active taps. Stereo timing. Loop from tap ${p.repeat}.`}>
        <g fill="none" stroke="#4d3f40" stroke-width="1">
          <path d="M10 105H230 M120 12V198" stroke-dasharray="2 4"/>
          ${[30, 52, 74, 96].map(r => svg`<circle cx="120" cy="105" r=${r} stroke-dasharray="1 5"/>`)}
        </g>
        ${[false, true].map(right =>
          taps.map(i => {
            const time = tapTime(p, i, right) / span
            const r = 17 + time * 82
            const active = p['tap' + i]
            const dist = (phase - time + 1) % 1
            const flare = active ? Math.max(0, 1 - dist * 7) : 0
            const direction = right ? 1 : -1
            const x = 120 + direction * r * 0.36
            const y = 105 - r * 0.933
            const color = active ? colors[i] : '#55474c'
            const path = `M ${x} ${y} A ${r} ${r} 0 0 ${Number(right)} ${x} ${210 - y}`
            return svg`<path d=${path} stroke=${color} stroke-width=${active ? 2.4 + flare * 2.8 : 1}
            fill="none" opacity=${active ? 0.78 + 0.22 * flare : 0.68}/>
            <circle cx=${x} cy=${y} r=${active ? 3 + flare * 2 : 1.6} fill=${color}/>
            ${p.repeat === i + 1 ? svg`<circle cx=${x} cy=${210 - y} r="4" fill="#231d22" stroke="#fff4ca" stroke-width="1.5"/>` : ''}
          `
          }),
        )}
        <circle cx="120" cy="105" r=${17 + phase * 82} fill="none" stroke="#fff4dc" stroke-width="1" opacity=".42"/>
        <text x="120" y="113" text-anchor="middle" fill="#fff4dc" font-size="22" font-weight="bold">${count}</text>
      </svg>
      ${pad(state, true)}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
      <span>Tap · semitones</span><span style="color:#ffe6be">○ Repeat ${p.repeat}</span>
      <button type="button" @click=${() => change(scatter((p.seed! + 1) % 65536))}>Scatter</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:5px">
      ${tapRows.map(
        row => html`<div style="flex:1 1 235px;min-width:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">
        ${row.map(i => {
          const tap = 'tap' + i
          const shift = 'shift' + i
          return html`<div style="display:grid;gap:4px;min-width:0">
            <button type="button" style=${`background:${p[tap] ? colors[i] : '#302d33'};color:${p[tap] ? '#1c1619' : '#c2bbc0'};padding:0;min-height:36px;font-weight:700`}
              aria-label=${`Tap ${i + 1}`} aria-pressed=${Boolean(p[tap])}
              @click=${() => change({ [tap]: 1 - p[tap]! })}>${i + 1}</button>
            ${choiceMenu(
              html,
              {
                label: `Tap ${i + 1} semitones`,
                style:
                  'width:100%;min-width:0;padding:2px;min-height:36px;background:#24282f;color:#ffdec5;border:1px solid #63504c;border-radius:5px;font-size:12px',
                choices: intervals.map(n => (n > 0 ? '+' : '') + n),
              },
              p[shift]!,
              n => change({ [shift]: n }),
            )}
          </div>`
        })}
      </div>`,
      )}
    </div>
  </div>`
}
