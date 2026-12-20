import { css, html, nothing } from 'lit'
import { signalCheck } from '../sim/visualizer'
import { compressorRecipes } from '../sim/input-compressor'
import { destination } from '../sim/modulation'
import { hasMacroRoute } from '../sim/macro-dials'
import { firstSceneLane, sceneMask, sensorLabel } from '../sim/scene-signals'
import {
  impactPresets,
  detectorDefaults,
  chainKeys,
  type ChainDesign,
  type Sidechain,
} from '../sim/sidechain'
import {
  addChainRoutes,
  chainPresets,
  splitFalls,
  sceneSuggestions,
  suggestedRoutes,
  voicePreset,
  waterfallMotion,
  waterfallSound,
  type ChainPreset,
  type Suggestions,
} from '../sim/sidechain-presets'
import { waterBank } from './environmental'
import { SettingsPanel, emit } from './fields'
import { matchesRecipe } from './recipes'
import './music-response'
import { type LaneMeters } from './chain-lane'
import './route-list'
import './parameter-bank'
import type { ParameterBankSpec } from './parameter-bank'
const compressionBank: ParameterBankSpec = {
  title: 'external input compression',
  help: 'Mic, tab or file → input EQ → compressor → detector filters → follower and ADSR. Mix and Water bypass the compressor. Selecting a recipe switches it on.',
  base: { chainCompress: true },
  recipes: compressorRecipes,
  fields: [
    'chainCompThreshold',
    'chainCompRatio',
    'chainCompKnee',
    'chainCompAttack',
    'chainCompRelease',
    'chainCompTrim',
  ],
}
const contactBank: ParameterBankSpec = {
  title: 'Water impacts',
  help: 'Choose Water impacts for contacts alone. Use Waterfall to include continuous flow. Both work with playback on or off.',
  recipes: impactPresets,
  fields: ['senseDrops', 'senseStone', 'senseSplash', 'senseObjects', 'senseRain'],
  groups: [{ title: 'Pickup area', fields: ['senseRadius', 'senseX', 'senseZ'] }],
}
import './settings-details'
import type { SettingsDetails } from './settings-details'
import './equalizer'

export class SideChain extends SettingsPanel {
  static override properties = { paused: { type: Boolean } }
  declare paused: boolean
  private chain?: Sidechain
  private previous: ChainDesign | undefined
  private previousMix = 100
  private previousFalls = 100
  private timer = 0
  private stopWatching?: () => void

