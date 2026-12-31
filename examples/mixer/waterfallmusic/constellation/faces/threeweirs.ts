import { keyButton } from '@waterfallmusic/sdk/choice'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import { control } from '@waterfallmusic/sdk/constellation/faces/controls'
import {
  controls,
  freeRate,
  advanceMs,
  globalControls,
  reels,
  tapePanel,
} from '@waterfallmusic/sdk/constellation/threeweirs'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const timing = controls.filter(f => ['length', 'offset', 'delay', 'start'].includes(f.key))
const mix = controls.filter(f => !timing.includes(f))
const colors = ['#96e4da', '#ff9a95', '#ffda78']
const ink = '#21131e'
const accent = (index: number) => colors[index - 1]!
const repeat = (n: number, draw: (k: number) => unknown) => Array.from({ length: n }, (_, i) => draw(i))

function velvet() {
  return svg`<defs>
    <radialGradient id="weir-back" cy=".7" r=".73">
      <stop stop-color="#286264"/><stop offset=".6" stop-color="#162f42"/><stop offset="1" stop-color="#100e20"/>
    </radialGradient>
    <linearGradient id="weir-velvet">
      <stop stop-color="#480a26"/><stop offset=".16" stop-color="#a51638"/>
      <stop offset=".31" stop-color="#de3751"/><stop offset=".47" stop-color="#810f2d"/>
      <stop offset=".68" stop-color="#46051b"/><stop offset=".87" stop-color="#bd253e"/>
      <stop offset="1" stop-color="#640824"/>
    </linearGradient>
    <linearGradient id="weir-swag" x2="0" y2="1">
      <stop stop-color="#8c102f"/><stop offset=".3" stop-color="#480424"/>
      <stop offset=".68" stop-color="#c62e4a"/><stop offset="1" stop-color="#650725"/>
    </linearGradient>
    <linearGradient id="weir-brass" x2=".5" y2="1">
      <stop stop-color="#fff7bd"/><stop offset=".26" stop-color="#edb05a"/>
      <stop offset=".4" stop-color="#a24c23"/><stop offset=".56" stop-color="#ffd98c"/>
      <stop offset=".72" stop-color="#fff0a8"/><stop offset="1" stop-color="#a95124"/>
    </linearGradient>
    <linearGradient id="weir-pool" x2="0" y2="1">
      <stop stop-color="#ffdf94" stop-opacity=".36"/><stop offset="1" stop-color="#f5c687" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="weir-light">
      <stop stop-color="#fff9d2"/><stop offset=".4" stop-color="#ffd36e"/>
      <stop offset="1" stop-color="#fa8d33" stop-opacity="0"/>
    </radialGradient>
    <path id="weir-star" d="M0 -9 Q1 -1 6 0 Q1 1 0 9 Q-1 1 -6 0 Q-1 -1 0 -9" fill="#ffdfa7"/>
  </defs>
  <rect width="570" height="208" fill="url(#weir-back)"/>
  <g fill="#63a58e" opacity=".12">
    ${repeat(12, i => svg`<path transform=${`rotate(${i * 14 - 77} 285 238)`} d="M285 238 L254 -126 H307Z"/>`)}
  </g>
  ${repeat(21, i => svg`<use href="#weir-star" transform=${`translate(${44 + ((i * 137) % 485)} ${36 + ((i * 61) % 154)}) scale(${i % 3 ? 0.55 : 1})`}/>`)}
  ${[0, 1].map(
    side => svg`<g transform=${side ? 'translate(570 0) scale(-1 1)' : ''}>
    <path d="M-2 -5H69Q57 49 20 127Q29 169 47 209H-2Z" fill="url(#weir-velvet)" stroke="#3c081c" stroke-width="3"/>
    <path d="M2 0H36Q27 64 11 128L18 208H0Z" fill="url(#weir-velvet)"/>
    <path d="M56 0Q49 58 18 125Q21 158 41 208" fill="none" stroke="#fc7781" stroke-opacity=".47" stroke-width="2"/>
    <path d="M65 0Q58 61 19 127Q27 163 46 208" fill="none" stroke="url(#weir-brass)" stroke-width="3"/>
    <path d="M-1 122Q11 128 23 119M-1 127Q11 133 23 124Q30 132 32 149" fill="none" stroke="#f3bc60" stroke-width="3"/>
    <path d="M32 145L28 165L40 162Z" fill="url(#weir-brass)"/><circle cx="32" cy="145" r="5" fill="url(#weir-brass)"/>
  </g>`,
  )}
  ${[0, 1, 2].map(
    i => svg`<g transform=${`translate(${i * 190} 0)`}>
    <path d="M-8 0Q95 83 198 0Z" fill="#100813" opacity=".6"/>
    <path d="M-8 -4H198Q95 76 -8 -4" fill="url(#weir-swag)" stroke="#df8a45" stroke-width="3"/>
    <path d="M0 0 Q95 44 190 0M10 0 Q95 19 180 0" stroke="#f35666" stroke-opacity=".4" stroke-width="2" fill="none"/>
    ${repeat(12, k => svg`<circle cx=${10 + k * 15.4} cy=${38 - 0.003 * (k * 15.4 - 85) ** 2} r="2.7" fill="#ffd780"/>`)}
  </g>`,
  )}
  ${[190, 380].map(
    x => svg`<g transform=${`translate(${x} 10)`}>
    <path d="M0 0V23" stroke="#c07336" stroke-width="3"/>
    <path d="M0 20L-7 47Q0 50 7 47Z" fill="url(#weir-brass)"/>
    <circle r="9" fill="url(#weir-brass)"/><circle cy="23" r="5" fill="#ffe097"/>
  </g>`,
  )}
  <rect width="570" height="5" fill="url(#weir-brass)"/>`
}

