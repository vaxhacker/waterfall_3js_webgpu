import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { resortKeys, resortLadders, resortPlan, type ResortKey, type ResortPlan } from '@waterfallsim/studio/scene/resort'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import '@waterfallsim/studio/ui/device-power'
import { floorProfile, poolBadge, resortMasthead } from '@waterfallsim/studio/ui/resort-art'
import postcard from './riviera.webp'
import styles from './styles/resort-studio.css'

// These are the host controls. They remain editable with the pool off and
// are deliberately absent from both pool recall and the power switch.
const water = ['depth', 'basin', 'clearWater', 'caustics', 'reflection', 'normal', 'swell', 'ripple'] as const
type Key = ResortKey | (typeof water)[number]
const main = ['resortWaterHue', 'resortWaterTint', 'resortLampHue', 'resortPower'] as const
const blocks = [
  ['Pool shell', ['resortReplace', 'resortWidth', 'resortLength', 'resortRise', 'resortEdge', 'resortDeck', 'resortWeir', 'resortRadius']],
  ['Deck & entry', ['resortSteps', 'resortLadders', 'resortShades', 'resortCoping', 'resortGrate', 'resortRail']],
  ['Tile & finish', ['resortPitch', 'resortGrout', 'resortHue', 'resortTint', 'resortGloss', 'resortConcrete',
    'resortRust', 'resortBand']],
  ['Fixtures & markings', ['resortAccent', 'resortLamps', 'resortMarks', 'resortLanes']],
  ['Shared water', water],
] as const satisfies readonly (readonly [string, readonly Key[]])[]

const liveKeys = [...resortKeys, ...water, 'hardFloor', 'hallCut', 'hallBays', 'hallBypass', 'hallWidth', 'hallLength',
  'hallDeck', 'hallRails', 'hallBeam', 'cityBasin', 'outfallCount', 'citySluice', 'cityChannel', 'stoneGateway', 'riverEnabled', 'region',
] as const

const presetTip = 'Turn on the pool and replace its design. Keep the gallery, camera, sound, shared water and mappings.'
const powerTip = 'Build or remove the pool, including its deck, lighting and tint. Keeps the design and all shared water settings.'
const metres = (distance: number) => `${Number(distance.toFixed(2))} m`

function constraint(key: Key, s: Settings, p: ResortPlan) {
  switch (key) {
    case 'resortReplace':
      return p.indoor ? s.resortReplace ? 'Outdoors · Replace' : 'Outdoors · Fit' : s.resortReplace ? 'Replace' : 'Fit to banks'
    case 'resortWidth':
      if (2 * p.half < s.resortWidth) return `Fits ${metres(p.half * 2)}`
      break
    case 'resortLength':
      if (p.length < s.resortLength) return `Fits ${metres(p.length)}`
      break
    case 'resortEdge':
      if (p.edge > s.resortEdge) return `Raised to ${metres(p.edge)}`
      break
    case 'resortDeck':
      if (p.deck < s.resortDeck) return `Fits ${metres(p.deck)}`
      break
    case 'resortCoping':
      if (p.coping < s.resortCoping) return `Fits ${metres(p.coping)}`
      break
    case 'resortGrate':
      if (p.grate < s.resortGrate) return `Fits ${metres(p.grate)}`
      break
    case 'resortRadius':
      if (p.radius < s.resortRadius) return `Fits ${metres(p.radius)}`
      break
    case 'resortWeir':
      if (p.indoor || p.channel || (!s.resortReplace && (s.riverEnabled || s.region === 'Power station'))) return 'Existing intake'
      if (s.resortWeir <= p.edge) return 'Flush rim'
      break
    case 'resortLadders': {
      const count = resortLadders(s, p, -1).count + resortLadders(s, p, 1).count
      if (count < s.resortLadders) return `Fits ${count}`
      break
    }
    case 'resortShades':
      if (p.indoor) return 'Outdoors only'
      if (s.resortRail) return 'Lower guard to 0'
      if (p.deck < 2.8) return 'Needs 2.8 m deck'
      if (p.seats < s.resortShades) return `Fits ${p.seats}`
      break
    case 'resortLampHue':
    case 'resortPower':
      if (!s.resortLamps) return 'Add lamp pairs'
      if (!s.resortPower && key === 'resortLampHue') return 'Raise output'
      break
    case 'resortWaterHue':
      if (!s.resortWaterTint) return 'Raise pool tint'
      break
    case 'resortHue':
      if (!s.resortTint) return 'Raise lining tint'
      if (s.resortConcrete === 100) return 'Reduce concrete'
      break
  }
  return ''
}

