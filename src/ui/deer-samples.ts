import { html } from 'lit'
import { deerKinds, type DeerKind } from '../sim/deer'
import { deerRoles, deerStances, type DeerRole, type DeerStance } from '../sim/placed-deer'
import { arrangements } from './deer-places'
import type { PictureOption } from './picture-choice'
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

/** The deer of an arrangement in small, beside the falls or on both sides of them. */
function groupPicture({ parts, here = parts.length }: (typeof arrangements)[number]) {
  const both = here < parts.length, wide = [76, 58, 52, 44][parts.length - 1]!
  const deer = parts.map(({ role, stance, inward, near }, i) => {
    const way = i < here ? 1 : -1, start = i < here ? both ? 34 : 60 : 66, x = start + way * inward * (both ? 11 : 13)
    return { role, stance, way, x: Math.min(100 - wide / 2, Math.max(wide / 2, x)), y: 100 - .75 * wide + 9 * (near - 1) }
  }).sort((a, b) => a.y - b.y)
  return html`<i class="group" aria-hidden="true" style="position:relative;overflow:hidden">
    <i style=${`position:absolute;inset:0 ${both ? 43 : 3}% 8% auto;width:14%;background:linear-gradient(#fffaf2,#fffaf2 60%,#fffaf200)`}></i>
    ${deer.map(({ role, stance, way, x, y }) => html`<i style=${`position:absolute;left:${x - wide / 2}%;top:${y}%;width:${wide}%;aspect-ratio:1.34;scale:${way} 1;background:var(--picture-ink,currentColor);mask:url("${poses}") ${cell(deerStances.indexOf(stance), deerStances.length, deerRoles.indexOf(role), deerRoles.length)}`}></i>`)}</i>`
}
const short: Readonly<Partial<Record<string, string>>> = { 'With a fawn': 'Fawn', 'On the edge': 'Edge', 'Both banks': 'Banks' }
export const deerGroups: readonly PictureOption[] = arrangements.map((arrangement) => ({ id: arrangement.id, name: arrangement.id, label: short[arrangement.id] ?? arrangement.id, picture: groupPicture(arrangement) }))
