import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, svg } from 'lit'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import {
  device,
  generation,
  grove,
  height,
  pages,
  season,
  species,
  tideValue,
  traits,
  type Tree,
} from '@waterfallmusic/sdk/constellation/mangrove'

const dyes = ['#ff8875', '#c4ed75', '#61e6da', '#eca3ff']
const shadows = ['#a83651', '#519358', '#147492', '#924fb2']
const grid =
  'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(130px,calc(50% - 7px)),1fr));gap:9px 14px'
const mono = 'font:600 11px/1.4 ui-monospace,monospace'
const caption = 'font-size:12px;line-height:1.45;color:#b9d3ce;margin:7px 0 0'
const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

function crown(tree: Tree, tick: number, selected: boolean) {
  const i = tree.kind,
    dye = dyes[i]!,
    shadow = shadows[i]!
  const h = 22 + height(tree) * 78
  const sway = 3 * Math.sin(tick / 4 + tree.id)
  const size = (0.54 + 0.5 * height(tree)) * (0.92 + (tree.id % 19) / 100)
  const x = tree.x * 600
  const y = 147 + (tree.id % 19)
  const stem = 'M0 0 Q-6 ' + -0.32 * h + ' 0 ' + -0.48 * h + ' T' + sway + ' ' + -h
  const satellite =
    i === 0
      ? 'M0 0Q-15 -8 -5 -27Q11 -16 0 0'
      : i === 1
        ? 'M0 0Q-9 -17 0 -36Q13 -11 0 0'
        : i === 2
          ? 'M0 0Q-17 -14 -8 -29L-3 -19L1 -34Q14 -20 0 0'
          : 'M0 0C-17 -15 -10 -34 0 -24C13 -35 16 -12 0 0'
  return svg`<g transform=${'translate(' + x + ' ' + y + ')'} opacity=${selected ? 1 : 0.91}>
    <ellipse cy="7" rx="23" ry="4" fill="#090e28" opacity=".54"/>
    <path d="M-21 6Q-9 11 10 8M-14 14H6M7 11h14M-6 17h5" stroke=${dye} stroke-width="1.5" opacity=".75"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d=${stem} stroke="#160f27" stroke-width="9"/>
      <path d=${stem} stroke=${shadow} stroke-width="5"/>
      <path d=${stem} stroke=${dye} stroke-width="1.8" transform="translate(-1 0)"/>
      <path d="M-20 1Q-17 -15 -3 -19L-9 0M-3 -18Q12 -13 18 0M-1 -13L6 0" stroke="#120e2a" stroke-width="6"/>
      <path d="M-20 1Q-17 -15 -3 -19L-9 0M-3 -18Q12 -13 18 0M-1 -13L6 0"
        stroke=${dye} stroke-width="2.5"/>
      ${[-1, 1].map(
        (
          dir,
          j,
        ) => svg`<g transform=${'translate(0 ' + -h * (0.44 + 0.16 * j) + ') scale(' + dir * size + ' ' + size + ')'}>
        <path d="M0 0Q16 -5 21 -23" stroke="#17172a" stroke-width="5"/>
        <path d="M0 0Q16 -5 21 -23" stroke=${dye} stroke-width="2"/>
        <path d="M18 -14Q31 -25 36 -20Q34 -9 18 -14M18 -14Q6 -24 11 -30Q21 -28 18 -14" fill=${shadow} stroke=${dye}/>
        <circle cx="21" cy="-22" r="4.5" fill=${dye} stroke="#32213d"/>
        <circle cx="20" cy="-23" r="1.7" fill="#fff7b6"/>
      </g>`,
      )}
    </g>
    <g transform=${'translate(' + sway + ' ' + -h + ') scale(' + size + ')'}>
      ${
        selected
          ? svg`<circle cy="-8" r="35" fill=${dye} opacity=".12"/>
        <circle r="11" fill="none" stroke="#fff9b0" stroke-width="2"/>`
          : null
      }
      ${[-91, -62, -31, 0, 31, 62, 91].map(
        (angle, j) => svg`
        <g transform=${'rotate(' + angle + ')'}>
          <path fill=${j % 2 ? shadow : dye} d=${satellite} stroke="#15273b" stroke-width="1.4"/>
          <path d="M0 0L-2 -18" fill="none" stroke=${j % 2 ? dye : shadow} stroke-width="1.7"/>
        </g>`,
      )}
      <circle r="8" fill="#25233f" stroke=${dye} stroke-width="2"/>
      <circle r=${3.4 + Math.sin(tick * 1.5 + tree.id)} fill="#fff1a7"/>
      <path d="M-11 2Q-6 8 -14 18Q-23 10 -11 2M10 3Q19 9 13 14Q7 13 10 3" fill=${dye}/>
    </g>
  </g>`
}

