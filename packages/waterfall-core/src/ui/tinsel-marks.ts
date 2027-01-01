import { html, svg, type TemplateResult } from 'lit'
import { themeColors, type Color } from '@waterfallsim/studio/graphics/christmas/baubles'
import { lampColors } from '@waterfallsim/studio/graphics/christmas/lights'
import { boughPoint, growBoughs } from '@waterfallsim/studio/graphics/christmas/shape'
import { xmasGarlands, xmasKinds, xmasLightColors, xmasLightShows, xmasThemes, xmasToppers, type XmasGarland, type XmasKind, type XmasLightColor, type XmasLightShow, type XmasTheme, type XmasTopper } from '@waterfallsim/studio/scene/christmas'
import { pageColor } from '@waterfallsim/studio/ui/page-color'
import type { PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import { arrangements } from '@waterfallsim/studio/ui/tree-places'

/** The letters of the word, 100 units high: their width and their outline. */
const letters = {
  T: [76, 'M0 0H76V29H73.4C71.5 13 64 3.6 50 3.6H46.5V96.4H58V100H18V96.4H29.5V3.6H26C12 3.6 4.5 13 2.6 29H0Z'],
  I: [40, 'M0 0H40V3.6H28.5V96.4H40V100H0V96.4H11.5V3.6H0Z'],
  N: [88, 'M0 0H25L70.4 70V3.6H60V0H88V3.6H74V100H70L17.6 19.5V96.4H28V100H0V96.4H14V3.6H0Z'],
  S: [62, 'M54 1V31H51.4C49 15 41 3.6 29.5 3.6C20 3.6 13.5 9 13.5 18C13.5 29 23 33.5 35 40C49 47.5 58 55 58 71C58 89 46 101 29.5 101C21 101 15.5 97.5 11 97.5C8 97.5 6.3 98.5 5.5 100.5H3V66H5.6C8 84 17 97.3 30 97.3C40.5 97.3 48 90.5 48 80.5C48 68.5 38 63.5 26 57.2C12.5 50 3.5 42.5 3.5 27C3.5 11 14.5-1 30-1C37.5-1 42.5 2.5 46.5 2.5C49.5 2.5 51 1.5 51.5 1Z'],
  E: [66, 'M0 0H62V27H59.4C57 11 50 3.6 37 3.6H28.5V47.2H33C41 47.2 44.5 42 45.5 34H48V63.5H45.5C44.5 55 41 50.8 33 50.8H28.5V96.4H39C53 96.4 61 86 63.5 69H66V100H0V96.4H11.5V3.6H0Z'],
  L: [63, 'M0 0H41V3.6H28.5V96.4H35.5C49.5 96.4 57.5 85 60 66H62.6V100H0V96.4H11.5V3.6H0Z'],
} as const satisfies Record<string, readonly [number, string]>
/** Half of the word in gold leaf. The top of the tree stands between the two. */
function half(text: string, name: string) {
  let x = 0
  const parts = [...text].map((letter) => {
    const [wide, outline] = letters[letter as keyof typeof letters], part = svg`<path transform="translate(${x})" d=${outline}/>`
    x += wide + 9
    return part
  })
  const wide = x - 9
  return html`<svg class="word ${name}" viewBox="0 -3 ${wide} 106" aria-hidden="true">
    <defs><linearGradient id=${name} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2=${.55 * wide} y2="130"><stop offset="0" stop-color="#fbe7ae"/><stop offset=".22" stop-color="#e2b75f"/><stop offset=".4" stop-color="#fff0c4"/><stop offset=".56" stop-color="#c38f3b"/><stop offset=".74" stop-color="#f3d58d"/><stop offset="1" stop-color="#b07a2c"/></linearGradient></defs>
    <g fill="#2a0508" transform="translate(1.8 2.6)">${parts}</g><g fill="url(#${name})">${parts}</g></svg>`
}
export const word = html`${half('TIN', 'tin')}${half('SEL', 'sel')}`

/** Each picture brings its own paint, because every group of choices is a document of its own. */
const leaf = svg`<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#e2b75f"/><stop offset="1" stop-color="#a06c26"/></linearGradient>`
const picture = (box: string, ...parts: unknown[]) => html`<svg viewBox=${box} aria-hidden="true"><defs>${leaf}</defs>${parts}</svg>`
const nothing = svg`<path d="M13 18H27" stroke="#c9a08c" stroke-width="1.6" stroke-linecap="round"/>`
const nothingUnder = svg``
const gold = 'url(#leaf)'
const list = <T,>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i))

