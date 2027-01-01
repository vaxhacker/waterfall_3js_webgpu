import { svg } from 'lit'

// Original double-Gauss section. Coordinates describe vertex, edge sag,
// semi-diameter and the refractive index after each interface. Axial
// distances are expanded for legibility, including the thin cemented pair.
const glass = [
  [0, 18, 56, 1.72], [24, 3, 56, 1],
  [32, 18, 49, 1.67], [52, 5, 49, 1],
  [62, 6, 42, 1.67], [73, 20, 42, 1],
  [103, 0, 39, 1],
  [133, -20, 42, 1.67], [146, -3, 42, 1.74], [168, -17, 42, 1],
  [181, -7, 45, 1.68], [199, -16, 45, 1],
  [213, 5, 39, 1.59], [229, -3, 39, 1],
] as const
const stop = 6
const interfaces = [[0, 1], [2, 3], [4, 5], [7, 8], [8, 9], [10, 11], [12, 13]] as const
const elements = interfaces.map(([front, back]) => {
  const [x1, s1, h] = glass[front]
  const [x2, s2] = glass[back]
  return `M${x1+s1} ${-h}Q${x1-s1} 0 ${x1+s1} ${h}H${x2+s2}Q${x2-s2} 0 ${x2+s2} ${-h}Z`
})

// First-order transfer in (height, n · slope). The axial enlargement is
// √2.5, so the vertex curvature of each parabola is divided by 2.5.
function trace(height: number, slope: number) {
  let x = 0, index = 1
  const heights = glass.map(([vertex, sag, semi, next]) => {
    // The stored slope is n times the small ray angle, so traveling a distance d
    // changes height by d × slope / n. At the next glass boundary the height stays
    // fixed and the change in slope is −height × Δn × curvature.
    height += (vertex - x) * slope / index
    slope -= height * (next - index) * 2 * sag / (semi * semi * 2.5)
    x = vertex
    index = next
    return height
  })
  const at = (surface: number) => {
    const value = heights[surface]
    if (value === undefined) throw new RangeError('Unknown optical surface')
    return value
  }
  return { at, height, slope }
}

const parallel = trace(1, 0)
const unitSlope = trace(0, 1)
// Every ray is a sum of these two input rays scaled by its initial height and
// slope. A parallel ray at unit height exits with slope −1/f. The second ray tells
// us where the front principal plane sits relative to the first vertex.
const focal = -1 / parallel.slope
const principal = focal * (1 - unitSlope.slope)
// The chief ray crosses the center of the stop. At that surface its height must be
// h × parallel.at(stop) + unitSlope.at(stop) = 0. Solving for h gives the starting
// height for a unit slope.
const chief = trace(-unitSlope.at(stop) / parallel.at(stop), 1)
const fixed = (n: number) => n.toFixed(2)

/** Project a finite object distance into the reference section. A pair of
 * field rays crosses the stop. Marginal rays converge at the film gate.
 * The air spaces outside the barrel are compressed to fit the instrument. */
