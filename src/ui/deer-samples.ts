import { html } from 'lit'
import { deerKinds, type DeerKind } from '../sim/deer'
import { deerRoles, deerStances, type DeerRole, type DeerStance } from '../sim/placed-deer'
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
