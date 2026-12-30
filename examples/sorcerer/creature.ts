import { LitElement, html, css } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { dial, defineInstruments } from '@sorcerersimulator/sdk/instruments'
import { plate, defineHeraldry } from '@sorcerersimulator/sdk/heraldry'
import { bankStyle, fittings } from '@sorcerersimulator/sdk/finish'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { campaign, emptyFloor } from '@sorcerersimulator/sdk/generate'
import { act, start } from '@sorcerersimulator/sdk/rules'
import { cell, shapes, type Enemy } from '@sorcerersimulator/sdk/world'
import { defineElements } from '@sorcerersimulator/sdk/elements'

export const behaviors = ['guard', 'leech', 'berserk'] as const
const stats = ['hp', 'attack', 'armor', 'bounty'] as const
const presets = [
  { name: 'Sentry', combat: { hp: 16, attack: 4, armor: 2, bounty: 8, behavior: 'guard' } },
  { name: 'Leech', combat: { hp: 26, attack: 9, armor: 1, bounty: 20, behavior: 'leech' } },
  { name: 'Reaver', combat: { hp: 42, attack: 12, armor: 3, bounty: 32, behavior: 'berserk' } },
] as const

// Use the hall rules on a fresh expedition. A preview never touches the player's party or history.
const practiceCell = 12
function practiceHall() {
  const base = campaign()
  const floor = emptyFloor('Practice hall', 5, 5)
  floor.cells[practiceCell] = cell('enemy')
  return {
    ...base,
    heroes: [base.heroes[0]!],
    floors: [floor],
    start: practiceCell + floor.width,
    facing: 0,
    danger: 100,
  }
}

function health(label: string, hp: number, max: number) {
  return html`<div class="life"><span>${label}</span><b>${hp} / ${max}</b>
    <meter aria-label=${label + ' health'} min="0" max=${max} value=${hp}></meter></div>`
}

