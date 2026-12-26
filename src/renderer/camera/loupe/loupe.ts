import { InstrumentDisplay } from '../../windows/instrument-display'

export type LoupeMode = 'Live' | 'Freeze' | 'Split'
export interface LoupeView {
  x: number
  y: number
  width: number
  height: number
  resolution: number
  pixels: boolean
  mode: LoupeMode
}
export interface LoupeFeed {
  view(): LoupeView
  frame(width: number, height: number): void
  failed(): void
  refresh?: () => void
}

// Sample the final presentation texture inside the current aperture. For
// pixel inspection the crosshair sits over the centre of an actual texel.
// Keep a visible boundary at the edges rather than stretching the last row.
const shader = `
struct Crop { region:vec4f, options:vec4f }
@group(0) @binding(2) var<uniform> lens:Crop;
@group(0) @binding(3) var still:texture_2d<f32>;

fn inspect(source:texture_2d<f32>,p:Point)->vec3f {
  let size=vec2f(textureDimensions(source));
  let raw=lens.region.xy*size;
  let center=clamp(select(raw,floor(raw)+.5,lens.options.x>0.),vec2f(.5),size-.5)/size;
  let uv=center+(p.uv-.5)*lens.region.zw;
  if(any(uv<vec2f(0.)) || any(uv>=vec2f(1.))){
    let band=fract((p.position.x+p.position.y)/16.);
    return mix(vec3f(.024,.037,.044),vec3f(.10,.12,.13),step(.82,band));
  }
  if(lens.options.x>0.){
    return textureLoad(source,vec2i(uv*size),0).rgb;
  }
  return textureSampleLevel(source,linear,uv,0.).rgb;
}

@fragment fn fragment(p:Point)->@location(0) vec4f {
  if(lens.options.y>0. && p.uv.x<.5){
    return vec4f(inspect(still,p),1.);
  }
  return vec4f(inspect(picture,p),1.);
}
`

/** Live viewing samples the swapchain directly. Only a paused scene or an
 * explicit comparison needs a retained frame. Movement over either image
 * redraws the small display without ticking or rendering the world again. */
export class LoupeMonitor {
  private readonly display: InstrumentDisplay
  private readonly params = new Float32Array(8)
  private device?: GPUDevice
  private reference?: GPUTexture
  private paused?: GPUTexture
  private failed = false

  constructor(canvas: HTMLCanvasElement, private readonly feed: LoupeFeed) {
    this.display = new InstrumentDisplay(canvas, 'Magnifying glass', shader)
  }

  private save(device: GPUDevice, frame: GPUTexture, target?: GPUTexture) {
    if (!target || target.width !== frame.width || target.height !== frame.height || target.format !== frame.format) {
      target?.destroy()
      target = device.createTexture({
        label: 'Loupe reference',
        size: [frame.width, frame.height],
        format: frame.format,
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING,
      })
    }
    const cmd = device.createCommandEncoder()
    cmd.copyTextureToTexture({ texture: frame }, { texture: target }, [frame.width, frame.height])
    device.queue.submit([cmd.finish()])
    return target
  }

  private show(view: LoupeView, live?: GPUTexture) {
    if (!this.device || this.failed) return
    if (view.mode === 'Live') {
      this.reference?.destroy()
      delete this.reference
    } else if (!this.reference && live) {
      this.reference = this.save(this.device, live)
    }
    const frame = view.mode === 'Freeze' ? this.reference : live
    if (!frame) return
    this.feed.frame(frame.width, frame.height)
    this.params.set([view.x, view.y, view.width, view.height, +view.pixels, +(view.mode === 'Split')])
    // Prefer the very same HDR format when the live display is extended.
    this.display.draw(this.device, frame, view.resolution, view.resolution, false, {
      reference: this.reference ?? frame,
      params: this.params,
    })
  }

  private readonly refresh = () => {
    try {
      this.show(this.feed.view(), this.paused)
    } catch { this.error() }
  }

  paint(device: GPUDevice, texture: GPUTexture, _force: boolean, paused: boolean) {
    if (this.failed) return
    try {
      if (this.device !== device) {
        this.close()
        this.device = device
      }
      const view = this.feed.view()
      const resumed = !this.feed.refresh
      this.feed.refresh = this.refresh
      if (paused) this.paused = this.save(device, texture, this.paused)
      else if (this.paused) {
        this.paused.destroy()
        delete this.paused
      }
      // A held picture needs no per-frame submission while the world runs.
      if (!resumed && view.mode === 'Freeze' && this.reference) return
      this.show(view, texture)
    } catch { this.error() }
  }

  private error() {
    this.failed = true
    this.close()
    this.feed.failed()
  }

  suspend() {
    if (this.feed.refresh === this.refresh) delete this.feed.refresh
    this.display.close()
    this.paused?.destroy()
    delete this.paused
  }

  close() {
    this.suspend()
    this.reference?.destroy()
    delete this.reference
    delete this.device
  }
}
