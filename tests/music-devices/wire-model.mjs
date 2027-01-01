// The device faces come along with their models. Their drag code is one small
// file of Studio that imports nothing.
const drag = 'src/controls/pointer-hold.ts'

// A score consumer needs numeric models. The DOM, editor registration,
// project lifecycle and Web Audio scheduler all belong to other entries.
export function wireModel(path) {
  return path.replaceAll('\\', '/') === drag || /^examples\/mixer\/waterfallmusic\/(?:sequence|scales|time-signature|routing|midi-effects|choice|(?:generators|devices)\/[a-z0-9-]+|guitar\/(?!(?:face|placement|mic-drawings)\.)[a-z0-9-]+|constellation\/(?:parameters|dials|rainradar|notemotel|junglegym))\.ts$/.test(path.replaceAll('\\', '/'))
}
