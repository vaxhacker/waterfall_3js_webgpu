import { register, death } from '@4xsimulator/sdk/lineage'
import { html, svg } from 'lit'
import { selectField } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { note, type Desk, type Faction, type Galaxy, type Leader } from '@4xsimulator/sdk/model'

type Role = Leader['role']
const roles: Role[] = ['Governor', 'Scientist', 'Admiral']
const trainingRoles: Role[] = [...roles, 'General']
function officeEffect(role: Role, skill: number) {
  switch (role) {
    case 'General':
      return '+' + 5 * skill + '% of base firepower for one fleet'
    case 'Governor':
      return '+' + Math.ceil(skill / 2) + ' mana per colony each month'
    case 'Scientist':
      return '+' + Math.ceil(skill / 2) + ' science per colony each month before shortages'
    case 'Admiral':
      return '+' + 4 * skill + '% of base fleet firepower'
  }
}
const traits = ['Quick study', 'Mentor', 'Veteran', 'Peacemaker', 'Long-lived']
const given = [
  'Ari',
  'Eza',
  'Thal',
  'Maru',
  'Ren',
  'Kiva',
  'Fara',
  'Biri',
  'Juno',
  'Tass',
  'Zel',
  'Orren',
  'Sona',
  'Ilo',
  'Solvi',
  'Tavi',
  'Miro',
]
const houses = [
  'Rill',
  'Talun',
  'Voss',
  'Oris',
  'Tern',
  'Ruul',
  'Maia',
  'Keen',
  'Vara',
  'Sel',
  'Mora',
  'Aki',
  'Ish',
  'Eli',
  'Pala',
  'Keel',
  'Raith',
  'Ash',
  'Hush',
]
const capacity = 24

function recruit(role: Role, n: number): Leader {
  return {
    name: given[(n * 7) % given.length] + ' ' + houses[(n * 11) % houses.length],
    role,
    age: 19 + ((n * 13) % 15),
    skill: 1 + ((n * 17) % 3),
    experience: (n * 23) % 73,
    trait: traits[(n * 13) % traits.length]!,
    portrait: (n * 5) % 12,
    active: false,
  }
}

export function initialLeaders(index: number): Leader[] {
  const officers = roles.map((role, i) => ({
    ...recruit(role, index * 7 + i),
    age: 37 + ((index * 17 + i * 13) % 31),
    skill: 3 + ((index + i) % 3),
    active: true,
  }))
  return [
    ...officers,
    ...roles.map((role, i) => recruit(role, index * 7 + 3 + i)),
    recruit('General', index * 7 + 6),
  ]
}

export function leadership(f: Faction, role: Role): number {
  if (f.extinct) return 0
  return (
    f.leaders.find(
      l => l.active && l.role === role && (l.person === undefined || f.airship?.passenger !== l.person),
    )?.skill ?? 0
  )
}

function retirement(l: Leader) {
  return l.trait === 'Long-lived' ? 100 : 72
}
function expiry(l: Leader) {
  return retirement(l) + 20
}

function traitText(l: Leader) {
  switch (l.trait) {
    case 'Quick study':
      return 'Gains 2 extra XP each month.'
    case 'Mentor':
      return 'In office, grants 1 additional XP each month to reserves in the same field.'
    case 'Veteran':
      return 'Gains 2 extra XP each month at war.'
    case 'Peacemaker':
      return 'Gains 1 extra XP each month in peacetime.'
    case 'Long-lived':
      return 'Retires at 100 and lives to 120.'
    default:
      return 'Personal trait with no training bonus.'
  }
}

function monthlyXP(l: Leader, leaders: Leader[], war: boolean) {
  if (l.skill === 10 || (!l.active && l.age >= retirement(l))) return 0
  let xp = l.active ? 2 : 1
  if (l.trait === 'Quick study' || (l.trait === 'Veteran' && war)) xp += 2
  if (l.trait === 'Peacemaker' && !war) xp++
  if (!l.active && leaders.some(a => a.active && a.role === l.role && a.trait === 'Mentor')) xp++
  return xp
}

export function train(l: Leader, xp: number) {
  const total = l.experience + xp
  l.skill = Math.min(10, l.skill + Math.floor(total / 100))
  l.experience = total % 100
}

