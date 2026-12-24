import { grainTable, mix, type CobaltFace } from './cobalt-face'

/** What the picture shows of the scene. Every value is 1 where the artwork
 * was tuned, except the ones the shader reads in their own units. */
export interface WaterLevels {
  airPath: number
  airPockets: number
  fallChunks: number
  frothSize: number
  foamJoin: number
  lace: number
  grain: number
  bells: number
  clear: number
  glint: number
  plumeHeight: number
  plumeSpread: number
}
const names = ['airPath', 'airPockets', 'fallChunks', 'frothSize', 'foamJoin', 'lace', 'grain', 'bells', 'clear', 'glint', 'plumeHeight', 'plumeSpread'] as const
const passes = ['sheet', 'pool', 'plume'] as const
export type WaterPass = typeof passes[number]
/** Steps along the fall, for water still in the air after the tap closes. */
export const wetSteps = 16

const vertex = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`

const common = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D grains, paint;
uniform float px, k, W, H, lipX, lipY, root, slope, foot, base, run, flow;
uniform float ${names.join(', ')};
uniform float wet[${wetSteps}];
out vec4 color;
float fade(float a, float b, float x) { float s = clamp((x - a) / (b - a), 0., 1.); return s * s * (3. - 2. * s); }
float grit(ivec2 p) { return texelFetch(grains, p & 511, 0).r; }
float N(float x, float y) {
  vec2 p = vec2(x, y), c = floor(p), f = p - c;
  f *= f * (3. - 2. * f);
  ivec2 i = ivec2(c);
  return mix(mix(grit(i), grit(i + ivec2(1, 0)), f.x), mix(grit(i + ivec2(0, 1)), grit(i + ivec2(1, 1)), f.x), f.y);
}
void tint(float bright, float alpha) {
  color = vec4(texelFetch(paint, ivec2(int(clamp(bright, 0., 1.) * 1023.), 0), 0).rgb * alpha, alpha);
}
float lerp(float a, float b) { return mix(a, b, k); }
`

