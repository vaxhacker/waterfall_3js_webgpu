/** A transient impact in a device's own drawing coordinates. Never attached
 * to the page or the scene. The host must be a positioned element. */
export function pulse(host: ShadowRoot, x: number, y: number, color: string) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ring = document.createElement('span')
  ring.setAttribute('aria-hidden', 'true')
  Object.assign(ring.style, {
    position:'absolute', left:x+'px', top:y+'px', width:'38px', height:'38px',
    translate:'-50% -50%', borderRadius:'50%', border:'2px solid ' + color,
    boxShadow:'0 0 8px ' + color, pointerEvents:'none', zIndex:'3',
  })
  host.append(ring)
  if (still) {
    setTimeout(() => ring.remove(), 210)
    return
  }
  const animation = ring.animate([{scale:'.55',opacity:1},{scale:'1.65',opacity:0}], {duration:310,easing:'ease-out'})
  animation.onfinish = animation.oncancel = () => ring.remove()
}