function lagoon(trees: Tree[], f: Face) {
  const { tick, patch: p, change } = f
  const index = p.edit!,
    dye = dyes[index]!,
    tag = species[index]!
  const x = p['site' + index]! * 6
  const sow = (e: MouseEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const site = e.detail ? Math.round((100 * (e.clientX - box.left)) / box.width) : x / 6
    change({
      ['site' + index]: Math.min(96, Math.max(4, site)),
      ['seeds' + index]: p['seeds' + index]! || 2,
      ['sown' + index]: generation(p, tick),
      ['batch' + index]: 1 + (p['batch' + index]! % 9999),
    })
  }
  const nudge = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    e.stopPropagation()
    change({ ['site' + index]: Math.min(96, Math.max(4, x / 6 + (e.key === 'ArrowLeft' ? -2 : 2))) })
  }
  return html`<button style="display:block;width:100%;padding:0;overflow:hidden;border:1px solid #416568;cursor:crosshair"
      aria-label=${'Replant ' + tag + ' at ' + x / 6 + ' percent'} aria-keyshortcuts="ArrowLeft ArrowRight Enter"
      title=${'Replant ' + tag}
      @keydown=${focusedKey(nudge)} @click=${sow}>
    <svg viewBox="0 0 600 208" width="100%" style="display:block" aria-hidden="true">
      <defs>
        <linearGradient id="mangrove-sky" x2="0" y2="1">
          <stop stop-color="#121134"/><stop offset=".37" stop-color="#3e2963"/>
          <stop offset=".78" stop-color="#c45578"/><stop offset="1" stop-color="#ff9971"/>
        </linearGradient>
        <linearGradient id="mangrove-sea" x2="0" y2="1">
          <stop stop-color="#29828c"/><stop offset=".24" stop-color="#155160"/>
          <stop offset="1" stop-color="#0a1b31"/>
        </linearGradient>
      </defs>
      <rect width="600" height="130" fill="url(#mangrove-sky)"/>
      <circle cx="463" cy="61" r="54" fill="#ffb17e" opacity=".10"/>
      <circle cx="463" cy="61" r="42" fill="#ffd18e" opacity=".13"/>
      <circle cx="463" cy="61" r="31" fill="#ffe7a6"/>
      <path d="M419 74h69m-56 8h80m-60 7h29" stroke="#a64773" stroke-width="2" opacity=".69"/>
      <path d="M372 35q9 -4 12 3q3 -8 12 -7M398 49q5 -4 8 1q3 -7 9 -6M356 52q6 -3 9 2q2 -5 7 -5"
        fill="none" stroke="#161a38" stroke-width="2.3"/>
      <path d="M0 60L75 90L109 79L136 96L188 80L205 83L255 60L289 92L313 86L356 106
        L428 91L479 116L547 76L600 91V131H0Z" fill="#542f62"/>
      <path d="M0 69Q79 124 165 104T315 115T453 119Q558 93 600 64V134H0Z" fill="#212043"/>
      ${[0, 1].map(
        j => svg`<g transform=${j ? 'translate(600 0) scale(-1 1)' : ''} fill="#101a32">
        <path d="M0 120Q36 82 30 44Q42 77 16 128L0 135ZM29 49Q-5 36 -18 61Q-2 25 22 38
          Q2 13 -19 31Q-3 7 26 33Q35 12 59 16Q38 24 32 42Q60 20 80 50Q55 34 37 47
          Q68 45 66 75Q55 51 36 52Q50 65 36 82Q42 61 28 50Q16 58 12 76Q5 55 29 49"/>
        <path d="M0 0H115Q72 4 63 17Q61 7 40 3Q39 16 22 18L31 4Q7 4 0 13Z"/>
      </g>`,
      )}
      <rect y="125" width="600" height="83" fill="url(#mangrove-sea)"/>
      <path d="M401 127h124m-99 4h52m9 0h28m-93 4h77m-62 5h47m-38 6h50m-64 5h26m8 0h12m-37 8h33m-23 11h15"
        fill="none" stroke="#ffbe88" stroke-width="2" opacity=".8"/>
      ${Array.from({ length: 43 }, (_, i) => {
        const px = (i * 177.4 + 42.9) % 600
        const py = 8 + ((i * 39.1) % 105)
        return svg`<g>
          <circle cx=${px + 4 * Math.cos(tick / 4 + i)} cy=${py + 3 * Math.sin(i + tick / 3)}
            r=${i % 5 ? 1.2 : 2.1} fill="#ffe9a2" opacity=${0.7 + 0.3 * Math.sin(tick + i)}/>
          <path d=${'M' + (px + 4 * Math.sin(tick / 4 + i)) + ' ' + (131 + ((py * 7) % 67)) + 'h' + (6 + (i % 20))}
            fill="none" stroke="#70e3cd" stroke-width="1.4" opacity=".37"/>
        </g>`
      })}
      ${[...trees].sort((a, b) => b.values.height! - a.values.height!).map(t => crown(t, tick, t.kind === index))}
      <path d="M0 197H600" stroke="#447d78" stroke-width="2"/>
      <path d="M0 197H600" stroke="#b0d4b8" stroke-width="6" stroke-dasharray="1 11" stroke-dashoffset=".5"/>
      <path d="M0 197H600" stroke="#b0d4b8" stroke-width="12" stroke-dasharray="2 58" stroke-dashoffset="1"/>
      <circle cx=${x} cy="197" r="9" fill=${dye} stroke="#0a1b31" stroke-width="2"/>
      <circle cx=${x} cy="197" r="3" fill="#0a1b31"/>
    </svg>
  </button>`
}

