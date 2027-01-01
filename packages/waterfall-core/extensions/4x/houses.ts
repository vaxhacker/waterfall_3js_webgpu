import { html } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { face } from '@4xsimulator/sdk/court'
import { choose, portrait, text } from '@4xsimulator/sdk/leaders'
import {
  adult,
  ensureFamilies,
  hereditary,
  invest,
  laws,
  line,
  marry,
  rule,
  years,
  type Archive,
  type Person,
  type Title,
} from '@4xsimulator/sdk/lineage'
import { note, type Desk, type Galaxy } from '@4xsimulator/sdk/model'

interface Relative {
  name: string
  age: number
  portrait: number
}

export interface HouseDraft {
  house: string
  law: Title['law']
  ruler: Relative
  married: boolean
  consort: Relative
  childCount: number
  children: [Relative, Relative]
}

export function startingHouse(realm = 0, a?: Archive): HouseDraft {
  const names = ['Meridian', 'Sundial', 'Northglass', 'Bellstar', 'Ashwing', 'Longnight']
  const base = names[realm % names.length]!
  let house = base
  if (a) {
    const used = new Set(a.people.filter(p => p.realm === realm).map(p => p.house.toLowerCase()))
    for (let i = 1; used.has(house.toLowerCase()); i++)
      house = i < names.length ? names[(realm + i) % names.length]! : base + ' ' + i
  }
  return {
    house,
    law: 'Eldest branch',
    ruler: { name: 'Alis', age: 44, portrait: 9 },
    married: true,
    consort: { name: 'Lior', age: 42, portrait: 7 },
    childCount: 2,
    children: [
      { name: 'Senna', age: 20, portrait: 3 },
      { name: 'Idris', age: 12, portrait: 1 },
    ],
  }
}

function household(draft: HouseDraft) {
  return [
    { role: 'Ruler', member: draft.ruler, child: false },
    ...(draft.married ? [{ role: 'Consort', member: draft.consort, child: false }] : []),
    ...draft.children.slice(0, draft.childCount).map((member, i) => ({
      role: 'Child ' + (i + 1),
      member,
      child: true,
    })),
  ]
}

function problem(draft: HouseDraft, a: Archive, realm: number, crown: Title | undefined) {
  if (!crown) return 'This realm has no ruling title.'
  if (!laws.includes(draft.law)) return 'Choose a succession law.'
  if (![0, 1, 2].includes(draft.childCount) || draft.children.length < draft.childCount)
    return 'Choose up to two children.'
  const house = draft.house.trim()
  if (!house || house.length > 42) return 'Give the house a name of up to 42 characters.'
  if (a.people.some(p => p.realm === realm && p.house.toLowerCase() === house.toLowerCase()))
    return 'House ' + house + ' already exists in this realm. Choose a new house name.'
  const family = household(draft)
  if (
    a.people.length + family.length > 100000 ||
    crown.reigns.length >= 100000 ||
    (draft.married && a.unions.length >= 100000)
  )
    return 'The family archive is full.'
  for (const { member, child } of family) {
    if (!member.name.trim() || member.name.trim().length + house.length > 47)
      return 'Give each person a name that fits in 48 characters with the house name.'
    if (!Number.isInteger(member.portrait) || member.portrait < 0 || member.portrait > 11)
      return 'Choose a portrait for each person.'
    if (!Number.isInteger(member.age) || member.age > 80 || member.age < (child ? 0 : 18))
      return 'Use whole ages up to 80. Ruler and consort must be at least 18.'
    if (
      child &&
      (draft.ruler.age - member.age < 18 || (draft.married && draft.consort.age - member.age < 18))
    )
      return 'Each parent must be at least 18 years older than each child.'
  }
}

// Founders have no recorded ancestors. Generating a random parent here would
// quietly introduce another claimant under house seniority.
function members(a: Archive, turn: number, realm: number, draft: HouseDraft, holder: number): Person[] {
  const house = draft.house.trim()
  return household(draft).map(({ member, child }) => ({
    name: member.name.trim() + ' ' + house,
    house,
    realm,
    born: turn - 12 * member.age,
    died: null,
    portrait: member.portrait,
    faith: a.states[realm]!,
    parents: child ? (draft.married ? [holder, holder + 1] : [holder]) : [],
    adopted: [],
    legitimate: true,
    health: 100,
    ill: false,
    pregnancy: null,
  }))
}

export function foundHouse(g: Galaxy, realm: number, draft: HouseDraft) {
  const f = g.factions[realm]
  if (!f || f.extinct) throw Error('Choose an active realm.')
  const a = ensureFamilies(g)
  const crown = a.titles.find(t => t.realm === realm && t.seat < 0)
  const error = problem(draft, a, realm, crown)
  if (error || !crown) throw Error(error)
  const holder = a.people.length
  a.people.push(...members(a, g.turn, realm, draft, holder))
  if (draft.married) marry(g, holder, holder + 1)

  // Limit the government change to the crown. Local titles keep their own laws.
  const government = hereditary(f.government) ? f.government : 'Feudal monarchy'
  rule({ ...g, archive: { ...a, titles: [crown] } }, realm, government)
  crown.law = draft.law
  invest(g, crown, holder)
  note(g, 'House ' + draft.house.trim() + ' founded in ' + f.name + ' · ' + crown.law)
  return holder
}

