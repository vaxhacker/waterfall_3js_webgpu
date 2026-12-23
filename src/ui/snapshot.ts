import { brand, exportName } from '../brand'
import { beginCopy } from './clipboard'
import { tagPNG } from '../sim/png'

import { pasteSize } from '../sim/image-size'
export { pasteSize } from '../sim/image-size'

function pasteSurface(source: HTMLCanvasElement) {
  const { width, height } = pasteSize(source.width, source.height)
  if (source.width === width && source.height === height) return source
  // Copy in the presentation task, before the WebGPU surface is recycled.
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw Error('Could not prepare this image.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

export async function copyImage(image: Blob | Promise<Blob>) {
  try {
    const current = beginCopy()
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
    return current() ? 'copied' : 'superseded'
  } catch {
    return 'blocked'
  }
}

/** What the renderer needs from whoever asked for the next frame. */
export interface FrameRequest {
  /** Take the frame at the size on screen, without the scene file inside. */
  readonly clipboard: boolean
  cancel(message?: string): void
  encode(canvas: HTMLCanvasElement, scene: () => string): void
}

/** The next frame as a small JPEG, for a program rather than a file. */
export class FrameStill implements FrameRequest {
  readonly clipboard = true
  private resolve!: (image: string) => void
  private reject!: (reason: Error) => void
  /** Base64, without the data URL in front. */
  readonly image = new Promise<string>((resolve, reject) => {
    this.resolve = resolve
    this.reject = reject
  })
  constructor(private readonly size: number) {}
  cancel(message = 'The frame could not be captured.') {
    this.reject(Error(message))
  }
  encode(source: HTMLCanvasElement) {
    const scale = Math.min(1, this.size / Math.max(source.width, source.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(source.width * scale)
    canvas.height = Math.round(source.height * scale)
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return this.cancel()
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    this.resolve(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]!)
  }
}

/** The next presented frame is requested in SDR even when the display is HDR.
 * Register the clipboard write synchronously to preserve the user activation. */
export class FrameCapture implements FrameRequest {
  private resolveFrame!: (image: Blob) => void
  private rejectFrame!: (reason: Error) => void
  private fileName = `${brand.name}.png`
  private readonly data = new Promise<Blob>((resolve, reject) => {
    this.resolveFrame = resolve
    this.rejectFrame = reject
  })
  private readonly copy?: ReturnType<typeof copyImage>
  /** Whether the picture reached a file or the clipboard. */
  delivered = false
  constructor(readonly clipboard = false) {
    if (clipboard) this.copy = copyImage(this.data)
  }
  cancel(message = 'The frame could not be captured.') {
    this.rejectFrame(new Error(message))
  }
  encode(canvas: HTMLCanvasElement, scene: () => string) {
    try {
      const surface = this.clipboard ? pasteSurface(canvas) : canvas
      const json = this.clipboard ? undefined : scene()
      this.fileName = exportName('png', `${surface.width}x${surface.height}`)
      surface.toBlob((blob) => {
        if (!blob) return this.cancel('The browser could not encode this resolution.')
        if (json === undefined) this.resolveFrame(blob)
        else void tagPNG(blob, json).then(this.resolveFrame, this.rejectFrame)
      }, 'image/png')
    } catch {
      this.cancel()
    }
  }
  async finish(blocked: (file: File) => void) {
    try {
      const blob = await this.data
      if (this.copy) {
        const status = await this.copy
        if (status === 'superseded') return 'Newer copy selected'
        if (status === 'copied') {
          this.delivered = true
          return 'PNG copied · Paste in chat'
        }
        blocked(new File([blob], this.fileName, { type: 'image/png' }))
        return 'Clipboard unavailable · Use the image preview'
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = this.fileName
      link.click()
      this.delivered = true
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      return 'PNG saved · Shift+C to copy'
    } catch (error) {
      return error instanceof Error ? error.message : 'Could not save this frame.'
    }
  }
}
