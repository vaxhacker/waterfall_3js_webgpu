const buttons = ['A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'LB', 'RB', 'LT', 'RT',
  'Back', 'Start', 'L3 · Left click', 'R3 · Right click', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Guide']
const axes = ['Left stick ←→', 'Left stick ↑↓', 'Right stick ←→', 'Right stick ↑↓']
export const padSource = (id: string) => id.startsWith('pad:') || id.startsWith('raw:')
export const validSource = (id: string) => /^(?:(?:pad|raw):(?:b\d+|a\d+[-+])|key:(?:arrow(?:up|down|left|right)|shift|shift\+[rpc]|[^?\p{C}]))$/u.test(id)
export function sourceLabel(id: string) {
  const code = id.slice(4)
  if (id.startsWith('key:arrow')) return `Arrow${code.slice(5, 6).toUpperCase()}${code.slice(6)}`
  if (id.startsWith('key:')) return code === ' ' ? 'Space' : code === 'shift' ? 'Shift' : code.toUpperCase().replace('SHIFT+', 'Shift + ')
  const standard = id.startsWith('pad:')
  if (code.startsWith('b')) return (standard && buttons[+code.slice(1)]) || `Button ${code.slice(1)}`
  const axis = +code.slice(1, -1)
  const name = standard && axes[axis]
  return name ? name.slice(0, -2) + name.at(code.endsWith('-') ? -2 : -1) : `Axis ${axis} ${code.at(-1)}`
}

export const keyRows = [
  [...'1234567890-='],
  [...'qwertyuiop[]'],
  [..."asdfghjkl;'"],
  ['shift', ...'zxcvbnm,./', 'arrowup'],
  ['shift+r', 'shift+p', 'shift+c', ' ', 'arrowleft', 'arrowdown', 'arrowright'],
]

export function padChannels(standard = true, buttonCount = buttons.length, axisCount = axes.length) {
  const prefix = standard ? 'pad:' : 'raw:'
  return [
    ...Array.from({ length: buttonCount }, (_, i) => `${prefix}b${i}`),
    ...Array.from({ length: axisCount }, (_, i) => [`${prefix}a${i}-`, `${prefix}a${i}+`]).flat(),
  ]
}

export function keySource(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const key = e.key.toLowerCase()
  const id = `key:${e.shiftKey && /^[rpc]$/.test(key) ? 'shift+' : ''}${key}`
  return validSource(id) ? id : undefined
}
