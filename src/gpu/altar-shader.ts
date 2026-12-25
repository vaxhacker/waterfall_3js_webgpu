import surface from './altar.wgsl'
import { altarMarks } from '../sim/altar'
import { inscriptions, outerRadius } from '../sim/altar-glyphs'

// Generate only from fixed numerical glyph data at module load. No scene
// strings enter a shader. Every material and engraving shares one pipeline.
const point = (x: number, y: number) => `vec2f(${x.toFixed(7)},${y.toFixed(7)})`
const shapes = altarMarks.map((mark, id) => {
  const { lines, rings } = inscriptions[mark]
  const carve = (distance: string) => `d=min(d,${distance});`
  return `case ${id}: {
    ${rings.slice(1).map(([x, y, r]) => carve(`abs(length(p-${point(x,y)})-${r})`)).join('\n')}
    ${lines.map(([a,b]) => carve(`altarLine(p-${point(...a)},${point(b[0]-a[0],b[1]-a[1])})`)).join('\n')}
  }`
})

export const altarShader = `
const ALTAR_RADIUS=${outerRadius};

fn altarLine(q:vec2f,line:vec2f)->f32{
  return length(q-line*sat(dot(q,line)/dot(line,line)));
}

fn altarDistance(p:vec2f)->f32{
  var d=abs(length(p)-ALTAR_RADIUS);
  switch i32(g.altarCut.x) {
    ${shapes.join('\n')}
    default: {}
  }
  return d;
}
${surface}
`
