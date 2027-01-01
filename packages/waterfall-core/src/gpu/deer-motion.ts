import type { DeerStance } from '@waterfallsim/studio/scene/placed-deer'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { strideOf, walk } from '@waterfallsim/studio/graphics/deer-gait'
import {
  aimOf,
  clamp,
  during,
  eased,
  feintOf,
  flung,
  mindOf,
  shareOf,
  smooth,
  sounds,
  turning,
  type Look,
  type Mind,
} from '@waterfallsim/studio/graphics/deer-mind'
import { drinkAt, drinkingNose, neckTo, type DeerPose } from '@waterfallsim/studio/graphics/deer-pose'
import { rigOf } from '@waterfallsim/studio/graphics/deer-rig'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { midStep, progress, shuffle, type Progress } from '@waterfallsim/studio/graphics/deer-steps'

const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sign, sin } = Math

/** Neck and head of a stance: neck up, nose up, and how far the trunk sinks
 * and tips, at the measures of the grown doe. Whoever eats or drinks lowers
 * the neck until the mouth is there. */
interface Bearing {
  neck?: number
  nose: number
  rise: number
  pitch: number
}
const stances: Record<DeerStance, Bearing> = {
  Standing: { neck: -0.3, nose: -0.42, rise: 0, pitch: 0 },
  Grazing: { nose: -1.2, rise: -0.045, pitch: -0.07 },
  Drinking: { nose: drinkingNose, rise: 0, pitch: 0 },
  'Lying down': { neck: 0.02, nose: -0.34, rise: -0.46, pitch: 0.03 },
  Walking: { neck: -0.18, nose: -0.45, rise: 0, pitch: 0 },
}
/** Neck and nose of a deer that dozes where it lies. */
const doze: Bearing = { neck: -0.5, nose: -0.62, rise: 0, pitch: 0 }
/** A longer neck for the mouth to reach the ground. */
const stretch = 1.1
/** The farthest a head turns to look around, and the neck and head of a deer that licks its flank. */
const around = 1.5,
  flank = { neck: 1.9, head: 2.5 }

/** Where the head is: 0 is at the grass and 1 up, how alert, how far it is
 * turned to the left, lifted and tilted, and how much of that is licking. */
interface Head {
  lift: number
  alert: number
  yaw: number
  nose: number
  tilt: number
  licks: number
}

/** Whatever a deer needs to know to move its head at any moment. */
interface Self {
  deer: Deer
  mind: Mind
  walking: Progress
  eats: boolean
  /** Its place and direction just now. */
  x: number
  z: number
  heading: number
  /** Watchfulness, and how much of all other movement there is. */
  often: number
  live: number
  /** How much it does of something that not every deer does at this setting of Movement. */
  does: (need: number) => number
}

/** Whether this deer keeps its head up while the others eat. They take turns,
 * and one that only stands there does it anyway. */
function guards(deer: Deer, herd: readonly Deer[], shift: number) {
  let others = 0
  for (const other of herd) {
    if (other === deer || other.slot === deer.slot) continue
    if (other.stance === 'Standing') return false
    if (other.stance !== 'Grazing' && other.stance !== 'Drinking') continue
    if (mindOf(other).watches(shift) > mindOf(deer).watches(shift)) return false
    others++
  }
  return others > 0
}

/** How far a deer has its head back at its left flank, or below 0 at its right one, if nothing calls it away. */
const licksAt = ({ deer: { posing, stance }, mind, live, walking, does }: Self, time: number) =>
  posing || stance === 'Drinking'
    ? 0
    : live *
      walking.stays *
      during(
        mind.licks,
        time,
        (act, since) =>
          does(act.need * 1.35) *
          act.side *
          eased(since, 1.3 * mind.haste) *
          (1 - eased(time - act.to, 1.1 * mind.haste)),
      )