type ReelStatus = 'Recording' | 'Armed' | 'Held' | 'Empty' | 'Off'

function wheel(
  x: number,
  index: number,
  angle: number,
  selected: boolean,
  reverse: boolean,
  status: ReelStatus,
) {
  const tint = accent(index)
  return svg`<g transform=${`translate(${x} 116)`}>
    ${
      selected
        ? svg`<path d="M-19 -98H19L95 87H-95Z" fill="url(#weir-pool)"/>
      <ellipse cy="80" rx="84" ry="7" fill="#febb64" opacity=".35"/>`
        : null
    }
    <ellipse cy="78" rx="63" ry="5" fill="#100719" opacity=".7"/>
    <path d="M-26 71V51H26V71L51 77H-51Z" fill="#56222c" stroke="url(#weir-brass)" stroke-width="3"/>
    <circle cy="4" r="68" fill="#0f0e19" stroke="#0c0815" stroke-width="4"/>
    <circle r="68" fill="#481523" stroke=${selected ? tint : '#aa6949'} stroke-width=${selected ? 4 : 2}/>
    ${
      selected
        ? repeat(
            24,
            n => svg`<g transform=${`rotate(${n * 15})`}>
      <circle cy="-64" r="6.5" fill="url(#weir-light)"/><circle cy="-64" r="2" fill="#fff9c9"/>
    </g>`,
          )
        : svg`<circle r="64" fill="none" stroke="#cc8751" stroke-width="2.8" stroke-dasharray="1 7.38"/>`
    }
    <circle r="59.5" stroke="url(#weir-brass)" stroke-width="4" fill="#201821"/>
    ${repeat(5, n => svg`<circle r=${52 + n} fill="none" stroke=${n % 2 ? '#311625' : '#86503d'} stroke-width=".8"/>`)}
    <circle r="49" fill="#120f1b" stroke="#ffde8d" stroke-width="1.7"/>
    <g transform=${`rotate(${angle})`}>
      ${repeat(
        5,
        n => svg`<g transform=${`rotate(${n * 72})`}>
        <path d="M-17 -14Q-11 -38 -18 -46Q-9 -50 17 -47Q0 -39 9 -16Z"
          fill="url(#weir-brass)" stroke="#733622" stroke-width="1.4"/>
        <path d="M-11 -43L5 -45L-5 -37L-7 -24Z" fill=${tint} stroke="#572a2d" stroke-width="1.3"/>
        <circle cy="-27" cx="-6" r="2.1" fill="#633427"/>
        <circle cy="-56" r="1.8" fill=${tint}/>
      </g>`,
      )}
      <path d="M-5 -59L0 -51L5 -59Z" fill="#fff6d5"/>
    </g>
    <circle r="24" stroke="url(#weir-brass)" stroke-width="4" fill=${tint}/>
    <circle r="20.5" stroke="#582335" stroke-width="1" fill="none"/>
    <text y="10" text-anchor="middle" fill=${ink} font-family="Georgia,serif" font-size="31" font-weight="bold">${index}</text>
    <g transform=${reverse ? 'scale(-1 1)' : ''}>
      <path d="M-37 -51Q-6 -72 30 -55" stroke=${tint} stroke-width="3" fill="none"/>
      <path d="M38 -50L29 -61L23 -52Z" fill=${tint}/>
    </g>
    <rect x="-19" y="55" width="38" height="19" rx="7" fill="#2c1621" stroke="url(#weir-brass)" stroke-width="2"/>
    ${
      status === 'Recording'
        ? svg`<circle cy="64" r="6.5" fill="#ff5056"/><circle cx="-2" cy="62" r="2.4" fill="#ffd4ac"/>`
        : status === 'Armed'
          ? svg`<circle cy="64" r="5.5" fill="none" stroke="#ffad8e" stroke-width="2.5"/>`
          : status === 'Held'
            ? svg`<path d="M-5 58L7 64L-5 70Z" fill=${tint}/>`
            : null
    }
  </g>`
}