function control(f: Face, key: string, text?: string) {
  const d = device.dials.find(v => v.key === key)!
  const value = f.patch[key]!
  const label = text ?? d.label
  const update = (e: Event) => {
    const value = Number((e.currentTarget as HTMLInputElement).value)
    if (key === 'seeds' + f.patch.edit) {
      f.change({ [key]: value, ['sown' + f.patch.edit]: generation(f.patch, f.tick) })
    } else f.change({ [key]: value })
  }
  const formatted =
    key.startsWith('reseed') && !value
      ? 'Stay bare'
      : key.startsWith('pan')
        ? value
          ? Math.abs(value) + (value < 0 ? ' L' : ' R')
          : 'Center'
        : value + (d.unit ?? '')
  return html`<label style="display:grid;align-content:end;gap:2px;font:500 12px/1.4 system-ui;min-width:0">
    <span style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 5px;align-items:center">
      ${label}${d.choices ? null : html`<output style=${mono + ';color:var(--dye)'}>${formatted}</output>`}
    </span>
    ${
      d.choices
        ? (illustratedDial(d, value, n => f.change({ [key]: n })) ??
          choiceMenu(
            html,
            { ...d, style: 'width:100%;font-size:12px;padding:3px;background:#132433' },
            value,
            n => f.change({ [key]: n }),
          ))
        : html`<input type="range" min=${d.min} max=${d.max} step="1" .value=${String(value)} @input=${update}
        style="width:100%;margin:0;height:25px" aria-label=${d.label} aria-valuetext=${formatted}>`
    }
  </label>`
}