/** Everything that has the head up just now, and how much it counts. What comes later goes first. */
function looksNow(self: Self, herd: readonly Deer[], time: number): { look: Look; counts: number }[] {
  const { deer, mind, often, live, eats, x, z, heading } = self,
    wary = smooth(0, 0.5, live),
    found: { look: Look; counts: number }[] = []
  const add = (look: Look, counts: number) => {
    if (counts <= 0 || time < look.from || time > look.to + 5) return
    // From its flank it has a longer way.
    const far = abs(licksAt(self, look.from))
    found.push({ look: far ? { ...look, up: look.up * (1 + far) } : look, counts })
  }
  const wakes = (need: number, more = 1.08) => wary * smooth(-0.08, 0.08, more * often - need * 0.98 - 0.02)
  const shift = mind.watch.number(time),
    n = mind.looks.number(time),
    heard = sounds.number(time)
  if (eats)
    for (const k of [shift - 1, shift])
      if (guards(deer, herd, k)) add(mind.watch.at(k), wary * smooth(0.12, 0.32, often))
  for (const k of [n - 1, n]) add(mind.looks.at(k), wakes(mind.looks.at(k).need))
  // What it hears is somewhere, so all of them look the same way, one after the other.
  for (const k of [heard - 1, heard]) {
    const { at, need, lasts, ...sound } = sounds.at(k),
      own = mind.hears(k),
      dx = sound.x - x,
      dz = sound.z - z,
      from = at + mind.haste * (0.1 + 0.016 * hypot(dx, dz) + own.late)
    if (!own.joins || time < from) continue
    const way = atan2(dx, dz) - heading,
      side = atan2(sin(way), cos(way))
    // Right behind it, neither side is nearer.
    const yaw = clamp(side, -around, around) * (1 - smooth(2.4, PI, abs(side)))
    add(
      {
        from,
        to: from + lasts * own.lasts,
        need,
        lift: 1,
        alert: 1,
        up: max(0.4, turning(yaw)) * mind.haste,
        down: 0.7 * mind.haste,
        aims: [{ at: from, yaw, takes: turning(yaw) }],
      },
      wakes(need, 1.25),
    )
  }
  return found
}

/** The head as the deer means it to be at a moment. Eyes, skull, neck and
 * breast ask for different ones, so that each follows the last. */
function headAt(self: Self, looks: ReturnType<typeof looksNow>, time: number): Head {
  const {
      deer: { stance, posing },
      mind,
      often,
      live,
      does,
      eats,
      walking,
    } = self,
    { haste } = mind,
    lies = stance === 'Lying down',
    calm = walking.speed,
    [turned, up, tilt] = mind.gaze.at(time) as [number, number, number]
  const head = {
    lift: eats ? 0 : 1,
    alert: 0,
    yaw: live * turned * (0.5 + 0.7 * often) * (1 - 0.75 * calm),
    nose: live * up,
    tilt: live * tilt,
    licks: 0,
  }
  const goes = (share: number, lift: number, alert: number, yaw: number, nose: number) => {
    head.lift += (lift - head.lift) * share
    head.alert += (alert - head.alert) * share
    head.yaw += (yaw - head.yaw) * share
    head.nose += (nose - head.nose) * share
    head.tilt *= 1 - share / 2
  }
  // It smells at something on the ground, or takes a bite.
  if (stance === 'Standing' && !posing)
    head.lift -= during(
      mind.dips,
      time,
      (act, since) =>
        does(act.need * 1.6) *
        (act.kind < 0.45 ? 0.4 + 0.25 * act.pace : 1) *
        eased(since, 0.75 * haste) *
        (1 - flung(time - act.to, 0.7 * haste)),
    )
  if (walking.meal)
    head.lift -=
      does(walking.meal.need) *
      eased(time - walking.meal.from, 0.8 * haste) *
      (1 - flung(time - walking.meal.to, 0.75 * haste))
  // A small lift for air between draughts. A full lift belongs to a look.
  if (stance === 'Drinking')
    head.lift +=
      live *
      during(
        mind.sips,
        time,
        (act, since) => (0.045 + 0.075 * act.pace) * eased(since, 0.48) * (1 - eased(time - act.to, 0.52)),
      )
  if (lies)
    head.lift -= during(
      mind.naps,
      time,
      (act, since) => does(act.need * 1.5) * eased(since, 3.2) * (1 - flung(time - act.to, 0.4)),
    )
  const most = (1 - 0.55 * calm) * (posing ? 0.5 : 1)
  for (const { look, counts } of looks)
    if (time > look.from)
      goes(
        counts * shareOf(look, time),
        look.lift * (1 - 0.42 * feintOf(look, time)),
        look.alert,
        most * aimOf(look, time),
        0.07 * look.alert,
      )
  if (walking.listens) goes(walking.listens * (0.4 + 0.6 * often), 1, 0.8, head.yaw, 0.05)
  // Fur wants care: the head goes all the way back to the flank.
  let licks = licksAt(self, time)
  // Whatever called it away is not forgotten at once.
  if (licks)
    for (const { look, counts } of looks)
      licks *= 1 - counts * flung(time - look.from, look.up) * (1 - eased(time - look.to, 2.4))
  head.licks = abs(licks)
  goes(head.licks, lies ? 1 : 0.7, 0, flank.head * sign(licks), -0.3)
  return head
}

