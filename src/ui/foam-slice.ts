import type { Settings } from '../sim/settings'
import { type FoamClock, repeat } from './foam-clock'
import { bubbleRadius, cellSize, clusterSpan, foamAppKeys, landSpan, raftHeight, raftLength, slice, stopped } from './foam-settings'

const vertex = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`

// What both passes know: the settings, the raft's outline and its holes.
const common = `#version 300 es
precision highp float;
precision highp int;
uniform float px, time, made, len, height, D, falls, across, up, lean, clusterWide, landWide;
uniform float beatPhase, clusterPhase, landPhase, seamPhase, strandPhase, poresPhase, skinPhase, airPhase;
// The bubble at the anchor is number base, and phase says where in its cell.
uniform vec2 origin, anchor, base, phase;
uniform float ${foamAppKeys.join(', ')};
out vec4 color;
const vec3 cream = vec3(1., .985, .93), air = vec3(.91, .235, .16), ray = vec3(.945, .325, .21);
const vec3 sea = vec3(.03, .50, .585), deep = vec3(.02, .385, .49), ink = vec3(.07, .13, .31), pale = vec3(.54, .84, .85);
uint mixed(uvec2 v) { uint h = v.x * 1597334673u ^ v.y * 3812015801u; h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; return h ^ h >> 16; }
vec3 hash(vec2 p) { uint h = mixed(uvec2(ivec2(p) + 40000)); return vec3(h & 1023u, h >> 10 & 1023u, h >> 20 & 1023u) / 1023.; }
float noise(vec2 p, float period) {
  vec2 c = floor(p), f = p - c, e = mod(c + 1., period); c = mod(c, period); f *= f * (3. - 2. * f);
  return mix(mix(hash(c).x, hash(vec2(e.x, c.y)).x, f.x), mix(hash(vec2(c.x, e.y)).x, hash(e).x, f.x), f.y);
}
float noise(vec2 p) { return noise(p, ${repeat.noise}.); }
float fade(float a, float b, float x) { float s = clamp((x - a) / (b - a), 0., 1.); return s * s * (3. - 2. * s); }
float on(float d) { return clamp(d * px + .5, 0., 1.); }
float dryness(float x) { return 1. - exp(-max(0., x - 40.) / (8. * pow(foamDrain / .04, .94))); }
float surface(float x) {
  float near = exp(-max(0., x - 40.) / 230.), crest = (x - 478.) / 22.;
  return foamChop * fade(0., .2, foamFilm) * (1. + 2.4 * near) * (sin(x * .11 - time * 3.1) + .6 * sin(x * .19 - time * 4.3)) * .8 + 15. * exp(-crest * crest);
}
/** Top and underside of the raft above and below the water. */
vec2 raft(float x) {
  float u = (x - 40.) / len;
  if (u < 0. || u > 1.) return vec2(-1000., 1000.);
  // Foam that hardly drifts stays by the falls and thins toward the end.
  float body = pow(1. - u, .55) * mix(exp(-4. * u), 1., fade(0., .9, foamDrift)), h = height * made;
  float top = h * body, under = (8. + .4 * h) * body;
  top *= 1. + 1.15 * foamJets * (noise(vec2(x * .085 + seamPhase, 3.)) - .45) * (1. - fade(120., 230., x));
  float land = .5 + .5 * sin(6.283185 * ((x - 150.) / landWide + landPhase));
  float apart = fade(.25, .7, u) * min(1., foamRaft * .5);
  top *= mix(1., .12 + 1.5 * land, apart); under *= mix(1., .25 + land, apart);
  float hump = (x - 205.) / 62.;
  top += 46. * foamRise / .124 * exp(-hump * hump) * min(1., h / 20.);
  return vec2(top, -under) + surface(x) * .5 + 9. * foamCurl * u * sin(x * .05 - time * 1.1);
}
/** Open water between clusters and along the current. */
bool open(vec2 p, float dry) {
  vec2 q = vec2((p.x - 150.) / clusterWide + clusterPhase, p.y * 1.5 / clusterWide);
  q.x += foamShear * .5 * p.y / 40.;
  q += foamCurl * .22 * vec2(sin(p.y * .07 + time * .6), sin(p.x * .05 - time * .6));
  if (noise(q + 17.) > 1. - .27 * foamLace * (.3 + .8 * dry)) return true;
  return noise(vec2(p.x * .013 + strandPhase, p.y * .17)) > 1.06 - .24 * foamVeins;
}
vec2 named(vec2 id) { return mod(id + base, ${repeat.bubbles}.); }
vec2 site(vec2 id) { return id + .5 + .84 * (hash(named(id)).xy - .5); }
`
// First pass: one texel for each bubble with its reach, weight, dryness and
// size rank. No reach means no bubble.
const sites = `${common}
void main() {
  vec2 id = floor(gl_FragCoord.xy) + origin; vec3 h = hash(named(id));
  vec2 w = (site(id) - phase) * vec2(across, up); w.x += lean * w.y; w += anchor;
  vec2 edge = raft(w.x); float dry = dryness(w.x);
  color = vec4(0.);
  if (w.y > edge.x || w.y < edge.y || open(w, dry)) return;
  float spread = foamSpread * .01, gone = 1. - pow(foamGrowth, -1.2);
  float pop = fade(0., .16, gone * dry * .82 - fract(h.z * 7.13));
  if (pop > .97) return;
  float rank = mix(h.z, clamp(noise(named(id) * .25, ${repeat.bubbles / 4}.) * 2.2 - .6, 0., 1.), min(1., foamSort / 1.5));
  float fresh = (1. - dry) * min(1., foamRenew / 15.);
  float beat = fresh * (.45 + .45 * sin(beatPhase + 6.283 * h.x));
  float r = mix(.56, .98, dry) * (1. + 1.15 * spread * (rank - .5)) * (1. - .92 * pop) * (1. - .75 * beat);
  color = vec4(r, .62 * spread * (rank - .5) + .5 * dry * (r - .8) - 1.1 * pop - .3 * beat, dry, rank);
}`

// Second pass: a weighted cell pattern like the one the pool uses. Its cells
// are bubbles: round while wet, flat against their neighbours once drained.
const picture = `${common}
uniform sampler2D bubbles;
struct Cell { float film, edge, reach, dry, rank; vec2 out_; bool any; };
Cell cells(vec2 p) {
  vec2 r = p - anchor, q = vec2(r.x - lean * r.y, r.y) / vec2(across, up) + phase, home = floor(q);
  vec3 found[25]; int count = 0, best = -1; float least = 1e6; vec4 own;
  ivec2 size = textureSize(bubbles, 0);
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 id = home + vec2(i, j); ivec2 texel = ivec2(id - origin);
    if (any(lessThan(texel, ivec2(0))) || any(greaterThanEqual(texel, size))) continue;
    vec4 it = texelFetch(bubbles, texel, 0);
    if (it.x <= 0.) continue;
    vec2 at = site(id), d = q - at; float far = dot(d, d) - it.y;
    found[count] = vec3(at, far);
    if (far < least) { least = far; best = count; own = it; }
    count++;
  }
  Cell cell; cell.any = best >= 0; cell.film = -1e3;
  if (best < 0) return cell;
  vec2 d = q - found[best].xy;
  float wall = own.x - length(d);
  for (int i = 0; i < count; i++) if (i != best) wall = min(wall, (found[i].z - least) / (2. * max(.05, distance(found[i].xy, found[best].xy))));
  cell.film = wall * D; cell.edge = (own.x - length(d)) * D; cell.reach = own.x * D; cell.dry = own.z; cell.rank = own.w; cell.out_ = d / own.x;
  return cell;
}
float luck = 0.;
/** Small round bubbles. x is cover, y is the lit part, zw leads to the middle. */
vec4 beads(vec2 p, float size, float chance, float moved) {
  if (chance <= 0.) return vec4(0.);
  vec2 q = p / size + vec2(moved, 0.), home = floor(q); vec4 seen = vec4(0.);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = home + vec2(i, j); vec3 h = hash(mod(id, ${repeat.noise}.) + 700.);
    if (h.z > chance) continue;
    vec2 d = q - id - .5 - .5 * (h.xy - .5); float r = .26 + .24 * fract(h.z * 9.7);
    float c = on((r - length(d)) * size);
    if (c > seen.x) luck = h.z;
    if (c > seen.x) seen = vec4(c, 1. - on((r * .62 - length(d + vec2(-.06, .07))) * size), -d * size);
  }
  return seen;
}
vec4 beads(vec2 p, float size, float chance) { return beads(p, size, chance, 0.); }
float under(vec2 p) { return fade(-82., -8., p.y) * (1. - fade(.55, .95, (p.x - 40.) / len)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x / px, gl_FragCoord.y / px - ${slice.height - slice.water}.);
  float level = surface(p.x);
  // The printed ground: a red sky with rays, flat water, a dark bank.
  vec3 c = mix(air, ray, on(sin(atan(p.y + 40., p.x - 300.) * 22.) * 9.));
  float wet = on(level - p.y);
  c = mix(c, mix(sea, deep, on(-46. - p.y + 5. * sin(p.x * .024 + 1.))), wet);
  float dry = dryness(p.x), amount = min(1., foam / 60.), much = amount * made;
  // Pale air under the raft, and the supply that rises from the foot.
  c = mix(c, pale, .37 * min(1., foamUnder * .5) * under(p) * wet * much);
  vec4 b = beads(p + vec2(0., -time * 7.), 10., .42 * foamUnder * much, airPhase);
  b.x *= step(luck, .42 * foamUnder * much * under(p + b.zw));
  c = mix(c, mix(pale, cream, b.y), b.x * wet);
  float supply = .42 * foamFeed * falls * amount;
  b = beads(p + vec2(-time * 5., -time * 24.), 15., supply);
  vec2 mid = p + b.zw; float side = (mid.x - 52. + mid.y * .3) / 34.;
  b.x *= step(luck, supply * exp(-side * side) * fade(-96., -20., mid.y));
  c = mix(c, mix(pale, cream, b.y), b.x * wet);
  // The falls come down on the left.
  float jet = on(34. + 2.5 * sin(p.y * .05 + time * 5.) - p.x) * falls;
  float stripe = noise(vec2(p.x * .24, p.y * .008 + time * .9));
  c = mix(c, mix(vec3(.45, .80, .84), cream, on((stripe - .42) * 14.)), jet * on(p.y + 12.));
  // Pin-sized bubbles fill the gaps, and a fine skin covers the fresh end.
  b = beads(p, 8.5, .5 * foamPores * foamFilm, poresPhase);
  mid = p + b.zw; vec2 edge = raft(mid.x);
  if (b.x > 0. && mid.y < edge.x && mid.y > edge.y && !open(mid, dry)) c = mix(c, mix(pale, cream, b.y), b.x * much);
  b = beads(p, 6.5, .92, skinPhase); mid = p + b.zw; edge = raft(mid.x);
  float skin = foamImpact * 11. * (1. - fade(105., 185., mid.x));
  if (mid.y < edge.x + skin && mid.y > edge.x - 5.) c = mix(c, mix(pale, cream, max(b.y, .35)), b.x * much);
  float room = 2.6 * D + 6.;
  if (p.x > 36. - room && p.x < 44. + len + room && p.y < height * 2. + 70. && p.y > -90. - room && made * foam > .5) {
    Cell k = cells(p);
    if (k.any) {
      vec2 way = k.out_ / max(.04, length(k.out_)); float light = dot(way, normalize(vec2(-.62, .78)));
      float solid = on(k.edge);
      c = mix(c, ink, on(k.edge + 1.7) * (1. - solid) * .85);
      float white = clamp(.13 + foamScatter * mix(.52, .13, k.dry) + .22 * (k.rank - .5), 0., 1.);
      vec3 fill = mix(mix(pale, sea, wet * .3 + .18 * k.dry), cream, white);
      fill = mix(fill, mix(fill, sea, .8), foamCool * .7 * (.45 + .55 * (1. - fade(-.6, .2, light))));
      float hollow = on((length(k.out_ - vec2(-.16, .2)) - .74) * k.reach);
      fill = mix(fill, mix(sea, ink, .35), min(.85, foamShade * .3) * hollow);
      float wall = max(.55, 2. * foamThickness * mix(1.15, .5, k.dry));
      float lit = wall + foamWall * 2.1 * max(0., light) * min(1., D / 16.);
      fill = mix(fill, cream, on(lit - k.film));
      vec2 star = (k.out_ - vec2(-.36, .40)) * mat2(.78, .62, -.62, .78);
      float gleam = on((.2 * sqrt(foamGlint) - length(star * vec2(.62, 1.25))) * k.reach) * (1. - .8 * k.dry) * min(1., foamGlint * 3.);
      fill = mix(fill, vec3(1.), gleam);
      c = mix(c, mix(cream, fill, foamFilm), solid);
    }
  }
  // Something falls in now and then and whips up bubbles of its own.
  float turn = time / 5.2, beat = fract(turn), at = 300. + 90. * (hash(vec2(floor(turn), 3.)).x - .5);
  if (beat < .13) c = mix(c, cream, on(5. - length((p - vec2(at, level + 150. * (1. - beat / .13))) * vec2(1., .72))));
  else {
    float since = (beat - .13) * 5.2, r = 17. * foamBurst * min(1., since * 5.) * exp(-since / 1.8);
    vec2 q = p - vec2(at + since * foamDrift * 26., level);
    b = beads(q, 8., .95);
    b.x *= step(length((q + b.zw) * vec2(.75, 1.25)), r);
    c = mix(c, mix(pale, cream, b.y), b.x * amount);
  }
  // Air caught by a breaking crest.
  float crest = foamBreak * fade(0., .2, foamFilm);
  b = beads(p + vec2(-time * 9., 0.), 7., min(1., crest * 1.6)); mid = p + b.zw;
  float cap = 9. * crest * (1. - fade(10., 36., abs(mid.x - 480.)));
  b.x *= step(abs(mid.y - surface(mid.x) + cap * .5 - 2.), cap * .5);
  c = mix(c, mix(pale, cream, b.y), b.x * much);
  // The bank, and the foam that gathers against it.
  float bank = p.x - 548. - .30 * p.y - 5. * sin(p.y * .07) - max(0., p.y - 34.) * 2.6;
  float pile = 16. * pow(shoreFoam, .75) * (1. + .5 * foamCoast * foamFilm);
  c = mix(c, ink, on(bank));
  c = mix(c, vec3(.13, .22, .45), on(bank - 9.));
  if (shoreFoam > 0. && bank < 18.) {
    b = beads(p + vec2(0., sin(time) * .8), 9.5, .97); mid = p + b.zw;
    b.x *= step(abs(mid.y - level * .5), pile) * step(-pile * 1.7 * (1. - abs(mid.y) / (pile + 1.)), bank - p.x + mid.x) * step(bank - p.x + mid.x, 4.);
    c = mix(c, mix(pale, cream, max(b.y, .3)), b.x * much);
  }
  color = vec4(c, 1.);
}`

/** The most bubbles the first pass holds: the finest cells at full stretch. */
const most = { width: 400, height: 200 } as const

class Pass {
  private readonly program: WebGLProgram
  private readonly places = new Map<string, WebGLUniformLocation | null>()
  constructor(private readonly gl: WebGL2RenderingContext, fragment: string) {
    this.program = gl.createProgram()
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind)
      if (!shader) throw new Error('The foam shader could not start')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(this.program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(this.program)
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(this.program) ?? 'Foam shader')
  }
  private place(name: string) {
    let place = this.places.get(name)
    if (place === undefined) {
      place = this.gl.getUniformLocation(this.program, name)
      this.places.set(name, place)
    }
    return place
  }
  draw(width: number, height: number, values: Readonly<Record<string, number>>, places: Readonly<Record<string, readonly [number, number]>>) {
    const { gl } = this
    gl.useProgram(this.program)
    gl.viewport(0, 0, width, height)
    for (const [name, value] of Object.entries(values)) gl.uniform1f(this.place(name), value)
    for (const [name, [x, y]] of Object.entries(places)) gl.uniform2f(this.place(name), x, y)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

class FoamPrint {
  readonly canvas = new OffscreenCanvas(1, 1)
  private readonly gl: WebGL2RenderingContext
  private readonly sites: Pass
  private readonly picture: Pass
  private readonly target: WebGLFramebuffer
  constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
    if (!gl?.getExtension('EXT_color_buffer_float')) throw new Error('No WebGL2 with float targets')
    this.gl = gl
    this.sites = new Pass(gl, sites)
    this.picture = new Pass(gl, picture)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, most.width, most.height)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    this.target = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target)
    const table = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, table, 0)
  }
  get lost() { return this.gl.isContextLost() }
  paint(width: number, height: number, s: Settings, clock: FoamClock) {
    const { gl, canvas } = this, [across, up, lean] = cellSize(s), { anchor, base, phase, phases } = clock.layout()
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const values: Record<string, number> = {
      ...phases, px: width / slice.width, falls: stopped(s) ? 0 : 1, across, up, lean,
      len: raftLength(s.foamLife), height: raftHeight(s.foam), D: 2 * bubbleRadius(s.foamCell),
      clusterWide: clusterSpan(s), landWide: landSpan(s),
    }
    for (const key of foamAppKeys) values[key] = s[key]
    // The corner of the picture, less the two cells each pixel looks around.
    const left = -anchor[0] - lean * (slice.water - anchor[1]), floor = slice.water - slice.height - anchor[1]
    const places = { anchor, base, phase, origin: [Math.floor(left / across + phase[0]) - 3, Math.floor(floor / up + phase[1]) - 3] as const }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target)
    this.sites.draw(Math.min(most.width, Math.ceil((slice.width + lean * slice.height) / across) + 7), Math.min(most.height, Math.ceil(slice.height / up) + 7), values, places)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    this.picture.draw(width, height, values, places)
    return canvas
  }
}

let shared: FoamPrint | undefined, failed = false
/** A lost canvas is kept until it returns or another one works. */
let lost: OffscreenCanvas | undefined
const watchers = new Set<() => void>()
function again() {
  failed = false
  for (const changed of watchers) changed()
}
/** Hear when the picture can be drawn again. Opening a window is a new try. */
export function watchFoamPrint(changed: () => void) {
  failed = false
  watchers.add(changed)
  return () => { watchers.delete(changed) }
}
/** Every Foam window and preview draws with this one. Undefined without
 * WebGL2, and after a lost context that could not be replaced. */
export function foamPrint() {
  if (shared?.lost) {
    lost = shared.canvas
    shared = undefined
  }
  if (shared || failed) return shared
  try {
    const next = new FoamPrint()
    if (next.lost) throw new Error('The new WebGL2 context is lost as well')
    next.canvas.addEventListener('webglcontextlost', event => { event.preventDefault() })
    next.canvas.addEventListener('webglcontextrestored', () => { if (!shared && lost === next.canvas) again() })
    shared = next
    lost = undefined
  } catch (error) {
    console.warn('Foam has no picture', error)
    failed = true
  }
  return shared
}
