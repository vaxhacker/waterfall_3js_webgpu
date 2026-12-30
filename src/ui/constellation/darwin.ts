import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import {
  breed,
  editGene,
  gene,
  origin,
  pinned,
  seedPool,
  stepAt,
  undoBrood,
} from '@waterfallsim/studio/scene/constellation/darwin'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'
import type { Surface } from '@waterfallsim/studio/ui/constellation/surface'
import type { Draw, Face } from '@waterfallsim/studio/ui/constellation/types'

const traits = [
  { name: 'Brightness', color: '#9cf3d2', tip: 'Tone brightness' },
  { name: 'Contour', color: '#9cdffd', tip: 'Shape and envelope' },
  { name: 'Rhythm', color: '#ffc688', tip: 'Density and accents' },
  { name: 'Sequence', color: '#f9acc6', tip: 'Pitch order and range' },
]
const label = (id: number) => String.fromCharCode(65 + Math.floor(id / 8)) + (1 + (id % 8))

// The same four traits determine the colors, body depth, markings and tail of every fish.
function specimen(p: Patch, id: number) {
  const light = gene(p, id, 0)
  const shape = gene(p, id, 1)
  const rhythm = gene(p, id, 2)
  const order = gene(p, id, 3)
  return guard([light, shape, rhythm, order], () => {
    const depth = 9 + 12 * shape
    const fan = 7 + 18 * order
    const stripes = 1 + Math.round(rhythm * 6)
    const skin = `hsl(${208 - 170 * light} 82% ${60 + 11 * light}%)`
    const fin = `hsl(${282 - 268 * light} 90% 75%)`
    return html`<svg viewBox="0 0 100 64" aria-hidden="true">
      <g transform="translate(0 32)" stroke-linecap="round" stroke-linejoin="round">
        <path fill=${fin} d=${`M34 1 Q54 ${-depth - 14} 74 1 Q50 ${depth + 18} 34 1`}/>
        <path fill=${fin} stroke=${fin} stroke-width="2"
          d=${`M33 0Q23 -1 6 ${-fan}Q${17 - shape * 10} 0 6 ${fan}Q23 1 33 0Z`}/>
        <path fill="none" stroke="#fff7cf" opacity=".72"
          d=${`M11 ${-fan * 0.65}L25 0 11 ${fan * 0.65}M15 0H24`}/>
        <path fill=${skin} d=${`M19 0C40 -3 38 ${-depth} 64 ${-depth}Q85 ${-depth} 96 0Q85 ${depth} 64 ${depth}C38 ${depth} 40 3 19 0`}/>
        <path fill="#fff8dd" opacity=".46" d=${`M32 2 Q65 ${depth * 0.5} 95 0Q81 ${depth} 64 ${depth}Q48 ${depth} 32 2`}/>
        ${Array.from({ length: stripes }, (_, i) => {
          const x = 39 + (29 * (i + 0.5)) / stripes
          const h = (depth * (x - 25)) / 46
          return svg`<path fill="none" stroke="#102942" opacity=".54" stroke-width=${2 + 4 / stripes}
            d=${`M${x} ${-h}q-5 ${h * 0.6} 0 ${h * 1.25}`}/>`
        })}
        <path fill=${fin} stroke="#fff6ce" d=${`M67 2Q48 -1 43 ${depth * 0.78}Q60 ${depth * 0.98} 67 2Z`}/>
        <path fill="none" stroke="#0c3546" opacity=".6" d="M74 -7 Q67 0 74 7"/>
        <circle cx="82" cy="-2" r="5.3" fill="#fffae0"/>
        <circle cx="83" cy="-2" r="3.7" fill="#091924"/>
        <circle cx="84" cy="-3" r="1.3" fill="white"/>
      </g>
    </svg>`
  })
}