/** Jaws: a bite is a snap and a tug at the grass, a few of them make a row,
 * and the cud goes round evenly until something moves. */
function jawsAt(time: number, seed: number) {
  const row = sin(0.83 * time + 50 * seed) + 0.6 * sin(1.31 * time + 11 * seed)
  const at = time * (1.45 + 0.25 * seed) + 20 * seed + 0.13 * row,
    beat = at - floor(at)
  const round = time * (1.18 + 0.16 * seed) + 9 * seed + 0.09 * sin(1.7 * time + 30 * seed),
    turn = round - floor(round)
  const bolus = (time + 53 * seed) / 47,
    cud = 47 * (bolus - floor(bolus))
  return {
    bites: smooth(-0.6, 0, row),
    opens: smooth(0, 0.22, beat) * (1 - smooth(0.24, 0.42, beat)),
    tugs: smooth(0.36, 0.5, beat) * (1 - smooth(0.5, 0.95, beat)),
    // The lower jaw comes across as the teeth meet. Work on one side
    // until the next mouthful, changing sides only with the mouth still.
    across:
      (floor(bolus) % 2 ? -1 : 1) *
      smooth(0, 0.64, turn) *
      (1 - smooth(0.64, 1, turn)) *
      smooth(0, 0.6, cud) *
      smooth(43, 42.6, cud),
    // They open slowly and shut fast. After some fifty rounds it swallows, waits, and brings up the next.
    grinds: smooth(0, 0.45, turn) * (1 - smooth(0.5, 0.8, turn)),
    cud: smooth(0, 0.6, cud) * (1 - smooth(42.6, 43, cud)),
    swallows: smooth(44.2, 44.5, cud) * (1 - smooth(44.6, 45.6, cud)),
  }
}
/** In quickly, out slowly, and a rest before the next breath. */
function breathAt(time: number, seed: number) {
  const at = time * (0.29 + 0.07 * seed) + seed + 0.09 * sin(0.73 * time + 15 * seed),
    t = at - floor(at)
  return smooth(0, 0.36, t) * (1 - smooth(0.42, 0.9, t))
}

/** Close promptly, meet for an instant, then take longer to open. */
function blinkAt({ mind, does }: Self, time: number) {
  return during(mind.blinks, time, (act, since) => {
    const t = since / (act.to - act.from)
    return does(act.need * 0.7) * smooth(0, 0.32, t) * smooth(1, 0.45, t)
  })
}

/** What a deer does at a moment. It depends on its arguments alone, so that
 * pause, reverse, photos and tours agree. At Movement 0 it holds still.
 * `herd` are all deer that stand together: one of them keeps watch. */
