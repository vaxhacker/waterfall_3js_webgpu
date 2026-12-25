import { brand } from '../../brand'
import { html } from 'lit'
import { icon, type Icon } from '../controls/icons'

const actionHelp: Partial<Record<Icon, string>> = {
  shuffle: 'Choose how far to vary the scene, from subtle changes to a new landscape.',
  json: `Edit or restore this scene. Open saved JSON files and ${brand.name} PNGs here.`,
  share: 'Send this scene or your tours as a link, a GitHub gist or a file. Open what others send you.',
  flip: 'Rotate the view and pointer controls together by half a turn.',
  camera:
    'Freeze this shot and render up to 16K. Press C for a quick PNG or Shift+C to copy.',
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
