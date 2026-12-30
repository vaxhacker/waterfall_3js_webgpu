import type { Design } from '@calastudio/sdk/document'
import { filename, fromCanvas } from '@calastudio/sdk/files'
import { drawCourtyard } from '@calastudio/sdk/room'

export async function postcard(design: Design, portrait = false) {
  // Let the host show progress before painting a high-resolution frame.
  await new Promise<void>(resolve => setTimeout(resolve, 0))
  const canvas = document.createElement('canvas')
  canvas.width = portrait ? 1200 : 1920
  canvas.height = portrait ? 1920 : 1200
  drawCourtyard(canvas, design)
  return new File([await fromCanvas(canvas)], `${filename(design)}-courtyard.png`, { type: 'image/png' })
}
