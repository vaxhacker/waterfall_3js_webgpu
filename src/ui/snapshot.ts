import { brand, exportName } from '@waterfallsim/studio/app/brand'
import { beginCopy } from '@waterfallsim/studio/ui/clipboard'
import { tagPNG } from '@waterfallsim/studio/scene/png'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ControlFrame } from '@waterfallsim/studio/controls/control-frame'

import { pasteSize } from '@waterfallsim/studio/scene/image-size'
export { pasteSize } from '@waterfallsim/studio/scene/image-size'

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

/** The picture that Photo held, with the scene file that goes with it. */
export interface FrozenFrame {
  settings: Settings
  shown: readonly [width: number, height: number]
  json: string
  /** Whether the same camera and water are still on stage. */
  current: () => boolean
}

/** The next presented frame is requested in SDR even when the display is HDR.
 * Register the clipboard write synchronously to preserve the user activation. */
export class FrameCapture {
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
  /** Why there is no picture. */
  problem: unknown
  readonly frozen: FrozenFrame | undefined
  readonly controls: ControlFrame | undefined
  /** Take a picture that is held already, or the next one with these controls. */
  constructor(readonly clipboard = false, source?: FrozenFrame | ControlFrame) {
    if (source && 'settings' in source) this.frozen = source
    else this.controls = source
    if (clipboard) this.copy = copyImage(this.data)
  }
  cancel(message = 'The frame could not be captured.', cause?: unknown) {
    this.rejectFrame(new Error(message, { cause }))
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
    } catch (error) {
      this.cancel(undefined, error)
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
      this.problem = error
      return error instanceof Error ? error.message : 'Could not save this frame.'
    }
  }
}