const greens: Record<XmasKind, readonly [string, string]> = {
  'Nordmann fir': ['#2f6b45', '#173a28'], 'Norway spruce': ['#3f7040', '#1d3a20'], 'Blue spruce': ['#7ea4a6', '#35585c'], 'Slender fir': ['#36704f', '#18382a'],
}
/** The outline of a grown tree, from the tips of its own boughs. */
function kindPicture(kind: XmasKind) {
  const boughs = growBoughs(kind, 46, 1.08, .29, 4.4).filter(({ azimuth }) => Math.abs(Math.cos(azimuth)) > .72), [lit, dark] = greens[kind]
  const side = (way: 1 | -1) => {
    const down = boughs.filter(({ azimuth }) => Math.sign(Math.cos(azimuth)) === way).sort((a, b) => b.root[1] - a.root[1])
    return 'M0-47.5' + down.map((bough, i) => {
      const [, y] = boughPoint(bough, 1), next = down[i + 1], tip = `L${(way * bough.length).toFixed(1)} ${(-y).toFixed(1)}`
      return next ? `${tip}L${(way * next.length * .62).toFixed(1)} ${(.4 - (boughPoint(next, .55)[1] + y) / 2).toFixed(1)}` : tip
    }).join('') + `L${2 * way}-4V0H0Z`
  }
  return html`<svg viewBox="-18 -49 36 50" aria-hidden="true"><defs><linearGradient id="green" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color=${lit}/><stop offset="1" stop-color=${dark}/></linearGradient></defs>
    <path d=${side(1) + side(-1)} fill="url(#green)" stroke=${lit} stroke-width=".5" stroke-linejoin="round"/></svg>`
}

const ball = (x: number, y: number, r: number, color: Color) => svg`<rect x=${x - .22 * r} y=${y - 1.28 * r} width=${.44 * r} height=${.4 * r} fill="#d9b566"/>
  <circle cx=${x} cy=${y} r=${r} fill=${pageColor(color, .9)}/><circle cx=${x} cy=${y} r=${r} fill="url(#glass)"/>
  <ellipse cx=${x - .34 * r} cy=${y - .4 * r} rx=${.26 * r} ry=${.17 * r} fill="#fffc" transform="rotate(-38 ${x - .34 * r} ${y - .4 * r})"/>`
const glass = svg`<defs><radialGradient id="glass" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/><stop offset=".62" stop-color="#000" stop-opacity=".16"/><stop offset=".92" stop-color="#000" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></radialGradient></defs>`
function themePicture(theme: XmasTheme) {
  const [first, second, third] = themeColors[theme]
  return picture('0 0 60 30', glass, ball(12, 17, 8.5, second), ball(48, 17.5, 8, third), ball(30, 16.5, 11.5, first))
}

const lamp = (x: number, y: number, color: Color, light = 1, r = 2.6) => svg`<g opacity=${light}><circle cx=${x} cy=${y} r=${2.6 * r} fill=${pageColor(color)} opacity=".3"/>
  <circle cx=${x} cy=${y} r=${1.7 * r} fill=${pageColor(color)} opacity=".45"/><circle cx=${x} cy=${y} r=${r} fill=${pageColor(color, 1.6)}/><circle cx=${x} cy=${y} r=${r / 2} fill="#fffaf0"/></g>`