function phrase(p: Patch, tick: number) {
  const steps = Array.from({ length: 16 }, (_, i) => stepAt(p, i))
  const pitches = steps.filter(s => s.on).map(s => s.pitch)
  const low = Math.min(0, ...pitches)
  const span = Math.max(12, Math.max(0, ...pitches) - low)
  const active = ((Math.floor(tick) % 16) + 16) % 16
  return html`<div>
    <div class="darwin-line">
      <strong>Internal sequence</strong>
      <span>${pitches.length} attacks / 16 steps</span>
    </div>
    <svg class="darwin-roll" viewBox="0 0 384 56" role="img"
    aria-label=${`Internal sequence, semitones from root. ${steps.map(s => (s.on ? s.pitch : 'rest')).join(', ')}`}>
    ${steps.map(({ on, pitch, velocity }, i) => {
      const y = 42 - ((pitch - low) * 33) / span
      return svg`<g transform=${`translate(${i * 24} 0)`}>
        <rect width="23" height="56" rx="3" fill=${i === active ? '#325f6b' : i % 4 ? '#092031' : '#0f3444'}/>
        ${
          on
            ? svg`
          <path stroke="#8aeaef" stroke-opacity=".45" d=${`M12 ${y}V48`}/>
          <circle cx="12" cy=${y} r=${3 + velocity * 4} fill=${i === active ? '#fff2b9' : '#8cebd2'}/>
          <circle cx="11" cy=${y - 1} r="1.4" fill="#fff"/>`
            : null
        }
        <path stroke=${i === active ? '#ffcb8f' : '#63929e'} stroke-width="2" d="M5 51H18"/>
      </g>`
    })}
  </svg></div>`
}

function trait({ patch: p, change, editor }: Face, selected: number, lane: number) {
  const { name, color, tip } = traits[lane]!
  const value = Math.round(100 * gene(p, selected, lane))
  const parent = origin(p, selected, lane)
  const source = parent < 0 ? '' : 'From ' + label(parent)
  return html`<div style="--accent:${color}">
    <div class="darwin-value"><b>${name}</b><span>${source}</span><output>${value}%</output></div>
    ${
      editor || lane < 2
        ? rangeInput({
            label: name,
            name: label(selected) + ' ' + name,
            tip,
            min: 0,
            max: 100,
            step: 1,
            value,
            unit: '%',
            change: n => change(editGene(p, lane, n / 100)),
          })
        : html`<div class="darwin-readout"><div style="width:${value}%"></div></div>`
    }
  </div>`
}

export const face: Draw = state => {
  const { patch: p, change, tick } = state
  const parents = pinned(p)
  const selected = Math.min(p.selected!, p.rows! * 8 - 1)
  const kept = parents.includes(selected)
  const full = parents.length === 8
  const mask = 'pins' + Math.floor(selected / 8)
  const pin = () => change({ [mask]: p[mask]! ^ (1 << (selected % 8)) })
  const start = (random: boolean) => {
    const source = random ? 'random fish' : 'variations of ' + label(selected)
    if (confirm(`Replace all generations with eight ${source}?`)) change(seedPool(p, random))
  }
  return html`
    <div class="darwin-tank">
      <div class="darwin-line">
        <strong>Generation ${p.generation}</strong>
        <span>${parents.length ? 'Parents · ' + parents.map(label).join(' ') : 'Pin a parent to breed'}</span>
      </div>
      <div class="darwin-school" role="group" aria-label="Audition fish">
        ${Array.from({ length: p.rows! * 8 }, (_, id) => {
          const picked = parents.includes(id)
          const hint = 'Audition ' + label(id) + (picked ? ', pinned parent' : '')
          return html`<button type="button" aria-label=${hint} title=${hint}
            aria-pressed=${id === selected} @click=${() => change({ selected: id })}>
            ${specimen(p, id)}
            <span>${
              picked
                ? html`<svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true">
              <path fill="#ffce89" d="M0 0H8V10L4 7 0 10Z"/></svg>`
                : null
            }${label(id)}</span>
          </button>`
        })}
      </div>
      <div class="darwin-buttons">
        <button type="button" class="darwin-pin" ?disabled=${!kept && full} aria-pressed=${kept}
          @click=${pin}>${kept ? 'Unpin' : 'Pin'} ${label(selected)}</button>
        <button type="button" class="darwin-breed" title="Add eight offspring from pinned parents" ?disabled=${!parents.length}
          @click=${() => change(breed(p))}>Breed</button>
        <button type="button" ?disabled=${p.rows === 1}
          title=${p.rows === 1 ? 'Only the original pool remains' : 'Remove the newest generation'}
          @click=${() => change(undoBrood(p))}>Drop brood</button>
      </div>
      ${full ? html`<span>Eight parents pinned. Unpin one to add another.</span>` : null}
      ${p.rows === 4 ? html`<span>Breeding replaces the oldest generation.</span>` : null}
      <div class="darwin-detail">
        <div class="darwin-glass">
          <b>${label(selected)}</b>
          ${specimen(p, selected)}
        </div>
        <div class="darwin-traits">
          ${keyed(
            selected,
            traits.map((_, i) => trait(state, selected, i)),
          )}
        </div>
      </div>
      ${phrase(p, tick)}
      <div class="darwin-buttons" role="group" aria-label="Preserve traits of selected fish">
        <strong>Keep</strong>
        ${['Tone', 'Rhythm', 'Sequence'].map(name => {
          const key = 'hold' + name
          const hold = !!p[key]
          return html`<button type="button" aria-pressed=${hold} aria-label=${'Keep ' + name}
            @click=${() => change({ [key]: hold ? 0 : 1 })}>${name}</button>`
        })}
      </div>
      <div class="darwin-buttons">
        <button type="button" @click=${() => start(false)}>Seed from ${label(selected)}</button>
        <button type="button" @click=${() => start(true)}>Random pool</button>
      </div>
    </div>`
}

