import { orbitFrame } from '@phosphor/sdk/fractal'
import type { Motion } from '@phosphor/sdk/music'
import type { Scene } from '@phosphor/sdk/model'
import type { Orbit } from '@phosphor/sdk/programs'

// One fragment per stage pixel. Sample the original image directly, including
// live video. All coordinates below are top-down like the Canvas reader.
const vertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`
const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D picture, palette, history;
uniform vec4 flow;
uniform vec3 drive;
uniform vec2 size;
uniform float holdLevel;
uniform vec4 plane, julia, folds, law, trap, grade, time;
uniform int steps, shape;
out vec4 color;

vec2 product(vec2 a, vec2 b) {
  return vec2(a.x*b.x-a.y*b.y, a.x*b.y+a.y*b.x);
}
vec2 inverseOf(vec2 a) { return vec2(a.x,-a.y) / max(1e-22,dot(a,a)); }
float distanceToTrap(vec2 z, float r) {
  vec2 a = abs(z);
  if (shape == 1) return length(z - trap.xy);
  if (shape == 2) return min(a.x,a.y);
  if (shape == 3) return abs(sqrt(r)-trap.x);
  if (shape == 4) return abs(a.x+a.y-trap.x);
  if (shape == 5) return abs(a.x-a.y);
  if (shape == 6) {
    vec2 d = abs(a-trap.x*round(a/trap.x));
    return min(d.x,d.y);
  }
  return trap.z > 0. ? abs(sqrt(r)-trap.z) : a.y;
}
void main() {
  vec2 pixel = vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 loc = plane.xy + mat2(plane.zw, -plane.w, plane.z) * (pixel-.5*size);
  vec2 c = mix(loc,julia.xy,julia.z);
  vec2 z = loc*julia.z, last = vec2(0.), hit = loc;
  float nearest = 3., energy = 0., n = float(steps);
  for (int i=0; i<steps; ++i) {
    vec2 f = max(z,vec2(0.)) + min(z,vec2(0.))*folds.xy;
    f.y *= folds.z;
    vec2 square = product(f,f);
    if (law.x > 0.) {
      vec2 d = law.x == 3. ? square : product(square,f);
      z = ((law.x-1.)*f + inverseOf(d)) / law.x;
      float delta = dot(z-f,z-f);
      if (delta < 1e-8) {
        n = float(i+1) + 2.54647909*atan(z.y,z.x) + min(1.,delta*1e8);
        break;
      }
    } else if (law.y > 0.) {
      vec2 a = product(square+c-vec2(1.,0.),inverseOf(2.*f+c-vec2(2.,0.)));
      z = product(a,a);
      vec2 diff = z-vec2(1.,0.);
      if (dot(diff,diff)<1e-8) { n = float(i+5); break; }
    } else if (law.z > 0.) {
      vec2 fourth = product(square,square);
      z = c + (law.z==4. ? fourth : law.z==5. ? product(fourth,f) : product(fourth,fourth));
    } else {
      vec2 base = mix(square,abs(square),time.zw);
      z = base + folds.w*(product(square,f)-square) + c + law.w*last;
      last = f;
    }
    float r = dot(z,z);
    if (law.x == 0. && r > (law.y > 0. ? 1e5 : 64.)) {
      n = float(i+1) - julia.w*log2(.5*log2(r));
      break;
    }
    energy += min(8.,r);
    float d = distanceToTrap(z,r);
    if (d < nearest) { nearest = d; hit = z; }
  }
  float field = n*grade.w + (n == float(steps) ? energy*.67 : 0.);
  // Screen derivatives keep thin escape contours luminous on UHD panels.
  float gradient = fwidth(field);
  float slope = min(1.,.49*gradient*time.y);
  float clarity = 1./(1.+.14*gradient);
  float phase = field + time.x*.29;
  float glow = exp(-nearest*trap.w);
  float bend = grade.x*(.019+.089*glow)*(1.-slope);
  vec2 uv = (pixel + size.y*bend*vec2(cos(phase),sin(phase))) / size;
  vec3 film = texture(picture,uv).rgb;
  if (shape != 0 && grade.x > 0.) {
    vec2 q = .5 + .48*hit*size.y/size;
    vec2 fold = abs(q-2.*round(q*.5));
    film = mix(film, texture(picture,fold).rgb, min(1.,grade.x*(.51+.45*glow)));
  }
  float pulse = .5+.5*cos(phase*3.);
  float line = clarity*pow(pulse,6.)+(1.-clarity)*.12;
  vec3 tint = texture(palette,vec2(field*.124+grade.z+glow*.125,.5)).rgb;
  float power = grade.y*(.018+(.53+.33*clarity)*slope+glow*(.16+.66*line)+(.04+.2*line)*min(1.,n*.12));
  float white = grade.y*clarity*(slope*slope*65.+pow(glow,4.)*line*125.)/255.;
  vec3 fresh = film*holdLevel + tint*power + white;
  if (flow.x > 0.) {
    // Backtrace the last frame through counter-rotating bands. The bass
    // front expands while the two cross currents ride the midrange.
    float dt = flow.x, trails = flow.y, clock = time.x;
    vec2 p = (pixel-.5*size)/size.y;
    float r = length(p);
    float spin = .38*sin(9.*r-1.3*clock) + .23*flow.w;
    float theta = dt*spin;
    float expansion = .18 + .84*flow.z + .14*cos(15.*r-2.*clock);
    vec2 old = product(p,vec2(cos(theta),sin(theta)))*exp(-dt*expansion);
    old += dt*(.038+.072*drive.x)*sin(8.*p.yx+vec2(clock,-clock)+drive.yz);
    vec2 back = .5+old*vec2(1.,-1.)*size.y/size;
    vec3 previous = texture(history,back).rgb;
    float fade = exp(-dt*mix(12.,1.85,trails));
    vec3 wake = previous*fade;
    if (dot(wake,wake)>dot(fresh,fresh)) fresh = mix(fresh,wake,min(1.,trails*4.));
  }
  color = vec4(fresh,1.);
}`

