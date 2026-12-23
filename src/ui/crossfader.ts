import { optionDiagram } from './option-diagram'
import diagramStyles from './styles/option-diagram.css'
import { html, LitElement, nothing } from 'lit'
import { opposite, type Crossfader, type MorphMode, type Side } from '../sim/crossfader'
import type { Coverage } from '../sim/zone-effects'
import { settingLabel } from './catalog'
import { focusWindow } from './events'
import { overtaken } from './jump-line'
import { revealSetting, type Landing } from './reveal'
import { spotlight } from './setting-spotlight'
import { revealFields } from './zone-sends'
import { presets, type Settings } from '../sim/settings'
import { defaultSlides, type TransitionShape } from '../sim/slides'
import { rangeField } from './range-field'
import { emit, type Field } from './fields'
import { icon } from './icons'
import { foundation } from './foundation'
import type { ABSlider } from './ab-slider'
import './ab-slider'
import { sweepPatterns, type SweepPattern } from '../sim/sweep'
import type { Span } from './span-slider'
import './thumbnail'
import './morph'
import crossfader from './styles/crossfader.css'

const loopNames: Record<SweepPattern, string> = {
  'Ping-pong': 'Ping-pong · even speed',
  Pendulum: 'Pendulum · ease at ends',
  Restart: 'Restart · A → B',
  Reverse: 'Restart · B → A',
  'Double back': 'Double back · middle echo',
}
const blends: Record<Coverage, string> = { through: 'Through water', zones: 'Material zones' }
export type MixAction = 'cancel' | 'keep' | 'apply'

export class SceneCrossfader extends LitElement {
  static override styles = [...foundation, diagramStyles, crossfader]
  static override properties = {
    mix: { attribute: false },
    expanded: { state: true },
    live: { attribute: false },
    notice: {},
  }
  declare mix: Crossfader
  declare live?: Settings
  declare private expanded: boolean
  declare notice?: string

  // The direct loop controls wrap on a narrow screen. Reserve the actual
  // height of this transport before positioning the neighbouring readouts.
  private readonly heightObserver = new ResizeObserver(entries => {
    const height = entries[0]?.borderBoxSize[0]?.blockSize
    if(height && this.isConnected) emit(this, 'mix-height', Math.ceil(height))
  })
  override connectedCallback() {
    super.connectedCallback()
    this.heightObserver.observe(this)
  }
  override disconnectedCallback() {
    this.heightObserver.disconnect()
    this.settle()
    super.disconnectedCallback()
  }

