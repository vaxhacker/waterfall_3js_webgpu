import { css, html, LitElement, type PropertyValues } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { SampleLibrary } from '@waterfallmusic/sdk/library'

/** Drop a verified sample picker into any Lit host. The host owns the
 * destination and undo history. Linking never plays audio or edits pads. */
export class SampleShelf extends LitElement {
  static override properties = {
    library: { attribute: false },
    pad: { type: Number },
    onBank: { attribute: false },
    onSound: { attribute: false },
  }
  declare library: SampleLibrary
  declare pad: number
  declare onBank: (bank: string) => void
  declare onSound: (pad: number, bank: string, slot: number) => void
  private bankIndex = 0
  private soundIndex = 0
  private linking?: AbortController
  private message = ''
  private refresh = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.library?.addEventListener('change', this.refresh)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('library')) {
      changed.get('library')?.removeEventListener('change', this.refresh)
      this.linking?.abort()
      this.message = ''
      this.bankIndex = this.soundIndex = 0
      this.library?.addEventListener('change', this.refresh)
    }
  }
  override disconnectedCallback() {
    this.linking?.abort()
    this.library?.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }

  private choose(i: number) {
    const bank = this.library.describe()[i]
    if (!bank) return
    this.bankIndex = i
    this.soundIndex = Math.max(
      0,
      this.library.sounds(bank.id).findIndex(s => s.linked),
    )
    this.requestUpdate()
  }
  private linkFiles = async (event: Event) => {
    const picker = event.currentTarget as HTMLInputElement
    const files = Array.from(picker.files ?? []).filter(f => /\.wav$/i.test(f.name))
    picker.value = ''
    if (!files.length) {
      this.message = 'Choose a folder containing unpacked WAV files.'
      this.requestUpdate()
      return
    }
    this.linking?.abort()
    const controller = new AbortController()
    this.linking = controller
    this.message = 'Verifying local sounds…'
    this.requestUpdate()
    try {
      const { library } = this
      const { added, linked } = await library.link(files, controller.signal)
      if (controller.signal.aborted) return
      this.message = added
        ? `Linked ${added} new sounds · ${linked} ready for this session`
        : 'No new matches. Choose the original, unpacked WAVs.'
      const banks = library.describe()
      const current = banks[this.bankIndex]
      const complete = banks.findIndex(b => b.total === b.linked)
      const partial = banks.findIndex(b => b.linked)
      this.choose(current?.linked ? this.bankIndex : Math.max(0, complete < 0 ? partial : complete))
    } catch {
      if (!controller.signal.aborted)
        this.message = 'Could not verify these samples. Use a local file or HTTPS and original WAVs.'
    } finally {
      if (this.linking === controller) {
        delete this.linking
        this.requestUpdate()
      }
    }
  }

  protected override render() {
    const { library, pad } = this
    if (!library) return null
    const banks = library.describe()
    const bank = banks[this.bankIndex]
    if (!bank) return null
    const sounds = library.sounds(bank.id)
    const sound = sounds[this.soundIndex]
    if (!sound) return null
    const ready = bank.linked === bank.total
    return html`<section class="library" aria-label="Sample library">
      <div class="shelf">
        <strong><svg viewBox="0 0 26 18" width="26" height="18" aria-hidden="true"><path d="M1 5h24v12H1zM3 2h20M5 9v4m4-4v4m4-4v4m4-4v4m4-4v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          ${sound.credit.split(' and ')[0]}</strong>
        <input type="file" multiple webkitdirectory hidden @change=${this.linkFiles}>
        <button ?disabled=${!!this.linking} @click=${() => this.renderRoot.querySelector<HTMLInputElement>('.library input')?.click()}>Link folder</button>
        ${indexedSelect(
          { label: 'Sample bank' },
          banks.map(b => `${b.name} · ${b.linked}/${b.total}`),
          this.bankIndex,
          i => {
            this.message = ''
            this.choose(i)
          },
        )}
        <button class="apply" ?disabled=${!ready || !this.onBank} title="Replace all pads, starting on note 36. Undo restores the previous bank."
          @click=${() => {
            this.message = ''
            this.onBank(bank.id)
            this.requestUpdate()
          }}>Load bank</button>
      </div>
      ${
        bank.linked
          ? html`<div class="shelf">
        ${indexedSelect(
          { label: 'Bank sound' },
          sounds.map(s => `${s.linked ? '●' : '○'} ${String(s.slot).padStart(2, '0')} · ${s.role}`),
          this.soundIndex,
          i => {
            this.soundIndex = i
            this.requestUpdate()
          },
        )}
        <button ?disabled=${!sound.linked || !this.onSound} @click=${() => this.onSound(pad, bank.id, sound.slot)}>To pad ${String(pad).padStart(2, '0')}</button>
        <span>${sound.pack} · ${sound.credit}</span>
      </div>`
          : html`<p>Link unpacked WAVs for this session. Files stay on this device.</p>`
      }
      <div role="status">${this.message}</div>
    </section>`
  }

  static override styles = css`
    :host{display:block;--mono:monospace;font:12px Arial,sans-serif;color-scheme:light}
    button,select{font:bold 12px Arial,sans-serif; cursor:pointer; padding:5px 8px; color:#20202a; border:1px solid #64616c; border-radius:4px; min-height:40px; min-width:0; background:linear-gradient(#fffff9,#cccad0); box-shadow:inset 0 1px white,0 2px 1px #221f2a}
    button:disabled{cursor:default;background:#cccbd0;color:#605c69;box-shadow:none}
    button:enabled:hover,select:hover{filter:brightness(1.08)}
    :focus-visible{outline:2px solid #ffbc8c;outline-offset:1px}
    [role=status]:not(:empty){margin-top:6px;color:#b0f1da}
      .library { background:#403d48; border-radius:5px; color:#f4f0e9; box-shadow:inset 0 2px 4px #16151d; padding:8px; margin-bottom:9px }
      .shelf,.shelf strong { display:flex; flex-wrap:wrap; align-items:center; gap:6px }
      .shelf+.shelf,.library p {margin:6px 0 0}
      .shelf strong {font:bold 13px var(--mono); letter-spacing:.04em; text-transform:uppercase; color:#ffbc8c; margin-right:auto}
      .shelf select {max-width:100%;flex:1 1 150px}
      .shelf .apply:enabled {color:#062521; background:linear-gradient(#b0f1da,#79baa5)}
      .shelf span,.library p {font:11px/1.4 var(--mono)}

    @media (pointer:coarse) {button,select{min-height:44px}}
  `
}

if (!customElements.get('sample-shelf')) customElements.define('sample-shelf', SampleShelf)