export function deerMotion(
  deer: Deer,
  s: Settings,
  now: number,
  herd: readonly Deer[] = [deer],
  surface?: (x: number, z: number) => number,
): DeerPose {
  const { seed, stance, size, animal } = deer,
    busy = s.deerMovement,
    moves = busy > 0,
    time = moves ? now : 0,
    live = min(1, 3 * busy)
  const base = stances[stance],
    rig = rigOf(animal),
    tall = rig.at.bladeL[1] / 0.865,
    lies = stance === 'Lying down',
    eats = base.neck === undefined,
    drinks = stance === 'Drinking'
  const mind = mindOf(deer),
    { haste } = mind,
    walking = moves ? progress(deer, time) : midStep(deer)
  const body =
      stance === 'Walking' || lies ? walk(deer, walking.path, walking.gone) : shuffle(deer, mind, time, live),
    {
      nod,
      hips,
      shoulders,
      sway: [aside, along],
    } = body
  const curve = curveOf(walking, tall * size, strideOf(deer)),
    heading = body.heading + curve.turn
  const self: Self = {
    deer,
    mind,
    walking,
    eats,
    x: body.x,
    z: body.z,
    heading,
    often: s.deerAlert,
    live,
    does: need => live * smooth(-0.07, 0.07, 1.1 * busy - need),
  }
  const looks = moves ? looksNow(self, herd, time) : [],
    [eyes, skull, neck, breast] = [0, 0.05, 0.12, 0.3].map(late =>
      headAt(self, looks, time - late * haste),
    ) as [Head, Head, Head, Head]
  const calm = 1 - clamp(1.5 * skull.alert),
    breath = breathAt(time, seed) * live,
    jaws = jawsAt(time, seed)

  // While the mouth is down it goes from one tuft to the next, to the side, ahead and in under the breast.
  const low = lies ? doze : eats ? base : stances.Grazing,
    high = eats ? stances.Standing : base,
    down = lies ? 0 : 1 - breast.lift
  const [side, far, nip] = mind.patch.at(time) as [number, number, number],
    roams = drinks ? 0 : live,
    feeds = live * clamp(1 - 6 * abs(neck.lift)),
    bite = drinks || lies ? 0 : feeds * jaws.bites
  // It leans into a walk before it starts, and back before it stands.
  const push = walking.soon - walking.speed,
    start = moves ? startled(self, time) : 0
  const rests = lies
    ? 0
    : during(
        mind.rests,
        time,
        (act, since) => self.does(act.need) * act.side * flung(since, 0.8) * (1 - eased(time - act.to, 0.5)),
      ) *
      (1 - clamp(1.4 * breast.alert)) *
      walking.stays
  const bodyRise = body.rise + 0.004 * breath - 0.022 * start - 0.012 * abs(rests)
  const sway = aside - 0.028 * tall * rests
  // Find the mouth over still water, then follow the local surface there.
  const drink = () => {
    const reach = (water: number) => drinkAt(rig, (water - body.y) / size, body.pitch, body.roll, bodyRise)
    const level = poolStage(s, now),
      still = reach(level)
    const fore = size * (still.reach + along),
      left = size * (still.side + sway)
    const x = body.x + fore * sin(heading) + left * cos(heading),
      z = body.z + fore * cos(heading) - left * sin(heading)
    const water = max(surface?.(x, z) ?? level, deer.ground(x, z) + 0.012 * size)
    return water === level ? still : reach(water)
  }
  const sip = drinks ? drink() : undefined
  const rise = lies ? tall * base.rise : (sip?.rise ?? tall * low.rise) * down
  const pitch = body.pitch + (lies ? base.pitch : (sip?.pitch ?? low.pitch + 0.025 * roams * far) * down)
  const noseLow = low.nose + 0.2 * roams * nip
  const reaches = sip?.stretch ?? stretch + 0.06 * roams * far,
    tuft = 0.5 * roams * side
  const toGrass = () => {
    const way = heading + 0.5 * tuft,
      ahead = 0.78 * size * tall,
      grass = deer.ground(body.x + ahead * sin(way), body.z + ahead * cos(way)),
      water = poolStage(s, now) - 0.004
    return neckTo(rig, (max(grass + 0.02 * size, water) - body.y) / size, {
      rise: tall * low.rise + body.rise,
      pitch: body.pitch + low.pitch + 0.025 * roams * far,
      nose: noseLow,
      stretch: reaches,
    })
  }
  const neckLow = sip?.neck ?? low.neck ?? (skull.lift !== 1 || breast.lift !== 1 ? toGrass() : 0)
  // It lets the neck sink as it calms down, and stands tall when it does not.
  const neckHigh =
    high.neck! -
    0.06 * seed -
    (lies ? 0.06 : 0.05 + 0.2 * mind.bearing.at(time)[0]!) *
      live *
      (1 - neck.alert) *
      (1 - 0.7 * walking.speed) +
    (lies ? 0.16 : 0.32) * neck.alert
  const neckUp = ({ lift }: Head) => neckHigh + (neckLow - neckHigh) * (1 - lift)
  const yawOf = ({ yaw, lift, licks }: Head) => yaw * clamp(lift + licks) + tuft * clamp(1 - lift)
  /** Up to a right angle the neck does a good half of a turn, and more of what is beyond. */
  const share = (yaw: number) => yaw * (0.56 + (flank.neck / flank.head - 0.56) * smooth(1, 2.4, abs(yaw)))

  const shakes =
    live *
    calm *
    (drinks ? clamp(skull.lift) : 1) *
    during(
      mind.shakes,
      time,
      (act, since) =>
        self.does(act.need * 1.5) *
        sin(PI * clamp(since / (act.to - act.from))) ** 0.7 *
        sin((35 / haste) * since),
    )
  const chewing =
    live *
    calm *
    (1 - skull.licks) *
    (1 - walking.speed) *
    ((eats ? 0.9 : 0.8 * jaws.cud) * (1 - feeds) + 0.4 * feeds * (1 - jaws.bites))
  const chews = drinks ? 0 : jaws.grinds * chewing
  // A small opening of the lower jaw, followed by a swallow. The coat and
  // the pool take the very same beat, even when the clock is scrubbed.
  const strength = drinks ? live * (1 - smooth(0.01, 0.08, skull.lift)) : 0
  const beat = strength ? time * (0.93 + 0.22 * seed) + 7 * seed + 0.07 * sin(2.3 * time + 11 * seed) : 0
  const phase = beat - floor(beat)
  const draw = strength * smooth(0.02, 0.22, phase) * (1 - smooth(0.22, 0.42, phase))
  const licking = skull.licks * sin(2 * PI * 1.9 * time)
  // The nose starts up before the shoulders follow. Let the deer reach
  // forward into the lift and draw back as the chest catches up.
  const reach = lies ? 0 : 0.055 * clamp(skull.lift - breast.lift)
  const gazeUp = (eyes.lift - skull.lift) * 0.45 + eyes.nose - skull.nose - 0.2 * nod
  return {
    x: body.x,
    y: body.y,
    z: body.z,
    heading,
    roll: body.roll - 0.055 * curve.bend * walking.speed ** 2,
    pitch: pitch - 0.014 * push + 0.02 * start,
    bend: body.bend + curve.bend + (lies ? 0.1 : 0.16) * yawOf(breast),
    rise: bodyRise + rise,
    steady: drinks ? clamp(down) : 0,
    hips: hips - 0.13 * rests,
    shoulders: shoulders + 0.04 * rests,
    sway: [
      sway,
      along + tall * (0.022 * push - 0.012 * start) + (sip?.forward ?? 0.035 * tall * roams * far) * down,
    ],
    feet: footwork(self, body.feet, rests, stampOf(self, time)),
    neck: [
      neckUp(skull) +
        nod -
        0.1 * push +
        0.035 * bite * jaws.tugs +
        (eats ? 0 : 0.05 * live * calm * jaws.swallows),
      share(yawOf(neck)) + 0.5 * curve.soon,
      1 + (reaches - 1) * (lies ? 0 : clamp(1 - neck.lift)) + reach,
    ],
    // The upper half of the neck comes after the lower.
    crook: 0.5 * (neckUp(breast) - neckUp(skull)),
    head: [
      noseLow +
        (high.nose - noseLow) * neck.lift +
        skull.nose * clamp(skull.lift) +
        0.24 * skull.alert -
        0.35 * nod +
        0.06 * push +
        0.07 * bite * jaws.tugs -
        0.04 * chews -
        0.09 * licking,
      yawOf(skull) + curve.soon + 0.12 * shakes,
      skull.tilt * clamp(skull.lift) + 0.3 * shakes + 0.12 * skull.licks * sign(skull.yaw),
    ],
    ...(strength ? { sip: { phase, strength } } : {}),
    jaw: 0.13 * bite * jaws.opens + 0.075 * chews + 0.018 * draw,
    grind: drinks ? 0 : 0.021 * chewing * jaws.across,
    ears: earsOf(self, time, skull, shakes),
    gaze: [live * clamp(gazeUp, -0.15, 0.15), live * clamp(yawOf(eyes) - yawOf(skull), -0.35, 0.35)],
    blink: clamp(blinkAt(self, time) + (lies ? 0.85 * smooth(0.5, 0.1, skull.lift) : 0) + 0.25 * skull.licks),
    tail: tailOf(self, time, skull, start),
    breath,
    folded: lies,
  }
}

