import { brand } from '@waterfallsim/studio/app/brand'
import { jsonFiles, readJSON } from '@waterfallsim/studio/ui/json-files'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { angleOfView } from '@waterfallsim/studio/scene/lens'
import dialogStyles from './styles/dialog.css'
import studioStyles from './styles/studio.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { shareURL, playSite } from '@waterfallsim/studio/scene/share'
import { prettyScene } from '@waterfallsim/studio/scene/shared-document'
import { LitElement, html } from 'lit'
import { randomScene, type Shuffle } from '@waterfallsim/studio/scene/config'
import { colorHex, colorTargets } from '@waterfallsim/studio/scene/color'
import { lockGroups, recipes, motionModes, shuffleDefaults, type Lock, type Recipe } from '@waterfallsim/studio/scene/random'
import { defaults, presets, type Settings } from '@waterfallsim/studio/scene/settings'
import { sceneFromPNG } from '@waterfallsim/studio/scene/png'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { action } from '@waterfallsim/studio/ui/shared'

export type StudioMode = 'shuffle' | 'json'

export class SceneStudio extends LitElement {
  static override properties = {
    settings: { attribute: false },
    index: { attribute: false },
    mode: {},
    options: { attribute: false },
    status: { state: true },
  }
  declare settings: Settings
  declare index: number
  declare mode: StudioMode | undefined
  declare options: Shuffle
  declare status: string
  // Read on click only. A fresh callback must not repaint the editor.
  declare copyFrame: () => Promise<string>
  private get editor() {
    return this.renderRoot.querySelector('textarea')!
  }
  private get dialog() {
    return this.renderRoot.querySelector('dialog')!
  }
  private apply!: (text: string, shared: boolean) => void
  /** Whether the text is someone else's: a file, or what they made as it is on
   * screen. What the person types is their own. */
  private shared = false
  private revision = 0
  private fromFile = false

  // A large PNG read or link compression may finish after another file,
  // a hand edit, or a fresh snapshot has taken over this editor.
  private edited() {
    this.revision++
    this.fromFile = false
    this.status = ''
    if (this.link) {
      this.link = ''
      this.requestUpdate()
    }
  }
  private typed = () => {
    this.shared = false
    this.edited()
  }
  private currentCopy() {
    const latest = beginCopy()
    const revision = this.revision
    return () => latest() && this.revision === revision && this.dialog.open
  }

