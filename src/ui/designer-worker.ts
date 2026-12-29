import { paintDesigner, type DesignerJob } from '@waterfallsim/studio/ui/designer-paint'

let canvas: OffscreenCanvas
self.onmessage = ({ data }: MessageEvent<{ job: DesignerJob; width: number; height: number }>) => {
  const { job, width, height } = data
  if (!canvas || canvas.width !== width || canvas.height !== height)
    canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('Missing 2D context')
  ctx.setTransform(width / job.width, 0, 0, height / job.height, 0, 0)
  const probing = paintDesigner(ctx, job)
  const image = canvas.transferToImageBitmap()
  self.postMessage({ image, probing }, { transfer: [image] })
}
