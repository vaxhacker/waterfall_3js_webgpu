import { LitElement, html, css } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { dial, defineInstruments } from '@sorcerersimulator/sdk/instruments'
import { plate, defineHeraldry } from '@sorcerersimulator/sdk/heraldry'
import { bankStyle, fittings } from '@sorcerersimulator/sdk/finish'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { shapes, type Enemy } from '@sorcerersimulator/sdk/world'
import { defineElements } from '@sorcerersimulator/sdk/elements'

export const behaviors = ['guard', 'leech', 'berserk'] as const
export class CreatureEditor extends LitElement {
  static override properties = { creature: { attribute: false } }
  declare creature: Enemy | undefined
  static override styles = [
    ...foundation,
    fittings,
    bankStyle,
    css`
    :host{display:grid;gap:14px;color:#ffe8bc;container-type:inline-size}
    header{display:grid;grid-template-columns:minmax(0,39%) minmax(0,1fr);gap:14px;align-items:center}
    p{color:#e7d8bf;margin:0;line-height:1.5}
    .stack{display:grid;gap:10px}
    input[type=color]{padding:3px}
    creature-portrait{border:3px double #c19256;border-radius:50% 50% 5px 5px;overflow:hidden;background:radial-gradient(circle,var(--aura) -55%,#100e1c 76%);box-shadow:0 0 0 2px #180d08,0 4px 10px #0008}
    @container(max-width:348px){header{gap:8px}.bank{--knob:85px}}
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
  protected override render() {
    const e = this.creature
    if (!e) return html``
    return html`<header><creature-portrait style=${'--aura:' + e.color} .creature=${e}></creature-portrait><div class="stack">
      <label>Creature name<input maxlength="48" .value=${e.name} @change=${(v: Event) => this.updateCreature({ name: (v.target as HTMLInputElement).value.trim() || e.name })}></label>
      <label>Silhouette${indexedSelect({ label: 'Silhouette' }, shapes, shapes.indexOf(e.shape), i => this.updateCreature({ shape: shapes[i]! }))}</label>
      <label>Aura<input type="color" .value=${e.color} @change=${(v: Event) => this.updateCreature({ color: (v.target as HTMLInputElement).value })}></label>
      </div></header>
      <div class="bank">${(['hp', 'attack', 'armor', 'bounty'] as const).map(k => dial(k === 'hp' ? 'Health' : k, e[k], (n, g) => this.updateCreature({ [k]: n }, g), k === 'hp' ? 1 : 0, k === 'hp' ? 9999 : 999))}</div>
      <label>Combat behavior${indexedSelect({ label: 'Combat behavior' }, behaviors, behaviors.indexOf(e.behavior), i => this.updateCreature({ behavior: behaviors[i]! }))}</label>
      <p>${{ guard: 'Strikes back at close range.', berserk: 'Attacks deal 50% more damage below half health.', leech: 'Heals for one third of the damage it inflicts.' }[e.behavior]}</p>`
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
    view: () =>
      html`<section class="sheet" data-app="creature">${plate('creature', 'Form', read().shape, 'Manner', read().behavior)}<creature-editor .creature=${read()} @creature-change=${(e: CustomEvent<Enemy> & { group?: string }) => write(e.detail, e.group)}></creature-editor></section>`,
  }
}
