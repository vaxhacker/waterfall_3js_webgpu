import { controls } from '@waterfallsim/studio/scene/settings'
import { gestures, type Gesture, type GestureId } from '@waterfallsim/studio/scene/macro-gestures'
import { defaults, route, validTarget, type Route, type Routes, type Target } from '@waterfallsim/studio/controls/bindings'
import { sensePreferences, type SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import { copyPadRoutes, tuning, type Program, type Tuning } from '@waterfallsim/studio/controls/controllers/profiles'

export interface Factory extends Program { group: string }
const preset = (group: string, title: string, tip: string, overrides: Routes = {},
  tune: Partial<Tuning> = {}, sense: Partial<SenseOptions> = {}, zone = .16): Factory => ({
    group, title, tip, routes:{ ...copyPadRoutes(defaults), ...overrides },
    zone, tune:tuning(tune), sense:sensePreferences(sense), edited:false,
  })
const one = (target: Target) => [route(target)]
const fly = 'Camera'
const sound = 'Performance'
const hold = (target: Target, amount: number) => route(target, { amount, attack:80, release:420 })
const programs = [
  preset(fly, 'Classic', 'Hold R3 for spray, mist and bloom.'),
  preset(fly, 'Cinematic flight', 'Slow tracking with gentle turns. Use the bumpers for altitude.',
    {}, { move:55, look:34, curve:165 }, { bank:true, sensitivity:65, resistance:2 }, .1),
  preset(fly, 'Helicopter', 'Left stick strafes and climbs. Use the bumpers to fly forward or back.',
    { 'pad:a1-':one('rise'), 'pad:a1+':one('sink'), 'pad:b4':one('back'), 'pad:b5':one('forward') },
    { move:76, look:80 }, { bank:true, motion:true, triggers:'Speed' }),
  preset(fly, 'Wildlife photographer', 'Fine framing. Use the left bumper for Photo and the right for a PNG.',
    { 'pad:b4':one('photo'), 'pad:b5':one('png') }, { move:24, look:21, trigger:52, curve:190 },
    { triggers:'Photo', resistance:6, vibration:15 }, .08),
  preset(fly, 'Low pass', 'Fast travel with precise turns. Hold RT for boost and LT to descend.',
    { 'pad:b6':one('sink'), 'pad:b7':one('boost') }, { move:162, look:77, curve:82 }, { vibration:58 }),
  preset(fly, 'Reverse tilt', 'Pull back to look up in place. Push forward to look down.',
    { 'pad:a3+':one('pitchUp'), 'pad:a3-':one('pitchDown') }, { look:65 }),
  preset(fly, 'One hand', 'Orbit and pitch on the left stick. LB zooms in and LT zooms out.',
    { 'pad:a0-':one('west'), 'pad:a0+':one('east'), 'pad:a1-':one('pitchUp'), 'pad:a1+':one('pitchDown'),
      'pad:b4':one('closer') }, { look:65 }, {}, .22),
  preset(fly, 'Water tools', 'Choose Pour or Splash with the bumpers. Hold RT to thicken the stream.',
    { 'pad:b4':one('Pour'), 'pad:b5':one('Splash'), 'pad:b7':[hold('+discharge',55),hold('+pourSpeed',45)] },
    { impact:75 }, { touch:'Water', triggers:'Pour', resistance:6 }),
  preset(sound, 'Dub scientist', 'LT cuts the highs. RT lifts Return A and adds saturation with Master Tape on.',
    { 'pad:b6':[hold('-audioToneMasterHigh',54)], 'pad:b7':[hold('+audioTapeALevel',15),hold('+audioTapeSaturation',38)] },
    { pulse:86 }, { touch:'Effects', gyroEffect:'Reverb', beat:true }),
  preset(sound, 'Tape return', 'LT adds saturation with Master Tape on. RT lifts Return B.',
    { 'pad:b6':[hold('+audioTapeSaturation',78)], 'pad:b7':[hold('+audioTapeBLevel',15)] },
    { trigger:120 }, { gyroEffect:'Filter', touch:'Effects' }),
  preset(sound, 'Beat conductor', 'LT slows the clock and RT speeds it up. Hold R3 to lift Return A.',
    { 'pad:b6':[hold('-audioTempo',30)], 'pad:b7':[hold('+audioTempo',45)], 'pad:b11':[hold('+audioTapeALevel',12)] },
    { pulse:98, spray:15 }, { beat:true, vibration:64, touch:'Effects' }),
  preset(sound, 'Dam break', 'Hold RT for a surge of water. LT slows time. R3 throws up mist.',
    { 'pad:b6':[hold('-timeScale',64)], 'pad:b7':[hold('+flow',80),hold('+spray',65),hold('+mist',42)] },
    { spray:100, impact:100 }, { vibration:78, touch:'Water' }),
]

// Reuse the authored motion of each macro as two ordinary, editable Hold
// assignments. The player never needs the original macro or its name.
const banks: [string, GestureId[]][] = [
  ['Water', ['head','chute','spill','wirefall','airfall','lacefall','spillway','channels','notches','threads',
    'kick','froth','splinter','longlight','see','rainpool','backwash','wakes','surges','whiteair','softplume',
    'comb','halos','shred','crest','wave','mist','ripples','whirl','rapids','current','skip','pour','ice']],
  ['Weather', ['wind','rain','snow','fog','clouds','sun','night','haze','smoke','embers','autumn','stars']],
  ['Lens', ['amber','cobalt','chroma','flare','prism','focus','glow','grade','contrast','grain','film','trails']],
]
function gestureRoutes([, ...strokes]: Gesture, sign: number) {
  const result: Route[] = []
  for (const [key, delta, curve = 1] of strokes) {
    const target = `${delta * sign > 0 ? '+' : '-'}${key}`
    if (!validTarget(target) || result.some(r => r.target === target)) continue
    const [, lo, hi] = controls[key]
    if (hi <= lo) continue
    const amount = Math.min(100, Math.max(1, Math.round(Math.abs(delta) * 165 / (hi - lo))))
    result.push(route(target, { amount, shape:curve > 1.1 ? 'Late' : curve < 1 ? 'Early' : 'Linear',
      attack:140, release:670 }))
  }
  return result
}
export function controllerPresets(): Factory[] {
  return [...programs, ...banks.flatMap(([group, ids]) => ids.map(id => {
    const gesture = gestures[id]
    const left = gestureRoutes(gesture, -1), right = gestureRoutes(gesture, 1)
    const moves = right.slice(0, 2).map(r => controls[r.target.slice(1) as keyof typeof controls][0]).join(' and ')
    return preset(group, gesture[0], `RT shapes ${moves}. LT reverses. Release to return.`,
      { 'pad:b6':left, 'pad:b7':right }, { curve:118, look:78 })
  }))]
}