export const surface: Surface = p => html`
  <section class="darwin">
    <style>
      .darwin {
        --accent:#82e7cf;--hull:#0b2937;--light:#d2fff4;--seam:#406879;--corner:8px;
        --letter:'Trebuchet MS',system-ui,sans-serif;--legend:600 12px var(--letter);
        display:grid;grid-template-columns:minmax(0,1fr);gap:10px;
        color:#d6f2f9;padding:8px;border-radius:16px;
        background:linear-gradient(150deg,#17525e,#102d40 17%,#071929 48%,#0a2231);
        box-shadow:inset 0 1px #a4ffef66
      }
      .darwin-head,.darwin-line,.darwin-buttons,.darwin-value,.darwin-tail {
        display:flex;flex-wrap:wrap;align-items:center;gap:6px
      }
      .darwin-head {padding:4px;gap:10px;justify-content:space-between}
      .darwin-head strong {
        flex:1 1 150px;color:#fff1cf;letter-spacing:-.03em;text-wrap:balance;
        font:italic 700 clamp(21px,6.2cqi,38px)/1.04 Georgia,serif;text-shadow:0 2px #062338
      }
      .darwin-tank {
        display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:10px;
        font:12px/1.35 var(--letter);border-radius:14px;border:1px solid #72b3bc;
        box-shadow:inset 0 3px 12px #011223aa,0 2px 0 #021320;
        background:radial-gradient(ellipse at 46% 0,#17616e,transparent 50%),
          repeating-linear-gradient(121deg,#acfbe005,transparent 32px,#acefff03 34px,transparent 69px),
          linear-gradient(#0d3549,#031928 64%,#092031)
      }
      .darwin-line {justify-content:space-between;font:12px/1.4 ui-monospace,monospace}
      .darwin-line strong {color:#daffff}
      .darwin-line span,.darwin-tank>span {color:#ffda9f}
      .darwin-school {display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
      .darwin-school button {
        display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:3px 1px;gap:1px;color:#bde4ec;
        background:#03142491;border:1px solid #609fa36e;border-radius:8px;min-height:43px;
        font:600 11px/1.2 ui-monospace,monospace
      }
      .darwin-school button>svg {display:block;width:100%;max-width:78px}
      .darwin-school button span {display:flex;align-items:center;gap:3px}
      .darwin-school button:hover {border-color:#bcf9ff;background:#195160}
      .darwin-school button[aria-pressed=true] {
        color:#fff2c5;background:radial-gradient(ellipse at center,#45616b,#1a3646);
        border-color:#ffe2a7;box-shadow:inset 0 0 0 1px #ffedc57a,0 0 8px #ffce7133
      }
      .darwin-tank button:focus-visible {outline-color:#fff2ba;outline-offset:1px}
      .darwin-buttons button {
        min-height:36px;flex:1 1 auto;line-height:1.15;border-radius:8px;
        padding:5px 7px;border-color:#4d7888;font-weight:600;
        background:linear-gradient(#214557,#133042);color:#e2f5f8
      }
      .darwin-buttons button:hover {border-color:#bff6ef}
      .darwin-buttons button[aria-pressed=true],.darwin-buttons .darwin-breed {
        color:#062833;background:#82e7cf;border-color:#aeffe5
      }
      .darwin-buttons .darwin-pin[aria-pressed=true] {background:#ffce89;border-color:#ffe6bb}
      .darwin-buttons button:disabled {opacity:.6;cursor:default}
      .darwin-detail {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
      .darwin-glass {
        flex:1 1 120px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;position:relative;
        background:radial-gradient(circle at 86% 23%,#174b5d 3px,#92dee9 3.5px,transparent 4.5px),
          radial-gradient(circle at 91% 12%,transparent 2px,#92dee9 2.5px,transparent 3.5px),
          radial-gradient(ellipse at 48% 84%,#2570865e,#04142000 69%);
        border-bottom:1px solid #4c838e;border-radius:45%
      }
      .darwin-glass>b {position:absolute;left:4px;top:2px;color:#ffda9f;font:700 14px monospace}
      .darwin-glass>svg {width:min(100%,192px);filter:drop-shadow(0 4px 4px #001822)}
      .darwin-traits {flex:3 1 266px;min-width:0;display:grid;gap:6px 12px;
        grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}
      .darwin-value {color:var(--accent);justify-content:space-between;gap:2px}
      .darwin-value span {font-size:11px;color:#c7dbe9}
      .darwin-value output {font:600 12px monospace}
      .darwin-traits input {width:100%;height:32px;margin:0;display:block}
      .darwin-readout {height:5px;background:#234354;margin:12px 0;border-radius:4px}
      .darwin-readout>div {height:100%;border-radius:4px;background:var(--accent)}
      .darwin-roll {display:block;width:100%;max-height:82px;margin-top:5px;background:#092031;border-radius:5px}
      @container (min-width:346px) {
        .darwin .darwin-sources>.cluster[data-style=dial],.darwin .darwin-notes>.cluster {
          grid-template-columns:repeat(2,minmax(0,1fr))
        }
      }
      @container (min-width:624px) {
        .darwin .darwin-sources>.cluster[data-style=dial],.darwin .darwin-notes>.cluster {
          grid-template-columns:repeat(4,minmax(0,1fr));column-gap:8px
        }
      }
      .darwin-sources,.darwin-notes {padding:6px 0;border-top:1px solid #3a606f}
      .darwin-breeding {--accent:#ffce89;--light:#ffefcd}
      .darwin-notes {--accent:#9cdffd;--light:#def2ff}
      .darwin-tail {gap:10px;padding:2px 2px 4px}
      .darwin-tail>.cluster {flex:1 1 172px}
      @container (max-width:390px) {
        .darwin-school {grid-template-columns:repeat(4,minmax(0,1fr))}
        .darwin-glass>svg {max-width:132px}
        .darwin-tank {padding:7px}
        .darwin-traits {grid-template-columns:minmax(0,1fr);gap:4px}
        .darwin-buttons {gap:4px}
        .darwin-buttons button {padding-inline:5px}
      }
    </style>
    <div class="darwin-head">${p.name}${p.power}</div>
    ${p.inlet}${p.notice}${p.programs}
    ${p.art}
    <div class="darwin-breeding" role="group" aria-label="Breeding">
      ${p.dials('mutation variance seed', 'slide')}
    </div>
    <div class="darwin-sources" role="group" aria-label="Voice">
      ${p.dials('sourceA sourceB blend', 'slide')}
      ${p.dials('partials spread vowel decay', 'dial')}
    </div>
    <div class="darwin-notes" role="group" aria-label="Internal sequence">
      ${p.dials('gate skew scale transpose', 'slide')}
    </div>
    ${p.performance}
    <div class="darwin-tail">${p.dials('$level')}${p.brand}</div>
    ${p.outlets}
  </section>`
