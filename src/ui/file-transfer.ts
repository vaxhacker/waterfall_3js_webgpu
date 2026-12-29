import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { Picture } from '@waterfallsim/studio/scene/photo-proof'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { MediaFile } from '@waterfallsim/studio/ui/media-export'
import actions from './styles/file-transfer.css'

const mime = (media: MediaFile) => media.file.type.split(';')[0]!

/** PNG clipboard sanitisation can silently turn an APNG into one still.
 * Never advertise plain PNG or a custom web type as animated file copy. */
function accepts(type: string) {
  try {
    return (
      !!navigator.clipboard?.write &&
      typeof ClipboardItem !== 'undefined' &&
      (ClipboardItem.supports?.(type) ?? type === 'image/png')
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
    downloadOnly: { type: Boolean },
    separatePreview: { type: Boolean },
    compact: { attribute: false },
    notice: { state: true },
  }
  declare media: MediaFile
  declare label: string
  declare downloadOnly?: boolean
  declare separatePreview?: boolean
  declare compact?: Picture
  declare private notice?: string
  private attachment: File | undefined

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('media')) {
      this.notice = ''
      this.attachment = shareable(this.media)
    }
  }

  private async copy(compact?: Picture) {
    const { media, label } = this
    const type = mime(media)
    const fallback = `Choose Save ${label} and attach that file.`
    if (!accepts(type)) {
      this.notice = `Clipboard format unavailable. ${fallback}`
      return
    }
    const latest = beginCopy()
    try {
      this.notice = 'Copying…'
      const data = compact
        ? this.compactPNG(compact)
        : media.file.type === type
          ? media.file
          : media.file.slice(0, media.file.size, type)
      // Supply the promise immediately. Safari checks user activation here.
      if (data instanceof Promise) void data.catch(() => {})
      await navigator.clipboard.write([new ClipboardItem({ [type]: data })])
      if (latest() && this.media === media)
        this.notice = compact
          ? `Copied ${compact.width} × ${compact.height} PNG for chat.`
          : `Copied ${label} to the clipboard.`
    } catch {
      if (latest() && this.media === media)
        this.notice =
          this.compact && !compact
            ? 'Could not copy the full image. Try Copy for chat or save the PNG.'
            : `Clipboard access failed. ${fallback}`
    }
  }
  private compactPNG({ width, height, pixels }: Picture) {
    return new Promise<Blob>((resolve, reject) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) throw Error('Preview unavailable')
      ctx.putImageData(new ImageData(pixels, width, height), 0, 0)
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error('PNG unavailable'))), 'image/png')
    })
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
    const still = !this.downloadOnly && type.startsWith('image/')
    const canCopy = !this.downloadOnly && accepts(type)
    return html`<div class="actions">
      ${still && !this.separatePreview ? html`<img alt=${label + ' preview'} src=${media.url} draggable="false" />` : nothing}
      <a href=${media.url} download=${media.name}>Save ${label}</a>
      ${canCopy ? html`<button type="button" @click=${() => this.copy()} data-tip=${'Copy the full ' + label + ' at its original size.'}>Copy ${label}</button>` : nothing}
      ${
        canCopy && this.compact && type === 'image/png'
          ? html`<button type="button" @click=${() => this.copy(this.compact)}
        data-tip=${`Copy a ${this.compact.width} × ${this.compact.height} PNG. The saved print keeps every pixel.`}>
        Copy for chat</button>`
          : nothing
      }
      ${this.attachment ? html`<button type="button" @click=${this.share}>Share ${label}</button>` : nothing}
    </div>
    ${still && !canCopy && type !== 'image/png' ? html`<small>This browser can’t copy the animation. For Discord, save ${type === 'image/gif' ? 'the GIF' : 'the PNG'} and drag the file from Downloads into chat.</small>` : nothing}
    ${this.separatePreview && !canCopy ? html`<small>Clipboard access is unavailable here. Save the PNG and attach the file instead.</small>` : nothing}
    <output role="status">${this.notice}</output>`
  }
}
customElements.define('file-transfer', FileTransfer)