// Sampled along the fall, so even the little caustics stretch with velocity.
const sheet = `
void main() {
  float x = gl_FragCoord.x / px, y = H - gl_FragCoord.y / px;
  float d = slope * (y - lipY) - lipX + x, st = d / flow, s = run + slope;
  float u = d <= 0. ? 0. : (sqrt(root * root + 4. * s * d) - root) / (2. * s);
  float radius = lerp(33., 46.) + lerp(10., 27.) * fade(-22., lerp(167., 233.), d) + lerp(6., 12.) * fade(.35, 1., st);
  float norm = (lipY + u * u - y) / radius;
  color = vec4(0);
  if (abs(norm) > 1.55) return;
  float carried = clamp(u / sqrt(base - lipY), 0., 1.) * ${wetSteps - 1}.;
  int near = int(carried);
  float water = mix(wet[near], wet[min(near + 1, ${wetSteps - 1})], fract(carried));
  if (water < .01) return;
  float wid = lerp(53., 83.), flight = fade(-.02, .57, st);
  float l = d / (1. + .49 * max(0., st)), r = norm * wid;
  float swell = N(l * .016, r * .043);
  float drift = 4. * N(l * .021 + 19., r * .068) + 2. * N(l * .041, r * .12 + 40.);
  float w = r + (4. + 9. * flight * fallChunks) * swell + 4.7 * N(l * .009 - 7., r * .029) + drift;
  float crack = N(l * .087, w * .38), shiver = N(l * .19, w * .53);
  float texel = grain * (N((l + w) * .37, w * .57) + N(l * .79, w * 1.12) * .56);
  float a = N(l * .036, w * .125) + .37 * crack + .22 * shiver + .09 * texel;
  float v = w + 2.2 * a + .65 * shiver + .26 * texel;
  float z = v / wid, edge = abs(z);
  float opacity = 1. - fade(.91 - .16 * (lace - 1.) * flight, 1.026, edge);
  if (opacity < .01) return;
  float eddy = N(l * .014 + 80., v * .083), foam = N(l * .042 + 3., v * .21);
  float strand = N(l * .021 + 25., v * .056) + .46 * eddy + .23 * foam + .1 * shiver;
  float air = fade(.04, .29 + airPath * .26, st + .092 * strand + .038 * a + .04 * norm);
  float broad = N(l * .0098 - 50., v * .038) + .44 * eddy + .13 * shiver;
  float glass = .28 - .1 * (clear - 1.) + .19 * norm + .086 * strand + .069 * a + .09 * eddy;
  float band = z + .062 * strand + .075 * a + .013 * texel;
  glass += .29 * fade(.53, .9, band) + .28 * (1. - fade(-.99, -.65, band))
    - .2 * (1. - fade(-.45, -.18, band)) + .20 * (1. - fade(.08, .28, abs(band - .36)));
  // Reflected sky in the rolling face and two narrow specular ridges.
  glass += glint * (.74 * (1. - fade(.058, .118, abs(band - .58))) + .47 * (1. - fade(.02, .09, abs(band + .72))))
    + .46 * (1. - fade(.065, .14, 1. - edge));
  float cells = abs(N(l * .064 + 4.1, v * .245) + .23 * crack + .13 * texel);
  float vein = 1. - fade(.018, .107, cells);
  glass += vein * (.13 + .31 * abs(a)) + .31 * fade(.55, .94, foam + .57 * shiver + .2 * texel);
  float speck = grit(ivec2(x * px, y * px));
  float white = .76 + .17 * strand + .14 * broad + .12 * a + .055 * texel + .065 * speck + .042 * shiver
    + .05 * (frothSize - 1.) * foam + .09 * (foamJoin - .61) * flight;
  float b1 = (st - .40) * 6.3, b2 = (z - .29 - .06 * swell) * 6.1, p1 = (st - .46) * 10., p2 = (z + .35 + .07 * swell) * 8.4;
  float bubble = 1.32 - b1 * b1 - b2 * b2, pore = 1.16 - p1 * p1 - p2 * p2;
  float hole = max(max(-.68 * broad - .48 * strand - .56 * N(l * .008, v * .148) + .10, bubble), pore) + .17 * a + .095 * texel;
  float hollow = fade(.29, .88, hole + .17 * (airPockets - 1.));
  white -= hollow * (.27 + .23 * fallChunks) * mix(.5, 1., min(1.4, bells));
  white += .15 * vein + .28 * (1. - fade(.018, .24, abs(hole - .6)));
  float val = mix(glass, white, air) + .032 * texel + .022 * speck;
  val += .2 * (1. - fade(.035, .17, 1. - edge)) + .32 * (1. - fade(.009, .03, abs(z - .94)));
  float gash = fade(.76, 1.13, hole + .07 * texel + .19 * edge + .075 * (fallChunks - 1.) + .12 * (airPockets - 1.));
  opacity *= 1. - air * gash * .96;
  opacity *= 1. - fade(base - 26., base + 35., y);
  if (val > .93) opacity = max(opacity, .89 * (1. - fade(base - 33., base + 22., y)) * (1. - fade(.88, 1.02, edge)));
  tint(val, opacity * water);
}`

const pool = `
void main() {
  float x = gl_FragCoord.x / px, y = H - gl_FragCoord.y / px - floor(base - 29.) - 29.;
  color = vec4(0);
  if (y < -29.) return;
  float dx = x - foot, v = 86. * log(max(.01, 1. + y / 92.)), u = x / (1. + y * .0021);
  float n = N(u * .037, v * .23);
  float w = v + 3.7 * n + 1.7 * N(u * .099, v * .47) + .61 * N(x * .22, y * 1.01) + 3. * sin(dx * .023);
  float small = N(u * .055, w * .43) + .46 * N(u * .16, w * .86) + .15 * N(u * .4, w * 1.27);
  float top = y + N(u * .024, 43.) * 9. + small * 4.;
  if (top < -12.) return;
  float shade = .27 + .16 * N(u * .018, v * .12) + .18 * small;
  float light = (1. - fade(.01, .65, abs(small + .15))) * (.13 + .14 * n) + (1. - fade(.01, .20, abs(small - .44))) * .49;
  float reflection = (1. - fade(15., 184., abs(dx - 20. * n))) * .44 + .09;
  float val = shade + light + reflection - .0036 * y;
  val += (1. - fade(-6., 19., top)) * (.41 + .1 * N(x * .35, y * .57));
  tint(val, fade(-11., -2., top));
}`

