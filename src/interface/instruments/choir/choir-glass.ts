// Three fixed panes share the same tracery. Light and the slider move
// independently of the drawing, so a sustained note never repaints the glass.
type Pigment = string | CanvasGradient
type Pane = 0 | 1 | 2
const panes = [
  ['#063445', '#0a82a1', '#4cdbcf', '#b5ffeb', '#9f4036', '#fcb565'],
  ['#530e36', '#bc2b4f', '#ff8048', '#ffdf86', '#db6744', '#ffe19a'],
  ['#24164d', '#5140b9', '#b479ef', '#e6c2ff', '#e88861', '#fff1c3'],
] as const
const lead = '#130e22'
const gold = '#ffc564'
const ivory = '#fff0ac'

export function paintGlass(canvas: HTMLCanvasElement, pane: Pane) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const g = ctx
  const [deep, jewel, gleam, light, cheek, skin] = panes[pane]
  g.scale(canvas.width / 240, canvas.height / 300)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  function glass(shape: string | Path2D, fill: Pigment | null, stroke: Pigment = lead, width = 2.4) {
    const p = typeof shape === 'string' ? new Path2D(shape) : shape
    if (fill) { g.fillStyle = fill; g.fill(p) }
    if (width) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(p) }
  }
  function seam(d: string, ink: Pigment = lead, w = 1.7) { glass(d, null, ink, w) }
  function circle(x: number, y: number, r: number, color: Pigment, stroke: Pigment = lead, w = 1.8) {
    const path = new Path2D()
    path.arc(x, y, r, 0, 2 * Math.PI)
    glass(path, color, stroke, w)
  }
  function fade(x: number, y: number, u: number, v: number, ...stops: string[]) {
    const gradient = g.createLinearGradient(x, y, u, v)
    stops.forEach((stop, i) => { gradient.addColorStop(i / (stops.length - 1), stop) })
    return gradient
  }
  function mirror(paint: () => void) {
    paint()
    g.save()
    g.translate(240, 0)
    g.scale(-1, 1)
    paint()
    g.restore()
  }
  function star(x: number, y: number, size: number) {
    g.save()
    g.translate(x, y)
    g.scale(size / 10, size / 10)
    glass('M0 -16 Q1 -2 9 0 Q1 2 0 16 Q-1 2 -9 0 Q-1 -2 0 -16', ivory, '#853530', 1.1)
    g.restore()
  }
  const foil = fade(0, 4, 0, 279, '#bd6e2c', ivory, '#bd7631', gold, ivory, '#a55329')
  const cloak = fade(0, 194, 0, 306, light, jewel, deep)
  const hair = fade(0, 90, 0, 237, deep, '#1a1127', '#100f24')

  // Lancet with narrow courses of gold, coloured quarries and an eight-point finial.
  glass('M0 0H240V300H0Z', fade(0, 0, 0, 255, lead, deep, jewel, deep))
  mirror(() => {
    glass('M2 141V2H109Q12 49 2 141Z', deep, lead, 3.5)
    glass('M5 87V5H70Q25 25 5 87Z', jewel, lead, 3)
    glass('M7 41V7H42Q18 16 7 41Z', gleam, lead, 2)
    seam('M0 120L46 54L65 34L135 0 M13 162L49 195L2 222L47 243L0 264', lead, 3)
    glass('M2 300V155Q2 49 120 2V12Q14 65 14 156V300Z', foil)
    glass('M14 300V156Q14 65 120 12V21Q23 70 23 156V300Z', jewel)
    seam('M8 300V157Q8 57 120 6M23 155Q23 70 120 21', lead, 1.4)
    seam('M17 94L36 100M48 44L64 60M79 23L89 38M0 158H28M0 205H35', lead, 3)
    glass('M20 253Q56 233 47 179Q21 192 20 253Z', gleam)
    glass('M20 251Q28 218 47 205Q52 233 20 251Z', jewel)
    for (const [x, y] of [[7, 197], [14, 110], [90, 22], [47, 53]] as const)
      circle(x, y, 4.2, light)
  })
  // Contrasting radial pieces leave a bright ring behind the silhouette.
  circle(120, 154, 98, foil, lead, 3.8)
  circle(120, 154, 92, jewel, lead, 2.2)
  g.save()
  g.translate(120, 154)
  const rim = fade(0, -90, 0, -48, light, jewel, deep)
  for (let i = 0; i < 32; i++) {
    glass('M-8.9 -90L0 -58L8.9 -90Q0 -92 -8.9 -90Z', i % 2 ? gleam : rim, lead, 1.6)
    if (!(i % 2)) glass('M0 -91L6 -80L0 -73L-6 -80Z', gold, lead, 1.5)
    g.rotate(Math.PI / 16)
  }
  g.restore()
  circle(120, 154, 75, foil)
  circle(120, 154, 70, gold)
  g.save()
  g.translate(120, 154)
  for (let i = 0; i < 28; i++) {
    glass('M0 -17L-8 -69Q0 -71 8 -69Z', i % 2 ? '#ec8337' : ivory, '#a43d29', 1)
    g.rotate(Math.PI / 14)
  }
  g.restore()
  glass('M120 7Q128 30 143 40Q127 49 120 70Q113 49 97 40Q112 30 120 7Z', jewel)
  glass('M120 18L135 40L120 60L105 40Z', deep, gold, 1.2)
  star(120, 40, 10)
  mirror(() => {
    seam('M56 83Q79 56 101 41L65 57L56 83', lead, 2)
    star(72, 56, 5)
    star(32, 101, 4)
    star(35, 204, 6)
  })

  function alto() {
    glass('M22 278Q29 222 55 191C45 141 61 88 120 88S192 141 185 191Q211 222 218 278Z', hair, lead, 4)
    mirror(() => {
      glass('M119 91C47 98 81 160 49 209Q35 229 36 258C30 229 59 201 56 156Q56 105 119 91Z', jewel)
      seam('M111 95Q69 111 67 160T46 228', gleam, 1.5)
      seam('M77 150Q82 208 57 242M69 194Q61 231 45 249', gold, 1.1)
    })
    glass('M102 182Q108 218 80 231L120 282L160 231Q132 218 138 182Z', fade(116, 204, 122, 243, '#95302b', cheek, skin))
    glass('M73 144Q70 104 120 105Q170 104 167 144L160 175Q143 211 120 211Q97 211 80 175Z',
      fade(91, 144, 148, 180, cheek, skin, '#ffc679'), lead, 3.5)
    mirror(() => {
      glass('M79 145Q111 127 120 111Q78 116 79 145Z', '#ad4132', lead, 0)
      glass('M78 147Q84 183 117 210Q80 195 78 147Z', cheek, lead, 0)
      glass('M68 165C57 118 91 85 120 91V110Q89 130 75 158L76 181Z', hair, lead, 3)
      seam('M69 148Q79 120 120 99M73 131Q82 111 108 99', '#a55739', 1.9)
      glass('M74 137Q88 122 120 96V106Q88 127 74 137Z', foil, lead, 1.8)
      glass('M109 148Q96 137 83 146Q95 132 109 148Z', lead, lead, 1.1)
      glass('M85 151Q96 159 108 151Q95 163 85 151Z', lead, lead, 1.1)
      seam('M87 153L83 152M89 155L85 155', lead, 1)
      seam('M88 160Q96 165 103 159', cheek, 1.6)
      glass('M73 164Q62 170 73 180Q84 170 73 164Z', foil)
      glass('M73 179C70 187 62 198 73 202C84 198 76 187 73 179Z', gleam, gold, 1.5)
      circle(73, 173, 2.6, light, lead, 0)
    })
    glass('M120 91L130 104L120 119L110 104Z', gold, lead, 2.5)
    glass('M120 97L124 104L120 112L116 104Z', jewel, lead, 1)
    seam('M115 149L112 164L118 167M122 167L126 165', '#8b392c', 1.8)
    seam('M120 148L118 161', ivory, 2.5)
    glass('M106 182Q110 172 120 175Q130 172 134 182Q130 197 120 197Q110 197 106 182Z', '#ca3139', '#7e2628', 1.7)
    glass('M109 182Q120 173 131 182Q128 192 120 192Q112 192 109 182Z', lead, lead, 1.2)
    seam('M115 194Q120 196 125 194', '#ffb783', 1.5)
    mirror(() => {
      glass('M9 300Q21 238 87 220L120 267V300Z', cloak, lead, 3.5)
      glass('M65 231L88 216L120 244V270Z', foil)
      glass('M89 225L120 255V263Z', jewel, lead, 1.3)
      seam('M27 300Q50 259 64 252Q61 277 84 300M38 248L74 244Q93 270 118 276L81 300', lead, 3)
      seam('M77 247Q81 266 110 278', gleam, 3)
    })
    glass('M120 236L137 256L120 278L103 256Z', foil)
    glass('M120 244L130 256L120 269L110 256Z', deep)
    star(120, 255, 6)
  }

  function profile(low: boolean) {
    // The head tips up towards the centre pane. The outside voices round
    // and spread their lips differently at the two ends of the vowel rail.
    if (!low) {
      glass('M25 276C4 230 58 214 54 173Q83 87 128 101Q190 150 166 209Q187 214 190 266Z', hair, lead, 3.8)
      glass('M81 159C92 225 11 228 40 269C-1 228 82 204 61 155Z', jewel)
      seam('M71 180C62 222 29 212 32 253M90 197Q88 215 53 250', gleam, 1.4)
    }
    glass('M88 185L77 222L123 279L157 229Q130 212 145 175Z', fade(98, 190, 154, 236, '#913537', cheek, skin))
    g.save()
    g.translate(118, 155)
    g.rotate(low ? -.21 : -.31)
    g.translate(-118, -155)
    glass('M80 168Q51 125 95 104Q148 79 165 126Q171 136 167 143L184 160Q187 163 174 165L173 170L166 176L171 187Q170 208 151 203L120 194L89 172Z',
      fade(91, 153, 167, 138, cheek, low ? '#e67842' : '#ffbd7b', skin), lead, 3.2)
    glass('M116 159Q133 193 160 203Q131 195 101 180Z', '#a43d32', lead, 0)
    glass('M149 131L163 130L171 151L161 143Z', skin, lead, 0)
    seam('M134 154Q147 164 156 153M165 163L170 162', '#8a362b', 1.8)
    glass('M129 139Q145 126 158 137Q144 132 129 139Z', lead, lead, 1.4)
    glass('M135 144Q149 149 160 140Q150 155 135 144Z', lead, lead, 1.8)
    seam('M155 145L161 144M151 147L158 148', lead, 1.2)
    if (low) {
      glass('M102 155Q141 192 162 185L172 190Q173 211 156 214Q130 210 111 196L94 168Z', hair)
      seam('M112 178Q133 200 157 202M130 201L148 207', jewel, 2)
      glass('M161 177Q164 168 173 168L179 172L173 177L179 183L171 188Q161 188 161 177Z', '#c14337', lead, 1.8)
      glass('M164 177Q165 172 175 173L175 182Q166 184 164 177Z', lead)
    } else {
      glass('M146 175Q153 173 172 168L177 172L169 177L173 182Q162 188 146 175Z', '#df4c52', '#8c3336', 1.6)
      glass('M148 175L175 173L169 179Q159 181 148 175Z', lead, lead, 1)
      seam('M155 175L171 174', ivory, 1.5)
    }
    if (low) {
      glass('M75 188C54 177 45 151 61 136Q53 114 75 110Q79 89 99 94Q121 77 138 92Q161 88 168 112Q158 132 134 116L113 151L109 169L89 174Z', hair, lead, 3.8)
      seam('M62 143Q73 129 87 137Q87 122 102 122Q104 105 119 109Q127 94 146 105M65 156Q69 149 80 147M80 113Q86 103 99 107', jewel, 3.4)
      seam('M103 121Q109 112 119 116M126 105Q137 101 145 111M72 130L83 121', gleam, 1.6)
      glass('M62 166Q88 150 109 151L110 157Q92 156 65 175Z', foil)
    } else {
      glass('M59 202C96 165 29 145 82 105Q124 72 163 116Q134 110 109 151L93 178Z', hair, lead, 3)
      glass('M66 184Q59 121 144 105Q97 123 92 164Z', jewel)
      seam('M76 136Q106 96 133 101M65 152Q75 111 107 103M66 188Q77 137 120 122', gleam, 1.7)
      glass('M68 169Q102 108 154 108Q113 116 73 183Z', foil)
      star(107, 130, 6)
    }
    glass('M109 169C102 151 85 156 92 173Q97 188 108 177Z', cheek, lead, 2)
    seam('M104 173Q96 160 96 171', '#7e222a', 1.9)
    circle(102, 181, 4.5, foil)
    if (!low) {
      glass('M102 185L108 201L102 218L96 201Z', light, gold, 1.9)
      seam('M102 185V218', jewel, 1.7)
    }
    g.restore()
    glass('M11 300Q12 239 79 210Q103 233 153 223Q176 232 225 300Z', cloak, lead, 3.8)
    glass('M63 215L78 205Q106 230 145 220L157 234Q94 238 63 215Z', foil)
    glass('M103 231Q120 250 166 260L143 270Q111 251 103 231Z', light)
    glass('M57 224Q80 260 115 269L76 280Q58 261 57 224Z', gleam)
    seam('M19 299Q36 264 50 254Q51 277 78 300M141 236L165 262L203 277M89 265L113 300M42 233L61 242', lead, 3.2)
    glass('M111 226L126 238L115 254L101 239Z', deep, foil, 2.2)
    star(113, 239, 6)
  }
  if (pane === 2) { g.translate(240, 0); g.scale(-1, 1) }
  if (pane === 1) alto()
  else profile(pane === 0)
  // Small imperfections in the glass are static. Avoid using the global
  // random stream which also chooses the next singer's pan and timing.
  let seed = 71 + pane
  function scatter() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
  for (let i = 0; i < 820; i++) {
    const x = scatter() * 240, y = scatter() * 300
    const w = scatter() * 13, h = scatter() * 9
    g.fillStyle = i % 2 ? '#ffd69b13' : '#250b3017'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x - w, y + h)
    g.lineTo(x + w, y - 0.6 * h)
    g.fill()
  }
  const sun = g.createRadialGradient(123, 87, 7, 123, 96, 183)
  sun.addColorStop(0, '#ffcf5450')
  sun.addColorStop(.56, '#ffffff00')
  sun.addColorStop(1, '#0709239e')
  g.fillStyle = sun
  g.fillRect(0, 0, 240, 300)
}