function appoint(f: Faction, l: Leader) {
  for (const other of f.leaders) if (other.role === l.role) other.active = other === l
}

function applicant(f: Faction, role: Role, seed: number) {
  // Cycle through 323 name pairs. A full roster can occupy at most 24.
  let n = seed >>> 0
  let l = recruit(role, n)
  while (f.leaders.some(other => other.name === l.name)) l = recruit(role, ++n)
  return l
}

function automated(g: Galaxy, index: number) {
  const f = g.factions[index]!
  return !f.extinct && f.ai && (g.observer || g.player !== index)
}

/** One month per turn. Birthdays and retirement fall on the campaign's yearly boundary.
 * A manual appointment can recall a retiree until the next annual review. */
export function leadersTurn(g: Galaxy, preview = false): void {
  for (const [i, f] of g.factions.entries()) {
    if (f.extinct) continue
    if (g.turn > 0 && g.turn % 12 === 0) {
      f.leaders = f.leaders.filter(l => {
        l.age = Math.min(200, l.age + 1)
        if (l.age >= expiry(l) + (f.codex?.trait === 1 ? 20 : 0)) {
          if (!preview && g.archive && l.person !== undefined) death(g, l.person)
          else note(g, l.name + ' of ' + f.name + ' died at age ' + l.age + '.')
          return false
        }
        if ((l.active || l.command !== undefined) && l.age >= retirement(l)) {
          delete l.command
          l.active = false
          note(g, f.name + ' · ' + l.role + ' ' + l.name + ' retired at ' + l.age + '.')
        }
        return true
      })
    }
    if (automated(g, i)) {
      for (const role of roles) {
        if (f.leaders.some(l => l.active && l.role === role)) continue
        const eligible = f.leaders.filter(l => l.role === role && l.age < retirement(l))
        let next = eligible.sort(
          (a, b) => b.skill - a.skill || b.experience - a.experience || a.age - b.age,
        )[0]
        if (!next && f.leaders.length < capacity) {
          next = applicant(f, role, g.seed + g.turn * 37 + i * 13 + roles.indexOf(role))
          if (g.archive && !preview) register(g, i, next)
          f.leaders.push(next)
        }
        if (next) {
          appoint(f, next)
          note(g, f.name + ' appointed ' + next.name + ' as ' + role + '.')
        }
      }
    }
    const war = g.treaties[i]!.includes('War')
    for (const l of f.leaders) {
      const before = l.skill
      train(l, monthlyXP(l, f.leaders, war))
      if (l.active && l.skill !== before)
        note(g, f.name + ' · ' + l.role + ' ' + l.name + ' reached skill ' + l.skill + '.')
    }
  }
}

