import { svg } from 'lit'
import { fist, wrist } from '@waterfallsim/studio/ui/foreman-hands'
import { Pen } from '@waterfallsim/studio/ui/ink'

// The arm that holds the pointer. Only the tip is given: the pointer and his
// two bones keep their length, and the elbow goes where they put it. All of it
// is in the pixels of his picture, which has the floor at 212.

interface Spot { readonly x: number, readonly y: number }
type Edge = Spot & { readonly corner?: boolean }

const shoulder = { x: 183, y: 110 }, upperArm = 35, forearm = 31
/** From the tip of the pointer to the middle of his fist. */
const reach = 50

const floor = 212

/** Where the tip of the pointer is, and how many degrees the pointer leans. */
export interface Hold extends Spot { readonly lean: number }
export const lowered: Hold = { x: 112, y: 206, lean: -38 }

/** How he points at something so high above the floor. His arm is good for
 * heights from 4 to 145, and he does not try for more. In between his elbow is
 * at his side, and the tip goes a little further in. */
export function pointAt(height: number): Hold {
  const t = Math.min(1, Math.max(0, (height - 4) / 141))
  return { x: 101 - 36 * t * (1 - t), y: 208 - 141 * t, lean: -38 + 113 * t - 18 * t * t }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** On the way from one hold to another, from 0 to 1. He goes a little too far
 * and comes back. All the way his arm is as if he pointed at that height, but
 * the pointer trails behind his hand, and the tip goes in a curve. */
export function swing(from: Hold, to: Hold, t: number): Hold {
  if (t >= 1) return to
  const back = 1.4, left = t - 1, gone = 1 + left * left * ((back + 1) * left + back), under = Math.sin(Math.PI * t)
  const start = pointAt(floor - from.y), end = pointAt(floor - to.y), way = to.y - from.y
  const y = Math.min(208, mix(from.y, to.y, gone)), own = pointAt(floor - y)
  return {
    x: own.x + mix(from.x - start.x, to.x - end.x, t) + under * Math.abs(way) / 14, y,
    lean: own.lean + mix(from.lean - start.lean, to.lean - end.lean, t) + under * way / 9,
  }
}
const angle = (from: Spot, to: Spot) => Math.atan2(to.y - from.y, to.x - from.x)
const write = (...edge: readonly Edge[]) => edge.map(({ x, y, corner }) => `${x.toFixed(2)},${y.toFixed(2)}${corner ? '*' : ''}`).join(' ')

/** Where the elbow is, on the side away from what he points at. */
function elbowOf(hand: Spot) {
  const across = hand.x - shoulder.x, down = hand.y - shoulder.y
  const far = Math.min(Math.hypot(across, down), upperArm + forearm - 0.01)
  const along = (far ** 2 + upperArm ** 2 - forearm ** 2) / (2 * far), out = Math.sqrt(upperArm ** 2 - along ** 2)
  return { x: shoulder.x + (across * along + down * out) / far, y: shoulder.y + (down * along - across * out) / far }
}

/** The arm that puts the pointer there. */
export function pointingArm({ lean, ...tip }: Hold) {
  const hand = new Pen({ ...new Pen({ ...tip, turn: lean }).spot(reach, 0), turn: lean })
  const end = hand.spot(wrist.x, wrist.y), elbow = elbowOf(end)
  const upper = angle(shoulder, elbow), lower = angle(elbow, end)
  const turned = Math.atan2(Math.sin(lower - upper), Math.cos(lower - upper))

  /** A spot on his sleeve: how far down the arm, with the shoulder at 0 and the
   * wrist at 1, and how far from its middle toward the elbow's side. */
  const on = (t: number, out: number, corner = false): Edge => {
    const [from, to, part] = t < 0.5 ? [shoulder, elbow, t * 2] : [elbow, end, t * 2 - 1]
    const turn = upper + turned * Math.min(1, Math.max(0, (t - 0.42) / 0.16))
    return { x: mix(from.x, to.x, part) + Math.sin(turn) * out, y: mix(from.y, to.y, part) - Math.cos(turn) * out, corner }
  }
  const half = (t: number) => mix(12.4, 8.6, t), hem = 0.81
  const outside = [0.12, 0.26, 0.4, 0.46, 0.5, 0.54, 0.6, 0.7].map((t) => on(t, half(t) * (Math.abs(t - 0.5) < 0.05 ? 1.08 : 1)))
  const inside = [0.08, 0.3, 0.47, 0.62].map((t) => on(t, -half(t) * (t === 0.47 ? 1.1 : 1)))
  // The shadow under the arm has teeth, like all of his shadows.
  const teeth = ([[0.76, 2.4], [0.68, 7], [0.61, 3.4], [0.54, 8.4], [0.47, 4], [0.4, 8.6], [0.32, 3.6], [0.24, 8], [0.16, 3]] as const)
    .map(([t, deep]) => on(t, half(t) - deep, true))
  const cuff = on(hem, half(hem), true)

  const { part, flat } = new Pen()
  return svg`${part('suit', write({ x: 197, y: 95, corner: true }, { x: 184, y: 98 }, ...inside, on(hem, -half(hem), true), cuff, ...outside.toReversed(), { x: 197, y: 119, corner: true }))}
    ${flat('suit', '184,98.6* 199,94* 198,118* 190,122* 180,112')}
    ${flat('black', write(...outside.map((spot, i) => ({ ...spot, corner: !i })), cuff, ...teeth))}
    ${fist(hand, new Pen({ ...end, turn: lower * 180 / Math.PI + 180 }), svg`
      ${hand.part('wood', `${-reach},-1* ${-reach},1* 24.6,2.5* 24.6,-2.5*`, 'thin')}
      ${hand.flat('tip', `${-reach},0* ${-reach},-1* -38,-1.35* -38,1.35* ${-reach},1*`)}`, { pointing: true })}`
}
