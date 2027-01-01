// The device faces come along with their models. They take drags and arrow
// keys through two small files of Studio that import nothing.
const hands = ['src/controls/pointer-hold.ts', 'src/controls/range-step.ts']

// A score consumer needs numeric models. The DOM, editor registration,
// project lifecycle and Web Audio scheduler all belong to other entries.
export function wireModel(path) {
  return hands.includes(path.replaceAll('\\', '/')) || /^examples\/mixer\/waterfallmusic\/(?:sequence|scales|time-signature|routing|midi-effects|choice|(?:generators|devices)\/[a-z0-9-]+|guitar\/(?!(?:face|placement|mic-drawings)\.)[a-z0-9-]+|constellation\/(?:parameters|dials|rainradar|notemotel|junglegym))\.ts$/.test(path.replaceAll('\\', '/'))
}
