import surface from './altar.wgsl'
import { altarMarks } from '../sim/altar'
import { inscriptions, outerRadius } from '../sim/altar-glyphs'

// Generate only from fixed numerical glyph data at module load. No scene
// strings enter a shader. Every material and engraving shares one pipeline.
const point = (x: number, y: number) => `vec2f(${Number(x.toFixed(7))},${Number(y.toFixed(7))})`
const inverted = altarMarks.indexOf('Inverted star')
const shapes = altarMarks.map((mark, id) => {
  if (id === inverted) return ''
  const { lines, rings } = inscriptions[mark]
  const carve = (distance: string) => `d=min(d,${distance});`
  return `case ${id}: {
    ${rings
      .slice(1)
      .map(([x, y, r]) => carve(`abs(length(p-${point(x, y)})-${r})`))
      .join('\n')}
    ${lines.map(([a, b]) => carve(`altarLine(p-${point(...a)},${point(b[0] - a[0], b[1] - a[1])})`)).join('\n')}
  }`
})

export const altarShader = `
const ALTAR_RADIUS = ${outerRadius};
const ALTAR_PENTAGRAM = ${inverted};

fn altarLine(q: vec2f, line: vec2f) -> f32 {
  return length(q - line * sat(dot(q, line) / dot(line, line)));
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
