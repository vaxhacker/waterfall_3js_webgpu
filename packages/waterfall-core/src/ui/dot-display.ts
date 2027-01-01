// Five columns of eight dots per letter, as two hexadecimal digits each.
const font = new Map(('03E5149453E 100427F4000 24261514946 32141454B31 41814127F10 52745454539 63C4A494930 70171090503 83649494936 9064949291E ' +
  'A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I00417F4100 J2040413F01 ' +
  'K7F08142241 L7F40404040 M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931 T01017F0101 ' +
  'U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0708700807 Z6151494543 a2054545478 b7F48444438 c3844444420 d384444487F ' +
  'e3854545418 f087E090102 g18A4A4A47C h7F08040478 i00447D4000 j2040443D00 k7F10284400 l00417F4000 m7C04180478 n7C08040478 ' +
  'o3844444438 pFC24242418 q18242424FC r7C08040408 s4854545420 t043F444020 u3C4040207C v1C2040201C w3C4030403C x4428102844 ' +
  'y1CA0A0A07C z4464544C44 #147F147F14 %2313086462 -0808080808 .0060600000 _0000000000').split(' ').map(entry =>
  [entry[0]!, [1, 3, 5, 7, 9].map(i => parseInt(entry.slice(i, i + 2), 16))] as const))
const blank = [0, 0, 0, 0, 0]

/** A backlit character display with square dots, set with text and boxes and
 * then painted in one go. */
export class DotDisplay {
  private readonly dots: Uint8Array
  constructor(readonly width: number, readonly height: number) {
    this.dots = new Uint8Array(width * height)
  }
  dot(x: number, y: number, on = true) {
    x = Math.floor(x)
    y = Math.floor(y)
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.dots[y * this.width + x] = Number(on)
  }
  box(x: number, y: number, width: number, height: number, on = true) {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.dot(x + i, y + j, on)
  }
  /** Width of a text in dots. */
  measure(text: string) {
    let width = -1
    for (const letter of text) width += letter === ' ' ? 4 : 6
    return width
  }
  text(text: string, x: number, y: number, on = true) {
    for (const letter of text) {
      const columns = font.get(letter) ?? blank
      columns.forEach((bits, i) => {
        for (let j = 0; j < 8; j++) if (bits >> j & 1) this.dot(x + i, y + j, on)
      })
      x += letter === ' ' ? 4 : 6
    }
  }
  /** Join each column to the one before, so a steep curve has no holes. */
  curve(x: number, width: number, y: (at: number) => number, show: (x: number, y: number) => boolean = () => true) {
    let last: number | undefined
    for (let i = 0; i < width; i++) {
      const next = Math.round(y(i)), from = last ?? next
      for (let j = Math.min(next, from); j <= Math.max(next, from); j++) if (show(i, j)) this.dot(x + i, j)
      last = next
    }
  }
  paint(canvas: HTMLCanvasElement, scale = 4) {
    const { width, height, dots } = this, w = width * scale, h = height * scale
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const light = ctx.createLinearGradient(0, 0, w, h)
    light.addColorStop(0, '#5fe9d2')
    light.addColorStop(0.45, '#4bdcc6')
    light.addColorStop(1, '#2fbdb0')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0, 70, 72, .1)'
    for (let x = 0; x < width; x++) ctx.fillRect(x * scale + scale - 1, 0, 1, h)
    for (let y = 0; y < height; y++) ctx.fillRect(0, y * scale + scale - 1, w, 1)
    // Every dark dot throws a soft shadow on the light behind it.
    for (const [ink, shift, size] of [['rgba(0, 60, 66, .2)', 1, scale], ['#052a30', 0, scale - 0.5]] as const) {
      ctx.fillStyle = ink
      dots.forEach((on, i) => {
        if (on) ctx.fillRect(i % width * scale + shift, Math.floor(i / width) * scale + shift, size, size)
      })
    }
  }
}
