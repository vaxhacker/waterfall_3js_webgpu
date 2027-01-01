import { html } from 'lit'
import { deerKinds, type DeerKind } from '@waterfallsim/studio/scene/deer'
import { deerRoles, deerStances, type DeerRole, type DeerStance } from '@waterfallsim/studio/scene/placed-deer'
import { arrangements } from '@waterfallsim/studio/ui/deer-places'
import type { PictureOption } from '@waterfallsim/studio/ui/picture-choice'
import heads from './samples/deer-heads.webp'
import poses from './samples/deer-poses.webp'

/** One cell of a sheet with even columns and rows. */
const cell = (at: number, count: number, down: number, rows: number) => `${100 * at / (count - 1)}% ${100 * down / (rows - 1)}%/${100 * count}% ${100 * rows}%`

/** The head of each of the nine animals, drawn by the scene's own renderer. */
export const deerHead = (kind: DeerKind, role: DeerRole) => html`<i class="head" aria-hidden="true"
  style=${`background:url("${heads}") ${cell(deerRoles.indexOf(role), deerRoles.length, deerKinds.indexOf(kind), deerKinds.length)}`}></i>`
/** The outline of a pose, in the color of the text. */
export const deerPose = (role: DeerRole, stance: DeerStance) => html`<i class="pose" aria-hidden="true"
  style=${`background:var(--picture-ink,currentColor);mask:url("${poses}") ${cell(deerStances.indexOf(stance), deerStances.length, deerRoles.indexOf(role), deerRoles.length)}`}></i>`

/** The deer of an arrangement in small: on a ledge, on both sides of the falls, or simply as they stand. All in percent of the picture. */
function groupPicture({ parts, here = parts.length, high = false }: (typeof arrangements)[number]) {
  const both = here < parts.length, tall = both ? 56 : high ? 72 : [96, 80, 72, 66][parts.length - 1]!, wide = .84 * tall, low = Math.max(...parts.map(({ near }) => near))
  const bank = (deer: typeof parts, middle: number, way: number) => {
    const at = deer.map(({ inward }) => inward), from = Math.min(...at), to = Math.max(...at), step = Math.min(18, (both ? 14 : 100 - wide) / (to - from || 1))
    return deer.map(({ role, stance, inward, near }) => ({ role, stance, way, near, x: middle + way * step * (inward - (from + to) / 2) }))
  }
  const deer = both ? [...bank(parts.slice(0, here), 25, 1), ...bank(parts.slice(here, here + 1), 77, -1)] : bank(parts, 50, 1)
  return html`<i class="group" aria-hidden="true" style="position:relative;overflow:clip">
    ${both ? html`<i style="position:absolute;inset:0 44% 0 auto;width:9%;opacity:.55;background:repeating-linear-gradient(90deg,currentColor 0 1px,#0000 1px 3px)"></i>` : ''}
    ${high ? html`<i style="position:absolute;inset:auto 12% 0 0;height:22%;opacity:.4;background:currentColor"></i>` : ''}
    ${deer.sort((a, b) => a.near - b.near).map(({ role, stance, way, near, x }) => html`<i style=${`position:absolute;left:${(x - wide / 2).toFixed(1)}%;bottom:${((high ? 20 : 0) + 4 * (low - near)).toFixed(1)}%;height:${tall}%;aspect-ratio:1.34;scale:${way} 1;background:var(--picture-ink,currentColor);mask:url("${poses}") ${cell(deerStances.indexOf(stance), deerStances.length, deerRoles.indexOf(role), deerRoles.length)}`}></i>`)}</i>`
}
const short: Readonly<Partial<Record<string, string>>> = { 'With a fawn': 'Fawn', 'On the edge': 'Edge', 'Both banks': 'Banks' }
export const deerGroups: readonly PictureOption[] = arrangements.map((arrangement) => ({ id: arrangement.id, name: arrangement.id, label: short[arrangement.id] ?? arrangement.id, picture: groupPicture(arrangement) }))
