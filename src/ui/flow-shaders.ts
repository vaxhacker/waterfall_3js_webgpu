import { linePoints } from '@waterfallsim/studio/ui/flow-lines'

/** The three inks of the chart: water, a line on it, and the falls. */
const inks = `
const vec3 deep = vec3(.752, .909, .947), shoal = vec3(.440, .763, .862), foamy = vec3(.985, .995, 1.);
const vec3 funnelInk = vec3(.055, .311, .491), calmInk = vec3(.137, .436, .609), fastInk = vec3(.035, .137, .270);
`

export const waterVertex = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`

/** The skin of the water. The wrinkles, how they bend around the whirlpool and
 * the arms of foam in it are those of pool.wgsl, drawn as lines on a chart. */
export const waterFragment = `#version 300 es
precision highp float;
uniform sampler2D letters;
uniform vec4 view;     // left and top in metres, metres to a pixel of the page, pixels of the canvas to one of the page
uniform float height;  // of the canvas
uniform vec4 whirl;    // place, radius, speed
uniform vec4 funnel;   // depth, pull, foam, arms
uniform vec4 places;   // how far the current has carried the two trains of wrinkles
uniform vec2 clock;    // turns of the bends, seconds
uniform vec4 foot;     // both ends of the landing
uniform float landing; // how much water lands
uniform vec4 lip;      // its middle, then half the width of the falls there and at the pool
out vec4 color;
${inks}
float grain(vec2 p) {
  p = fract(p * vec2(.1031, .1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + 1.), f.x), f.y);
}
float ripples(vec2 p) { return noise(p) * .57 + noise(p * 2.3 + 11.2) * .27 + .08; }
vec2 wrinkles(vec2 q) { return vec2(ripples(q + places.xy), ripples(q.yx * 1.3 + places.zw)) - .5; }
float fbm(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.03 + 7.) + .125 * noise(p * 4.1 + 3.) + .06; }
/** A thin line where the height is zero, as wide on the page everywhere. It breaks off where the water is flat, or it would spread into a patch. */
float level(float h, float wide) {
  float steep = fwidth(h) * view.w;
  return (1. - smoothstep(wide - .6, wide + .6, abs(h) / max(1e-4, steep))) * smoothstep(.012, .04, steep);
}
void main() {
  vec2 page = vec2(gl_FragCoord.x, height - gl_FragCoord.y) / view.w, p = view.xy + page * view.z;
  float near = exp(-max(0., p.y + 3.1) * .62);
  vec3 c = mix(deep, shoal, .92 * near);
  vec2 orbit = vec2(0);
  float hollow = 0., foam = 0.;
  if (whirl.w != 0.) {
    vec2 q = (p - whirl.xy) / whirl.z;
    float r = length(q);
    hollow = funnel.x * exp(-r * r);
    if (r < 3.7) {
      float speed = exp(.5 * (1. - r * r)), strength = clamp(abs(whirl.w), 0., 1.);
      vec2 flow = (whirl.w * vec2(-q.y, q.x) - funnel.y * q) * speed;
      orbit = .7 * flow;
      float angle = atan(q.y, q.x + .00001);
      float arms = funnel.w * (angle + sign(whirl.w) * 2.7 * log(.18 + r) - clock.y * whirl.w * .24 / whirl.z);
      float turn = fract(clock.y * .67);
      float rough = mix(fbm(p * 4.1 - flow * (turn - .5)), fbm(p * 4.1 - flow * (fract(turn + .5) - .5)), abs(2. * turn - 1.));
      float throat = strength * clamp(funnel.x, 0., 1.) * exp(-r * r * 4.9);
      float streak = .5 + .5 * cos(arms + rough * 1.94), wake = .5 + .5 * cos(arms * 2. + rough * 4.5);
      float airy = smoothstep(.69, 1., .68 * streak + .24 * wake + .37 * rough);
      foam = funnel.z * strength * clamp(speed, 0., 1.) * airy * (1. - throat);
    }
  }
  vec2 q0 = p * 4. - orbit * (clock.x * 2. - 1.), q1 = p * 4. - orbit * (fract(clock.x + .5) * 2. - 1.);
  vec2 w = mix(wrinkles(q0), wrinkles(q1), abs(clock.x * 2. - 1.));
  c = mix(c, shoal, .23 * smoothstep(-.1, .34, w.x + .5 * w.y));
  c = mix(c, foamy, .32 * level(w.x + .42 * w.y, .65));
  // The funnel, a shade deeper at each line of its depth.
  float steps = hollow > .02 ? log2(hollow / .05) : -1.;
  c = mix(c, funnelInk, clamp(.11 * (max(0., floor(steps) + 1.)), 0., .74));
  // The falls hang over dark water, so that their threads stand out from it.
  vec2 along = foot.zw - foot.xy;
  float fallen = clamp((p.y - lip.y) / max(.05, .5 * (foot.y + foot.w) - lip.y), 0., 1.);
  float inside = abs(p.x - mix(lip.x, .5 * (foot.x + foot.z), fallen)) - mix(lip.z, lip.w, fallen * fallen);
  c = mix(c, calmInk, .72 * min(1., 2. * landing) * (1. - smoothstep(-.1, .12, inside)) * smoothstep(-.1, .04, p.y - lip.y) * (1. - smoothstep(.55, 1., fallen)));
  // Where they land the water is white, and calms on its way out.
  float u = clamp(dot(p - foot.xy, along) / max(1e-5, dot(along, along)), -.06, 1.06), away = length(p - foot.xy - u * along);
  float churn = noise(p * 5.1 + places.xy * 1.6) + .5 * noise(p * 11. + places.xy * 2.7);
  foam = max(foam, landing * smoothstep(.0, .22, 1.12 * exp(-away * away * 3.1) + .56 * (churn - .78)));
  c = mix(c, foamy, clamp(foam, 0., 1.) * .94);
  // The name of the window lies in the water, a little darker than it.
  c = mix(c, calmInk, .32 * texture(letters, vec2(gl_FragCoord.x, height - gl_FragCoord.y) / vec2(textureSize(letters, 0))).a);
  color = vec4(c, 1.);
}`

/** One line for each instance, from a table of points. */
export const lineVertex = `#version 300 es
precision highp float;
uniform highp sampler2D points;  // pixels, which phones would round otherwise
uniform vec4 box;   // width and height of the page, pixels of the canvas to one of the page, how many times as wide
out vec3 ink;       // across the line and half its width in pixels of the canvas, how fast the water is
vec4 at(int n) { return texelFetch(points, ivec2(clamp(n, 0, ${linePoints - 1}), gl_InstanceID), 0); }
void main() {
  int n = gl_VertexID >> 1;
  vec4 here = at(n);
  vec2 along = at(n - 1).xy - at(n + 1).xy;
  float side = float(gl_VertexID & 1) * 2. - 1., half_ = .5 * here.z * box.w, reach = half_ + .7 / box.z;
  vec2 normal = length(along) > 1e-4 ? normalize(vec2(-along.y, along.x)) : vec2(1, 0);
  // The ends are round enough at this size with half a width more.
  vec2 cap = length(along) > 1e-4 ? normalize(along) * (n == 0 ? .5 : 0.) * half_ : vec2(0);
  vec2 page = here.xy + cap + normal * side * reach;
  ink = vec3(side * reach * box.z, half_ * box.z, here.w);
  gl_Position = vec4(page.x / box.x * 2. - 1., 1. - page.y / box.y * 2., 0, 1);
}`
export const lineFragment = `#version 300 es
precision highp float;
uniform sampler2D letters;
uniform float inside;  // 1 draws only in the letters
in vec3 ink;
out vec4 color;
${inks}
void main() {
  float cover = clamp(ink.y - abs(ink.x) + .5, 0., 1.) * clamp(ink.y * 1.6, 0., 1.);
  vec2 size = vec2(textureSize(letters, 0));
  if (inside > 0.) cover *= texture(letters, vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size).a;
  vec4 line = ink.z > 1.5 ? vec4(foamy, .92) : vec4(mix(calmInk, fastInk, max(inside, clamp(ink.z * 1.5, 0., 1.))), .50 + .26 * ink.z);
  float a = cover * line.a;
  color = vec4(line.rgb * a, a);
}`
