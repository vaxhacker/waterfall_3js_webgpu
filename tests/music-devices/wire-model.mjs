// The device faces come along with their models. They take drags and arrow
// keys through two parts of the core SDK, which import nothing themselves.
// A score consumer has that package, and need not have Studio.
const hands = ['packages/waterfall-core/src/controls/pointer-hold.ts', 'packages/waterfall-core/src/controls/slide-key.ts']

// A score consumer needs numeric models. The DOM, editor registration,
// project lifecycle and Web Audio scheduler all belong to other entries.
export function wireModel(path) {
  return hands.includes(path.replaceAll('\\', '/')) || /^packages\/waterfall-core\/music\/waterfallmusic\/(?:sequence|scales|time-signature|routing|midi-effects|choice|(?:generators|devices)\/[a-z0-9-]+|guitar\/(?!(?:face|placement|mic-drawings)\.)[a-z0-9-]+|constellation\/(?:parameters|dials|rainradar|notemotel|junglegym))\.ts$/.test(path.replaceAll('\\', '/'))
}