// Each inset has a different silhouette and biological features. The two
// palette families and three uniforms are independent of training and age.
const pigments = [
  ['#66e3c5', '#194654'],
  ['#ffaf71', '#72354e'],
  ['#79ceff', '#333e76'],
  ['#eba0ee', '#5f317d'],
  ['#ffee82', '#85542d'],
  ['#89efaf', '#295267'],
  ['#ffa4c1', '#632d50'],
  ['#79ddff', '#185b71'],
  ['#c4a5ff', '#503781'],
  ['#ff845b', '#5f2538'],
  ['#65ebe9', '#134861'],
  ['#cde16d', '#405335'],
] as const
export function portrait(l: Pick<Leader, 'role' | 'portrait'>, color: string, size: number) {
  const [skin, shadow] = pigments[l.portrait]!
  const kind = l.portrait % 6
  const badge = {
    Governor: 'M27 68l5-5 5 5-5 5Z',
    Scientist: 'M27 69l5-8 5 8Z',
    General: 'M26 66h12v4H26Z',
    Admiral: 'M26 64l6 4 6-4v4l-6 4-6-4Z',
  }[l.role]
  const eye = (x: number, y: number, r: number) => svg`
    <ellipse cx=${x} cy=${y} rx=${r + 1.4} ry=${r + 1} fill="#0a172b"/>
    <circle cx=${x} cy=${y} r=${r} fill="#d6ffea"/>
    <ellipse cx=${x} cy=${y} rx=${r * 0.46} ry=${r * 0.91} fill="#121833"/>
    <circle cx=${x + 1} cy=${y - 1} r=".85" fill="#fff"/>`
  function face() {
    switch (kind) {
      case 0:
        return svg`
        <path fill=${shadow} d="M13 38 4 26l9 3-4-13 15 10h16l15-10-4 13 9-3-9 12 5 6-13 5H21L8 44Z"/>
        <path fill=${skin} d="M13 31Q14 13 32 12T51 31L44 46Q32 61 20 46Z"/>
        <path fill=${shadow} d="M17 24 32 33 47 24 32 42Z"/>
        ${eye(23, 33, 4)}${eye(41, 33, 4)}${eye(32, 21, 3)}
        <path stroke=${shadow} stroke-width="2" d="M27 45h10"/>`
      case 1:
        return svg`
        <path fill=${shadow} d="M18 29Q4 23 10 5Q15 19 27 16H37Q49 19 54 5Q60 23 46 29Z"/>
        <path fill=${skin} d="M10 28 21 18 32 14 43 18 54 28 44 49 32 55 20 49Z"/>
        <path fill=${shadow} d="M15 27 32 35 49 27 40 44 32 52 24 44Z"/>
        ${eye(23, 34, 4)}${eye(41, 34, 4)}
        <path fill=${skin} d="M24 41h16l-8 6Z"/>`
      case 2:
        return svg`
        <path fill=${shadow} d="M14 25Q15 8 32 8T50 25L44 49 32 55 20 49Z"/>
        <path fill=${skin} d="M9 37Q9 12 32 10Q55 12 55 37L49 44 45 35 38 40 32 35 25 40 19 35 15 44Z"/>
        ${eye(32, 25, 8)}
        <path stroke=${skin} stroke-width="2.6" fill="none" d="M23 37q7 12-3 16M31 36v17M41 37q-7 12 3 16"/>`
      case 3:
        return svg`
        <path fill=${skin} d="M12 45 18 25 9 11 26 17 32 8 38 17 55 11 46 25 52 45 32 55Z"/>
        <path fill=${shadow} d="M12 23 32 32 52 23 47 40 32 55 17 40Z"/>
        ${eye(23, 32, 4)}${eye(41, 32, 4)}
        <path fill="#ffd983" d="M25 39 32 34 39 39 32 52Z"/>`
      case 4:
        return svg`
        <path fill=${skin} d="M15 26H49L45 43Q43 54 32 54T19 43Z"/>
        <path fill=${shadow} d="M4 31Q8 9 32 9T60 31Q32 25 4 31Z"/>
        <path stroke=${skin} stroke-width="2" fill="none" d="M11 25 23 16 20 25 32 14 44 25 41 16 53 25"/>
        ${eye(24, 36, 4)}${eye(40, 36, 4)}
        <path stroke=${shadow} stroke-width="2" d="M27 46q5-4 10 0"/>`
      default:
        return svg`
        <path fill=${shadow} d="M11 28 18 13 32 8 46 13 53 28 47 48 32 54 17 48Z"/>
        <path fill=${skin} d="M13 26 21 16 32 11 43 16 51 26 44 23 43 42 32 52 21 42 20 23Z"/>
        <path fill="#162037" d="M14 26h36v9l-18 5-18-5Z"/>
        <path stroke="#eafffc" stroke-width="2" d="M18 30h28M23 34h18"/>
        <path fill=${shadow} d="M24 42h16l-8 7Z"/>`
    }
  }
  return html`<svg width=${size} height=${size * 1.2} viewBox="0 0 64 77" aria-hidden="true" style="display:block;flex:none">
    <rect width="64" height="77" rx="7" fill="#0a192b"/>
    <circle cx="32" cy="35" r="28" fill=${color} fill-opacity=".13" stroke=${color} stroke-opacity=".45"/>
    <path fill=${shadow} d="M22 39h20v21H22Z"/>
    <path fill="#263b58" d="M2 75v-9l9-10 10-3 11 8 11-8 10 3 9 10v9Z"/>
    <path fill=${color} d="M11 56 21 52 32 61 43 52 53 56 42 59 32 66 22 59Z"/>
    <path fill="#f8d798" d=${badge}/>
    ${face()}
    ${l.portrait >= 6 ? svg`<path fill="#f8d798" d="M16 12 32 15 48 12 32 19Z"/>` : null}
  </svg>`
}