  constructor() {
    super()
    this.settings = defaults
    this.index = 0
    this.options = shuffleDefaults
  }
  async open(mode: StudioMode, json: string, apply: (text: string, shared: boolean) => void, shared = false) {
    this.edited()
    this.shared = shared
    this.mode = mode
    if (mode === 'shuffle') this.updateOptions({ seed: this.freshSeed() })
    this.apply = apply
    await this.updateComplete
    if (mode === 'json') this.editor.value = this.pretty(json)
    this.dialog.showModal()
    this.dialog.scrollTop = 0
  }
  private pretty(text: string) {
    return prettyScene(JSON.parse(text))
  }
  private async copyLink() {
    const current = this.currentCopy()
    let url: string
    try {
      url = await shareURL(this.editor.value, location.protocol === 'file:' ? playSite : location.href)
    } catch (error) {
      if (!current()) return
      this.status = error instanceof RangeError ? error.message : 'Check the scene JSON before sharing.'
      return
    }
    if (!current()) return
    this.link = url
    this.requestUpdate()
    try {
      await navigator.clipboard.writeText(url)
      if (current()) this.status = 'Scene URL copied.'
    } catch {
      await this.updateComplete
      if (!current()) return
      this.renderRoot.querySelector<HTMLInputElement>('.url')?.select()
      this.status = 'Press Ctrl+C or ⌘C to copy the link.'
    }
  }
  private link = ''
  private async copy() {
    const current = this.currentCopy()
    try {
      await navigator.clipboard.writeText(this.editor.value)
      if (current()) this.status = 'Scene copied.'
    } catch {
      if (!current()) return
      this.editor.select()
      this.status = 'Press Ctrl+C or ⌘C to copy the selection.'
    }
  }
  private async read(file: File) {
    this.edited()
    const revision = this.revision
    const current = () => this.revision === revision && this.dialog.open
    try {
      const png = file.name.toLowerCase().endsWith('.png')
      const data = png ? await sceneFromPNG(file) : await readJSON(file)
      if (!current()) return
      this.editor.value = this.pretty(data)
      this.shared = true
      this.edited()
      this.fromFile = !png
      this.status = 'Loaded ' + file.name + '. Choose Apply to restore it.'
    } catch (error) {
      if (current()) this.status = String(error)
    }
  }
  private restore() {
    try {
      this.apply(this.editor.value, this.shared)
      if (this.fromFile) emit(this, 'scene-file-applied', this.editor.value)
      this.dialog.close()
    } catch (error) {
      this.status = String(error)
      this.editor.focus()
    }
  }
  private lastSeed = ''
  private freshSeed() {
    return Math.floor(Math.random() * 2 ** 32)
      .toString(36)
      .padStart(7, '0')
  }
  private updateOptions(change: Partial<Shuffle>) {
    this.options = { ...this.options, ...change }
  }
  private slider(key: 'strength' | 'shape' | 'tilt', label: string, lo: number, hi: number) {
    return html`<label class="distribution">
      ${label}
      <input
        type="range"
        min=${lo}
        max=${hi}
        aria-label=${label}
        .value=${String(this.options[key])}
        step="0.05"
        @input=${(event: Event) => this.updateOptions({ [key]: (event.target as HTMLInputElement).valueAsNumber })}
      />
      <output>${this.options[key].toFixed(2)}</output>
    </label>`
  }
  private shuffle() {
    const { wild, remix, seed, locks = [], recipe, includeDisplay, includeAudio, motion } = this.options
    const groups = Object.keys(lockGroups) as Lock[]
    const options = { ...this.options, currentIndex: this.index }
    const { settings: s, index, sound } = randomScene(this.settings, options)
    const highlights = [
      s.waterfallShape + ' falls',
      s.liquid,
      s.sky,
      s.weather === 'Clear' ? '' : s.weather,
      s.fish && s.fish + ' fish',
      s.rays && s.rays + ' rays',
      s.jellies && s.jellies + ' jellies',
      s.fungi && s.mushroom,
      sound,
    ].filter(Boolean)
    return html`<section class="generator">
      <div class="profiles">
        ${['Coherent', 'Remix', 'All random'].map(
          (label, i) => html`
            <button
              aria-pressed=${i === (wild ? 2 : remix ? 1 : 0)}
              @click=${() => this.updateOptions({ wild: i === 2, remix: i === 1 })}
            >
              ${label}
            </button>
          `,
        )}
      </div>
      <p class="hint">
        ${
          wild
            ? 'Mix landscapes, materials and effects from across the gallery.'
            : remix
              ? 'Vary the current scene. Strength controls how far the sliders move.'
              : 'Choose a recipe or draw a starting point from the full gallery.'
        }
      </p>
      <div class="inputs">
        ${
          wild || remix
            ? ''
            : html`<label
                >Recipe
                <select
                  aria-label="Recipe"
                  @change=${(e: Event) => this.updateOptions({ recipe: (e.target as HTMLSelectElement).value as Recipe })}
                >
                  ${Object.keys(recipes).map((name) => html`<option .selected=${name === recipe}>${name}</option>`)}
                </select>
              </label>`
        }
        <label
          >Seed
          <input
            type="text"
            maxlength="64"
            aria-label="Seed"
            autocapitalize="off"
            spellcheck="false"
            .value=${String(seed ?? '')}
            @input=${(e: Event) => this.updateOptions({ seed: (e.target as HTMLInputElement).value })}
          />
        </label>
        <button title="Preview another seed" @click=${() => this.updateOptions({ seed: this.freshSeed() })}>
          ${icon('shuffle', 15)} New seed
        </button>
      </div>
      <aside>
        <div class="sample">
          <strong>${wild ? s.region : presets[index]!.name}</strong>
          <span>${s.look}</span>
        </div>
        <span>${highlights.join(' · ')}</span>
        <small>
          ${s.flow.toFixed(1)} m³/s · ${s.gravity.toFixed(2)} m/s² · ${angleOfView(s).toFixed(1)}° view
          ${wild && includeDisplay ? html`<br />${s.size} · ${s.quality} · ${s.model}` : ''}
        </small>
        ${
          s.tintWaterAmount || s.tintSkyAmount
            ? html` <div class="swatches" aria-label="Scene tints">
                ${colorTargets.map(
                  (id) =>
                    html`<span
                      title=${id + ' · ' + colorHex(s, id)}
                      style=${'background:' + colorHex(s, id)}
                    ></span>`,
                )}
              </div>`
            : ''
        }
      </aside>
      ${
        this.lastSeed && this.lastSeed !== seed
          ? html`<button class="recall" @click=${() => this.updateOptions({ seed: this.lastSeed })}>
              ${icon('reset', 13)} Last seed · ${this.lastSeed}
            </button>`
          : ''
      }
      ${this.slider('strength', 'Strength', 0, 1.5)} ${this.slider('tilt', 'Tilt', -1, 1)}
      ${this.slider('shape', 'Shape', 0.1, 4)}
      <p class="hint">Tilt favors low or high values. Higher shape clusters values near the center.</p>
      <div class="motion">
        <label
          >Motion
          <select
            aria-label="Motion"
            ?disabled=${locks.includes('Modulation')}
            @change=${(e: Event) => this.updateOptions({ motion: (e.target as HTMLSelectElement).value as (typeof motionModes)[number] })}
          >
            ${motionModes.map((name) => html`<option value=${name} .selected=${name === motion}>${name === 'Scene' ? 'Automatic' : name}</option>`)}
          </select>
        </label>
        <label
          ><input
            type="checkbox"
            .checked=${!!includeAudio}
            @change=${() => this.updateOptions({ includeAudio: !includeAudio })}
          />
          Remix sound</label
        >
      </div>
      <details>
        <summary>
          ${icon('pin', 15)} Lock current settings <span>${locks.length} / ${groups.length}</span>
        </summary>
        <div class="locks">
          ${groups.map(
            (group) =>
              html`<button
                aria-pressed=${locks.includes(group)}
                @click=${() =>
                  this.updateOptions({
                    locks: locks.includes(group) ? locks.filter((k) => k !== group) : [...locks, group],
                  })}
              >
                ${locks.includes(group) ? icon('check', 13) : ''}${group}
              </button>`,
          )}
        </div>
        <div>
          <button @click=${() => this.updateOptions({ locks: groups })}>Lock all</button>
          <button @click=${() => this.updateOptions({ locks: [] })}>Unlock all</button>
        </div>
      </details>
      ${
        wild
          ? html`<label class="display"
              ><input
                type="checkbox"
                .checked=${includeDisplay}
                @change=${() => this.updateOptions({ includeDisplay: !includeDisplay })}
              />
              Include quality, debug views and up to 16K resolution
            </label>`
          : ''
      }
      <footer>
        <small>${includeAudio ? 'Remix sound' : 'Keep sound'}</small>
        <button @click=${() => this.updateOptions({ ...shuffleDefaults, remix: false, includeAudio: false })}>
          Reset
        </button>
        <button
          class="primary"
          ?disabled=${!seed}
          aria-description=${includeAudio ? 'Remix the scene and sound.' : 'Keep sound settings.'}
          @click=${() => {
            this.lastSeed = String(seed)
            emit(this, 'shuffle', options)
            this.dialog.close()
          }}
        >
          ${icon('shuffle', 16)} Randomize scene
        </button>
      </footer>
    </section>`
  }
  private json() {
    return html`<p>
        Edit this snapshot or load a saved scene. ${brand.name} PNGs store the same data in EXIF. Restoring restarts
        the ripple grid. Links share your camera and settings. Use a file to keep thrown objects.
      </p>
      <textarea
        @input=${this.typed}
        aria-label="Scene JSON"
        spellcheck="false"
        autocapitalize="off"
      ></textarea>
      <div>
        <button @click=${this.copyLink}>Copy URL</button>
        <button @click=${this.copy}>Copy JSON</button>
        <button
          title="Copy just the picture for chat (Shift+C). Use C to save the full size with scene data."
          @click=${async () => {
            this.status = 'Preparing PNG…'
            this.status = await this.copyFrame()
          }}
        >
          Copy PNG
        </button>
        ${jsonFiles({
          kind: 'scene', text: () => this.editor.value, read: file => this.read(file),
          onError: message => { this.status = message },
          onSave: text => emit(this, 'scene-export', text),
        })}
      </div>
      <div>
        <span>Replace the current scene with this JSON</span>
        <button class="primary" @click=${this.restore}>Apply</button>
      </div>
      ${this.link ? html`<input class="url" aria-label="Share URL" readonly .value=${this.link} @focus=${(e: FocusEvent) => (e.target as HTMLInputElement).select()} />` : ''}
      <output role="status">${this.status}</output>`
  }
  protected override render() {
    return html`<dialog
      class="glass"
      aria-labelledby="studio-title"
      @close=${() => {
        if (!this.dialog.open && this.mode === 'shuffle') this.mode = undefined
      }}
    >
      <header>
        <h2 id="studio-title">
          ${icon(this.mode ?? 'json')}${this.mode === 'json' ? 'Scene JSON' : 'Randomize'}
        </h2>
        ${action('close', 'Close', () => this.dialog.close())}
      </header>
      ${this.mode === 'json' ? this.json() : this.mode === 'shuffle' ? this.shuffle() : ''}
    </dialog>`
  }
  static override styles = [...foundation, dialogStyles, studioStyles]
}
customElements.define('scene-studio', SceneStudio)