function soil(f: Face) {
  const i = f.patch.edit!,
    key = 'notes' + i,
    mask = f.patch[key]!
  const notes = noteNames.map((name, j) => {
    const on = !!(mask & (1 << j))
    return html`<button style=${
      'font:bold 12px system-ui;padding:2px;border:0;border-bottom:4px solid #090f19;' +
      (on ? 'background:var(--dye);color:#0c1d2b' : 'background:#152437;color:#b4c3c5')
    }
      aria-label=${'Admit ' + name} aria-pressed=${on}
      @click=${() => f.change({ [key]: mask ^ (1 << j) })}>${name}</button>`
  })
  return html`<div style=${grid}>
    ${['Left', 'Right', 'Low pass', '230 ms tap'].map((s, j) => control(f, ['left', 'right', 'bass', 'lag'][j]! + i, s))}
  </div>
  <p style=${caption}>Pitch classes</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:3px;margin:8px 0 5px">
    ${[0, 6].map(
      start => html`<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px">
      ${notes.slice(start, start + 6)}
    </div>`,
    )}
  </div>
  <div style="display:flex;align-items:center;gap:6px;font-size:12px">
    <button @click=${() => f.change({ [key]: 4095 })}>All</button>
    <button @click=${() => f.change({ [key]: 0 })}>None</button>
    <span>${mask === 4095 ? 'Full band' : mask ? 'Pitch gate' : 'Input closed'}</span>
  </div>`
}

function genes(f: Face, trees: Tree[]) {
  const d = traits[f.patch.gene!]!,
    i = f.patch.edit!
  const family = trees.filter(t => t.kind === i)
  return html`<div style=${grid}>
    ${control(f, 'gene', 'Inherited trait')}${control(f, d.key + i, 'Base')}
    ${control(f, 'chance' + d.key + i, 'Mutation')}${control(f, 'span' + d.key + i, 'Variation')}
  </div>

  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
    ${family.map(t => {
      const value = t.values[d.key]!,
        offset = t.dna[d.key]!
      return html`<span style=${mono + ';padding:5px 8px;background:#101827;border:1px solid #31414c;border-radius:6px'}>
        <svg width="32" height="10" aria-hidden="true">
          <path d="M2 5H30" stroke="#668380"/><circle cx=${16 + 12 * offset} cy="5" r="3" fill="var(--dye)"/>
        </svg> ${d.choices?.[value] ?? value + (d.unit ?? '')}</span>`
    })}
    ${family.length ? null : 'Empty'}
  </div>`
}

function tides(f: Face) {
  return html`${[0, 1].map(
    i => html`<div role="group" aria-label=${'Tide ' + (i + 1)}
    style=${grid + ';margin-top:6px;align-items:end'}>
    <div style=${mono + ';color:#9cdbce'}>TIDE ${i + 1}
      <svg width="100%" viewBox="0 0 128 36" aria-hidden="true" style="display:block;background:#071720">
        <path d="M0 18H128" stroke="#385262" stroke-dasharray="3 3"/>
        <polyline fill="none" stroke="var(--dye)" stroke-width="2" points=${Array.from(
          { length: 65 },
          (_, j) =>
            2 * j +
            ',' +
            (18 - 16 * tideValue(f.patch, i, f.tick + ((j - 32) * (4 * 2 ** f.patch['cycle' + i]!)) / 32)),
        ).join(' ')}/>
        <circle cx="64" cy=${18 - 16 * tideValue(f.patch, i, f.tick)} r="3.5" fill="#ffe499"/>
      </svg>
    </div>
    ${['to', 'wave', 'cycle', 'phase', 'amount'].map(k => control(f, k + i))}
  </div>`,
  )}
    `
}

