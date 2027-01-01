import surface from './altar.wgsl'
import { altarMarks } from '@waterfallsim/studio/scene/altar'
import { inscriptions, outerRadius } from '@waterfallsim/studio/scene/altar-glyphs'

// Generate only from fixed numerical glyph data at module load. No scene
// strings enter a shader. Every material and engraving shares one pipeline.
const point = (x: number, y: number) => `${Number(x.toFixed(7))},${Number(y.toFixed(7))}`
const inverted = altarMarks.indexOf('Inverted star')
const shapes = altarMarks.map((mark, id) => {
  if (id === inverted) return ''
  const { lines, rings } = inscriptions[mark]
  // Keep the strokes unrolled. Pass the origin and delta as numbers so the
  // projection and distance update are written just once in the shader.
  const strokes = lines.map(([a, b]) => `d=altarLine(d,p,${point(...a)},${point(b[0] - a[0], b[1] - a[1])});`)
  const circles = rings.slice(1).map(([x, y, r]) => `d=min(d,abs(length(p-vec2f(${point(x, y)}))-${r}));`)
  return `case ${id}: {
    ${[...circles, ...strokes].join('\n')}
  }`
})

export const altarShader = `
const ALTAR_RADIUS = ${outerRadius};
const ALTAR_PENTAGRAM = ${inverted};

fn altarLine(d: f32, p: vec2f, x: f32, y: f32, dx: f32, dy: f32) -> f32 {
  let q = p - vec2f(x, y);
  let line = vec2f(dx, dy);
  return min(d, length(q - line * sat(dot(q, line) / dot(line, line))));
}

fn altarDistance(q: vec2f) -> f32 {
  let flip = i32(g.altarCut.x) == ALTAR_PENTAGRAM;
  let p = select(q, -q, flip);
  var d = select(abs(length(p) - ALTAR_RADIUS), 1e4, flip);
  switch select(i32(g.altarCut.x), 0, flip) {
    ${shapes.join('\n')}
    default: {}
  }
  return d;
}
${surface}
`