/** How its way bends under a deer and a little ahead of it. The spine follows
 * the first, and the head goes before into the second. */
function curveOf({ path, gone }: Progress, tall: number, stride: number) {
  const { length } = path
  if (!length) return { turn: 0, bend: 0, soon: 0 }
  const at = (metres: number) => path.at(clamp(metres, 0, length)).heading,
    ends = smooth(0, 0.5 * stride, gone) * smooth(0, 0.5 * stride, length - gone)
  // The path joins straight lanes to tight half circles. Average the turn
  // over a little of the animal's length so the chest starts turning before
  // the join and finishes after it. The prints and the route stay put.
  const heading = at(gone)
  const way = (distance: number) => {
    const angle = at(gone + distance) - heading
    return atan2(sin(angle), cos(angle))
  }
  const back = way(-0.3 * tall),
    front = way(0.3 * tall)
  const turn = ends * ((front + back) / 16 + (way(-0.15 * tall) + way(0.15 * tall)) / 4)
  const bend = ends * clamp(0.7 * (front - back), -0.42, 0.42)
  const soon = ends * clamp(0.75 * way(0.6 * tall), -0.6, 0.6) - turn
  return { turn, bend, soon }
}

/** A loud crack: for a moment the whole animal ducks and braces. */
function startled({ mind: { hears, haste }, often, live }: Self, time: number) {
  const n = sounds.number(time),
    { at, need, loud } = sounds.at(n),
    t = (time - at - haste * (0.08 + 0.3 * hears(n).late)) / 0.11
  return t > 0 && t < 20
    ? live *
        smooth(-0.08, 0.08, 1.25 * often - need * 0.98 - 0.02) *
        smooth(0.6, 0.9, loud) *
        exp(1) *
        t *
        exp(-t)
    : 0
}
/** And then it may stamp, to make whatever it was show itself: a forefoot goes
 * up slowly, waits, and comes down hard, once or twice. */