function editor(f: Face, trees: Tree[]) {
  const i = f.patch.edit!
  const trait = (j: number) => control(f, traits[j]!.key + i, traits[j]!.label)
  switch (f.patch.page) {
    case 1:
      return soil(f)
    case 2:
      return html`<div style=${grid}>
      ${trait(8)}${control(f, 'scale' + i, 'Scale')}${trait(7)}${trait(6)}
      ${trait(9)}${trait(10)}${trait(11)}
    </div>
    `
    case 3:
      return html`<div style=${grid}>
      ${control(f, 'filter' + i, 'Filter')}${[12, 13, 17, 14, 16, 15].map(trait)}
    </div>
    `
    case 4:
      return genes(f, trees)
    case 5:
      return tides(f)
    default:
      return html`<div style=${grid}>
      ${[0, 1, 2, 3, 4, 5].map(trait)}
      ${control(f, 'seeds' + i, 'Founders')}${control(f, 'reseed' + i, 'If extinct')}
    </div>
    `
  }
}

export const face: Draw = f => {
  const { patch: p, change, tick } = f
  const i = p.edit!,
    dye = dyes[i]!,
    trees = grove(p, tick)
  const count = species.map((_, n) => trees.filter(t => t.kind === n).length)
  const population = count.map(n => n + (n === 1 ? ' tree' : ' trees'))
  const key = 'seeds' + i
  return html`<div style=${'--dye:' + dye + ';accent-color:var(--dye);background:#102731;border-radius:6px'}>
    <div style=${mono + ';display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;padding:6px 8px;color:#bedad2'}>
      <span>GEN ${generation(p, tick) + 1}/${season}</span>
      <span style="color:#ffdc9d">${trees.length} / ${p.limit} TREES</span>
      <span style="color:var(--dye)">SITE ${p['site' + i]}%</span>
    </div>
    ${lagoon(trees, f)}
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:6px 4px">
      ${species.map(
        (s, j) => html`<button aria-label=${'Edit ' + s + ', ' + population[j]}
        style=${
          'padding:4px 1px;font:700 12px/1.2 system-ui;letter-spacing:-.2px;box-shadow:inset 0 2px #ffffff25,0 2px #080d17;' +
          'border:1px solid ' +
          dyes[j] +
          ';color:' +
          (i === j ? '#142032' : dyes[j]) +
          ';background:' +
          (i === j ? dyes[j] : '#182133')
        }
        aria-pressed=${i === j} @click=${() => change({ edit: j })}>
        ${s}<span style="display:block;font:600 11px/1.4 monospace">${population[j]}</span>
      </button>`,
      )}
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;padding:1px 5px 5px">
      <span style="color:var(--dye);font-size:12px;line-height:1.25">${
        !count[i] && trees.length === p.limit
          ? 'Full'
          : (count[i] ? 'Growing' : 'Dormant') + ' · ' + species[i]
      }</span>
      <button style="padding:1px 7px;font-size:12px;flex:none" @click=${() =>
        change({
          [key]: p[key] ? 0 : 2,
          ['sown' + i]: generation(p, tick),
        })}>${p[key] ? 'Clear ' : 'Plant '}${species[i]}</button>
    </div>
    <div role="group" aria-label="Nursery controls"
        style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;padding:4px;background:#061b23">
      ${pages.map(
        (name, j) => html`<button aria-pressed=${p.page === j}
        style=${
          'padding:4px 0;font:600 11px system-ui;border:0;' +
          (p.page === j ? 'color:#102433;background:var(--dye)' : 'color:#c8e1dc;background:#1d3843')
        }
        @click=${() => change({ page: j })}>${name}</button>`,
      )}
    </div>
    <div style="padding:9px">${editor(f, trees)}</div>
  </div>`
}
