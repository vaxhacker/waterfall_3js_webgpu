import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { ProgramChoice } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/app-preview'
import '@waterfallsim/studio/ui/program-bar'
import { factIcon } from '@waterfallmusic/sdk/device-fact-icons'
import { factChanges, factsOf, type FactSource } from '@waterfallmusic/sdk/device-facts'
import { kindNames, tagName } from '@waterfallmusic/sdk/device-finder'
import type { CatalogEntry, Program } from '@waterfallmusic/sdk/track-devices'
import styles from './device-card.css'

/** One device from the catalog, large: what it is, its face and its presets.
 * `<music-device-card .entry=${entry} .programs=${programsFor(channel, entry.key)}
 *   .face=${() => catalogPreview(transport, channel, entry.key)}></music-device-card>`
 *
 * @fires choose-program the id of a preset
 * @fires star-device whether it is a favorite now
 */
export class MusicDeviceCard extends LitElement {
  static override properties = {
    entry: { attribute: false },
    programs: { attribute: false },
    program: {},
    face: { attribute: false },
    loading: { type: Boolean },
    starred: { type: Boolean },
    query: {},
    facts: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare entry?: CatalogEntry | undefined
  declare programs?: readonly Program[] | undefined
  /** The id of the chosen preset. */
  declare program?: string | undefined
  /** Draws the face, with the chosen preset. */
  declare face?: (() => TemplateResult) | undefined
  /** The face comes later. Keep its place, so nothing jumps. */
  declare loading: boolean
  declare starred: boolean
  /** Presets that answer this search are underlined. */
  declare query: string
  /** What devices need and give. The measured table when absent. */
  declare facts?: FactSource | undefined
  private choices: readonly ProgramChoice[] = []

  constructor() {
    super()
    this.loading = this.starred = false
    this.query = ''
  }
  protected override willUpdate(changes: PropertyValues) {
    if (!['entry', 'programs', 'query', 'facts'].some(name => changes.has(name))) return
    const { entry, programs = [], facts = factsOf } = this
    const asked = this.query.trim().length > 2 ? searchQuery(this.query) : undefined
    this.choices = programs.map(program => {
      const { id, name, bank } = program
      // An icon can say what a preset has and the device lacks, not the reverse.
      const change = entry && factChanges(entry.key, program, facts).find(({ has }) => has)
      return {
        id,
        label: name,
        group: program.family ?? bank,
        found: asked?.matches(searchEntry(name, program.tags ?? [])),
        mark: change && { icon: factIcon(change.fact, 15), label: change.label },
      }
    })
  }
  protected override render() {
    const { entry, facts = factsOf, face, starred } = this
    if (!entry) return nothing
    const { key, title, help, story, kind, folder, tags } = entry
    const needs = facts(
      key,
      this.programs?.find(({ id }) => id === this.program),
    )
    // Nothing is known about some presets of your own. The row keeps its place.
    const known = needs ?? facts(key)
    return html`<article data-kind=${kind}>
      <header><div><small>${[...new Set([kindNames[kind], folder])].join(' · ')}</small><h3>${title}</h3></div>
        <button type="button" aria-pressed=${starred} aria-label=${'Favorite ' + title} title="Favorite"
          @click=${() => emit(this, 'star-device', !starred)}>${icon('star', 17)}</button></header>
      <slot></slot>
      ${known ? html`<music-device-facts .facts=${needs}></music-device-facts>` : nothing}
      ${help ? html`<p>${help}</p>` : nothing}
      <div class="look">${
        face || this.loading
          ? html`<div class="face">${
              face
                ? html`<app-preview passive aria-hidden="true" .app=${key} .preview=${face}></app-preview>`
                : nothing
            }</div>`
          : nothing
      }${this.choices.length || !key.startsWith('strip:EQ+:') ? html`<program-bar spread label="Presets" .options=${this.choices} .value=${this.program}
        @choose=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          emit(this, 'choose-program', event.detail)
        }}></program-bar>` : nothing}</div>
      ${tags.length ? html`<p class="words">${tags.map(tagName).join(' · ')}</p>` : nothing}
      ${story ? html`<p class="lore">${story}</p>` : nothing}
    </article>`
  }
}
customElements.define('music-device-card', MusicDeviceCard)
