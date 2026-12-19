import { html, css, nothing } from 'lit'
import { SettingsPanel, emit } from './fields'
import { destination } from '../sim/modulation'
import type { Parameter } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'

class SideChain extends SettingsPanel {
  private chain?: Sidechain
  private timer = 0
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 14px;
      }
      .sources {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      button {
        flex: 1;
        border: 1px solid #ffffff32;
        padding: 7px 9px;
        font-size: 12px;
      }
      button[aria-pressed='true'] {
        color: var(--aqua);
        border-color: currentColor;
      }
      output {
        overflow-wrap: anywhere;
        font-size: 12px;
      }
      meter {
        width: 100%;
        height: 16px;
        accent-color: #f29cbe;
      }
    `,
  ]
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
    this.chain?.addEventListener('status', this.refresh)
    this.timer = window.setInterval(() => {
      const meter = this.renderRoot?.querySelector('meter')
      if (meter && this.chain) meter.value = this.chain.level
    }, 65)
  }
  private refresh = () => this.requestUpdate()
  override disconnectedCallback() {
    super.disconnectedCallback()
    clearInterval(this.timer)
    this.chain?.removeEventListener('status', this.refresh)
  }
  protected override render() {
    const c = this.chain
    const routes = (Object.keys(this.settings.routes) as Parameter[]).filter(
      (key) => this.settings.routes[key]! & 16,
    )
    return html`<div class="sources">
        <button @click=${() => c?.connect('Mic')} aria-pressed=${c?.mode === 'Mic'}>Connect mic</button>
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
          @click=${() => this.renderRoot.querySelector('input')?.click()}
          aria-pressed=${c?.mode === 'File'}
        >
          Audio file
        </button>
        <button @click=${() => c?.connect('Mix')} aria-pressed=${c?.mode === 'Mix'}>Mix</button>
      </div>
      <small
        >Mic and file are silent, local inputs. Choose the pink dot on any slider to follow the beat. Hold
        the dot to set its amount.</small
      >
      <output>${c?.message}</output>
      <meter aria-label="Sidechain level" min="0" max="1" value="0"></meter>
      ${c?.mode ? html`<button @click=${() => c.disconnect()}>Disconnect input</button>` : nothing}
      <div class="sources">
        ${routes.map((key) => html`<button aria-label=${'Remove sidechain from ' + destination(key)} @click=${() => emit(this, 'map-lfo', { key, bit: 16 })}>${destination(key)} ×</button>`)}
      </div>
      <div class="sources">
        <button
          @click=${() => this.tune({ chainLow: 23, chainHigh: 162, chainAttack: 14, chainRelease: 271, chainGain: 9 })}
        >
          Kick
        </button>
        <button
          @click=${() => this.tune({ chainLow: 220, chainHigh: 3400, chainAttack: 45, chainRelease: 290, chainGain: 14 })}
        >
          Voice
        </button>
        <button
          @click=${() => this.tune({ chainLow: 4300, chainHigh: 18000, chainAttack: 6, chainRelease: 113, chainGain: 20 })}
        >
          Hi-hats
        </button>
      </div>
      ${this.sliders('chainDepth', 'chainGain', 'chainGate', 'chainAttack', 'chainRelease', 'chainLow', 'chainHigh', 'chainCurve')}`
  }
}
customElements.define('side-chain', SideChain)
