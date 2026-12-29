import { LitElement, html, css } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { numberField } from '@waterfallsim/studio/ui/number-field'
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
    css`
    :host{display:grid;gap:14px;color:#ffe8bc;--dial-size:70px}
    header,.pair,.dial-field{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}
    header{grid-template-columns:38% 1fr}
    .dial-field{grid-template-columns:auto minmax(0,1fr);gap:4px}
    label{display:grid;gap:4px;min-width:0}
    input,select{box-sizing:border-box;width:100%;min-width:0;padding:7px;color:#f4ede0;background:#0c1725;border:1px solid #997d58;border-radius:5px;font-size:15px;min-height:38px}
    div{min-width:0}p{color:#b7c7d8;margin:0;line-height:1.5}
    .stack{display:grid;gap:10px}
    :host{container-type:inline-size}
    @container(max-width:350px){.dial-field{grid-template-columns:1fr}.pair .dial-field panel-dial{justify-self:center}}
  `,
  ]
  private updateCreature(patch: Partial<Enemy>) {
    this.dispatchEvent(
      new CustomEvent('creature-change', {
        detail: { ...this.creature, ...patch },
        bubbles: true,
        composed: true,
      }),
    )
  }
  protected override render() {
    const e = this.creature
    if (!e) return html``
    return html`<header><creature-portrait .creature=${e}></creature-portrait><div class="stack">
      <label>Creature name<input maxlength="48" .value=${e.name} @change=${(v: Event) => this.updateCreature({ name: (v.target as HTMLInputElement).value.trim() || e.name })}></label>
      <label>Silhouette${indexedSelect({ label: 'Silhouette' }, shapes, shapes.indexOf(e.shape), i => this.updateCreature({ shape: shapes[i]! }))}</label>
      <label>Aura<input type="color" .value=${e.color} @change=${(v: Event) => this.updateCreature({ color: (v.target as HTMLInputElement).value })}></label>
      </div></header>
      <div class="pair">${dialField('Health', e.hp, 1, 9999, 'Total hit points', hp => this.updateCreature({ hp }))}
      ${dialField('Attack', e.attack, 0, 999, 'Damage per hit', attack => this.updateCreature({ attack }))}</div>
      <div class="pair">${numberField('Armor', e.armor, 0, 999, 'Physical damage blocked', armor => this.updateCreature({ armor }), true)}
      ${numberField('Bounty', e.bounty, 0, 999, 'Gold and XP', bounty => this.updateCreature({ bounty }), true)}</div>
      <label>Combat behavior${indexedSelect({ label: 'Combat behavior' }, behaviors, behaviors.indexOf(e.behavior), i => this.updateCreature({ behavior: behaviors[i]! }))}</label>
      <p>${{ guard: 'Strikes back at close range.', berserk: 'Attacks deal 50% more damage below half health.', leech: 'Heals for one third of the damage it inflicts.' }[e.behavior]}</p>`
  }
}
export function defineCreatureEditor() {
  defineElements()
  if (!customElements.get('creature-editor')) customElements.define('creature-editor', CreatureEditor)
}
/** Install one independent editor per species. State and instance limits belong to the caller. */
export function creatureApp(id: string, read: () => Enemy, write: (creature: Enemy) => void): DesktopApp {
  defineCreatureEditor()
  return {
    id,
    title: read().name,
    icon: 'eye',
    description: 'Creature · appearance, stats and behavior',
    width: 410,
    view: () =>
      html`<section class="sheet"><creature-editor .creature=${read()} @creature-change=${(e: CustomEvent<Enemy>) => write(e.detail)}></creature-editor></section>`,
  }
}