function stampOf({ mind: { hears, haste }, often, live, deer: { stance } }: Self, time: number) {
  const n = sounds.number(time),
    { at, need, loud, lasts } = sounds.at(n),
    own = hears(n),
    t = (time - at) / haste - 1.1 - own.late
  if ((stance !== 'Standing' && stance !== 'Grazing') || t < 0 || t > 3.2) return 0
  const once = (since: number) => smooth(0, 0.55, since) * (1 - smooth(0.8, 0.92, since))
  return (
    (own.late < 0.2 ? 1 : -1) *
    live *
    +own.joins *
    smooth(-0.08, 0.08, 1.25 * often - need * 0.98 - 0.02) *
    smooth(0.45, 0.6, loud) *
    (once(t) + (lasts > 3 ? once(t - 1.5) : 0))
  )
}
/** One hind leg rests on the tip of its hoof while the other carries, or a
 * forefoot is up for a stamp: the left one above 0, the right one below. A hoof on its way elsewhere does neither. */
function footwork({ deer }: Self, feet: DeerPose['feet'], rests: number, stamps: number) {
  if (!rests && !stamps) return feet
  const high = 0.1 * strideOf(deer)
  return feet.map((foot, i) => {
    const own = i > 1 ? rests : stamps,
      share = clamp(i % 2 ? -own : own) * clamp((foot.load - 0.25) / 0.25)
    if (!share) return foot
    return i > 1
      ? { ...foot, tip: foot.tip + 0.62 * share, load: foot.load - 0.3 * share }
      : {
          ...foot,
          y: foot.y + high * share,
          tip: foot.tip + 0.8 * share,
          fold: 0.9 * share,
          load: foot.load - 0.35 * share,
        }
  }) as unknown as DeerPose['feet']
}

