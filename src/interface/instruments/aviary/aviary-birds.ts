// Side portraits on a 200-unit-high plate, looking inward from each edge.
// Shared feather strokes follow the wing rather than the display resolution.
export function plumage(c: CanvasRenderingContext2D) {
  type Ink = CanvasGradient | string
  function shade(x: number, y: number, u: number, v: number, ...colors: string[]) {
    const wash = c.createLinearGradient(x, y, u, v)
    for (const [i, color] of colors.entries()) wash.addColorStop(i / (colors.length - 1), color)
    return wash
  }
  function body(d: string, fill: Ink) {
    const p = new Path2D(d)
    c.fillStyle = fill
    c.fill(p)
    return p
  }
  function stroke(d: string, color: Ink, width = 1) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(new Path2D(d))
  }
  function spot(x: number, y: number, size: number, color: Ink) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, size, 0, Math.PI * 2)
    c.fill()
  }
  function eye(x: number, y: number, iris: string) {
    spot(x, y, 7.8, '#15122b')
    spot(x, y, 6.5, iris)
    spot(x + 0.4, y - 0.4, 5.2, '#0b0817')
    spot(x + 2, y - 2.5, 1.65, '#fffffc')
    spot(x - 2.7, y + 2.2, 0.72, '#88d9fe')
  }
  function down(mask: Path2D, angle: number, light: string, dark: string) {
    c.save()
    c.clip(mask)
    c.translate(92, 85)
    c.rotate(angle)
    const shadow = new Path2D(), glints = new Path2D()
    for (let i = 0; i < 900; i++) {
      const x = (i * 37.137 % 182) - 91
      const y = (i * 95.27 % 158) - 79
      const p = i % 3 === 0 ? shadow : glints
      p.moveTo(x, y)
      p.quadraticCurveTo(x + 1, y + 5, x + 0.05 * x, y + 6 + i % 9)
      p.lineTo(x - 0.9, y + 3)
      p.closePath()
    }
    c.fillStyle = dark
    c.fill(shadow)
    c.fillStyle = light
    c.fill(glints)
    c.restore()
  }
  const barbs = new Path2D()
  for (let i = 10; i < 46; i += 5) {
    barbs.moveTo(-7, i - 2)
    barbs.lineTo(-2, i + 5)
    barbs.moveTo(1, i + 4)
    barbs.lineTo(8, i - 2)
  }
  function feather(x: number, y: number, angle: number, length: number, breadth: number, colors: string[]) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(breadth / 20, length / 60)
    body('M0 0C-8 2 -16 30 -3 55Q0 62 4 58C14 48 11 10 0 0Z', shade(-9, 33, 11, 30, ...colors))
    body('M0 2Q-3 19 1 56Q-5 23 0 2', '#fff6d880')
    stroke('M1 56Q9 52 9 34', '#f8ffca54', 0.85)
    c.strokeStyle = '#fff8de35'
    c.lineWidth = 0.64
    c.stroke(barbs)
    c.restore()
  }
  function toucan() {
    const back = body('M-24 214C-1 164 10 109 42 76C46 33 83 3 125 31L144 78Q151 140 93 173L56 199Z',
      shade(106, 26, 67, 178, '#326393', '#18213f', '#08172f', '#010d18', '#162548'))
    down(back, 0.58, '#5cd4ed27', '#01102549')
    stroke('M27 98Q36 83 42 76C46 33 83 3 125 31', '#b0eecc80', 1.6)
    const bib = body('M57 56C64 43 81 36 101 35L117 35L137 70Q156 120 104 162Q113 144 93 125C74 94 54 93 57 56',
      shade(67, 118, 134, 64, '#de401c', '#ff9b01', '#ffdf23', '#fff8a4'))
    down(bib, 0.16, '#fff8bf42', '#ea3e0931')
    body('M69 88C92 105 96 120 104 120Q116 122 132 107C109 130 103 129 69 88', '#ff8c091f')
    body('M68 52Q83 35 116 36L124 65Q109 52 95 64Q78 69 68 52', shade(92, 35, 94, 69, '#196348', '#88e974', '#2fad83'))
    spot(90, 51, 11.1, '#6fede8')
    spot(90, 51, 9.3, '#12baca')
    eye(90, 51, '#352d3d')
    stroke('M74 53Q80 32 105 43', '#19465a', 1.6)
    // A dark ridge separates the bill from the yellow throat.
    body('M108 29C135 17 195 18 226 42Q249 59 237 86Q190 64 125 80Q104 61 108 29', '#090e21')
    const bill = body('M115 28C154 14 211 26 231 48Q245 64 237 85Q197 65 133 77Q118 60 115 28',
      shade(168, 19, 172, 77, '#ffff8f', '#d5f044', '#6dc947', '#11965d', '#c0f29b'))
    c.save()
    c.clip(bill)
    body('M116 27Q190 -9 229 43C182 26 169 60 118 46Z', shade(155, 23, 162, 53, '#ffa422', '#f55a00', '#fe8000'))
    body('M201 52Q205 25 241 31L250 92L227 88Q211 55 215 42', shade(217, 39, 245, 75, '#fd3f11', '#e21434', '#8c0c35', '#340725'))
    body('M119 22L130 75L142 78L128 24Z', '#fffab421')
    body('M115 15Q137 65 157 77L118 77Z', '#0f642657')
    body('M146 20Q187 16 222 40Q184 27 146 27', '#fff27560')
    stroke('M108 36C130 16 207 22 233 50', '#fffaab', 2.15)
    stroke('M136 78L204 68', '#62e3dc', 9.8)
    stroke('M108 56C144 68 193 47 239 82', '#0e3226', 1.8)
    stroke('M117 54C145 66 194 45 237 80', '#ffffad90', 0.9)
    for (let i = 0; i < 15; i++) {
      const u = 132 + i * 4.8
      const y = 60 + (u - 142) ** 2 * 0.0011
      stroke(`M${u} ${y}l1 3`, '#12352475', 0.8)
    }
    c.restore()
    body('M-20 224Q3 110 47 90C73 75 99 108 83 148C70 180 36 207 17 214Z',
      shade(42, 89, 83, 150, '#225f84', '#080f26', '#0e2041'))
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        const color = row === 2 ? ['#08163a','#327b98','#15507a','#041a33'] : ['#020d24','#152154','#263f74','#031025']
        feather(18 + i * 13 + row * 6, 138 - 22 * row + i * 4, 0.5 + i * 0.03, 85 - row * 24, 20, color)
      }
    }
    body('M23 107C36 73 84 70 90 118Q51 98 23 107', shade(48, 86, 60, 111, '#3586a2', '#121745', '#0b1a3600'))
    stroke('M21 109Q30 87 53 84', '#72decb9f', 1.6)
  }
  function macaw() {
    const breast = body('M-18 209Q15 129 57 99C41 49 80 2 135 17Q157 23 176 45Q195 100 146 177L104 208Z',
      shade(69, 47, 163, 112, '#8a1020', '#ed192d', '#fd4323', '#e31626', '#ff6916'))
    down(breast, 0.27, '#ffffaf36', '#a5102640')
    stroke('M68 36Q106 -11 170 37', '#ffdc7885', 1.8)
    // Dark lower mandible, then ivory upper hook.
    body('M144 70Q199 53 211 87L199 119Q193 130 179 128Q157 117 144 70', shade(161, 118, 200, 89, '#0e0e20','#373148','#14131e','#050b19'))
    stroke('M173 118Q192 141 199 114', '#898595', 1.4)
    body('M165 44C212 46 231 91 214 116Q210 124 200 130Q208 101 187 96Q158 89 165 44',
      shade(194, 45, 213, 119, '#fff7ba','#ffedc9','#d9c094','#af8164','#3c2f39'))
    body('M174 75C180 85 208 89 206 119Q204 93 181 93L167 75Z', '#221e2b')
    stroke('M169 46Q223 60 219 97', '#fff4e087', 2.2)
    stroke('M181 52Q187 57 187 62', '#876554', 2.2)
    stroke('M195 68Q211 82 211 103', '#fffaff88', 0.9)
    const cheek = body('M95 59Q98 31 132 33Q164 30 176 50Q169 67 181 83Q149 98 127 84Q111 78 95 59',
      shade(138, 34, 136, 90, '#edb579', '#fff0d3', '#fffceb', '#fbbd94'))
    c.save()
    c.clip(cheek)
    for (let i = 0; i < 6; i++) {
      c.lineWidth = 1.3
      c.strokeStyle = '#953338'
      c.setLineDash([3.2, 2.4, 1.7, 2.9])
      c.stroke(new Path2D(`M94 ${43 + i * 5}Q144 ${48 + i * 10} 177 ${42 + i * 9}`))
    }
    c.restore()
    spot(142, 54, 11.8, '#ffeed6')
    spot(142, 54, 10.4, '#8d3327')
    eye(142, 54, '#ffcb49')
    body('M101 31C116 15 160 19 175 47Q142 25 103 40', shade(151, 22, 143, 40, '#ff8730','#f5271a','#de1724'))
    body('M113 132Q151 157 164 107Q145 173 113 143', '#ffba2931')
    body('M-23 206Q22 66 92 80Q149 124 102 212Z', shade(49, 88, 87, 187, '#a9121b','#a90e21','#6c0e28'))
    const bands = [
      ['#062157','#0548a6','#0472db','#111342'],
      ['#051343','#026bdd','#00bdde','#093680'],
      ['#053831','#01915d','#8bcd20','#0b5345'],
      ['#ad4508','#ffb405','#ffed41','#e1640d'],
      ['#910620','#f6161c','#ff6526','#bd0c1d'],
    ]
    for (const [row, color] of bands.entries()) {
      for (let i = 0; i < 8; i++) {
        feather(15 + i * 13 + row * 5, 149 - row * 17 + i * i * 0.64, 0.86 - i * 0.056, 78 - row * 10, 23 - row, color)
      }
    }
    const shoulder = body('M27 120C43 69 114 58 132 125Q70 97 27 120', shade(66, 82, 65, 117, '#ff7c27','#ed2022','#ba072500'))
    down(shoulder, 0.67, '#ffbf3045', '#65092a30')
    stroke('M37 102Q55 81 78 79', '#ffb64999', 1.5)
  }
  return { toucan, macaw }
}