export class ResortStudio extends InstrumentPanel {
  static override properties = {
    live: { attribute: false },
    watchVideo: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: Settings
  declare watchVideo?: VideoFeed
  private release: (() => void) | undefined
  private feed: VideoFeed | undefined
  private visible = false
  private readonly observer = new IntersectionObserver((entries) => {
    this.visible = !!entries.at(-1)?.isIntersecting
    this.monitor()
  })

  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('visibilitychange', this.monitor)
    void this.updateComplete.then(() => {
      const canvas = this.renderRoot.querySelector('canvas')
      if (canvas && this.isConnected) this.observer.observe(canvas)
    })
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    document.removeEventListener('visibilitychange', this.monitor)
    this.visible = false
    this.monitor()
    super.disconnectedCallback()
  }
  // Camera frames arrive through the existing feed. A live change to
  // another instrument should not lay out the entire control rack again.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (changed.size === 1 && changed.has('live')) {
      const previous = changed.get('live')
      const current = this.live
      if (previous && current && liveKeys.every(key => previous[key] === current[key])) return false
    }
    return super.shouldUpdate(changed)
  }
  protected override updated() {
    this.monitor()
  }

  // Subscribe to the existing final frame only while the photograph is
  // visible. No additional scene, animation loop or CPU readback.
  private readonly monitor = () => {
    const source = this.visible && !document.hidden && (this.live ?? this.settings).resortEnabled
      ? this.watchVideo : undefined
    if (source === this.feed) return
    this.release?.()
    this.feed = source
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = source && canvas ? source(canvas) : undefined
  }

  private field(key: Key, s: Settings, p: ResortPlan, knob = false) {
    const [name, , , step] = controls[key]
    const routed = !!this.settings.routes[key] || s[key] !== this.settings[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    const reason = constraint(key, s, p)
    const reading = routed ? `Live ${displayValue(key, Number(s[key].toFixed(digits)))}` : ''
    const info = [reason, reading].filter(Boolean).join(' · ')
    return html`<div class=${knob ? 'knob' : 'fader'}>
      ${knob ? this.dial(key, name) : this.slider(key)}
      <output aria-live="off">${info}</output>
    </div>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    const p = resortPlan(s)
    const camera = s.resortEnabled && !!this.watchVideo
    const placement = p.indoor ? 'Gallery' : s.resortReplace ? 'Pool terrace' : p.channel ? 'Channel' : 'Fitted pool'
    const status = s.hardFloor ? 'Hard floor replaces standing water'
      : s.resortEnabled ? placement : `${placement} plan`
    const poolColor = `hsl(${s.resortWaterHue} 84% 64%)`
    const lamp = `hsl(${s.resortLampHue} 88% 72%)`
    return html`<div class="brochure" style=${`--water: ${poolColor}; --lamp: ${lamp};
        --stripe: hsl(${s.resortAccent} 91% 64%);
        --tint-strength: ${s.resortWaterTint / 175};
        --profile: color-mix(in srgb, ${poolColor} ${s.resortWaterTint}%, #b0e5dd);
        --lit: ${s.resortLamps ? Math.min(1, s.resortPower / 3) : 0}`}>
      ${resortMasthead}
      <header>
        <preset-picker instant compact subject="Pool" .settings=${this.settings}
          .bank=${appBanks.resort} .hint=${presetTip}></preset-picker>
        <small>${p.indoor ? 'Liminal Spaces sets the landscape.' : s.resortEnabled ? 'Presets keep the camera and water settings.' : 'Choosing a preset turns the pool on.'}</small>
        <div class="power">
          <device-power field="resortEnabled" label="Pool" accessible="Swimming pool"
            .enabled=${this.settings.resortEnabled} .hint=${powerTip}
            @power-change=${(e: CustomEvent<boolean>) => this.tune({ resortEnabled: e.detail })}></device-power>
          ${this.pin('resortEnabled', 'Swimming pool')}
        </div>
      </header>
      <div class="cover">
        <figure>
          <img src=${postcard} alt="Palm Springs ’86 pool design with striped parasols" ?hidden=${camera} />
          <canvas width="640" height="360" role="img" aria-label="Scene camera" ?hidden=${!camera}></canvas>
          <figcaption ?hidden=${camera}>Palm Springs ’86</figcaption>
        </figure>
        <div class="dimensions">
          <div class="summary">
            <strong>${metres(2 * p.half)} × ${metres(p.length)}</strong>
            <span>${status}</span>
          </div>
          <div class="depth" role="img" aria-label=${`Depth ${metres(s.depth)} to ${metres(s.depth - p.rise)}`} data-tip="Floor depth beneath the waterfall and at the shallow end. The drawing follows the floor rise.">
            ${floorProfile(s, p)}
            <span>${metres(s.depth)}</span><b>Depth</b><span>${metres(s.depth - p.rise)}</span>
          </div>
        </div>
        <section aria-label="Pool tint and underwater lighting" class="mix">
          ${repeat(main, key => key, key => this.field(key, s, p, true))}
        </section>
      </div>
      <div class="rack" role="region" aria-label="Pool controls" tabindex="0">
        ${repeat(blocks, ([name]) => name, ([name, keys], i) => html`
          <section aria-label=${name}>
            <h3>${poolBadge(i)}${name}</h3>
            ${keys === water ? html`<p>These controls also affect the scene when the pool is off.</p>` : nothing}
            <div class="controls">
              ${repeat(keys, key => key, key => this.field(key, s, p))}
            </div>
          </section>`)}
      </div>
    </div>`
  }
}
customElements.define('resort-studio', ResortStudio)