const shapes = ['point', 'axes', 'ring', 'diamond', 'diagonal', 'grid']

export function link(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Phosphor shader unavailable', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return
  }
  return program
}

function createPass() {
  const canvas = document.createElement('canvas')
  // The history copy needs all four source channels. Each fragment sets
  // alpha to 1, including when rendering an otherwise black frame.
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) return
  const program = link(gl, fragment)
  if (!program) return
  gl.useProgram(program)
  const names = [
    'size',
    'plane',
    'julia',
    'folds',
    'law',
    'trap',
    'grade',
    'time',
    'flow',
    'drive',
    'holdLevel',
    'steps',
    'shape',
  ] as const
  const u = Object.fromEntries(names.map(key => [key, gl.getUniformLocation(program, key)])) as Record<
    (typeof names)[number],
    WebGLUniformLocation
  >
  const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  for (const [unit, name] of ['picture', 'palette', 'history'].entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(program, name), unit)
  }
  // A sampler must be complete even when the branch is disabled.
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  let historyWidth = 1,
    historyHeight = 1,
    ready = false
  let previous = -1
  const draw = (
    source: HTMLCanvasElement,
    o: Orbit,
    scene: Scene,
    f: ReturnType<typeof orbitFrame>,
    t: number,
    dt: number,
    m: Motion,
  ) => {
    const { width: w, height: h } = source
    if (Math.max(w, h) > limit || gl.isContextLost()) return false
    if (canvas.width !== w || canvas.height !== h) {
      ready = false
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) return false
    if (previous !== scene.palette) {
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1024, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, f.ramp)
      previous = scene.palette
    }
    const feedback = dt > 0 && scene.trail > 0 && !!(scene.drift || m.kick || m.ripple || m.spin || m.trace)
    gl.activeTexture(gl.TEXTURE2)
    if (feedback && (historyWidth !== w || historyHeight !== h)) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      if (gl.getError() !== gl.NO_ERROR) return false
      historyWidth = w
      historyHeight = h
      ready = false
    }
    gl.uniform4f(
      u.flow,
      feedback && ready ? dt : 0,
      Math.min(1, (scene.trail + m.trail) / 100),
      m.kick,
      m.spin,
    )
    gl.uniform3f(u.drive, m.ripple, m.panX, m.panY)
    gl.activeTexture(gl.TEXTURE0)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.uniform2f(u.size, w, h)
    gl.uniform4f(u.plane, f.centerX, f.centerY, f.co, f.si)
    gl.uniform4f(u.julia, o.juliaX, o.juliaY, f.axis, f.smooth)
    gl.uniform4f(u.folds, o.halfFold ? -1 : f.flip, f.flip, f.conjugate, f.cubic)
    gl.uniform4f(u.law, o.roots ?? 0, Number(!!o.magnet), o.power ?? 0, o.memory ?? 0)
    gl.uniform4f(u.trap, f.focus, f.focusY, f.radius, f.grip)
    gl.uniform4f(u.grade, f.lens, f.light, f.tint, f.density)
    gl.uniform4f(
      u.time,
      t,
      Math.max(1, Math.min(4, h / 720)),
      Number(!!(o.realFold || o.absolute)),
      Number(!!o.absolute),
    )
    gl.uniform1f(u.holdLevel, o.orbitHold)
    gl.uniform1i(u.steps, f.budget)
    gl.uniform1i(u.shape, f.shape ? shapes.indexOf(f.shape) + 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (feedback) {
      gl.activeTexture(gl.TEXTURE2)
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h)
    }
    ready = feedback
    return !gl.isContextLost()
  }
  return {
    canvas,
    draw,
    clear: () => {
      ready = false
    },
  }
}

