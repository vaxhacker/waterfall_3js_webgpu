import { BASE_SCENE, sentence, type Guide, type Step, type Look } from '@waterfallsim/donut/guides'
import { code, newTermId, directionOf, lengthOf, OPS, presetById, type ShapeId } from '@waterfallsim/donut/math'
import { amountDown, rowAmount } from '@waterfallsim/donut/math/row'
import { addNumber, opening, position, recall, sample, type Scene } from '@waterfallsim/donut/scene'

// Reconstruct each lesson independently so going backwards never consumes
// the user's undo history. Former menu and focus cues stay inside Guides.
export function lesson(guide: Guide, index: number) {
  const step = guide.steps[index]
  if (!step) throw RangeError('Unknown step')
  let scene = opening()
  let previous = scene
  let look: Look = 'corner'
  function apply(id: string) {
    const [action, arg = ''] = id.split(':')
    const n = Number(arg)
    const s = scene
    const terms = s.terms
    if (action === 'undo') { scene = previous; return }
    previous = s
    switch (action) {
      case 'chip': scene = { ...s, terms: addNumber(terms, n) }; break
      case 'remove': scene = { ...s, terms: terms.filter(t => t.n !== n) }; break
      case 'amt-':
      case 'start+': scene = { ...s, terms: terms.map(t => {
        if (t.n !== n) return t
        const len = lengthOf(t.amount)
        return { ...t, amount: rowAmount(action === 'amt-' ? amountDown(len) : len,
          (directionOf(t.amount) ?? 0) + (action === 'start+' ? 15 : 0)) }
      }) }; break
      case 'code': scene = { ...s, terms: code(terms, 'mod4') }; break
      case 'op': scene = { ...s, terms: OPS.find(o => o.id === arg)!.apply(terms) }; break
      case 'labels': case 'contours': scene = { ...s, [action]: !s[action] }; break
      case 'four': scene = { ...s, paintAll: !s.paintAll }; break
      case 'pull': scene = { ...s, pullK: n }; break
      case 'preset': scene = recall(s, presetById(arg)!); break
      case 'shape': case 'more': scene = { ...s, ...position(arg as ShapeId) }; break
      case 'measure': case 'paint': case 'relief': scene = { ...s, [action]: arg }; break
      case 'size+': scene = { ...s, reliefSize: Math.min(3, s.reliefSize + 1) as Scene['reliefSize'] }; break
      case 'look': look = arg as Look; break
      case 'open': break
      default: throw Error('Unknown guide action ' + id)
    }
  }
  function setUp(current: Step) {
    if (current.scene) {
      const start = current.scene
      scene = { ...opening(), ...BASE_SCENE, ...position(start.shapeId ?? 'horn', start.probe),
        ...start, terms: (start.terms ?? []).map(t => ({ ...t, id: newTermId() })), pullK: current.pullK ?? 1 }
      if (current.look) look = current.look
      for (const op of current.ops ?? []) apply('op:' + op)
    } else if (current.prev) {
      setUp(current.prev)
      if (current.prev.press) apply(current.prev.press)
      if (current.prev.reach) {
        const { u, v } = current.prev.reach
        scene = { ...scene, probe: { u, v } }
      }
    }
  }
  setUp(step)
  return { scene, look: look as Look, step, text: sample(scene, () => sentence(step, { s: scene, pullK: scene.pullK })) }
}