/** Three bulbs on a string that ends inside its picture. */
function colorPicture(name: XmasLightColor) {
  const colors = lampColors[name]
  return picture('0 0 52 26', svg`<path d="M6 5Q15 16 26 13.5T46 5" fill="none" stroke="#8b6a3c" stroke-linecap="round"/>`,
    ([[12.5, 11.5], [26, 15.5], [39.5, 10.5]] as const).map(([x, y], i) => lamp(x, y, colors[i % colors.length]!, 1, 3)))
}
const beats: Record<XmasLightShow, readonly number[]> = { Steady: [1, 1, 1, 1, 1], Twinkle: [1, .25, .7, .15, .9], Breathe: [.3, .65, 1, .65, .3], Chase: [.12, .28, .5, .75, 1] }
const showPicture = (show: XmasLightShow) => picture('0 0 52 20', beats[show].map((light, i) =>
  lamp(8 + 9 * i, 10, lampColors['Warm white'][0]!, .15 + .85 * light, show === 'Breathe' ? 1.2 + 1.4 * light : 2.1)))

const corner = (i: number, r: number) => {
  const angle = Math.PI * (i / 5 - .5)
  return `${(20 + r * Math.cos(angle)).toFixed(1)} ${(19 + r * Math.sin(angle)).toFixed(1)}`
}
const toppers: Record<XmasTopper, TemplateResult<2> | readonly TemplateResult<2>[]> = {
  Star: [svg`<path d=${`M${list(10, (i) => corner(i, i % 2 ? 6.4 : 15)).join('L')}Z`} fill=${gold}/>`, svg`<path d=${list(5, (i) => `M20 19L${corner(2 * i, 15)}L${corner(2 * i + 1, 6.4)}Z`).join('')} fill="#6b4315" opacity=".45"/>`],
  Angel: svg`<path d="M18.6 14C10 5 3.6 7.4 2.6 10.8 3 17.4 9.8 21.6 17 20ZM21.4 14C30 5 36.4 7.4 37.4 10.8 37 17.4 30.2 21.6 23 20Z" fill="#f4e6c4"/><path d="M20 12.6C16.6 13.4 15.6 17 14.4 22.6L10.4 33.6Q20 37 29.6 33.6L25.6 22.6C24.4 17 23.4 13.4 20 12.6Z" fill=${gold}/><circle cx="20" cy="9.4" r="3.3" fill="#f7e3c0"/><ellipse cx="20" cy="4" rx="4.4" ry="1.3" fill="none" stroke="#f3d58d"/>`,
  Bow: svg`<path d="M20 15C12 3.6 3 6 3.4 12.6 3.8 19 13 20 20 15ZM20 15C28 3.6 37 6 36.6 12.6 36.2 19 27 20 20 15Z" fill=${gold}/><path d="M18.6 16 10.4 33 14.8 30.6 17 34.4 21 17ZM21.4 16 29.6 33 25.2 30.6 23 34.4 19 17Z" fill="#c38f3b"/><rect x="16.6" y="11.4" width="6.8" height="7.4" rx="2.4" fill="#ffe9b4"/>`,
  'Glass spire': svg`<path d="M20 0C21 10 21.4 13 23.4 15.6A5.6 5.6 0 0 1 22 22.4C26 24.4 26 29.4 22.4 31.4L21.8 35.4H18.2L17.6 31.4C14 29.4 14 24.4 18 22.4A5.6 5.6 0 0 1 16.6 15.6C18.6 13 19 10 20 0Z" fill=${gold}/><path d="M17.8 17.8a3 3 0 0 1 2-2M16.8 26a3.4 3.4 0 0 1 2-2" stroke="#fffbe9" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
  None: nothing,
}
const bead = (t: number) => [2 + 44 * t, 5 + 60 * t * (1 - t)] as const
const garlands: Record<XmasGarland, TemplateResult<2> | readonly TemplateResult<2>[]> = {
  Tinsel: list(64, (i) => {
    const [x, y] = bead(i / 63), angle = 2.4 * i, long = 3.6 + 1.4 * Math.sin(5 * i)
    return svg`<path d=${`M${x.toFixed(1)} ${y.toFixed(1)}l${(long * Math.cos(angle)).toFixed(1)} ${(long * Math.sin(angle)).toFixed(1)}`} stroke=${['#fff0c4', '#e2b75f', '#b07a2c'][i % 3]!} stroke-width=".9"/>`
  }),
  Beads: list(13, (i) => {
    const [x, y] = bead(i / 12)
    return svg`<circle cx=${x.toFixed(1)} cy=${y.toFixed(1)} r="2.05" fill=${gold}/>`
  }),
  Ribbon: svg`<path d="M1 3Q24 36 47 3L46 9.4Q24 41 2 9.4Z" fill=${gold}/><path d="M1 3Q24 36 47 3" fill="none" stroke="#fff3cf" stroke-width=".9"/>`,
  None: svg`<g transform="translate(4 -3)">${nothing}</g>`,
}

/** Choices with short labels, as long as their columns allow. */
const options = <T extends string>(ids: readonly T[], draw: (id: T) => TemplateResult, short: Partial<Record<T, string>> = {}) =>
  ids.map((id): PictureOption<T> => ({ id, label: short[id] ?? id, ...(short[id] ? { name: id } : {}), picture: draw(id) }))
export const kindOptions = options(xmasKinds, kindPicture, { 'Nordmann fir': 'Nordmann', 'Norway spruce': 'Norway', 'Blue spruce': 'Blue', 'Slender fir': 'Slender' })
export const colorOptions = options(xmasLightColors, colorPicture, { 'Warm white': 'Warm', 'Classic colors': 'Classic', 'Candle gold': 'Candle', 'Ice white': 'Ice', 'Red and white': 'Red' })
export const showOptions = options(xmasLightShows, showPicture)
export const themeOptions = options(xmasThemes, themePicture, { 'Red and gold': 'Red, gold', 'Silver and blue': 'Silver, blue' })
export const topperOptions = options(xmasToppers, (id) => picture('0 0 40 36', toppers[id]), { 'Glass spire': 'Spire' })
export const garlandOptions = options(xmasGarlands, (id) => picture('0 0 48 26', garlands[id]))

/** The trees of an arrangement in small, beside the falls or on both sides of them. */
function groupPicture({ parts, across, where }: (typeof arrangements)[number]) {
  const tall = [30, 27, 26, 25, 24, 23][parts.length - 1]!, foot = where === 'edge' ? 31 : 38
  const trees = parts.map(({ tall: size, inward, near }, i) => ({ high: tall * size, x: across ? i ? 42 : 10 : (parts.length > 3 ? 32 : 26) + .62 * tall * inward, y: foot + 5 * near })).sort((a, b) => a.y - b.y)
  const shape = (x: number, y: number, high: number) => svg`<path d=${`M${x} ${y - high}L${x + .34 * high} ${y}H${x - .34 * high}Z`} fill="#3f8157"/><path d=${`M${x} ${y - high}L${x + .34 * high} ${y}H${x}Z`} fill="#1d4a30"/>`
  return picture('0 0 52 44', across ? svg`<path d="M23 2V39M26 0V41M29 3V38" stroke="#f7ead3" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>` : nothingUnder,
    where === 'edge' ? svg`<path d="M4 31H42V44H4Z" fill="#c9a08c" opacity=".3"/>` : nothingUnder,
    where === 'water' ? svg`<path d="M10 41H42M17 43.4H35" stroke="#c9a08c" stroke-width="1.3" stroke-linecap="round"/>` : nothingUnder,
    trees.map(({ x, y, high }) => svg`${shape(x, y, high)}<circle cx=${x} cy=${y - high - .6} r="1.9" fill="#fbe7ae"/>`))
}
const shortGroups: Readonly<Partial<Record<string, string>>> = { 'One tall tree': 'One', 'By the water': 'Water', 'Big and small': 'Two', 'Both sides': 'Sides', 'Forest edge': 'Forest', 'On the edge': 'Edge' }
export const treeGroups: readonly PictureOption[] = arrangements.map((arrangement) => ({ id: arrangement.id, name: arrangement.id, label: shortGroups[arrangement.id] ?? arrangement.id, picture: groupPicture(arrangement) }))
