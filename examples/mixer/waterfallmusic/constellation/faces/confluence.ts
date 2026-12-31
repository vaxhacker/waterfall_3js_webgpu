import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { html, svg } from 'lit'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  anchors,
  batch,
  columns,
  initialPasses,
  limit,
  point,
  position,
  rows,
  sources,
  trainMap,
} from '@waterfallmusic/sdk/constellation/confluence'

const caption = 'font:12px ui-monospace,monospace;letter-spacing:.025em;color:#c6ccd2'
const amber = '#ffb951'
const ice = '#7ddcde'
const side = 32
const coord = (value: number) => (value + 0.5) * side
const num = (value: number) => String(value + 1).padStart(2, '0')

export const face: Draw = ({ patch: p, tick, change }) => {
  const { layout, slice, cell, center, route, index, neighbors, pulse, interval } = position(p, tick)
  const { edit = 0, mode = 2, span = 85, motion = 0 } = p
  const key = anchors[edit] ?? 'A'
  const reverse = motion === 1 || (motion === 2 && pulse % 2 === 1)
  const phase = tick / interval - pulse
  const path = route.map(({ x, y }) => `${coord(x)},${coord(y)}`).join(' ')
  const detail = [
    { name: 'Brightness', value: slice.feature.edge },
    { name: 'Roughness', value: slice.feature.breath },
    { name: 'Sustain', value: slice.feature.body },
  ]
  const destination = point(cell)
  const example = layout[p[key] ?? 0]!
  const passes = p.passes || initialPasses

  return html`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));gap:11px;padding:5px">
      <section style="min-width:0">
        <div style="${caption};display:flex;align-items:center;justify-content:space-between;margin-bottom:7px">
          <span style="color:${ice}">MAP · 8 × 6</span><span>POINT ${key}</span>
        </div>
        <div style="position:relative;aspect-ratio:8 / 6;border-radius:4px;overflow:hidden;
          background:radial-gradient(ellipse at 45% 60%,#231e27,#100f14);box-shadow:inset 0 0 0 1px #404144">
          <svg viewBox="0 0 256 192" width="100%" height="100%" style="display:block" aria-hidden="true">
            ${layout.map(({ feature }, i) => {
              const { x, y } = point(i)
              const size = 1.9 + feature.body * 4.5
              const fill = `hsl(${186 - feature.edge * 156} 73% ${52 + 14 * feature.breath}%)`
              return svg`<g transform="translate(${coord(x)} ${coord(y)})">
                <path d="M-15 -10v-5h5 M15 10v5h-5" stroke="#393944" fill="none"/>
                <circle r=${size * 1.8} fill=${fill} opacity=${neighbors.includes(i) ? 0.26 : 0.08}/>
                <circle r=${size} fill=${fill} opacity=${neighbors.includes(i) ? 1 : 0.75}/>
                <path d="M-9 10h${18 * feature.breath}" stroke=${fill} stroke-width="1.5" opacity="0.67"/>
              </g>`
            })}
            ${
              mode >= 2
                ? svg`<polygon points=${path} stroke=${ice} stroke-width="1.2"
              stroke-dasharray=${mode === 2 ? 'none' : '3 4'} fill="none" opacity=".82"/>`
                : ''
            }
            ${
              mode !== 0 && p.radius
                ? svg`<circle cx=${coord(center.x)} cy=${coord(center.y)} r=${side * p.radius}
              stroke=${amber} fill=${amber} fill-opacity=".06" stroke-dasharray="4 3" opacity=".85"/>`
                : ''
            }
            ${route.map(({ x, y }, i) => {
              const markers = anchors.filter((_, j) => route[j]!.x === x && route[j]!.y === y)
              if (markers[0] !== anchors[i]) return null
              const editing = markers.includes(key)
              return svg`<g transform="translate(${coord(x)} ${coord(y)})">
                <rect x="-12" y="-12" width="24" height="24" rx="4" fill="#101318" fill-opacity=".92"
                  stroke=${editing ? '#fff' : ice} stroke-width=${editing ? 1.8 : 0.8} />
                ${markers.map(
                  (marker, j) => svg`<text x=${markers.length === 1 ? 0 : j % 2 ? 5 : -5}
                  y=${markers.length <= 2 ? 4 : j < 2 ? -1 : 9} fill=${marker === key ? '#fff' : ice}
                  text-anchor="middle" font-size=${markers.length > 2 ? 10 : 12} font-weight="bold">${marker}</text>`,
                )}
              </g>`
            })}
            <circle cx=${coord(destination.x)} cy=${coord(destination.y)} r=${12 + 3 * phase}
              fill="none" stroke=${amber} stroke-width="2" />
          </svg>
          <div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(${columns},1fr);
            grid-template-rows:repeat(${rows},1fr)">
            ${layout.map(({ id }, i) => {
              const label = `Set point ${key} to slice ${num(id)}`
              return html`<button type="button" aria-label=${label} title=${label} aria-pressed=${p[key] === i}
                style="background:transparent;border:0;box-shadow:none;padding:0;min-height:0;outline-offset:-2px"
                @click=${() => change({ [key]: i })}></button>`
            })}
          </div>
        </div>
      </section>
      <section style="display:flex;flex-direction:column;justify-content:space-between;gap:7px;min-width:0">
        <div style="${caption};display:flex;justify-content:space-between">
          <span style="color:${amber}">SLICE ${num(slice.id)} / 48</span>
          <span>${reverse ? 'REVERSE' : 'FORWARD'}</span>
        </div>
        <svg viewBox="0 0 256 72" preserveAspectRatio="none" aria-label="Current slice amplitude envelope and selected length"
          role="img" style="display:block;width:100%;height:72px;background:#151319;border-radius:4px">
          <path d="M0 36H256 M64 0v72 M128 0v72 M192 0v72" stroke="#403946" fill="none"/>
          ${slice.wave.map((peak, i) => {
            const x = i * 2 + 1
            const h = 32 * peak
            return svg`<path d="M${x} ${36 - h}v${h * 2}"
              stroke=${x <= span * 2.56 ? amber : '#736356'} stroke-width="1.55"/>`
          })}
          <path d="M${Math.min(255, span * 2.56)} 0v72" stroke=${ice} stroke-width="1.5"/>
        </svg>
        <div style="display:grid;gap:4px">
          ${detail.map(
            ({ name, value }) => html`<div style="${caption};display:grid;align-items:center;
            grid-template-columns:86px 1fr 32px;gap:6px">
            <span>${name}</span>
            <div style="background:#27343a;height:4px;border-radius:2px;overflow:hidden">
              <div style="background:${ice};height:100%;width:${100 * value}%"></div>
            </div>
            <span style="text-align:right">${Math.round(100 * value)}%</span>
          </div>`,
          )}
        </div>
        <div style="display:grid;gap:4px;grid-template-columns:repeat(4,minmax(0,1fr))">
          ${anchors.map(
            (marker, i) => html`<button type="button" aria-pressed=${edit === i}
            aria-label=${`Edit point ${marker}, slice ${num(layout[p[marker] ?? 0]?.id ?? 0)}`}
            style="display:grid;gap:1px;padding:5px 0;border-bottom:3px solid ${i === index ? ice : '#37424c'}"
            @click=${() => change({ edit: i })}>
            <b>${marker}</b><span style="font:12px monospace">${num(layout[p[marker] ?? 0]?.id ?? 0)}</span>
          </button>`,
          )}
        </div>
      </section>
      <section style="min-width:0;grid-column:1/-1;display:grid;gap:10px;align-items:end;
        grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));border-top:1px solid #41414b;padding-top:9px">
        <div style="display:grid;gap:6px">
          <span style="${caption};color:${ice}">BOTH MAPS · ${passes} / ${limit} PASSES</span>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
            <button type="button" style="min-height:36px;padding:4px"
              title="Start both maps from scratch with the current slices"
              @click=${() => change(trainMap(p, 'restart').patch)}>Restart · ${batch}</button>
            <button type="button" style="min-height:36px;padding:4px" ?disabled=${passes >= limit}
              title="Train both maps further using every slice"
              @click=${() => change(trainMap(p, 'continue').patch)}>Continue +${batch}</button>
          </div>
        </div>
        <label style="${caption};min-width:0;display:grid;gap:6px;color:${amber}">
          <span>TRAIN SLICE ${num(example.id)} · POINT ${key}</span>
          ${choiceMenu(
            html,
            {
              label: 'Replace and train slice ' + num(example.id) + ' at point ' + key,
              hint: 'Replace and train just this slice. The selected point follows it.',
              style: 'min-height:36px;width:100%;color:#e5e5ee;background:#252431;padding:4px',
              choices: sources,
            },
            example.card,
            card => change(trainMap(p, { card }).patch),
          )}
        </label>
      </section>
    </div>`
}
