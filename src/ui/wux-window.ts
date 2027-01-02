export { default as wuxWindowStyles } from './styles/wux-window.css'

type Finish = 'steel' | 'platinum'

// The mask never touches the edge of its image. At fractional scale Chromium
// can blend that clip even if the actual paths are snapped to the pixel grid.
function svg(body: string, view = '') {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" preserveAspectRatio="none" ${view}>${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(source)}")`
}

/** All coordinates in this drawing are integer device pixels. Share the same
 * light and dark masks for both appearances and swap inks when pressed. */
function key(size: number, line: number, gap: number, canvas: number, center: number, close = false) {
  const start = Math.round(center - size / 2)
  const mask = (path: string) =>
    svg(`<path d="${path}"/>`, `viewBox="-${start} -${start} ${canvas} ${canvas}"`)
  const end = size - line
  const top = `M0 0H${size}V${line}H${line}V${end}H0Z`
  const bottom = `M0 ${end}H${end}V${line}H${size}V${size}H0Z`
  const far = size - gap
  if (close) {
    const cut = Math.min(2 * line, Math.floor((far - gap) / 2))
    return [
      mask(`${top}M${gap} ${far}L${far} ${gap}v${cut}L${gap + cut} ${far}Z`),
      mask(`${bottom}M${gap} ${far - cut}L${far - cut} ${gap}H${far}L${gap} ${far}Z`),
    ] as const
  }
  const inside = gap + line
  const edge = far - line
  return [
    mask(`${top}M${gap} ${edge}H${edge}V${inside}H${far}V${far}H${gap}Z`),
    mask(`${bottom}M${gap} ${gap}H${far}V${inside}H${inside}V${edge}H${gap}Z`),
  ] as const
}

function bands(look: Finish, canvas: number, line: number) {
  const [high, low] = look === 'steel' ? ['#7a8a9b', '#556476'] : ['#eeeff1', '#adb0b5']
  const light = Math.max(1, Math.floor(canvas / 20))
  const pitch = light + line
  const pairs = Math.max(1, Math.min(6, Math.floor((canvas - 2) / pitch)))
  const top = Math.floor((canvas - pairs * pitch) / 2)
  const pct = (px: number) => 100 * px / canvas
  const rect = (y: number, h: number, ink: string) =>
    `<rect x="1" y="${pct(y)}%" style="width:calc(100% - 2px)" height="${pct(h)}%" fill="${ink}"/>`
  let rows = rect(top, pairs * pitch, low)
  for (let pair = 0; pair < pairs; pair++) rows += rect(top + pair * pitch, light, high)
  return svg(rows)
}

/** Include wuxWindowStyles on the desktop. Only display scale changes need
 * new artwork. Moving, resizing, focusing and folding are entirely CSS. */
export function wuxWindows(host: HTMLElement) {
  const screen = host.ownerDocument.defaultView
  const coarse = screen?.matchMedia?.('(pointer: coarse)')
  let query: MediaQueryList | undefined
  let current: Finish | undefined
  const draw = () => {
    query?.removeEventListener('change', draw)
    coarse?.removeEventListener('change', draw)
    if (!current) return
    const scale = screen?.devicePixelRatio || 1
    const px = (n: number) => Math.round(n * scale)
    const canvas = Math.max(4, px(20))
    // The 20px mask begins 3px inside a 25px mouse target or 10px
    // inside a 40px touch target. Center both relative to the target.
    const touch = coarse?.matches
    const center = (touch ? 10 : 9.5) * scale
    const line = Math.max(1, Math.min(px(1), Math.floor((canvas - 2) / 12)))
    const put = (name: string, [light, dark]: readonly [string, string]) => {
      host.style.setProperty(`--wux-${name}-light`, light)
      host.style.setProperty(`--wux-${name}-dark`, dark)
    }
    const gap = Math.max(2 * line, px(touch ? 3 : 2))
    const face = px(touch ? 16 : 13)
    put('close', key(face, line, px(touch ? 4 : 3), canvas, center, true))
    put('fold', key(px(touch ? 14 : 11), line, gap, canvas, center))
    put('open', key(face, line, gap, canvas, center))
    host.style.setProperty('--wux-bands', bands(current, canvas, line))
    query = screen?.matchMedia?.(`(resolution: ${scale}dppx)`)
    query?.addEventListener('change', draw)
    coarse?.addEventListener('change', draw)
  }
  return (look?: Finish) => {
    if (current === look) return
    current = look
    if (look) host.dataset.wux = look
    else delete host.dataset.wux
    draw()
  }
}