export function opticalSection(mm: number, sensor: number, focus: number, opening: number) {
  const u = Math.max(focal * 1.001, focus * 1000 * focal / mm)
  const marginal = trace(1, 1 / (u - principal))
  // After the last surface, y(d) = height + d × slope. Setting y = 0 gives the
  // distance to the sharp image. In this drawing a distant object focuses about
  // 97.76 units past the last surface even though f ≈ 200.
  const back = -marginal.height / marginal.slope
  // From 1/u + 1/v = 1/f, the extra image distance (v − f)/f is f/(u − f). At u =
  // 2f the extension is one focal length. The drawing compresses that to 47 units
  // and caps the travel near u = f.
  const extension = focal / (u - focal)
  const left = 59 - Math.min(34, 47 * extension)
  const film = 229 + 73 + Math.min(53, 47 * extension)
  const field = Math.min(33, Math.max(8, 64 * sensor / mm))
  const edge = field / (chief.height + back * chief.slope)
  // At each surface the off-axis ray has already used |edge × chief| of the
  // available radius. Dividing the remainder by the marginal ray's height converts
  // that clearance back to the entrance. The tightest surface limits them all.
  const clear = Math.min(...glass.map((surface, i) =>
    (surface[2] - Math.abs(edge * chief.at(i))) / Math.abs(marginal.at(i))))
  const height = opening * clear * 0.97
  const iris = Math.max(0.5, height * marginal.at(stop))
  function ray(pupil: number, frame: number) {
    const h = pupil * height
    const c = frame * edge
    const y0 = h + c * chief.at(0)
    const slope = h / (u - principal) + c
    const points = glass.map(([x, sag, aperture], i) => {
      const y = h * marginal.at(i) + c * chief.at(i)
      return `${fixed(x + sag * (y / aperture) ** 2)},${fixed(y)}`
    })
    return `${4-left},${fixed(y0 + (4-left)*slope)} ${points.join(' ')} ${fixed(film)},${fixed(frame*field)}`
  }
  const shades = ['#8fd0cd', '#d3eedf', '#85c7c6', '#e3e8d2', '#6ebfbb', '#c7ded9', '#8dcbc6']
  return svg`<svg class="section" viewBox="0 0 400 174" role="img"
    aria-label="Optical section · seven elements in six groups · focus ${focus.toFixed(3)} metres">
    <defs>
      <linearGradient id="cut" x1=".4" y1="0" x2=".6" y2="1">
        <stop stop-color="#d6fff9" stop-opacity=".56"/><stop offset=".13" stop-color="#396e6a" stop-opacity=".26"/>
        <stop offset=".42" stop-color="#152c2f" stop-opacity=".89"/><stop offset=".75" stop-color="#3c8f96" stop-opacity=".24"/>
        <stop offset=".94" stop-color="#a5d9d7" stop-opacity=".6"/><stop offset="1" stop-color="#335453" stop-opacity=".3"/>
      </linearGradient>
      <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <rect width="5" height="5" fill="#263131"/><path d="M1 0v5" stroke="#617370" stroke-width="1.4"/>
      </pattern>
      <pattern id="ground-glass" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M16 0H0V16" fill="none" stroke="#628475" stroke-width=".7" opacity=".42"/>
      </pattern>
      <radialGradient id="beam">
        <stop stop-color="#ffc075" stop-opacity=".22"/><stop offset="1" stop-color="#ffc075" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="spot">
        <stop stop-color="#ffffda"/><stop offset=".22" stop-color="#ffa853" stop-opacity=".9"/>
        <stop offset="1" stop-color="#ff7a24" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="400" height="174" fill="url(#ground-glass)"/>
    <g transform="translate(${left} 87)">
      <path d="M${-left} 0H${400-left}" stroke="#b9c7b8" stroke-dasharray="10 4 2 4" opacity=".56"/>
      <g fill="url(#hatch)" stroke="#a1afa3" stroke-width="1.1">
        ${[-1, 1].map(sign => svg`<g transform="scale(1 ${sign})">
          <path d="M-9 56H30V50H56V43H94V42H169V46H205V40H229V53H245V61H194V70H62V75H12V68H-9Z"/>
          <path d="M-9 62H12V68M66 65H193V60H218M97 45V65M107 45V65M13 72H58" fill="none"/>
          <path d="M-6 56V51H13L17 56M28 56L35 49M201 47L208 40M227 41H235V47H229" fill="#94aaa7"/>
          <path d="M119 60H186M24 63H66V69" fill="none" stroke="#101819" stroke-width="3"/>
          <path d="M103 42V${fixed(iris)}" stroke="#e36f47" stroke-width="3.6"/>
          <path d="M103 41V${fixed(iris)}" stroke="#ffe3b4" stroke-width=".8"/>
          <path d="M-9 55H-15V69H-9M228 52V46H247V65H239V61" fill="#708581"/>
        </g>`)}
      </g>
      ${elements.map((d, i) => svg`<path class="element" d=${d} fill="url(#cut)" stroke=${shades[i]} stroke-width="1.45"/>`)}
      <ellipse cx="100" rx="146" ry=${Math.max(10, iris * 1.9)} fill="url(#beam)"/>
      <g fill="none" opacity=".95">
        ${[-1, 1].map(f => svg`<polyline points=${ray(0, f)} stroke="#74d8d8" stroke-width="1.1"/>`)}
        ${[-1, -0.5, 0, 0.5, 1].map(p => svg`<polyline class="ray" points=${ray(p, 0)}
          stroke=${p ? '#ffb165' : '#ffe6b4'} opacity=${Math.abs(p) === 0.5 ? 0.6 : 1} stroke-width="1.3"/>`)}
      </g>
      <g transform="translate(${film} 0)">
        <path d="M2 -54V54H7V-54Z" fill="url(#hatch)" stroke="#819892"/>
        <path d="M0 -44V44" stroke="#e2ebc7" stroke-width="2.4"/>
        <path d="M-5 -53H12M-5 53H12" stroke="#8b9992" stroke-width="1.2"/>
        <circle r="12" fill="url(#spot)"/>
        <circle r="2.3" fill="#fffbe7"/>
        ${[-field, field].map(y => svg`<circle cy=${y} r="2.5" fill="#92f3dd"/>`)}
      </g>
    </g>
  </svg>`
}
