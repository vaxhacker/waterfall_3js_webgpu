import { html, svg } from 'lit'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import {
  breed,
  collect,
  gene,
  level,
  library,
  nameParent,
  occupied,
  parentName,
  recallParent,
  recallSound,
  saveParent,
  origin,
  pinned,
  position,
  seedPool,
  undoBrood,
} from '@waterfallmusic/sdk/constellation/spawning'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'

const pigments = ['#efd692', '#a6e1be', '#cfacdf', '#88cce3']
const slots = [0, 1, 2, 3]
const names = ['Solo', 'Sweep', 'Blend']
const label = (id: number) => String.fromCharCode(65 + Math.floor(id / 8)) + ((id % 8) + 1)
const panel = 'display:flex;flex-wrap:wrap;gap:5px;align-items:center'
const button = (lit: boolean) =>
  `font:inherit;min-height:32px;border-radius:5px;padding:4px 9px;color:${lit ? '#181c20' : '#ebebec'};background:${lit ? '#e2cb82' : '#232930'};border:1px solid ${lit ? '#fbeabb' : '#50545b'}`

// Each radial lobe grows with its dial. All tiles and the moving readout use the same projection.
function blossom(values: number[], color: string) {
  const coords = Array.from({ length: 48 }, (_, i) => {
    const angle = (i * Math.PI) / 24
    const r = 7 + values[Math.floor(i / 12)]! * 10 * Math.sin(2 * angle) ** 2
    return [18 + r * Math.cos(angle - Math.PI * 0.75), 18 + r * Math.sin(angle - Math.PI * 0.75)]
  })
  return svg`
    <path fill=${color} fill-opacity=".12" stroke=${color} stroke-width="1.35"
      d=${`M${coords.map(([x, y]) => `${x!.toFixed(1)},${y!.toFixed(1)}`).join('L')}Z`}/>
    ${slots.map(i => svg`<circle cx="18" cy=${13 - values[i]! * 9} fill=${pigments[i]} r="1.45" transform=${`rotate(${90 * i} 18 18)`}/>`)}
    <circle cx="18" cy="18" r="1.65" fill=${color}/>`
}

export function parentLibrary(
  p: Face['patch'],
  change: Face['change'],
  selected: number,
  sound?: readonly string[],
) {
  const slot = p.archiveSlot!
  const full = occupied(p)
  const name = parentName(p, slot)
  return html`<div role="group" aria-label="Saved parents" style="${panel};gap:6px;min-width:0">
    <label style="flex:1 1 135px;min-width:0">Saved parents
      ${choiceMenu(
        html,
        {
          label: 'Parent slot',
          choices: library.map(
            i => i + 1 + ' · ' + (parentName(p, i) || (occupied(p, i) ? 'Stored' : 'Empty')),
          ),
        },
        slot,
        archiveSlot => change({ archiveSlot }),
      )}
    </label>
    <label style="display:grid;gap:3px;flex:1 1 110px;min-width:0">Name
      <input type="text" maxlength="12" .value=${name} placeholder=${'Parent ' + (slot + 1)}
        style="box-sizing:border-box;width:100%;min-width:0;min-height:34px;padding:4px;font:inherit"
        @change=${(event: Event) => change(nameParent(slot, (event.currentTarget as HTMLInputElement).value))}>
    </label>
    <label style="display:grid;gap:3px;flex:1 1 116px;min-width:0"
      title="A pinned parent with weight 2 is twice as likely to pass on a trait as one with weight 1">
      ${label(selected)} weight · ${p['weight' + selected]}×
      <input type="range" aria-label="Selected parent weight" min="1" max="8"
        style="width:100%;min-height:34px;margin:0" .value=${String(p['weight' + selected])}
        @input=${(e: Event) => change({ ['weight' + selected]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>
    <div style=${panel}>
      <button type="button" style=${button(false)} @click=${() => change(saveParent(p, sound))}>
        ${full ? 'Overwrite' : 'Save'} ${slot + 1} from ${label(selected)}
      </button>
      <button type="button" style=${button(false)} ?disabled=${!full}
        @click=${() => change(recallParent(p))}>Recall to ${label(selected)}</button>
      ${
        sound
          ? html`<button type="button" style=${button(false)} ?disabled=${!full}
        title="Apply the saved sound without changing genes or pins"
        @click=${() => change(recallSound(p, sound))}>Load tone</button>`
          : null
      }
    </div>
  </div>`
}

