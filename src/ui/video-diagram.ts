import { svg } from 'lit'
import { dialsOf, switcherFor, type VideoTransition } from '@waterfallsim/studio/scene/switcher'
import { switchPath } from '@waterfallsim/studio/ui/switcher-marks'

/** Two illustrated title cards. A local scrub never asks for another GPU,
 * seeks the running show or requests a third scene. */
export function videoDiagram(recipe: VideoTransition, position: number) {
  const { name, border, borderTint, borderHue, x, y, soft } = switcherFor(recipe)
  const t = position / 100
  const w = 160, h = 90
  const a = svg`<g><rect width="160" height="90" fill="#113263"/>
    <circle cx="42" cy="32" r="20" fill="#9cbfea"/>
    <path d="M0 74L94 9 160 73V90H0Z" fill="#315b96"/>
    <path d="M0 38L88 79 160 46V90H0Z" fill="#152454"/>
    <text x="28" y="71">A</text></g>`
  const b = svg`<g><rect width="160" height="90" fill="#ed8241"/>
    <circle cx="116" cy="29" r="19" fill="#ffe58f"/>
    <path d="M0 65L48 11 160 74V90H0Z" fill="#c14131"/>
    <path d="M0 56L85 78 160 27V90H0Z" fill="#791e38"/>
    <text x="111" y="71">B</text></g>`
  const wipe = () => {
    const edge = w * t
    const cx = x * 1.6, cy = y * .9
    switch (name) {
      case 'Across': return svg`<rect x="-10" y="-10" width=${edge+10} height="110"/>`
      case 'Down': return svg`<rect x="-10" y="-10" width="180" height=${t*h+10}/>`
      case 'Corner': return svg`<path d=${'M-10 -10H'+(2*edge+18)+'L-10 '+(2*h*t+6)+'Z'}/>`
      case 'Barn doors': {
        // Each door travels the distance to the farther edge. At x = 20%, halfway
        // gives a gap of 64 on either side of 32. Clipping [−32,96] to the card
        // reveals 96/160 = 60%.
        const gap = t * Math.max(cx, w-cx)
        return svg`<rect x=${cx-gap} y="-10" width=${2*gap} height="110"/>`
      }
      case 'Blinds': return Array.from({length: 8}, (_, i) =>
        svg`<rect y=${i*h/8} width="160" height=${t*h/8}/>`)
      case 'Checkers':
      case 'Tiles': return Array.from({length: 40}, (_, i) => {
        const row = Math.floor(i/8), col = i%8
        // A tile starts between t = 0 and .6 and takes .4 to open. Opposite start
        // times add to .6, so at halfway their widths add to 20. At that instant
        // 32 tiles are partly open, while Checkers has 20 full and 20 closed.
        const p = name === 'Checkers' ? t*2-(col+row)%2 : (t-.3*(col/7+row/4))/.4
        return svg`<rect x=${col*20} y=${row*18} width=${20*Math.max(0,Math.min(1,p))} height="18"/>`
      })
      case 'Clock': {
        // Radius 200 exceeds the card diagonal (≈184) even for a pivot in a
        // corner. Past halfway the same endpoints need the large SVG arc to keep
        // sweeping forward.
        const rad = t * Math.PI * 2
        return svg`<path d=${`M${cx} ${cy}v-200A200 200 0 ${t>.5 ? 1 : 0} 1 ${cx+200*Math.sin(rad)} ${cy-200*Math.cos(rad)}Z`}/>`
      }
      case 'Page peel': return svg`<path d=${`M160 90V${90-180*t}L${160-320*t} 90Z`}/>`
      case 'Zigzag':
      case 'Drips': {
        const zig = name === 'Zigzag'
        const points = Array.from({length: 21}, (_, i) => zig ? `${172*t-12+(i%2)*12},${i*4.5}`
          : `${i*8},${110*t-20+9*(1+Math.cos(i*2.37))}`)
        return svg`<path d=${'M-10 -10L'+points.join(' ') + (zig ? 'L-10 100Z' : 'L170 -10Z')}/>`
      }
      case 'Spin': return svg`<rect x=${80-edge/2} y=${45-45*t} width=${edge} height=${90*t} transform=${`rotate(${360*t} 80 45)`}/>`
      default: {
        const size = name === 'Toast' ? 3 + 8*t**4 : t*11
        const height = name === 'Toast' ? cy+90*Math.max(0,1-2.5*t) : cy
        return svg`<path transform=${`translate(${cx} ${height}) scale(${size}) translate(-24 -15)`} d=${switchPath(name)}/>`
      }
    }
  }
  const draw = () => {
    if (t === 0) return a
    if (t === 1) return b
    if (name === 'Dissolve') return svg`${a}<g opacity=${t}>${b}</g>`
    if (name === 'Slide') return svg`${a}<g transform=${`translate(0 ${(t-1)*h})`}>${b}</g>`
    if (name === 'Push' || name === 'Squeeze') {
      const squeeze = name === 'Squeeze'
      return svg`<g transform=${squeeze ? `scale(${1-t} 1)` : `translate(${-t*w})`}>${a}</g>
        <g transform=${`translate(${(1-t)*w}) scale(${squeeze ? t : 1} 1)`}>${b}</g>`
    }
    const edge = dialsOf(name).includes('border')
    const color = name === 'Page peel' ? 'white' : `hsl(${borderHue} 100% ${100-borderTint*.5}%)`
    const thickness = name === 'Page peel' ? 5 : edge ? border*.1 : 0
    const shape = wipe()
    return svg`${a}
      <mask id="arriving"><g fill="white" style=${edge ? `filter:blur(${soft*.06}px)` : ''}>${shape}</g></mask>
      <g mask="url(#arriving)">${b}</g>
      <g fill="none" stroke=${color} stroke-width=${thickness}>${shape}</g>`
  }
  return svg`<svg class="illustration" aria-hidden="true" viewBox="0 0 160 90" fill="white" font-size="25" font-weight="800">${draw()}</svg>`
}
