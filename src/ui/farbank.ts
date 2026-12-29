import { css, html } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Mist } from '@waterfallsim/studio/ui/farbank-desk'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import '@waterfallsim/studio/ui/farbank-desk'

/** The scene owns the water and weather. Only edits to the mist path leave this panel. */
export class FarbankStudio extends SettingsPanel {
  static override styles = [...super.styles, [css`
    :host { display: block; min-height: 0; height: 100%; overflow: auto }
    farbank-desk { display: block; max-height: 100% }
  `]]
  static override properties = { live: { attribute: false } }
  declare live?: Settings

  async reveal(field: Field) {
    return revealSetting(this, field)
  }

  private readonly level = (key: keyof Mist, name: string) =>
    key === 'mistfallDirected' ? html`${this.routing(key, name, true)}` :
      this.slider(key, name, undefined, false, undefined, undefined, this.live?.[key])

  private change(event: CustomEvent<{ patch: Partial<Mist> }>) {
    this.tune(event.detail.patch)
  }

  protected override render() {
    return html`<farbank-desk .settings=${this.settings} .live=${this.live} .scene=${this.editVisit} .level=${this.level}
      @farbank-edit=${this.change}
      @tune=${(e: CustomEvent<Partial<Settings>>) => {
        if (e.detail.mistfallAim !== undefined && !this.settings.mistfallDirected) {
          e.stopPropagation()
          this.tune({ ...e.detail, mistfallDirected: 1 })
        }
      }}></farbank-desk>`
  }
}
customElements.define('farbank-studio', FarbankStudio)