export const face: Draw = ({ patch: p, targets, tick, change, barSteps }) => {
  const { a, b, f } = position(p, tick, barSteps)
  const parents = pinned(p)
  const selected = Math.min(p.selected!, p.rows! * 8 - 1)
  const values = slots.map(i => level(p, tick, i, barSteps))
  const centers = slots.map(i => {
    const target = targets[i]
    return target && target.name !== 'Unassigned' ? target.value : values[i]!
  })
  const pinKey = `pins${Math.floor(selected / 8)}`
  const picked = parents.includes(selected)
  const ancestors = new Set<number>()
  for (let i = selected; i >= 0; i--) {
    if (i !== selected && !ancestors.has(i)) continue
    for (const lane of slots) {
      const parent = origin(p, i, lane)
      if (parent >= 0 && parent < i) ancestors.add(parent)
    }
  }
  const control = (key: string, name: string, color: string) => html`
    <input aria-label=${name} type="range" min="0" max="100" .value=${String(p[key])}
      style="accent-color:${color};width:100%;height:30px;min-width:0;margin:0"
      @input=${(event: Event) => change({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}>`
  return html`
    <div style="display:grid;gap:9px;font:12px system-ui;color:#f2f3f4">
      <div style="${panel};justify-content:space-between">
        <div style=${panel}>
          ${names.map(
            (name, mode) => html`<button type="button" style=${button(p.mode === mode)}
            aria-pressed=${p.mode === mode} @click=${() => change({ mode })}>${name}</button>`,
          )}
        </div>
        <span style="color:#e2cb82;font:12px monospace">${label(a)}${a === b ? '' : ` / ${label(b)}  ${Math.round(f * 100)}%`}</span>
      </div>
      ${
        p.mode === 2
          ? html`<label style="display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center">
        Blend ${p.mix}% ${control('mix', 'Blend pinned candidates', '#e2cb82')}
      </label>`
          : null
      }
      <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;border:1px solid #383b3f;padding:4px;background:#0c0d0e;border-radius:7px">
        ${Array.from({ length: p.rows! * 8 }, (_, id) => {
          const pin = parents.includes(id),
            focus = id === selected
          const live = (id === a ? 1 - f : 0) + (id === b ? f : 0)
          const values = slots.map(lane => gene(p, id, lane))
          const color = focus ? '#fff8d8' : pin ? '#f1d98b' : ancestors.has(id) ? '#97e7c0' : '#b5b6a6'
          const hint = `Audition ${label(id)} · ${values.map(x => Math.round(x * 100)).join(', ')}${pin ? ' · pinned' : ''}`
          return html`
            <button type="button" aria-label=${hint} title=${hint} aria-pressed=${focus}
              @click=${() => change({ selected: id, mode: 0 })}
              style="display:grid;place-items:center;position:relative;padding:0;min-width:0;min-height:34px;border-radius:5px;
              border:1px solid ${focus ? '#ffe6a6' : ancestors.has(id) ? '#548d77' : '#292b2b'};
              background:rgba(224,193,108,${0.02 + live * 0.22});box-shadow:${live ? `inset 0 -3px #e2cb82` : 'none'}">
              <svg viewBox="0 0 36 36" style="width:100%;display:block;max-width:48px" aria-hidden="true">
                ${blossom(values, color)}
                ${pin ? svg`<path d="M3 0H10V7L6.5 5 3 7Z" fill="#efd692"/>` : null}
              </svg>
            </button>`
        })}
      </div>
      <div style=${panel}>
        <button type="button" style=${button(picked)} ?disabled=${!picked && parents.length === 8}
          @click=${() => change({ [pinKey]: p[pinKey]! ^ (1 << (selected % 8)) })}>${picked ? 'Unpin' : 'Pin'} ${label(selected)}</button>
        <button type="button" style=${button(false)} ?disabled=${parents.length === 0}
          @click=${() => change(breed(p))}>Breed ${parents.length}</button>
        <button type="button" style=${button(false)} ?disabled=${p.rows === 1}
          @click=${() => change(undoBrood(p))}>Drop row</button>
        <button type="button" style=${button(false)} @click=${() => change(seedPool(p, centers))}>New pool</button>
        <button type="button" style=${button(false)} ?disabled=${!targets.some(t => t.name !== 'Unassigned')}
          title="Copy assigned dials into this candidate, within the output ranges"
          @click=${() =>
            change(
              collect(
                p,
                targets.map(t => (t.name === 'Unassigned' ? undefined : t.value)),
              ),
            )}>
          Capture dials to ${label(selected)}
        </button>
      </div>
      ${parentLibrary(p, change, selected)}
      <div style="color:#aebbc6;line-height:1.5">
        Gen ${p.generation} · ${parents.length ? parents.map(label).join(' · ') : 'No pinned parents'}
        ${p.rows === 4 ? ' · Breeding replaces the oldest row.' : ''}
        ${parents.length === 8 ? ' · Pin limit reached' : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;background:#0c1014;border-radius:6px;padding:7px">
        <svg aria-hidden="true" viewBox="0 0 36 36" style="width:clamp(60px,16cqi,96px)">
          ${blossom(values, '#f0d992')}
        </svg>
        <div style="display:grid;gap:8px;min-width:0;flex:1 1 285px">
          ${slots.map(i => {
            const hold = p[`hold${i}`]! >= 0
            const parent = origin(p, selected, i)
            const source = parent >= 0 ? label(parent) : '—'
            const name =
              targets[i]?.name && targets[i]?.name !== 'Unassigned' ? targets[i]?.name : `Output ${i + 1}`
            return html`
              <div style="display:grid;grid-template-columns:22px minmax(0,1fr) 32px 54px;align-items:center;gap:5px;color:${pigments[i]}">
                <span title=${`Parent of ${label(selected)} for output ${i + 1}`}>${source}</span>
                <div style="min-width:0">
                  <div style="overflow-wrap:anywhere" title=${name}>${name}</div>
                  <div style="height:4px;background:#303338;margin-top:3px;border-radius:2px">
                    <div style="background:${pigments[i]};height:100%;width:${values[i]! * 100}%;border-radius:2px"></div>
                  </div>
                </div>
                <span>${Math.round(values[i]! * 100)}%</span>
                <button type="button" style="${button(hold)};padding:2px" aria-label=${`${hold ? 'Free' : 'Hold'} output ${i + 1}`}
                  @click=${() => change({ [`hold${i}`]: hold ? -1 : Math.round(values[i]! * 100) })}>${hold ? 'Free' : 'Hold'}</button>
              </div>`
          })}
        </div>
      </div>
      <section style="background:#0c1014;border:1px solid #383b3f;border-radius:6px;padding:8px">
        <div style="color:#ded9bd;font:11px monospace;margin-bottom:8px">OUTPUT RANGES</div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px">
          ${slots.map(
            i => html`
            <label style="color:${pigments[i]}">${i + 1} start ${p[`lo${i}`]}% ${control(`lo${i}`, `Output ${i + 1} start`, pigments[i]!)}</label>
            <label style="color:${pigments[i]}">${i + 1} end ${p[`hi${i}`]}% ${control(`hi${i}`, `Output ${i + 1} end`, pigments[i]!)}</label>`,
          )}
        </div>
      </section>
    </div>`
}
