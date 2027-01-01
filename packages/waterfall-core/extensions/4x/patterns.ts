import { html, nothing } from 'lit'
import { shield } from '@4xsimulator/sdk/court-ui'
import { codex, rigs, traits } from '@4xsimulator/sdk/culture'
import { books, choices } from '@4xsimulator/sdk/finance'
import { armour, firepower, jumps } from '@4xsimulator/sdk/fleet'
import { isName } from '@4xsimulator/sdk/institutions'
import { rule } from '@4xsimulator/sdk/lineage'
import { climates, policies, research, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

const limit = 16384

function living(g: Galaxy, i: number) {
  const f = g.factions[i]
  if (!Number.isInteger(i) || !f || f.extinct) throw Error('Choose a living realm.')
  return f
}

// Name every transferable field. A future addition to a save must stay local by default.
function pattern(f: Faction) {
  const { name, species, government, emblem, color, policy, project } = f
  const { hull, weapons, drive } = f.design
  const { Drives, Weapons, Habitats } = f.tech
  const { tax, services, grants, fare } = books(f).budget
  const c = codex(f)
  return {
    version: 1,
    name,
    emblem,
    color,
    species,
    portrait: c.portrait,
    climate: climates[c.climate]!,
    trait: traits[c.trait]!,
    government,
    policy,
    budget: { tax, services, grants, fare },
    rig: rigs[c.rig]!,
    design: { hull, weapons, drive },
    project,
    tech: { Drives, Weapons, Habitats },
  }
}
export type EmpirePattern = ReturnType<typeof pattern>

export function capture(g: Galaxy, i: number): EmpirePattern {
  return pattern(living(g, i))
}

function fields(value: unknown, names: string, group: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Expected a ' + group + ' object.')
  const keys = names.split(' ')
  const extra = Object.keys(value).find(k => !keys.includes(k))
  if (extra !== undefined) throw Error('Unexpected ' + group + ' field “' + extra.slice(0, 48) + '”.')
  const missing = keys.find(k => !Object.hasOwn(value, k))
  if (missing) throw Error('Missing ' + group + ' field “' + missing + '”.')
}

function decode(value: unknown): EmpirePattern {
  if (typeof value === 'string' && (value.length > limit || new TextEncoder().encode(value).length > limit))
    throw Error('Use a template under 16 KB.')
  const p = (typeof value === 'string' ? JSON.parse(value) : structuredClone(value)) as EmpirePattern
  fields(
    p,
    'version name emblem color species portrait climate trait government policy budget rig design project tech',
    'template',
  )
  if (p.version !== 1) throw Error('Use empire template version 1.')
  for (const key of ['name', 'species', 'government', 'emblem'] as const)
    if (!isName(p[key])) throw Error('Use 1–48 characters for ' + key + '.')
  if (typeof p.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(p.color))
    throw Error('Use a color like #90ccff.')
  if (!Number.isInteger(p.portrait) || p.portrait < 0 || p.portrait >= 12)
    throw Error('Choose a portrait from 0 to 11.')
  const menu = { climate: climates, trait: traits, rig: rigs, policy: policies, project: research }
  for (const key of Object.keys(menu) as (keyof typeof menu)[]) {
    const options: readonly string[] = menu[key]
    if (!options.includes(p[key])) throw Error('Choose ' + key + ' from ' + options.join(', ') + '.')
  }
  fields(p.design, 'hull weapons drive', 'design')
  fields(p.tech, research.join(' '), 'tech')
  fields(p.budget, 'tax services grants fare', 'budget')
  for (const [key, n] of Object.entries(p.design))
    if (!Number.isInteger(n) || n < 1 || n > 5)
      throw Error('Choose a whole number from 1 to 5 for ' + key + '.')
  for (const key of research)
    if (!Number.isInteger(p.tech[key]) || p.tech[key] < 0 || p.tech[key] > 10)
      throw Error('Choose a whole number from 0 to 10 for ' + key + '.')
  for (const key of Object.keys(choices) as (keyof typeof choices)[])
    if (!choices[key].includes(p.budget[key]))
      throw Error('Choose ' + key + ' from ' + choices[key].join(', ') + '.')
  return p
}

function project(f: Faction, p: EmpirePattern): Faction {
  const { name, species, government, emblem, color, policy, project, tech, design, budget, portrait } = p
  return {
    ...f,
    name,
    species,
    government,
    emblem,
    color,
    policy,
    project,
    tech,
    design,
    finance: { ...books(f), budget },
    codex: {
      ...codex(f),
      portrait,
      trait: traits.indexOf(p.trait),
      rig: rigs.indexOf(p.rig),
      climate: climates.indexOf(p.climate),
    },
  }
}

// Validate the entire document before touching the draft. Reuse the realm's own ruler
// to set the fiscal dynasty, shielding local title names and succession laws from rule().
export function apply(g: Galaxy, i: number, value: unknown) {
  const f = living(g, i)
  const next = project(f, decode(value))
  const changedGovernment = f.government !== next.government
  Object.assign(f, next)
  if (changedGovernment) {
    const a = g.archive
    const local = a ? { ...g, archive: { ...a, titles: a.titles.map(t => ({ ...t })) } } : g
    rule(local, i, next.government)
  }
}

function differences(before: EmpirePattern, after: EmpirePattern) {
  const flatten = ({ budget, design, tech, ...identity }: EmpirePattern) => ({
    ...identity,
    ...budget,
    ...design,
    ...tech,
  })
  const current = flatten(before)
  const proposed = flatten(after)
  const keys = Object.keys(current) as (keyof typeof current)[]
  return keys
    .filter(key => current[key] !== proposed[key])
    .map(key => {
      const label = key === 'weapons' ? 'Ship weapons' : key === 'Weapons' ? 'Weapons tech' : key
      return html`<p><b>${label}</b> · ${current[key]} → <strong>${proposed[key]}</strong></p>`
    })
}

function save(text: string) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = 'empire-template.json'
  link.href = url
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function panel(d: Desk, realm: () => number) {
  let body = '',
    status = '',
    keepBanner = false,
    revision = 0
  const update = (text: string, message = '') => {
    revision++
    body = text
    status = message
    d.refresh()
  }
  const load = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const request = ++revision
    try {
      if (file.size > limit) throw Error('Use a template under 16 KB.')
      const text = await file.text()
      if (request !== revision) return
      decode(text)
      update(text, 'Loaded ' + file.name)
    } catch (error) {
      if (request === revision) update(body, 'File skipped. ' + String(error))
    }
  }
  const copy = async () => {
    const request = ++revision
    try {
      await navigator.clipboard.writeText(body)
      if (request === revision) update(body, 'Template copied.')
    } catch {
      if (request === revision) update(body, 'Clipboard unavailable. Select and copy the JSON below.')
    }
  }

  return () => {
    const g = d.game,
      i = realm(),
      f = g.factions[i]!
    let p: EmpirePattern | undefined
    let issue = ''
    if (body.trim()) {
      try {
        p = decode(body)
      } catch (error) {
        issue = error instanceof Error ? error.message : 'Check the JSON.'
      }
    }
    const preview = (source: EmpirePattern) => {
      const { name, color, emblem } = f
      const target = keepBanner ? { ...source, name, color, emblem } : source
      const next = project(f, target)
      const changes = differences(pattern(f), target)
      const clash = g.factions.find(
        (v, j) => j !== i && !v.extinct && v.color.toLowerCase() === next.color.toLowerCase(),
      )
      const metric = (label: string, read: (v: Faction) => number, unit = '%') =>
        html`<div><small>${label}</small><div>${read(f)} → <strong>${read(next)}${unit}</strong></div></div>`
      return html`<div class="card">
        <div class="portrait-picker">
          ${shield(next, 44)}
          <div><b>${next.name}</b><p>${next.government} · ${next.policy}</p></div>
        </div>
        <small>${next.species} · ${target.trait} · ${target.climate} · ${target.rig}</small>
        <div class="row">${metric('Jumps / mo', jumps, '')}${metric('Firepower', firepower)}${metric('Armour', armour)}</div>
        <small>${research.map(k => k + ' ' + next.tech[k]).join(' · ')} · ${target.budget.tax}% tax</small>
        <button aria-pressed=${keepBanner} @click=${() => {
          keepBanner = !keepBanner
          d.refresh()
        }}>Keep local name, emblem and color ${keepBanner ? '✓' : ''}</button>
        ${clash ? html`<small class="danger">Shared color with ${clash.name}. MapSimulator imports merge matching colors.</small>` : nothing}
        ${changes.length ? html`<details><summary>Review changes · ${changes.length}</summary>${changes}</details>` : nothing}
        <button class="primary" ?disabled=${!changes.length || f.extinct} @click=${() =>
          d.edit(
            draft => apply(draft, i, target),
            'Applied empire template to ' + f.name,
          )}>${changes.length ? 'Apply to ' + f.name : 'Template already matches'}</button>
        <small>Replaces design, research levels and budget settings. People, titles, lands, fleets and treasury stay local.</small>
      </div>`
    }
    return html`<div class="row">
      <button ?disabled=${f.extinct} @click=${() => update(JSON.stringify(capture(g, i), null, 2))}>Capture template</button>
      <button ?disabled=${!p} @click=${copy}>Copy JSON</button>
      <button ?disabled=${!p} @click=${() => save(body)}>Download JSON</button>
    </div>
    <label>Empire template JSON
      <textarea spellcheck="false" rows="7" style="box-sizing:border-box;width:100%;resize:vertical;font:13px/1.45 monospace;background:#091523;color:#d6f2fc;border:1px solid #436080;border-radius:7px;padding:8px"
        .value=${body} @input=${(e: Event) => update((e.currentTarget as HTMLTextAreaElement).value)}></textarea>
    </label>
    ${issue || status ? html`<small role="status" class=${issue ? 'danger' : ''}>${issue || status}</small>` : nothing}
    ${p ? preview(p) : html`<small>Capture a realm or paste a template. Choose another realm to preview the changes.</small>`}
    <label>Load template<input type="file" accept=".json,application/json" @change=${load}></label>`
  }
}