function forecast(g: Galaxy, a: Archive, crown: Title, draft?: HouseDraft) {
  const f = g.factions[crown.realm]!
  const law = draft?.law ?? crown.law
  if (!a.inheritance || law === 'Appointment' || (!draft && !hereditary(f.government))) {
    const next = f.leaders.find(
      l => l.active && l.person !== undefined && (draft || l.person !== crown.holder) && adult(g, l.person),
    )
    return html`<p>${!a.inheritance ? 'Inheritance is off across the galaxy. ' : ''}
      ${next ? 'Next by appointment · ' + next.name : 'No active adult officer can succeed.'}</p>`
  }
  // A new house has no outside relations or namesakes in this realm.
  // Preview those few records in isolation, then follow the full archive once installed.
  const holder = draft ? 0 : crown.holder
  const people = draft ? members(a, g.turn, crown.realm, draft, holder) : a.people
  const order = line({ ...a, people }, { ...crown, holder, law })
  if (!order.length) return html`<p>No heir yet. The crown would fall vacant.</p>`
  return order.slice(0, 4).map((id, index) => {
    const p = people[id]!
    return html`<div class="kin">
      ${draft ? portrait({ role: 'Governor', portrait: p.portrait }, f.color, 32) : face(g, id, 32)}
      <span>${index + 1} · ${p.name}
        <small>${years(g, p)} years · ${years(g, p) < 18 ? 'Regency' : 'Adult'}</small>
      </span>
    </div>`
  })
}

export function panel(d: Desk, realm: () => number): () => unknown {
  const drafts = new Map<number, HouseDraft>()
  const founded = new Map<number, number>()
  return () => {
    const id = realm()
    const g = d.game.archive ? d.game : structuredClone(d.game)
    const a = g.archive ?? ensureFamilies(g)
    const f = g.factions[id]!
    const draft = drafts.get(id) ?? startingHouse(id, a)
    const crown = a.titles.find(t => t.realm === id && t.seat < 0)
    const current = a.people[crown?.holder ?? -1]
    const founder = founded.get(id)
    if (
      crown &&
      founder !== undefined &&
      a.people[founder]?.house === draft.house &&
      crown.reigns.some(r => r.person === founder)
    ) {
      return html`
        <div class="card">
          <h3>${crown.name} · ${crown.law}</h3>
          ${
            current
              ? html`<div class="portrait-picker">
                ${face(g, crown.holder, 72)}
                <div>
                  <h2>${current.name}</h2>
                  <p>House ${current.house} · ${years(g, current)} years${adult(g, crown.holder) ? '' : ' · Regency'}</p>
                </div>
              </div>`
              : html`<strong>Title vacant</strong>`
          }
          <small>House ${draft.house} founded by ${a.people[founder]!.name}</small>
        </div>
        <div class="card">
          <h3>Next in line today</h3>
          ${forecast(g, a, crown)}
        </div>
        <button @click=${() => {
          founded.delete(id)
          drafts.delete(id)
          d.refresh()
        }}>Design another house</button>
      `
    }
    const error = problem(draft, a, id, crown)
    const update = () => {
      drafts.set(id, draft)
      d.refresh()
    }
    return html`
      <div class="card">
        <h3>${crown?.name ?? 'Crown'} · ${current?.name ?? 'Vacant'}</h3>
        <p>${hereditary(f.government) ? f.government : f.government + ' → Feudal monarchy'} ·
          The crown takes a fifth of commercial income, rounded up per world.
          Existing families and landed titles stay in place.</p>
        ${text('New house name', draft.house, name => {
          draft.house = name
          update()
        })}
        <div class="grid">
          ${choose('Union', ['Single', 'Married'], Number(draft.married), n => {
            draft.married = n === 1
            update()
          })}
          ${choose('Children', ['None', 'One', 'Two'], draft.childCount, n => {
            draft.childCount = n
            update()
          })}
        </div>
      </div>
      <div class="stack">
        <small>Select a portrait to change it. Enter given names below.</small>
        ${household(draft).map(
          ({ role, member, child }) => html`
          <div class="portrait-picker">
            <button style="padding:2px" aria-label=${'Change ' + role.toLowerCase() + ' portrait'}
              title=${'Portrait ' + (member.portrait + 1) + ' of 12'}
              @click=${() => {
                member.portrait = (member.portrait + 1) % 12
                update()
              }}>
              ${portrait({ role: 'Governor', portrait: member.portrait }, f.color, 46)}
            </button>
            <div class="grid" style="grid-template-columns:minmax(0,1fr) 72px">
              ${text(role, member.name, name => {
                member.name = name
                update()
              })}
              ${numberField(
                'Age',
                member.age,
                child ? 0 : 18,
                80,
                role + ' age in years',
                age => {
                  member.age = age
                  update()
                },
                true,
              )}
            </div>
          </div>
        `,
        )}
      </div>
      <div class="card">
        ${choose('Crown succession', laws, laws.indexOf(draft.law), n => {
          draft.law = laws[n]!
          update()
        })}
        <div class="stack" aria-live="polite">
          ${
            error || !crown
              ? html`<small class="danger">${error}</small>`
              : html`<h3>Next in line today</h3>${forecast(g, a, crown, draft)}`
          }
        </div>
        <button class="primary" ?disabled=${!!error}
          @click=${() => {
            let holder = -1
            if (
              d.edit(next => {
                holder = foundHouse(next, id, draft)
              }, 'Founded House ' + draft.house)
            ) {
              founded.set(id, holder)
              update()
            }
          }}>
          Found House ${draft.house}
        </button>
      </div>
    `
  }
}