  static override styles = [
    ...super.styles,
    css`
      :host,
      section {
        display: grid;
        gap: 11px;
        min-width: 0;
      }
      section + section {
        padding-top: 12px;
        border-top: var(--ui-stroke);
      }
      .row {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
      }
      .row .source-heading {
        flex-basis: 100%;
      }
      .row strong {
        align-self: center;
        flex: auto;
      }
      section > button,
      .row button {
        flex: auto;
        border: var(--ui-stroke);
        padding: 7px;
        min-height: 34px;
        font-size: var(--ui-detail);
      }
      .device {
        display: grid;
        gap: 5px;
        min-width: 0;
        font-size: var(--ui-detail);
      }
      .device select {
        width: 100%;
        min-width: 0;
        min-height: 34px;
        appearance: auto;
        padding: 5px;
      }
      .row button:disabled {
        opacity: 0.55;
      }
      .row button:is(:enabled:hover, [aria-pressed='true']) {
        border-color: var(--aqua);
      }
      output,
      .reading {
        overflow-wrap: anywhere;
        font-size: var(--ui-detail);
      }
      .reading {
        color: var(--ui-muted);
        font-variant-numeric: tabular-nums;
        display: flex;
        justify-content: space-between;
      }
      .level {
        position: relative;
      }
      [data-input-paused] {
        border-inline-start: 3px solid var(--aqua);
        padding: 4px 8px;
        color: inherit;
        background: var(--ui-hover);
      }
      .level i {
        position: absolute;
        top: 2px;
        height: 12px;
        width: 2px;
        background: var(--aqua);
      }
      .row .connect {
        color: var(--ui-on-accent);
        background: #fa91bc;
        font-weight: 600;
      }
      meter {
        display: block;
        width: 100%;
        height: 16px;
        accent-color: #fa91bc;
      }
      meter::-webkit-meter-bar {
        background: #ffffff24;
        border: 0;
      }
      meter::-webkit-meter-optimum-value {
        background: #fa91bc;
      }
      meter::-moz-meter-bar {
        background: #fa91bc;
      }
      .suggestions[hidden] { display: none; }
      .suggestions {
        display: grid;
        gap: 3px;
        min-height: 44px;
        padding: 7px;
        border: var(--ui-stroke);
        font-size: var(--ui-label);
        color: var(--aqua);
      }
      .envelope {
        width: 100%;
        background: #0003;
        border-radius: var(--ui-radius);
      }
      .envelope text {
        font-size: 10px;
        text-anchor: middle;
        fill: currentColor;
      }
    `,
  ]

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
      this.stopWatching = chain.watchLanes()
    })
    this.chain?.addEventListener('status', this.refresh)
    this.chain?.addEventListener('devices', this.refresh)
    this.refresh()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    clearInterval(this.timer)
    this.stopWatching?.()
    this.chain?.removeEventListener('status', this.refresh)
    this.chain?.removeEventListener('devices', this.refresh)
  }

  private refresh = () => {
    clearInterval(this.timer)
    if (this.chain?.mode) this.timer = window.setInterval(this.readLevel, 65)
    this.readLevel()
    this.requestUpdate()
  }

  private compressionReading() {
    if (!this.settings.chainCompress) return 'Off'
    const input = this.chain
    if (!input?.mode) return 'No input'
    if (input.mode === 'Mix' || input.mode === 'Water') return 'Bypassed'
    return input.reduction.toFixed(1) + ' dB'
  }

  // Keep live metering independent of the much larger slider and recipe bank.
  private readLevel = () => {
    const meter = this.renderRoot?.querySelector<HTMLMeterElement>('#signal')
    const input = this.renderRoot?.querySelector<HTMLMeterElement>('#input')
    const c = this.chain
    if (!meter || !input || !c) return
    this.renderRoot.querySelector<LaneMeters>('chain-meters')?.requestUpdate()
    const reduction = this.renderRoot.querySelector<HTMLMeterElement>('#reduction')
    const amount = this.renderRoot.querySelector('#compression')
    if (reduction && amount) {
      const value = c.reduction
      reduction.value = value
      const label = this.compressionReading()
      if (amount.textContent !== label) amount.textContent = label
    }
    meter.value = c.level
    const db = c.input > 1e-6 ? Math.round(20 * Math.log10(c.input)) : '−∞'
    input.value = typeof db === 'number' ? db : -90
    const depth = Math.round(c.value * 1000) / 10
    const reading = this.renderRoot.querySelector('#db')
    if (reading) reading.textContent = `${db} dB`
    const phase = this.renderRoot.querySelector('#phase')
    const stage = this.settings.chainAdsr ? c.stage : 'Follow'
    if (phase) phase.textContent = `${stage} · ${depth > 0 ? '+' : ''}${depth.toFixed(1)}%`
  }

  // Undo and preset matching need the saved values, even when an LFO is
  // moving the visible sliders. Keep media, other settings and routes intact.
  private get base() {
    return this.chain?.base?.() ?? this.settings
  }
  private remember(patch: ChainDesign) {
    const base = this.base
    if (matchesRecipe(base, patch)) return
    this.previous = { ...detectorDefaults }
    for (const key of chainKeys) this.previous[key] = base[key]
    this.requestUpdate()
  }
  private reset() {
    this.remember(detectorDefaults)
    this.tune({ ...detectorDefaults })
  }
  private restore() {
    if (!this.previous) return
    this.tune(this.previous)
    this.previous = undefined
    this.requestUpdate()
  }

  private water(falls: boolean) {
    const value = this.base.senseFalls
    if (value) this.previousFalls = value
    if (Boolean(value) !== falls) this.tune({ senseFalls: falls ? this.previousFalls : 0 })
    if (this.chain?.mode !== 'Water') void this.chain?.connect('Water')
  }

  private source() {
    const c = this.chain
    const s = this.settings
    const threshold = s.chainAdsr ? Math.max(s.chainGate, s.chainThreshold) : s.chainGate
    const music = c?.mode === 'Tab' || c?.mode === 'File' || c?.mode === 'Mix'
    const labels = this.routeLabels(voicePreset)
    const testing = matchesRecipe(this.base, signalCheck.patch)
    const falls = c?.mode === 'Water' && this.base.senseFalls > 0
    return html`<section>
      <div class="row" role="group" aria-label="Sidechain input">
        <strong class="source-heading">Audio input &amp; sidechain</strong>
        ${
          c?.mode === 'Mic'
            ? nothing
            : html`<button
                class="connect"
                @click=${() => c?.connect('Mic')}
                aria-description="Mute playback and ask to use your mic. Your voice can move sliders without playing through the speakers."
              >
                Connect mic
              </button>`
        }
        <button
          aria-pressed=${c?.mode === 'Tab'}
          aria-describedby="share-help"
          aria-description="Choose a playing tab and enable Share tab audio. The tab keeps playing while its sound moves sliders."
          @click=${() => c?.connect('Tab')}
        >
          Tab audio
        </button>
        <button
          aria-pressed=${c?.mode === 'Water' && !falls}
          @click=${() => this.water(false)}
          aria-description="React to drops, splashes and stone skips. Works in silence without a microphone."
        >
          Water impacts
        </button>
        <button
          aria-pressed=${falls}
          @click=${() => this.water(true)}
          aria-description="Follow the flowing river, falling water, pool and echoes, even with playback off."
        >
          Waterfall
        </button>
        ${c?.mode ? html`<button
          aria-description="Stop using this source. Keep your slider connections for the next one."
          @click=${() => c.disconnect()}
        >Disconnect input</button>` : nothing}
      </div>
      <small id="share-help">
        Choose a source to move sliders. For music, enable Share tab audio. Video capture stops immediately.
      </small>
      ${
        c?.message
          ? html`<output>${falls ? 'Waterfall pickup active' : c.message}</output>`
          : html`<small
              >Mic mutes playback. Audio stays local. Water works in silence.</small
            >`
      }
      ${this.paused && c?.mode
        ? html`<small role="status" data-input-paused>Input response paused. Choose Resume or press Space from the scene.</small>`
        : nothing}
      <div>
        <div class="reading">
          <span>${s.chainAdapt ? 'Auto input' : 'Input'}</span>
          <span>${s.chainAdsr ? 'Trigger' : 'Floor'} ${Math.round(threshold)} dB</span>
          <span id="db">−∞ dB</span>
        </div>
        <div class="level">
          <meter id="input" aria-label="Detector input in dB" min="-90" max="0" value="-90"></meter>
          <i aria-hidden="true" style=${`left:${((threshold + 90) / 90) * 100}%`}></i>
        </div>
        <div class="reading"><span>Signal</span><span id="phase">0.0%</span></div>
        <meter id="signal" aria-label="Sidechain level" min="0" max="1" value="0"></meter>
      </div>
      ${c?.mode ? html`<chain-meters .chain=${c} .adsr=${!!s.chainAdsr}></chain-meters>
        <small>${falls
          ? 'Each sensor has its own room return. Reflected energy sets the blend for all three.'
          : c.mode === 'Water'
            ? 'Only Impact is active. Choose Waterfall to include Crest and Spray.'
            : 'Bass below 190 Hz · Midrange · Treble above 2.4 kHz. Input filters affect all bands.'}</small>`
        : nothing}
      ${
        falls
          ? html`${this.suggestions(splitFalls)}${this.suggestions(waterfallMotion)}${this.suggestions(waterfallSound)}`
          : html`<button class="suggestions" ?hidden=${music} aria-label="Animate the falls"
            aria-description="Apply the Voice preset and connect flow and spray to the input. Keep existing connections."
            @click=${() => this.routePreset(voicePreset)}>
            Animate the falls
            <small>Voice preset · ${labels.join(' · ') || 'Keep current routes'}</small>
          </button>`
      }
      ${music || c?.mode === 'Mic'
        ? html`<music-response .base=${this.base} .settings=${s} .pins=${this.pins}></music-response>`
        : nothing}
      <button
        class="suggestions"
        aria-label="Test quiet audio"
        aria-description="Apply high sensitivity and connect flow, spray, water color and bloom. Keep existing connections."
        aria-pressed=${testing && !this.routeLabels(signalCheck).length}
        @click=${() => this.routePreset(signalCheck)}
      >
        Test quiet audio
        <small>Signal check · ${testing ? 'Lower Input trim if the meter stays full.' : 'See even a faint sound.'}</small>
      </button>
      <route-list sidechain .live=${c?.mode || sceneMask(s) ? s : undefined} .routes=${this.base.routes} .macroMap=${this.base.macroMap}
        .amounts=${this.base.routeAmounts} .lanes=${this.base.chainLanes}></route-list>
      <small>
        ${falls ? 'Shape the pickup below.' : c?.mode === 'Water' ? 'Try Splash, Pour or Skip.' : c?.mode === 'Tab' ? 'Play the shared tab to move the water.' : c?.mode === 'Mic' ? 'Speak to move the water.' : 'Watch the Signal meter as sound plays.'}
        Open the wave button beside a slider. Tap the pink dot to connect or disconnect.
        Hold it or press ↓ on it to choose a source, amount and range.
      </small>
    </section>`
  }

  private routePreset(recipe: ChainPreset) {
    this.remember(recipe.patch)
    this.tune({ ...recipe.patch, ...addChainRoutes(this.base, recipe) })
  }

  async showOtherInputs() {
    await this.updateComplete
    const group = this.renderRoot.querySelector<SettingsDetails>('#other-inputs')
    if (!group) return
    group.open = true
    await group.updateComplete
    const summary = group.shadowRoot?.querySelector('summary')
    summary?.scrollIntoView({ block: 'start' })
    summary?.focus({ preventScroll: true })
  }
  private otherInputs() {
    const c = this.chain
    return html`<settings-details id="other-inputs" heading="Other inputs">
      <div class="row">
        <input
          type="file"
          accept="audio/*"
          hidden
          @change=${(event: Event) => {
            const el = event.target as HTMLInputElement
            const file = el.files?.[0]
            if (file) void c?.connect('File', file)
            el.value = ''
          }}
        />
        <button
          @click=${() => this.renderRoot.querySelector<HTMLInputElement>('input[type=file]')?.click()}
          aria-pressed=${c?.mode === 'File'}
          aria-description="Loop a local audio file to drive sliders. The file stays on this device and plays silently."
        >
          Audio file
        </button>
        <button @click=${() => c?.connect('Mix')} aria-pressed=${c?.mode === 'Mix'}
          aria-description="Follow Cascɐdè’s own sound. Enable audio in Mixer first.">Mix</button>
      </div>
      <small>Audio file runs silently. Mix follows Cascɐdè playback.</small>
      <small id="input-help">
        For desktop apps, choose a loopback device if your system provides one. Device names need microphone
        access. Choose Use input to mute playback and start listening.
      </small>
      ${
        c?.inputs.length
          ? html`<label class="device">
            Mic or loopback input
            <select id="device" aria-describedby="input-help"
              aria-description="Choose a microphone or loopback device, then press Use input to start listening.">
              ${c.inputs.map(
                ({ id, label }) => html`<option .value=${id} ?selected=${c.device === id}>${label}</option>`,
              )}
            </select>
          </label>`
          : nothing
      }
      <div class="row">
        <button
          aria-description="Show inputs already allowed by your browser. This does not start capture."
          @click=${() => c?.listInputs()}
        >
          List inputs
        </button>
        ${
          c?.inputs.length
            ? html`<button
              aria-description="Mute generated audio and request access to the selected input."
              @click=${() => {
                const id = this.renderRoot.querySelector<HTMLSelectElement>('#device')?.value
                if (id) void c.connect('Mic', undefined, id)
              }}
            >
              Use input
            </button>`
            : nothing
        }
      </div>
      ${c?.deviceMessage ? html`<output>${c.deviceMessage}</output>` : nothing}
    </settings-details>`
  }

  private toggleEnvelope() {
    const { chainAdsr } = this.base
    if (chainAdsr) this.previousMix = chainAdsr
    this.tune({ chainAdsr: chainAdsr ? 0 : this.previousMix })
  }

  private envelope() {
    const s = this.settings
    const sustain = 47 - (39 * s.chainSustain) / 100
    const scale = 103 / (s.chainAttack + s.chainDecay + s.chainRelease)
    const attack = 30 + s.chainAttack * scale
    const decay = attack + 22 + s.chainDecay * scale
    const release = decay + 55
    return html`<section data-panel="Threshold &amp; ADSR">
      <div class="row">
        <strong>Threshold &amp; ADSR</strong>
        <button
          aria-pressed=${this.base.chainAdsr > 0}
          aria-label="Threshold ADSR"
          aria-description="Turn on attack, decay, sustain and release when the input crosses the threshold. Turn off to follow loudness alone."
          @click=${this.toggleEnvelope}
        >
          ${this.base.chainAdsr ? 'On' : 'Off'}
        </button>
      </div>
      <small>
        A sound above the marker starts a rise (attack), a drop (decay), a steady level (sustain)
        and a fade (release). Set ADSR mix to zero to follow loudness alone.
      </small>
      ${this.sliders('chainThreshold', 'chainHysteresis', 'chainHold', 'chainAdsr')}
      <svg
        class="envelope"
        viewBox="0 0 240 65"
        role="img"
        aria-label=${`Attack ${s.chainAttack} ms, decay ${s.chainDecay} ms, sustain ${s.chainSustain}%, release ${s.chainRelease} ms`}
      >
        <path stroke="#ffffff30" d="M8 47H232" />
        <path
          d=${`M8 47 L${attack} 8 L${decay} ${sustain} H${release} L232 47`}
          stroke="#fa91bc"
          stroke-width="2"
          fill="#fa91bc20"
        />
        <text x=${(8 + attack) / 2} y="60">A</text>
        <text x=${(attack + decay) / 2} y="60">D</text>
        <text x=${(decay + release) / 2} y="60">S</text>
        <text x=${(release + 232) / 2} y="60">R</text>
      </svg>
      ${this.sliders('chainAttack', 'chainDecay', 'chainSustain', 'chainRelease')}
    </section>`
  }

  private routeLabels(preset: Suggestions) {
    return suggestedRoutes(this.base, preset).map(({ key, amount }) => {
      const lane = preset.lanes?.[key]
      const prefix = !lane ? '' : (lane >= firstSceneLane ? sensorLabel(lane) : ['Crest', 'Impact', 'Spray'][lane - 1]) + ' → '
      return `${prefix}${destination(key)} ${amount > 0 ? '+' : ''}${Math.round(amount * 100)}%`
    })
  }

  private suggestions(preset: Suggestions & { title?: string }) {
    const labels = this.routeLabels(preset)
    if (!labels.length) return nothing
    const audio = Object.keys(preset.suggestions).some((key) => key.startsWith('audio'))
    return html`<button
      class="suggestions"
      aria-description="Add the amounts shown. Existing sidechain and LFO connections stay in place."
      @click=${() => this.tune(addChainRoutes(this.base, preset))}
    >
      ${preset.title ?? (preset === splitFalls ? 'Split the falls' : audio ? 'Add audio routes' : 'Add visual routes')}
      <small>${labels.join(' · ')}</small>
    </button>`
  }

  private sceneSignals(mask: number) {
    const suggestions = sceneSuggestions.filter((preset) => suggestedRoutes(this.base, preset).length)
    return html`<settings-details heading="Scene followers &amp; triggers" .open=${!!mask}>
      <small>Scene sources work on any pink route, with or without an input.
        ${suggestions.length
          ? 'Add audio routes below, then start playback to hear them.'
          : 'Adjust the connected routes above. Start playback to hear them.'}</small>
      ${suggestions.map((preset) => this.suggestions(preset))}
      ${mask ? html`<scene-meters .mask=${mask} .chain=${this.chain}></scene-meters>` : nothing}
      <small>Levels follow strength. Triggers fire once at threshold and fade. A positive trigger on Synth level
        plays the next bass note. Try Water keys and Splash.</small>
      ${this.sliders('sceneDepth', 'sceneGain', 'sceneAttack', 'sceneRelease')}
      ${this.sliders('sceneThreshold', 'sceneCooldown', 'sceneDecay')}
      <small>Crest, Impact and Spray use the Water pickup trims and reflected energy below.
        Rain, wind, lightning and fire follow the scene itself.</small>
    </settings-details>`
  }

  protected override render() {
    const base = this.base
    const active = chainPresets.find(({ patch }) => matchesRecipe(base, patch))
    const original = matchesRecipe(base, detectorDefaults)
    const audio =
      Object.entries(base.routes).some(([key, mask]) => key.startsWith('audio') && mask & 16) ||
      hasMacroRoute(base, (key) => key.startsWith('audio'), 16)
    const falls = this.chain?.mode === 'Water' && base.senseFalls > 0
    const mask = sceneMask(this.settings)
    return html`${this.source()}
      ${this.sceneSignals(mask)}
      <settings-details heading="Water pickup" .open=${this.chain?.mode === 'Water'}>
        <settings-details heading="Waterfall" .open=${falls}>
          ${falls || (mask & 7) ? html`<environmental-meter></environmental-meter>` : nothing}
          <parameter-bank .bank=${waterBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>
          ${
            base.senseRiver && !base.riverEnabled
              ? html`<small>Upper river is silent. Enable the upstream river to move its meter.</small>`
              : nothing
          }
        </settings-details>
        <parameter-bank .bank=${contactBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>
      </settings-details>
      ${this.otherInputs()}
      <settings-details heading="External input compressor">
        ${this.control('chainCompress')}
        <div class="reading">
          <label for="reduction">Gain reduction</label
          ><span id="compression" .textContent=${this.compressionReading()}></span>
        </div>
        <meter id="reduction" min="0" max="30" value="0"></meter>
        <parameter-bank
          .bank=${compressionBank}
          .settings=${this.settings}
          .pins=${this.pins}
        ></parameter-bank>
      </settings-details>
      <section>
        <strong>Sidechain presets</strong>
        ${audio ? html`<small>Presets shape the selected input. Scene routes keep their own sensitivity and depth.</small>` : nothing}
        <recipe-buttons
          grid
          subject="Sidechain presets"
          .recipes=${chainPresets}
          .settings=${base}
          @tune=${(e: CustomEvent<ChainDesign>) => this.remember(e.detail)}
        ></recipe-buttons>
        <small role="status">
          ${
            active
              ? html`<b>${active.name}</b> · ${active.description}`
              : html`${original ? 'Default' : 'Custom'} response. Choose a preset to see suggested routes.`
          }
        </small>
        ${active ? this.suggestions(active) : nothing}
        <div class="row">
          <button ?disabled=${original} @click=${this.reset}
            aria-description="Restore sensitivity, filters, depth and envelope defaults. Keep the source, connections, EQ and compressor.">Reset detector</button>
          <button
            ?disabled=${!this.previous}
            @click=${this.restore}
            aria-description="Restore detector settings from before the last preset or reset. Keep all routes."
          >
            Restore previous
          </button>
        </div>
      </section>
      <section>
        <strong>Input &amp; depth</strong>
        <small>Input trim changes how strongly the meter reacts. Depth sets how far sliders move. Use Mixer for listening volume.</small>
        ${this.sliders('chainDepth', 'chainGain', 'chainGate')}
      </section>
      ${this.envelope()}
      <settings-details heading="Detector filters &amp; response">
        ${this.chain?.mode === 'Water' ? html`<small>Water bypasses audio frequency filters and input EQ.</small>` : this.sliders('chainLow', 'chainHigh')}
        ${this.sliders('chainAdapt', 'chainMemory', 'chainWindow', 'chainPeak', 'chainTransient', 'chainCurve')}
      </settings-details>
      <settings-details ?hidden=${this.chain?.mode === 'Water'} heading="Input EQ">
        <eq-studio bus="chain" .settings=${this.settings} .pins=${this.pins}></eq-studio>
      </settings-details>`
  }
}
customElements.define('side-chain', SideChain)