export class CreatureEditor extends LitElement {
  static override properties = { creature: { attribute: false } }
  declare creature: Enemy | undefined
  private readonly hall = practiceHall()
  static override styles = [
    ...foundation,
    fittings,
    bankStyle,
    css`
    :host{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;color:#ffe8bc;container-type:inline-size}
    header,.manner{display:grid;grid-template-columns:38% minmax(0,1fr);gap:15px;align-items:center}
    .stack{display:grid;gap:8px}
    label,.presets span{color:#f1d39e;font:600 13px/1.2 Georgia,serif;letter-spacing:.025em}
    input[maxlength]{font:18px/1.2 Georgia,serif}
    select{text-transform:capitalize}
    .aura{grid-template-columns:auto minmax(46px,1fr) auto;gap:8px;align-items:center}
    .aura b{color:#f5dfc1;font:13px ui-monospace,monospace;text-transform:uppercase}
    input[type=color]{padding:2px}
    .arch{min-width:0;padding:4px;border-radius:46% 46% 5px 5px / 35% 35% 5px 5px;
      background:linear-gradient(142deg,#552d1b,#ffda91 21%,#855032 39%,#341a10 60%,#e8b564 84%,#694424);
      box-shadow:0 0 0 1px #0b0806,0 4px 8px #060307aa,inset 0 1px #ffe4ac}
    creature-portrait{display:block;border:1px solid #241109;border-radius:46% 46% 2px 2px / 35% 35% 2px 2px;
      padding:7% 3% 1%;box-shadow:0 0 0 1px #ffda936e,inset 0 2px 10px #030104;
      background:repeating-conic-gradient(from 0deg at 50% 46%,#fff1 0 .5deg,transparent 1deg 15deg),
        radial-gradient(ellipse at 50% 46%,var(--aura) -60%,#111322 67%)}
    .presets{display:grid;align-items:center;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:6px}
    .presets span{padding-right:4px}
    .presets button{min-height:40px}
    .presets button[aria-pressed=true]::before{content:'';width:6px;height:6px;transform:rotate(45deg);
      background:var(--jewel,#a3e6f5);box-shadow:0 0 5px var(--jewel,#a3e6f5)}
    .bank{--knob:88px}
    @container(min-width:274px){.bank:has(brass-dial:nth-child(4)){grid-template-columns:repeat(4,minmax(0,1fr))}}
    .bank brass-dial:first-child{--jewel:#ffaca4}
    .bank brass-dial:nth-child(2){--jewel:#ffc08b}
    .bank brass-dial:nth-child(3){--jewel:#b6dcff}
    .bank brass-dial:last-child{--jewel:#ffe18f}
    p{margin:0;color:#eedfc6;line-height:1.4;text-wrap:pretty}
    .trial{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 15px;
      border-block:1px solid #bd9158;background:linear-gradient(100deg,#0f101e,#202234,#0f101e);
      box-shadow:inset 0 3px 6px #0008,0 1px 2px #040305;padding:9px 12px;font-size:13px}
    .trial p{grid-column:1/-1;text-align:center}
    .trial strong{color:#ffda96;font:600 15px Georgia,serif}
    .life{display:flex;align-items:center;gap:3px 6px;flex-wrap:wrap;justify-content:space-between}
    .life b{font-variant-numeric:tabular-nums;color:var(--jewel,#a3e6f5)}
    .life+.life{--jewel:#ffb399}
    meter{width:100%;height:9px;border-radius:5px;overflow:hidden;
      box-shadow:0 0 0 1px #9b763e;background:#080706}
    meter::-webkit-meter-bar{background:#080706;border:0;height:9px}
    meter::-webkit-meter-optimum-value{background:linear-gradient(#fff,var(--jewel,#a3e6f5) 38%,#22151a)}
    meter::-moz-meter-bar{background:linear-gradient(#fff,var(--jewel,#a3e6f5) 38%,#22151a)}
    @container(max-width:355px){
      header,.manner{gap:9px}.presets{grid-template-columns:repeat(3,minmax(0,1fr))}
      .presets span{grid-column:1/-1}.trial{padding:8px;gap:8px}
      .bank{--knob:75px}.aura{gap:4px}
    }
    @container(max-width:270px){.aura b{display:none}.manner{grid-template-columns:1fr}}
  `,
  ]
  private updateCreature(patch: Partial<Enemy>, group?: string) {
    this.dispatchEvent(
      Object.assign(
        new CustomEvent('creature-change', {
          detail: { ...this.creature, ...patch },
          bubbles: true,
          composed: true,
        }),
        { group },
      ),
    )
  }
  private trial(e: Enemy) {
    const world = { ...this.hall, enemies: [e] }
    const run = start(world)
    act(world, run, 'attack')
    const hero = world.heroes[0]!
    const hp = run.spent[0]![practiceCell] ? 0 : e.hp - run.wounds[0]![practiceCell]!
    return html`<div class="trial">
      <p><strong>First strike</strong> · Hero with ${hero.might} might, no armor · ${world.danger}% danger</p>
      ${health('Hero', run.party[0]!.hp, hero.hp)}${health('Creature', hp, e.hp)}
      <p><strong>${e.bounty} gold</strong> for the party · <strong>${e.bounty} XP</strong> per hero</p>
    </div>`
  }
  protected override render() {
    const e = this.creature
    if (!e) return html``
    const effect = {
      guard: 'Counters adjacent strikes at full attack, even when wounded.',
      leech: 'Heals 1 HP for every 3 damage dealt after armor.',
      berserk:
        e.hp === 1
          ? 'Needs at least 2 HP to survive a hit and enter a rage.'
          : `At ${Math.floor(e.hp / 2)} HP or less, strikes with ${Math.ceil(e.attack * 1.5)} attack.`,
    }[e.behavior]
    return html`<header>
      <div class="arch"><creature-portrait style=${'--aura:' + e.color} .creature=${e}></creature-portrait></div>
      <div class="stack">
        <label>Creature name<input maxlength="48" .value=${e.name} @change=${(v: Event) => {
          const field = v.currentTarget as HTMLInputElement
          field.value = field.value.trim() || e.name
          if (field.value !== e.name) this.updateCreature({ name: field.value })
        }}></label>
        <label>Silhouette${indexedSelect({ label: 'Silhouette' }, shapes, shapes.indexOf(e.shape), i => this.updateCreature({ shape: shapes[i]! }))}</label>
        <label class="aura">Aura<input type="color" aria-label="Aura" .value=${e.color} @change=${(v: Event) => this.updateCreature({ color: (v.target as HTMLInputElement).value })}><b>${e.color}</b></label>
      </div>
    </header>
    <div class="presets" role="group" aria-label="Combat presets">
      <span>Combat presets</span>
      ${presets.map(({ name, combat }) => {
        const active = combat.behavior === e.behavior && stats.every(k => combat[k] === e[k])
        return html`<button type="button" aria-pressed=${active}
          title=${`${combat.hp} HP · ${combat.attack} attack · ${combat.armor} armor · ${combat.bounty} bounty · ${combat.behavior}`}
          @click=${() => {
            if (!active) this.updateCreature(combat)
          }}>${name}</button>`
      })}
    </div>
    <div class="bank">${stats.map(k => dial(k === 'hp' ? 'Health' : k, e[k], (n, g) => this.updateCreature({ [k]: n }, g), k === 'hp' ? 1 : 0, k === 'hp' ? 9999 : 999))}</div>
    <div class="manner">
      <label>Combat behavior${indexedSelect({ label: 'Combat behavior', hint: effect }, behaviors, behaviors.indexOf(e.behavior), i => this.updateCreature({ behavior: behaviors[i]! }))}</label>
      <p>${effect}</p>
    </div>
    ${this.trial(e)}`
  }
}
export function defineCreatureEditor() {
  defineElements()
  defineHeraldry()
  defineInstruments()
  if (!customElements.get('creature-editor')) customElements.define('creature-editor', CreatureEditor)
}
/** Install one independent editor per species. State and instance limits belong to the caller. */
export function creatureApp(
  id: string,
  read: () => Enemy,
  write: (creature: Enemy, group?: string) => void,
): DesktopApp {
  defineCreatureEditor()
  return {
    id,
    title: read().name,
    icon: 'eye',
    description: 'Creature · appearance, stats and behavior',
    width: 478,
    view: () => {
      const creature = read()
      return html`<section class="sheet" data-app="creature" style="--aura:${creature.color};
        --cloth:color-mix(in srgb,var(--aura) 14%,#15142b);
        --enamel:color-mix(in srgb,var(--aura) 35%,#141831);
        --jewel:color-mix(in srgb,var(--aura) 32%,#fff3dc)">
        ${plate('creature', 'Form', creature.shape, 'Manner', creature.behavior)}
        <creature-editor .creature=${creature}
          @creature-change=${(e: CustomEvent<Enemy> & { group?: string }) => write(e.detail, e.group)}></creature-editor>
      </section>`
    },
  }
}
