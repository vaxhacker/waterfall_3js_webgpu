import { html } from 'lit'
import { icon, type Icon } from './icons'

const actionHelp: Partial<Record<Icon, string>> = {
  shuffle: 'Choose how far to vary the scene, from subtle changes to a new landscape.',
  json: 'Edit, restore or share this scene. Open saved JSON files and Cascɐdè PNGs here.',
  flip: 'Rotate the view and pointer controls together by half a turn.',
  camera:
    'Save a full-resolution PNG with a scene snapshot you can reopen later. Press Shift+C to copy an image.',
  copyImage:
    'Copy the picture for chat. Wait for PNG copied, then paste. Press C for a full-resolution file.',
  focus: 'Return to the opening view of this landscape.',
  step: 'Move the frozen scene forward by one physics step.',
  minus: 'Hide this panel while keeping the current settings.',
  reset: 'Restore this preset’s original settings.',
  keys: 'Show keyboard controls and shortcuts.',
  hide: 'Clear the view. Use the eye button or press H to bring the controls back.',
}
export function action(name: Icon, label: string, fn: () => void, size = 19) {
  const description = actionHelp[name]
  return html`<button
    data-tip=${description ?? label}
    aria-description=${description ?? ''}
    aria-label=${label}
    class="square"
    @click=${fn}
  >
    ${icon(name, size)}
  </button>`
}