export function choose(
  label: string,
  labels: readonly string[],
  value: number,
  set: (value: number) => void,
) {
  return html`<label>${label}${selectField(
    { label },
    labels.map(
      (name, i) => html`
    <option value=${i} .selected=${i === value}>${name}</option>`,
    ),
    (_, i) => set(i),
  )}</label>`
}

function number(label: string, value: number, min: number, max: number, set: (value: number) => void) {
  return html`<label>${label}
    <input type="number" min=${min} max=${max} step="1" .value=${String(value)}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        const n = input.valueAsNumber
        if (Number.isInteger(n) && n >= min && n <= max) set(n)
        else input.value = String(value)
      }}/>
  </label>`
}

export function text(label: string, value: string, set: (name: string) => void) {
  return html`<label>${label}
    <input maxlength="48" .value=${value}
      @keydown=${(e: KeyboardEvent) => {
        if (e.isComposing || e.key !== 'Enter') return
        e.preventDefault()
        const input = e.currentTarget as HTMLInputElement
        input.blur()
      }}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        const next = input.value.trim().slice(0, 48)
        input.value = next || value
        if (next && next !== value) set(next)
      }}/>
  </label>`
}

function summary(l: Leader, f: Faction, war: boolean) {
  const xp = f.extinct ? 0 : monthlyXP(l, f.leaders, war)
  const status = l.active ? 'In office' : l.age >= retirement(l) ? 'Retired' : 'Reserve'
  return html`<div style="display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px">
    ${portrait(l, f.color, 70)}
    <div>
      <strong>${l.name}</strong>
      <p>${l.role} · ${status} · Age ${l.age}</p>
      <span>Skill ${l.skill} · ${l.trait}</span>
      <div style="height:4px;background:#a8d8f529;border-radius:4px;margin:5px 0;overflow:hidden">
        <div style="height:100%;width:${l.skill === 10 ? 100 : l.experience}%;background:var(--mark)"></div>
      </div>
      <small>${l.skill === 10 ? 'Maximum skill' : l.experience + ' / 100 XP · +' + xp + ' per month'}</small>
    </div>
  </div>`
}