/** Two ears with a will of their own: they turn to whatever makes a noise
 * before the head does, and get rid of a fly with a flick. */
function earsOf(
  { mind, live, does, deer: { animal }, heading, x, z }: Self,
  time: number,
  { alert, yaw, lift }: Head,
  shakes: number,
): DeerPose['ears'] {
  const n = sounds.number(time),
    sound = sounds.at(n),
    way = atan2(sound.x - x, sound.z - z) - heading - yaw
  const delay = 0.07 + 0.22 * mind.hears(n).late
  const ear = (i: 0 | 1) => {
    const [turn, laid] = mind.ears[i].at(time) as [number, number],
      front = cos(way),
      side = i ? -sin(way) : sin(way)
    // The nearer ear picks up a sound first. The far one can keep scanning.
    const since = time - sound.at - delay - 0.055 * (1 - side)
    const hears = live * flung(since, 0.15 * mind.haste) * (1 - eased(since - 1.8 - 0.4 * side, 0.6))
    const rest = live * (1 - 0.85 * alert) * (1 - 0.6 * hears)
    const flick = during(mind.flicks[i], time, (act, since) => {
      const lasts = act.to - act.from
      return since > lasts
        ? 0
        : does(act.need) * sin((PI * since) / lasts) * (0.5 - 0.5 * cos((2 * PI * since) / 0.155))
    })
    const back =
      (0.16 + 0.2 * (1 - clamp(lift))) * (1 - alert) +
      0.7 * rest * laid +
      hears * 0.3 * max(0, -front) +
      0.45 * flick +
      0.35 * abs(shakes)
    // Antlers stand right behind a male's ears and leave them little room.
    const male = animal.role === 'male',
      turned = 0.32 * alert + rest * turn + hears * (0.4 * front - 0.3 * max(0, -side)) - 0.6 * flick
    return [clamp(turned, -0.6, male ? 0.36 : 0.5), male ? min(0.24, 0.4 * back) : back] as const
  }
  return [ear(0), ear(1)]
}

/** A tail that hangs, and flicks in short bursts. A burst is also the last thing before the head goes down again. */
function tailOf(
  {
    mind,
    does,
    live,
    deer: {
      animal: { kind },
    },
  }: Self,
  time: number,
  { alert }: Head,
  start: number,
): DeerPose['tail'] {
  const brisk = kind === 'Fallow deer' ? 1.5 : kind === 'Red deer' ? 0.6 : 1,
    wag = (since: number, lasts: number) => smooth(0, 0.16, since) * (1 - smooth(lasts - 0.22, lasts, since))
  let up = 0,
    left = 0
  const n = mind.looks.number(time),
    k = mind.tail.number(time)
  for (const { to } of [mind.looks.at(n - 1), mind.looks.at(n)]) {
    const since = time - to + 0.55,
      much = live * alert * wag(since, 0.7),
      beat = 2 * PI * 2.9 * since
    up += 0.55 * much * sin(beat) ** 2
    left += 0.45 * much * sin(beat)
  }
  for (const { from, to, need, side, kind: phase, pace } of [mind.tail.at(k - 1), mind.tail.at(k)]) {
    const since = time - from,
      much = does(need * 0.9) * wag(since, to - from),
      beat = 2 * PI * 4.1 * since + phase
    up += much * (0.25 + 0.75 * sin(beat / 2) ** 2) * (0.45 + 0.7 * pace)
    left += 0.5 * much * side * sin(beat)
  }
  return [brisk * up + 0.16 * alert + 0.5 * start, brisk * left]
}