/** Deep orbits can lose neighbouring coordinates in a 32-bit fragment. Use the
 * double-precision reader there even when a GPU is available. Music and drift
 * move the view across that limit, so stay with the reader until the view has
 * been clear of it for a while. A view that keeps coming back waits longer each
 * time. A new orbit, depth or zoom is judged afresh. The wait is in real time.
 * Reduced motion and slow devices draw few frames, or none with a time step. */
export class DepthGate {
  private view = ''
  private until = 0
  private wait = 0
  fine(
    f: Pick<ReturnType<typeof orbitFrame>, 'scale' | 'centerX' | 'centerY'>,
    scene: Scene,
    now = performance.now(),
  ) {
    const view = [scene.fractal, scene.depth, scene.zoom].join()
    if (view !== this.view) this.rest()
    this.view = view
    if (f.scale < Math.max(1, Math.abs(f.centerX), Math.abs(f.centerY)) * 2 ** -22) {
      if (now >= this.until) this.wait = Math.min(longest, this.wait * 2 || settle)
      this.until = now + this.wait
    }
    return now < this.until
  }
  rest() {
    this.until = -Infinity
    this.wait = 0
  }
}
const settle = 12_000
const longest = 96_000

export class OrbitPass {
  private readonly gate = new DepthGate()
  private pass: ReturnType<typeof createPass>
  private failed = false
  private rejected = 0
  rest() {
    this.gate.rest()
  }
  clear() {
    this.pass?.clear()
  }
  draw(ctx: CanvasRenderingContext2D, o: Orbit, scene: Scene, m: Motion, t: number, mix: number, dt: number) {
    if (this.failed || typeof WebGL2RenderingContext === 'undefined') return false
    const edge = Math.max(ctx.canvas.width, ctx.canvas.height)
    if (this.rejected && edge >= this.rejected) return false
    const f = orbitFrame(ctx.canvas.height, o, scene, m, t)
    if (this.gate.fine(f, scene)) return false
    try {
      this.pass ??= createPass()
      if (!this.pass || !this.pass.draw(ctx.canvas, o, scene, f, t, dt, m)) {
        if (this.pass) this.rejected = edge
        else this.failed = true
        return false
      }
      ctx.save()
      try {
        ctx.globalAlpha = mix
        ctx.drawImage(this.pass.canvas, 0, 0)
      } finally {
        ctx.restore()
      }
      return true
    } catch {
      this.failed = true
      return false
    }
  }
}