function roster(d: Desk): DesktopApp {
  let index = d.game.player
  return {
    id: 'leaders',
    title: 'Leaders',
    icon: 'star',
    width: 470,
    description: 'Review imperial offices, appoint successors and relieve leaders of duty.',
    view: () => {
      const g = d.game
      if (!g.factions[index]) index = g.player
      const i = index,
        f = g.factions[i]!
      const war = g.treaties[i]!.includes('War')
      function appointment(l: Leader) {
        const at = f.leaders.indexOf(l)
        const appointing = !l.active
        const recall = l.age >= retirement(l)
        const action = appointing ? (recall ? 'Recall' : 'Appoint') : 'Step down'
        return html`<button aria-label=${action + ' · ' + l.name} @click=${() =>
          d.edit(draft => {
            const empire = draft.factions[i]!
            const member = empire.leaders[at]!
            if (appointing) appoint(empire, member)
            else member.active = false
            note(
              draft,
              empire.name +
                ' · ' +
                member.name +
                (appointing ? ' took office as ' + member.role : ' stepped down') +
                '.',
            )
          })}>${action}</button>`
      }
      const vacancies = roles.filter(role => !f.leaders.some(l => l.role === role && l.active))
      return html`<section class="instrument" data-panel="leaders" style="--plate:#25334c;--mark:#ffdf99">
        ${choose(
          'Empire',
          g.factions.map(v => v.name),
          i,
          n => {
            index = n
            d.refresh()
          },
        )}
        <div class="row"><h2>Offices</h2><small>${f.leaders.length} / ${capacity} leaders</small></div>
        <p>${
          f.extinct
            ? 'This empire is dormant. Leadership effects are suspended.'
            : automated(g, i)
              ? 'Automatic succession fills vacant offices next month, choosing skilled reserves first.'
              : 'Manual succession. Vacant offices stay empty until you appoint someone.'
        }</p>
        ${roles.map(role => {
          const office = f.leaders.find(l => l.role === role && l.active)
          const candidates = f.leaders.filter(l => l.role === role && !l.active)
          return html`<div class="card" style="border-left:3px solid ${f.color}">
            <h3>${role} · ${leadership(f, role)}/10</h3>
            <small>${officeEffect(role, leadership(f, role))}</small>
            ${
              office
                ? html`
              ${summary(office, f, war)}
              <p>${traitText(office)} ${office.age >= retirement(office) ? 'Retires at the next annual review.' : 'Retires at ' + retirement(office) + '.'}</p>
              ${appointment(office)}
            `
                : html`<strong>Vacant</strong>`
            }
            ${candidates.map(
              l => html`
              <div style="display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:7px;border-top:1px solid #accded21;padding-top:7px">
                ${portrait(l, f.color, 40)}
                <div>${l.name}<p>Skill ${l.skill} · ${l.trait} · Age ${l.age}${l.age >= retirement(l) ? ' · Retired' : ''}</p></div>
                ${appointment(l)}
              </div>`,
            )}
          </div>`
        })}
        <div class="card"><h3>Family records</h3>
        ${f.leaders.map(
          l =>
            html`<button @click=${() => {
              d.person = l.person ?? -1
              d.realm = i
              d.open?.('family')
            }}>${l.name} · Family tree</button>`,
        )}
        </div>
        <div class="card"><h3>Field commands</h3>
        ${f.leaders.filter(l => l.role === 'General' || l.command !== undefined).map(l => html`<p>${l.role} ${l.name} · ${l.skill}/10 · ${d.game.fleets.find(v => v.id === l.command)?.name ?? 'Reserve'}</p>`)}
        <button @click=${() => d.open?.('starships')}>Assign commands</button></div>
        ${vacancies.length && f.leaders.length === capacity ? html`<small>No room for new hires. A vacancy needs an eligible reserve or a free roster slot.</small>` : null}
        <p>An appointment replaces the current officeholder. Recalled retirees serve until the next annual review.</p>
      </section>`
    },
  }
}

