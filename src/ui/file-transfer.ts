import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { beginCopy } from './clipboard'
import { foundation } from './foundation'
import type { MediaFile } from './media-export'
import actions from './styles/file-transfer.css'

const mime = (media: MediaFile) => media.file.type.split(';')[0]!

/** PNG clipboard sanitisation can silently turn an APNG into one still.
 * Never advertise plain PNG or a custom web type as animated file copy. */
function accepts(type: string) {
  try {
    return (
      !!navigator.clipboard?.write &&
      typeof ClipboardItem !== 'undefined' &&
      ClipboardItem.supports?.(type) === true
    )
  } catch {
    return false
  }
}

function shareable(media: MediaFile) {
  try {
    if (!navigator.share || !navigator.canShare) return
    const type = mime(media)
    // A native share passes a File, so its original data and animation
    // chunks stay intact even on platforms that register only .png.
    for (const kind of type === 'image/apng' ? [type, 'image/png'] : [type]) {
      const file = new File([media.file], media.name, { type: kind })
      if (navigator.canShare({ files: [file] })) return file
    }
  } catch {
    /* Sandboxed embeds can refuse capability checks. */
  }
  return
}

export class FileTransfer extends LitElement {
  static override styles = [...foundation, actions]
  static override properties = {
    media: { attribute: false },
    label: {},
    notice: { state: true },
  }
  declare media: MediaFile
  declare label: string
  declare private notice?: string
  private attachment: File | undefined

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('media')) {
      this.notice = ''
      this.attachment = shareable(this.media)
    }
  }

  private async copy() {
    const { media, label } = this
    const type = mime(media)
    const fallback = `Choose Save ${label} and attach that file.`
    if (!accepts(type)) {
      this.notice = `Clipboard format unavailable. ${fallback}`
      return
    }
    const latest = beginCopy()
    try {
      const data = media.file.type === type ? media.file : media.file.slice(0, media.file.size, type)
      await navigator.clipboard.write([new ClipboardItem({ [type]: data })])
      if (latest() && this.media === media) this.notice = `Copied ${label} to the clipboard.`
    } catch {
      if (latest() && this.media === media) this.notice = `Clipboard access failed. ${fallback}`
    }
  }
  private async share() {
    const file = this.attachment
    if (!file) return
    this.notice = ''
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      if (file === this.attachment && !(error instanceof DOMException && error.name === 'AbortError'))
        this.notice = `Could not share this file. Choose Save ${this.label} and attach it.`
    }
  }
  protected override render() {
    const { media, label } = this
    const type = mime(media)
    const still = type.startsWith('image/')
    const canCopy = accepts(type)
    return html`<div class="actions">
      ${still ? html`<img alt=${label + ' preview'} src=${media.url} draggable="false" />` : nothing}
      <a href=${media.url} download=${media.name}>Save ${label}</a>
      ${canCopy ? html`<button type="button" @click=${this.copy}>Copy ${label}</button>` : nothing}
      ${this.attachment ? html`<button type="button" @click=${this.share}>Share ${label}</button>` : nothing}
    </div>
    ${still && !canCopy ? html`<small>This browser can’t copy the animation. For Discord, save ${type === 'image/gif' ? 'the GIF' : 'the PNG'} and drag the file from Downloads into chat.</small>` : nothing}
    <output role="status">${this.notice}</output>`
  }
}
customElements.define('file-transfer', FileTransfer)
