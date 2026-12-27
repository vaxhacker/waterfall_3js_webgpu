import { InstrumentDisplay } from './instrument-display'

export type GlassFeed = (monitor: GlassMonitor) => () => void

// Stratify the radius by the inverse CDF of a 2D Gaussian. Opposing
// pairs keep the centre of the kernel fixed even on a high contrast edge.
// The output pitch is close to half a standard deviation in CSS pixels.
// Sample in display space, just like the CSS blur this replaces.
function frost() {
  const ring = Array.from({ length: 32 }, (_, i) => {
    // For a circular Gaussian with σ=2, the mass inside r is 1−exp(−r²/8).
    // Inverting at the midpoints of 32 equal shares gives radii from .355 to 5.768
    // output pixels. The golden angle spreads the pairs around the circle.
    const radius = 2 * Math.sqrt(-2 * Math.log(1 - (i + .5) / 32))
    const angle = Math.PI * (3 - Math.sqrt(5)) * i
    const x = (radius * Math.cos(angle)).toFixed(6)
    const y = (radius * Math.sin(angle)).toFixed(6)
    return `vec2f(${x}, ${y})`
  })
  return `
const offsets = array<vec2f, 32>(${ring.join(',')});
@fragment fn fragment(p:Point)->@location(0) vec4f {
  let pitch = vec2f(dpdx(p.uv.x), dpdy(p.uv.y));
  var sum = vec3f(0.);
  for(var i = 0u; i < 32u; i++) {
    let d = pitch * offsets[i];
    sum += textureSampleLevel(picture,linear,p.uv + d,0.).rgb;
    sum += textureSampleLevel(picture,linear,p.uv - d,0.).rgb;
  }
  let color = sum * (1./64.);
  let luma = dot(vec3f(.213,.715,.072),color);
  return vec4f(mix(vec3f(luma),color,1.25),1.);
}`
}

export class GlassMonitor {
  private readonly display: InstrumentDisplay
  private last = -Infinity
  deferred = false
  private state: 'new' | 'pending' | 'active' | 'closed' = 'new'
  private width = 0
  private height = 0

  constructor(canvas: HTMLCanvasElement, private readonly reveal: (ok: boolean) => void) {
    this.display = new InstrumentDisplay(canvas, 'Studio frost', frost())
  }

  // The sample always covers the whole stage. A window that jumps still
  // has glass beneath it, so it never falls back to the CSS filter, which
  // would restyle every window twice for each jump.
  resize(width: number, height: number) {
    if (this.width === width && this.height === height) return false
    this.width = width
    this.height = height
    this.last = -Infinity
    return true
  }

  paint(device: GPUDevice, output: GPUTexture, now: number, force: boolean) {
    if (this.state === 'closed') return
    this.deferred = !force && this.last !== -Infinity && (this.state === 'pending' || now - this.last < 1000 / 24)
    if (this.deferred) return
    try {
      this.display.draw(device, output, this.width, this.height, false)
      this.last = now
      if (this.state === 'new') {
        this.state = 'pending'
        // Keep the native filter until the first sample is actually ready.
        // Closing or switching themes can retire this surface in the meantime.
        void device.queue.onSubmittedWorkDone().then(() => {
          if (this.state !== 'pending') return
          this.state = 'active'
          this.reveal(true)
        }, () => this.close())
      }
    } catch {
      // A separate presentation surface is optional. Leave the scene usable
      // on platforms with no remaining GPU canvas contexts.
      this.close()
    }
  }

  close() {
    if (this.state === 'closed') return
    this.state = 'closed'
    this.deferred = false
    this.display.close()
    this.reveal(false)
  }
}