function academy(d: Desk): DesktopApp {
  let index = d.game.player,
    selected = 0
  let hiring: Role = 'Governor'
  let roll = 0
  return {
    id: 'academy',
    title: 'Academy',
    icon: 'layers',
    width: 460,
    description: 'Hire and train leaders. Design portraits, traits, age, roles and skill.',
    view: () => {
      const g = d.game
      if (!g.factions[index]) index = g.player
      const i = index,
        f = g.factions[i]!
      const war = g.treaties[i]!.includes('War')
      if (!f.leaders[selected]) selected = 0
      const at = selected
      const l = f.leaders[at]
      const candidate = applicant(
        f,
        hiring,
        g.seed + i * 47 + f.leaders.length * 7 + roll + trainingRoles.indexOf(hiring) * 11,
      )
      const edit = (action: (leader: Leader) => void) =>
        d.edit(draft => {
          const v = draft.factions[i]!.leaders[at]!
          action(v)
          if (draft.archive) register(draft, i, v)
        })
      const hire = () => {
        if (
          d.edit(draft => {
            const empire = draft.factions[i]!
            if (empire.leaders.length >= capacity) throw Error('All 24 roster slots are in use.')
            const recruit = { ...candidate }
            if (draft.archive) register(draft, i, recruit)
            empire.leaders.push(recruit)
            note(
              draft,
              empire.name + ' recruited ' + candidate.name + ' as a reserve ' + candidate.role + '.',
            )
          })
        ) {
          selected = f.leaders.length
          roll++
          d.refresh()
        }
      }
      return html`<section class="instrument" data-panel="academy" style="--plate:#223446;--mark:#9cf4ea">
        ${choose(
          'Empire',
          g.factions.map(v => v.name),
          i,
          n => {
            index = n
            selected = 0
            d.refresh()
          },
        )}
        ${f.extinct ? html`<p>Automatic training and aging are suspended while this empire is dormant.</p>` : null}
        <div class="card">
          <h3>Recruitment · ${f.leaders.length}/${capacity}</h3>
          ${choose('Recruit role', trainingRoles, trainingRoles.indexOf(hiring), n => {
            hiring = trainingRoles[n]!
            d.refresh()
          })}
          ${summary(candidate, f, war)}
          <p>${traitText(candidate)}</p>
          <div class="row">
            <button @click=${() => {
              roll++
              d.refresh()
            }}>Next candidate</button>
            <button class="primary" ?disabled=${f.leaders.length >= capacity} @click=${hire}>Hire for free</button>
          </div>
          ${f.leaders.length >= capacity ? html`<p>Release a leader to make room for a recruit.</p>` : null}
        </div>
        ${
          l
            ? html`
          ${choose(
            'Leader',
            f.leaders.map(v => v.name + ' · ' + v.role + (v.active ? ' · In office' : '')),
            at,
            n => {
              selected = n
              d.refresh()
            },
          )}
          <div class="card">
            ${summary(l, f, war)}
            <p>${traitText(l)} Retirement age · ${retirement(l)}. Lifespan · ${expiry(l)} years. Ages update each January.</p>
            <p>In office · ${officeEffect(l.role, l.skill)}</p>
            <div class="row">
              <button ?disabled=${l.skill === 10} @click=${() => edit(v => train(v, 25))}>Train +25 XP</button>
              <button ?disabled=${l.skill === 10} @click=${() => edit(v => train(v, 100))}>Skill +1</button>
              <button ?disabled=${l.skill === 10} @click=${() =>
                edit(v => {
                  v.skill = 10
                })}>Max skill</button>
            </div>
          </div>
          <div class="row"><button @click=${() => {
            d.person = l.person ?? -1
            d.realm = i
            d.open?.('family')
          }}>Family tree</button>
          <button @click=${() => {
            d.person = l.person ?? -1
            d.realm = i
            d.open?.('health')
          }}>Life & health</button></div>
          <h3>Design leader</h3>
          <div class="grid">
            ${text('Name', l.name, name =>
              edit(v => {
                v.name = name
              }),
            )}
            ${choose('Role', trainingRoles, trainingRoles.indexOf(l.role), n =>
              edit(v => {
                delete v.command
                v.role = trainingRoles[n]!
                v.active = false
              }),
            )}
            ${number('Age · 18–200', l.age, 18, 200, age =>
              edit(v => {
                v.age = age
              }),
            )}
            ${number('Skill · 1–10', l.skill, 1, 10, skill =>
              edit(v => {
                v.skill = skill
              }),
            )}
            ${number('XP · 0–99', l.experience, 0, 99, xp =>
              edit(v => {
                v.experience = xp
              }),
            )}
            ${text('Trait', l.trait, trait =>
              edit(v => {
                v.trait = trait
              }),
            )}
          </div>
          <p>Changing roles places this leader in reserve. A custom trait is descriptive. Choose a training effect below.</p>
          <div class="row">
            ${traits.map(
              trait =>
                html`<button aria-pressed=${l.trait === trait} @click=${() =>
                  edit(v => {
                    v.trait = trait
                  })}>${trait}</button>`,
            )}
          </div>
          <h3>Portrait</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(55px,1fr));gap:6px">
            ${pigments.map(
              (
                _,
                n,
              ) => html`<button style="padding:4px" aria-label=${'Portrait ' + (n + 1)} aria-pressed=${l.portrait === n}
              @click=${() =>
                edit(v => {
                  v.portrait = n
                })}>${portrait({ ...l, portrait: n }, f.color, 44)}</button>`,
            )}
          </div>
          <button class="danger" @click=${() =>
            d.edit(draft => {
              const empire = draft.factions[i]!
              empire.leaders.splice(at, 1)
              note(draft, empire.name + ' released ' + l.name + ' from service.')
            })}>Release ${l.name}</button>
        `
            : html`<p>Hire a leader to begin training.</p>`
        }
      </section>`
    },
  }
}

export function leadersApps(d: Desk): DesktopApp[] {
  return [roster(d), academy(d)]
}
