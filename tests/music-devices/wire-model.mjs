// The device faces come along with their models. They take drags and arrow
// keys through two parts of the core SDK, which import nothing themselves.
// A score consumer has that package, and need not have Studio.
// Warp and the tape instruments also report required Wasm failures. Only
// the core kernel module is allowed, never a Studio host or its scheduler.
const core = ['src/controls/pointer-hold.ts', 'src/controls/slide-key.ts', 'src/audio/kernel.ts']

// A score consumer needs numeric models. The DOM, editor registration,
// project lifecycle and Web Audio scheduler all belong to other entries.
export function wireModel(path) {
  return core.includes(path.replaceAll('\\', '/')) || /^examples\/mixer\/waterfallmusic\/(?:sequence|scales|time-signature|routing|midi-effects|choice|(?:generators|devices)\/[a-z0-9-]+|guitar\/(?!(?:face|placement|mic-drawings)\.)[a-z0-9-]+|constellation\/(?:parameters|dials|rainradar|notemotel|junglegym))\.ts$/.test(path.replaceAll('\\', '/'))
}