const plume = `
void main() {
  float x = gl_FragCoord.x / px, y = H - gl_FragCoord.y / px;
  float scale = lerp(.78, 1.), high = scale * (120. + plumeHeight * 53.), wide = scale * (129. + plumeSpread * 76.);
  float left = max(0., floor(foot - wide * 1.7)), top = max(0., floor(base - high * 1.69));
  color = vec4(0);
  if (x < left || y < top || y > base + 47.) return;
  float b = base - y, h = x - foot;
  float n = N(x * .056, y * .047), f = N(x * .14, y * .122), speck = N(x * .46, y * .51);
  float grit1 = grit(ivec2((y - top) * px, (x - left) * px));
  float col = N(x * .028, y * .028) + .63 * n + .33 * f + .21 * speck + .17 * grit1;
  float X = (h + 21. * col - 19.) / wide, Y = (b + 12. * col) / high;
  float angle = atan(X, .19 + Y), d = sqrt(X * X + Y * Y);
  float ray = N(angle * 9. + 5., d * 2.4) + .68 * N(angle * 24., d * 4.) + .42 * N(angle * 65., d * 11.);
  float cloud = .81 - .22 * abs(cos(angle * 4.4)) + .17 * ray + .23 * col + .055 * speck;
  float amp = .30 + .13 * ray + .089 * grit1 + .09 * speck + cloud * .64 - d * .79;
  float crown = fade(.01, .28, amp) * fade(-31., 5., b + col * 6.);
  if (crown < .02) return;
  float val = .88 + .162 * col + .072 * grit1 + .089 * speck + .19 * ray - .19 * d;
  val += .21 * (1. - fade(.13, .46, d)) + .1 * (1. - fade(.02, .2, abs(ray - .23)));
  val += .2 * (1. - fade(0., .33, amp)) + .05 * N(x * .97, y * .79);
  tint(val, crown);
}`

// From deep cobalt through sky blue to white foam.
const colors = [[0, 6, 24, 99], [.11, 5, 50, 178], [.25, 10, 86, 235], [.39, 26, 139, 255], [.5, 64, 182, 255],
  [.61, 129, 216, 255], [.75, 201, 240, 255], [.88, 239, 251, 255], [1, 255, 255, 255]] as const
function palette() {
  const out = new Uint8Array(1024 * 4).fill(255)
  colors.slice(1).forEach((b, n) => {
    const a = colors[n] ?? b
    for (let i = Math.ceil(a[0] * 1023); i <= b[0] * 1023; i++) {
      const at = (i / 1023 - a[0]) / (b[0] - a[0])
      out.set([mix(a[1], b[1], at), mix(a[2], b[2], at), mix(a[3], b[3], at)].map(Math.round), i * 4)
    }
  })
  return out
}

/** Three pictures of moving water, drawn on request and copied by the caller.
 * One context serves every open face. */
class CobaltWater {
  readonly canvas = new OffscreenCanvas(1, 1)
  private readonly gl: WebGL2RenderingContext
  private readonly programs: Record<WaterPass, WebGLProgram>

  constructor() {
    const gl = this.canvas.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: true })
    if (!gl) throw new Error('WebGL2 is not available')
    this.gl = gl
    this.programs = { sheet: this.link(sheet), pool: this.link(pool), plume: this.link(plume) }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.activeTexture(gl.TEXTURE0)
    this.texture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 512, 512, 0, gl.RED, gl.FLOAT, grainTable())
    gl.activeTexture(gl.TEXTURE1)
    this.texture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1024, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, palette())
  }
  get lost() { return this.gl.isContextLost() }

  private texture() {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  }
  private link(body: string) {
    const gl = this.gl, program = gl.createProgram()
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, common + body]] as const) {
      const shader = gl.createShader(kind)
      if (!shader) throw new Error('The water shader could not start')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'Water shader')
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    return program
  }

  paint(pass: WaterPass, face: CobaltFace, px: number, levels: WaterLevels, wet: readonly number[]) {
    const { gl, canvas } = this, program = this.programs[pass]
    const w = Math.round(face.width * px), h = Math.round(face.height * px)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.useProgram(program)
    const set = (name: string, value: number) => gl.uniform1f(gl.getUniformLocation(program, name), value)
    gl.uniform1i(gl.getUniformLocation(program, 'grains'), 0)
    gl.uniform1i(gl.getUniformLocation(program, 'paint'), 1)
    set('px', px)
    set('W', face.width)
    set('H', face.height)
    for (const name of ['k', 'lipX', 'lipY', 'root', 'slope', 'foot', 'base', 'run', 'flow'] as const) set(name, face[name])
    for (const name of names) set(name, levels[name])
    gl.uniform1fv(gl.getUniformLocation(program, 'wet'), wet)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas
  }
}

let shared: CobaltWater | undefined
let missing = false
/** Undefined when the browser has no WebGL2 to spare. */
export function cobaltWater() {
  if (missing) return
  if (shared?.lost) shared = undefined
  try {
    shared ??= new CobaltWater()
    return shared
  } catch (error) {
    console.warn('The WHITEWATER picture has no water', error)
    missing = true
    return undefined
  }
}
