import { html, LitElement, type PropertyDeclarations } from 'lit'
import { presetIndex } from '@waterfallsim/studio/scene/config'
import { opens, type EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { presets } from '@waterfallsim/studio/scene/settings'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { EarlierSession } from '@waterfallsim/studio/ui/history-store'
import '@waterfallsim/studio/ui/row-table'
import type { TableColumn } from '@waterfallsim/studio/ui/row-table'
import { dayTime, sceneName } from '@waterfallsim/studio/ui/step-words'
import styles from './styles/session-list.css'

interface Line {
  /** Empty for the session of this tab. */
  readonly id: string
  readonly last: number
  readonly when: string
  readonly scenes: string
  readonly steps: number
}
const columns: readonly TableColumn<Line>[] = [
  { id: 'when', name: 'Session', value: ({ last }) => last, cell: ({ when }) => when, down: true },
  { id: 'scenes', name: 'Scenes', value: ({ scenes }) => scenes, wide: true },
  { id: 'steps', name: 'Steps', value: ({ steps }) => steps, cell: ({ steps }) => steps.toLocaleString('en'), down: true },
]
/** A scene can have another name by now. */
const nameNow = (name: string) => presets[presetIndex(name)]?.name ?? name
/** Every scene once, the newest first. */
function scenesOf(history: EditHistory) {
  const visits = [...history.children().values()].flat().filter(opens).sort((a, b) => b.id - a.id).map(({ visit }) => visit)
  return [...new Set([...visits, history.root].map(sceneName))]
}

/** The session of this tab and those before it, one line each. One is selected.
 *
 * @fires select-row the id of a session, empty for the one of this tab
 */
export class SessionList extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false }, revision: { attribute: false }, sessions: { attribute: false }, selected: {},
  }
  static override styles = [...foundation, styles]
  /** What this tab does now. */
  declare history: EditHistory
  /** The history is one object. This tells when it has something new. */
  declare revision: number
  declare sessions: readonly EarlierSession[]
  declare selected: string

  constructor() {
    super()
    this.sessions = []
    this.selected = ''
  }
  private get lines(): Line[] {
    return [
      { id: '', last: Infinity, when: 'This session', scenes: scenesOf(this.history).join(', '), steps: this.history.size },
      ...this.sessions.map(({ id, last, open, scenes, steps }) =>
        ({ id, last, when: open ? `Another tab, ${dayTime(last)}` : dayTime(last), scenes: scenes.map(nameNow).join(', '), steps })),
    ]
  }
  protected override render() {
    return html`<row-table label="Sessions" sort="when" down .columns=${columns} .rows=${this.lines} .selected=${this.selected}></row-table>`
  }
}
customElements.define('session-list', SessionList)