type Range = { key: string; min: number; max: number; label: string; unit: string }

function slide({ patch: p, change, sockets }: Face, spec: Range, reel: number, tint: string) {
  const { min, max, label, unit } = spec
  const key = spec.key + (reel || '')
  const value = p[key]!
  const title = (reel ? `Reel ${reel} ` : '') + label + unit
  const update = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const next = input.valueAsNumber
    const bounded = Number.isFinite(next) ? Math.max(min, Math.min(max, Math.round(next))) : value
    input.value = String(bounded)
    if (bounded !== value) change({ [key]: bounded })
  }
  return html`<div style="display:grid;min-width:0;align-content:start">
    <label style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:2px;line-height:1.2">
      <span style="font-size:11px">${label}<span style="color:#d4b88f">${unit === ' steps' ? '' : unit === '%' ? ' %' : unit}</span></span>
      <input type="number" aria-label=${title + ' value'} min=${min} max=${max} step="1" .value=${String(value)}
        style=${`width:${max > 9999 ? 63 : 53}px;height:26px;padding:1px 2px;border:1px solid #845347;border-radius:3px;color:${tint};background:#1b131d;text-align:center;font:bold 12px monospace`}
        @change=${update} @keydown=${focusedKey((e: KeyboardEvent) => {
          if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur()
          if (e.key === 'Escape') (e.currentTarget as HTMLInputElement).value = String(value)
        })}/>
    </label>
    <input type="range" min=${min} max=${max} step="1" aria-label=${title} .value=${String(value)}
      aria-valuetext=${spec.key === 'pan' ? (value === 64 ? 'Center' : `${Math.abs(value - 64)} ${value < 64 ? 'left' : 'right'}`) : value + unit}
      @input=${update} style=${`width:100%;height:27px;margin:0;accent-color:${tint};cursor:ew-resize`}/>
    ${sockets?.(key)}
  </div>`
}

const button =
  'padding:3px 2px;border-radius:5px;font:600 clamp(11px,2.7cqi,13px) system-ui;box-shadow:inset 0 1px #fff3,0 2px #150b17;'
const rail = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;'

export const face: Draw = state => {
  const { patch: p, tick, change } = state
  const selected = p.edit!,
    tint = accent(selected)
  const panel = tapePanel(p)
  const slot = p.slot!
  const live = (i: number) => panel?.readings[i - 1]
  const rec = (i: number) => live(i)?.recording ?? !!p['record' + i]
  const playing = (i: number) => !!live(i)?.seconds
  const reelStatus = (i: number): ReelStatus =>
    live(i)?.recording ? 'Recording' : rec(i) ? 'Armed' : playing(i) ? 'Held' : live(i) ? 'Empty' : 'Off'
  const disabled = !panel || !slot || panel.busy
  const setNumber = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const n = input.valueAsNumber
    const bounded = Number.isFinite(n) ? Math.min(99, Math.max(0, Math.round(n))) : slot
    input.value = String(bounded)
    if (bounded !== slot) change({ slot: bounded })
  }
  return html`<section aria-label="Three loop recorders" style="color:#fff0d8;border:1px solid #935139;border-radius:5px;background:linear-gradient(100deg,#41172a,#2c1623 50%,#4d1828)">
    <div style="position:relative">
      <svg viewBox="0 0 570 208" style="display:block;width:100%" aria-hidden="true">
        ${velvet()}
        ${reels.map(i => {
          const direction = p['reverse' + i] ? -1 : 1
          const pace =
            p.clock === 2 && p.freeRate
              ? 15000 / ((state.tempo || 120) * p.advanceMs!)
              : p.clock === 1
                ? 2
                : 1
          const phase = playing(i)
            ? live(i)!.head
            : (((tick * pace - p['offset' + i]!) / p['length' + i]!) * direction * p['speed' + i]!) / 100
          return wheel(109 + (i - 1) * 176, i, phase * 360, selected === i, direction < 0, reelStatus(i))
        })}
        <rect y="200" width="570" height="8" fill="url(#weir-brass)"/>
        ${repeat(27, i => svg`<circle cx=${12 + i * 21} cy="204" r="2.7" fill=${i === Math.floor(tick * 2) % 27 ? '#fffdea' : '#5c2521'}/>`)}
      </svg>
      <div style=${rail + 'position:absolute;inset:12% 3% 3% 3%'}>
        ${reels.map(i =>
          keyButton(
            html,
            {
              label: 'Edit reel ' + i,
              hint: 'Edit reel ' + i,
              pressed: selected === i,
              style: 'background:transparent;border:0;outline-offset:-3px;box-shadow:none;border-radius:50%',
            },
            '',
            () => change({ edit: i }),
          ),
        )}
      </div>
    </div>
    <div style=${rail + 'padding:6px 6px 8px;background:#251520'}>
      ${reels.map(i => {
        const reverse = !!p['reverse' + i]
        const status = reelStatus(i)
        return html`<div style="display:grid;gap:5px;min-width:0">
          ${keyButton(
            html,
            {
              label: 'Record reel ' + i + ', ' + status,
              hint: status === 'Recording' ? 'Punch out' : status === 'Armed' ? 'Disarm' : 'Record',
              pressed: rec(i),
              style:
                button +
                (rec(i)
                  ? 'background:linear-gradient(#bb3047,#7a1023);border-color:#ff8792;color:#fff2da;'
                  : 'background:#3a2231;border-color:#b57673;color:#ffbab6;'),
            },
            html`Record <span style="display:block;font:500 11px/1.2 system-ui">${status}</span>`,
            () => change({ ['record' + i]: rec(i) ? 0 : p['record' + i] === 1 ? 2 : 1 }),
          )}
          ${keyButton(
            html,
            {
              label: `Play reel ${i} ${reverse ? 'forward' : 'backward'}`,
              hint: reverse ? 'Play forward' : 'Play backward',
              pressed: reverse,
              style:
                button +
                `color:${accent(i)};background:linear-gradient(#372730,#271722);border-color:${selected === i ? accent(i) : '#774a47'}`,
            },
            html`<span aria-hidden="true">${reverse ? '◀' : '▶'}</span> ${p['speed' + i]}%`,
            () => change({ ['reverse' + i]: +!reverse }),
          )}
        </div>`
      })}
    </div>
    <div style=${`display:flex;align-items:center;gap:5px;padding:5px 8px;background:${tint};color:${ink};font:700 14px Georgia,serif`}>
      <span>Reel ${selected}</span>
      <span style="margin-left:auto;font:600 11px monospace">${playing(selected) ? live(selected)!.seconds.toFixed(2) + ' s' : p['length' + selected] + ' steps'}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));padding:7px;gap:4px 10px">
      ${timing.map(f => slide(state, f, selected, tint))}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));padding:0 7px 7px;gap:4px 10px">
      ${mix.map(f => slide(state, f, selected, tint))}
    </div>
    <div style="background:#231724;padding:7px;border-top:1px solid #955340;display:grid;gap:7px">
      <div role="group" aria-label="All reels" style=${rail + 'grid-template-columns:repeat(auto-fit,minmax(min(158px,100%),1fr))'}>
        ${globalControls.map(f => slide(state, f, 0, '#ffde91'))}
        ${p.clock === 2 ? control(freeRate, p.freeRate!, v => change({ freeRate: v })) : null}
        ${p.clock === 2 && p.freeRate ? slide(state, advanceMs, 0, '#ffde91') : null}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));gap:5px 12px;align-items:center">
        <div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:5px;align-items:center">
          <label style="font-size:12px;color:#ffde91">Local set
            <input aria-label="Local set number, zero disables restore" type="number" min="0" max="99" step="1"
              .value=${String(slot)} @change=${setNumber} ?disabled=${panel?.busy}
              @keydown=${focusedKey((e: KeyboardEvent) => {
                if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur()
              })}
              style="width:46px;height:32px;border:1px solid #835348;border-radius:4px;background:#130e16;text-align:center;font:bold 13px monospace"/>
          </label>
          ${keyButton(
            html,
            {
              label: panel?.replace ? 'Replace' : 'Save',
              disabled,
              style: button + `background:#532539;border-color:#b16b58;opacity:${disabled ? 0.56 : 1}`,
            },
            panel?.replace ? 'Replace' : 'Save',
            () => panel?.store(),
          )}
          ${keyButton(
            html,
            {
              label: 'Load',
              disabled,
              style: button + `background:#265059;border-color:#78b2ac;opacity:${disabled ? 0.56 : 1}`,
            },
            'Load',
            () => panel?.load(),
          )}
        </div>
        ${panel?.status ? html`<span role="status" style="font:12px/1.3 system-ui;color:#edd4ab">${panel.status}</span>` : null}
      </div>
    </div>
  </section>`
}