  private changed(replace?: 'active') {
    this.requestUpdate()
    emit(this, 'crossfade', replace)
  }
  private name(side: Side) {
    return presets[this.mix.slot(side).index]?.name ?? ''
  }
  private capture(side: Side) {
    const replace = this.mix.side !== side
    this.mix.capture(side)
    this.changed(replace ? 'active' : undefined)
    this.closeOptions()
  }
  focusSlider() {
    this.renderRoot.querySelector<ABSlider>('ab-slider')?.focusSlider()
  }
  /** The mix lies under the windows. A jump lifts it over them until someone
   * turns to something else. */
  private readonly settle = (event?: Event) => {
    if (event instanceof FocusEvent ? !event.relatedTarget || event.relatedTarget === this : event?.composedPath().includes(this)) return
    this.toggleAttribute('front', false)
    window.removeEventListener('pointerdown', this.settle, { capture: true })
    this.removeEventListener('focusout', this.settle)
  }
  /** Show a control of the second scene. Each blend has its own. For one
   * that this blend leaves out, that is the choice of blend. */
  async reveal(field: Field): Promise<Landing> {
    this.toggleAttribute('front', true)
    window.addEventListener('pointerdown', this.settle, { capture: true })
    this.addEventListener('focusout', this.settle)
    this.expanded = true
    await this.updateComplete
    if (await revealSetting(this, field)) return true
    const blend = this.renderRoot.querySelector<HTMLSelectElement>('.blend select')
    if (!blend || overtaken(this)) return false
    focusWindow(blend)
    spotlight(blend.closest('.blend')!)
    const names = (['through', 'zones'] as const).filter((mode) => revealFields(mode).includes(field)).map((mode) => blends[mode])
    return `Choose ${names.join(' or ')} to set ${settingLabel(field)}.`
  }
  closeOptions() {
    if (!this.expanded) return false
    this.expanded = false
    this.renderRoot.querySelector<HTMLButtonElement>('.options')?.focus({ preventScroll: true })
    return true
  }
  private async toggleOptions(event: MouseEvent) {
    if (this.closeOptions()) return
    this.expanded = true
    if (event.detail === 0) {
      await this.updateComplete
      this.renderRoot.querySelector<HTMLSelectElement>('aside select')?.focus({ preventScroll: true })
    }
  }
  private endpoint(side: Side) {
    const { index, settings } = this.mix.slot(side)
    const name = this.name(side)
    return html`<button
      class="slot slot-${side}"
      aria-label=${`Choose scene ${side} · ${name}`}
      title=${`Search the library to replace ${name} on ${side}.`}
      aria-haspopup="dialog"
      @click=${() => {
        this.expanded = false
        emit(this, 'choose-endpoint', side)
      }}
    >
      <scene-thumb .index=${index}></scene-thumb>
      <b>${side}</b>
      ${settings.lightning ? html`<small>Flashes</small>` : nothing}
      <span><strong>${name}</strong>${icon('up', 14)}</span>
    </button>`
  }
  private loops() {
    const mix = this.mix
    return html`<div class="loop-strip" ?data-loop=${mix.loop}>
      <label class="pattern">Loop
        <span class="field">
          ${optionDiagram(mix.loop ? mix.sweep.pattern : 'Once')}
          <select class="illustrated" aria-label="Loop pattern" title="Repeat the range marked above the fader."
            @change=${(e: Event) => {
              const value = (e.currentTarget as HTMLSelectElement).value
              const pattern = sweepPatterns.find((v) => v === value)
              if (pattern) mix.sweep = { ...mix.sweep, pattern }
              mix.loop = pattern !== undefined
              this.changed()
            }}>
            <option value="" .selected=${!mix.loop}>${optionDiagram('Once',true)}Off · one pass</option>
            ${sweepPatterns.map((pattern) => html`<option value=${pattern} .selected=${mix.loop && mix.sweep.pattern === pattern}>${optionDiagram(pattern,true)}${loopNames[pattern]}</option>`)}
          </select>
        </span>
      </label>
      <div class="timing">
        ${rangeField({
          label: 'Time per pass',
          value: mix.seconds,
          min: 0.25,
          max: 30,
          step: 0.25,
          unit: 's',
          tip: 'Seconds for one pass, excluding delay. Shorter is faster. Ping-pong takes two passes to return.',
          change: (seconds) => {
            mix.seconds = seconds
            this.requestUpdate()
          },
        })}
      </div>
      <fieldset class="delay timing" ?disabled=${!mix.loop}>
        ${rangeField({
          label: 'Delay',
          name: 'Loop delay',
          value: mix.sweep.delay,
          min: 0,
          max: 30,
          step: 0.1,
          unit: 's',
          tip: 'Hold the last frame of each pass before restarting or reversing. Water and sound keep moving.',
          change: (delay) => {
            mix.sweep = { ...mix.sweep, delay }
            this.changed()
          },
        })}
      </fieldset>
    </div>`
  }
  private options() {
    const mix = this.mix
    return html`<aside class="glass" aria-label="Mix settings">
      <header>
        <h2>${icon('sliders', 17)}Mix settings</h2>
        <button class="square" aria-label="Close mix settings" @click=${this.closeOptions}>
          ${icon('close', 16)}
        </button>
      </header>
      <label class="row blend"
        >Blend
        <select
          aria-label="Morph style"
          @keydown=${(event: KeyboardEvent) => {
            if (event.key === 'Escape' && !(event.currentTarget as HTMLSelectElement).matches(':open')) {
              event.stopPropagation()
              this.closeOptions()
            }
          }}
          @change=${(e: Event) => {
            const value = (e.currentTarget as HTMLSelectElement).value
            if (value === 'through' || value === 'zones') mix.coverage = value
            else {
              delete mix.coverage
              mix.mode = value as MorphMode
            }
            this.changed()
          }}
        >
          ${['Soft morph', 'Cascade morph', 'Match'].map((mode) => html`<option .selected=${!mix.coverage && mix.mode === mode}>${mode}</option>`)}
          <option value="through" .selected=${mix.coverage === 'through'}>${blends.through}</option>
          <option value="zones" .selected=${mix.coverage === 'zones'}>${blends.zones}</option>
        </select>
      </label>
      <div class="row">
        ${rangeField({
          label: 'Glide',
          name: 'Fader glide',
          value: mix.glideMs,
          min: 0,
          max: 500,
          step: 5,
          unit: 'ms',
          tip: 'Time for a drag to travel 95% of the way. Zero tracks your hand directly. Keys always land exactly.',
          change: (ms) => {
            mix.glideMs = ms
            this.requestUpdate()
          },
        })}
      </div>
      ${
        mix.coverage
          ? html`<p>${mix.side} holds the camera. ${opposite(mix.side)} appears through the selected surfaces.</p>
        <zone-sends .settings=${this.live ?? mix.active.settings} .mode=${mix.coverage}></zone-sends>`
          : html`
      <morph-controls .flipped=${mix.flipped} pair
        .options=${{ ...defaultSlides, ...mix.shape, mode: mix.mode }}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => {
          mix.shape = { ...mix.shape, ...e.detail }
          this.changed()
        }}
      ></morph-controls>
      <p>Editing ${mix.side} · ${this.name(mix.side)}</p>
      <div class="row">
        ${(['A', 'B'] as const).map(
          (side) =>
            html`<button @click=${() => this.capture(side)} aria-label=${`Capture settings to ${side}`}
              title=${`Save the current settings and ${mix.side}’s landscape to ${side}.`}>
              Capture to ${side}
            </button>`,
        )}
      </div>
      <button
        class="apply"
        @click=${() => emit(this, 'finish-mix', 'apply')}
        title="Use the blended settings on the nearer landscape and close the crossfader."
      >
        Apply as one scene
      </button>`
      }
    </aside>`
  }
  protected override render() {
    const mix = this.mix
    if (!mix) return nothing
    const next = opposite(mix.near)
    return html`<section class="glass" aria-label="A/B mix">
      ${this.endpoint('A')}
      <ab-slider
        .position=${mix.dial}
        .range=${mix.loop ? mix.sweep : undefined}
        @span-change=${(event: CustomEvent<Span>) => {
          mix.sweep = { ...mix.sweep, ...event.detail }
          this.changed()
        }}
        @scrub=${(e: CustomEvent<number>) => mix.follow(e.detail)}
        .a=${this.name('A')}
        .b=${this.name('B')}
        @seek=${(e: CustomEvent<number>) => {
          mix.seek(e.detail)
          this.changed()
        }}
        @pointerdown=${() => {
          if (mix.running) {
            mix.stop()
            this.requestUpdate()
          }
        }}
      ></ab-slider>
      ${this.endpoint('B')}
      <footer>
        <button
          class="transport"
          aria-label=${mix.running ? 'Stop sweep' : mix.loop ? 'Start loop' : `Sweep to ${next}`}
          title=${mix.running ? 'Hold the mix here.' : mix.loop ? `Loop ${mix.sweep.from / 10}–${mix.sweep.to / 10}% · ${mix.sweep.pattern}. Grab the fader to stop.` : `Glide to scene ${next}. Drag the fader to take over.`}
          @click=${() => {
            if (mix.running) mix.stop()
            else mix.play()
            this.changed()
          }}
        >
          ${icon(mix.running ? 'pause' : 'play', 14)}<span>${mix.running ? 'Stop' : mix.loop ? 'Loop' : 'Sweep'}</span>
        </button>
        <button
          aria-label="Swap scenes"
          title="Reverse the fader and keep this view."
          @click=${() => {
            mix.swap()
            this.changed()
          }}
        >
          ${icon('swap', 17)}
        </button>
        <button
          class="options"
          aria-expanded=${!!this.expanded}
          title="Shape the morph, adjust timing or capture the current settings."
          @click=${this.toggleOptions}
        >
          Settings${icon(this.expanded ? 'down' : 'up', 13)}
        </button>
        <button
          class="cancel"
          @click=${() => emit(this, 'finish-mix', 'cancel')}
          title="Return to the scene you started with (Esc)."
        >
          Cancel
        </button>
        <button
          class="keep"
          @click=${() => emit(this, 'finish-mix', 'keep')}
          title="Keep both scenes live and bring back the tools. Reopen with A/B."
        >
          Keep mix
        </button>
      </footer>
      ${this.loops()}
      ${this.expanded ? this.options() : this.notice ? html`<div class="notice" role="status">${this.notice}</div>` : nothing}
    </section>`
  }
}
customElements.define('scene-crossfader', SceneCrossfader)
