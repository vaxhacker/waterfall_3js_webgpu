import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Settings } from '../sim/settings'
import { ownerIcon } from './app-activity'
import { emit, SettingsPanel, type Field } from './fields'
import type { FloodMonitor } from './flood'
import { revealSetting } from './reveal'
import { SettingList } from './setting-list'
import type { SettingChange } from './setting-row'
import { folderTrail, SettingTree, type SettingFolder } from './setting-tree'
import { simulationPieces, type SimulationPlace } from './simulation-folders'
import { openBodies, treeTrail, type TreeNode } from './tree-view'
import styles from './styles/settings-folders.css'

type Folder = SettingFolder<SimulationPlace>

/** Apps and mixer channels keep the icons of their windows. */
const symbol = (node: TreeNode) => {
  const { id, fields, children, unused } = node as Folder
  const [top, , deeper] = id.split(' › ')
  const key = unused ?? fields[0] ?? children[0]?.fields[0]
  return deeper === undefined && id !== top && key && (top === 'Apps' || top === 'Mixer') ? ownerIcon(key, id) : nothing
}

/** Every setting as folders, with the real controls inside the open ones.
 * It remembers which are open. Small screens show one folder at a time.
 *
 * @fires everything the controls inside do
 * @fires open-mixer the first field of an effect that is not in its chain
 */
export class SettingsFolders extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    base: { attribute: false },
    tags: { attribute: false },
    changes: { attribute: false },
    floodMonitor: { attribute: false },
    paused: { type: Boolean },
    expanded: { state: true },
    current: { state: true },
    paged: { state: true },
  }
  static override styles = [...super.styles, styles]
  /** Authored values. `settings` adds automation. */
  declare base: Settings
  declare tags: ReadonlyMap<string, readonly string[]>
  declare changes: ReadonlyMap<Field, SettingChange>
  declare floodMonitor?: FloodMonitor
  declare paused: boolean
  declare private expanded: ReadonlySet<string>
  declare private current: string
  declare private paged: boolean
  private readonly tree = new SettingTree<SimulationPlace>(simulationPieces)
  private readonly small = matchMedia('(max-width: 600px), (max-height: 550px)')
  private readonly resize = () => (this.paged = this.small.matches)

  constructor() {
    super()
    this.tags = new Map()
    this.changes = new Map()
    this.paused = false
    this.expanded = new Set()
    this.current = ''
    this.resize()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.small.addEventListener('change', this.resize)
    this.resize()
  }
  override disconnectedCallback() {
    this.small.removeEventListener('change', this.resize)
    super.disconnectedCallback()
  }
  // Live values arrive on every frame. Closed folders show none.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && changed.size === 1 && changed.has('settings') && !this.bodies.length) return false
    return super.shouldUpdate(changed)
  }

  private get nodes() {
    return this.tree.nodes(this.base)
  }
  private get bodies(): readonly Folder[] {
    if (!this.paged) return openBodies(this.nodes, this.expanded)
    const here = treeTrail(this.nodes, this.current).at(-1)
    return here?.filled ? [here] : []
  }
  private readonly toggleNode = ({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
    const expanded = new Set(this.expanded)
    if (open) expanded.add(id)
    else expanded.delete(id)
    this.expanded = expanded
  }
  private readonly enter = (event: CustomEvent<string>) => (this.current = event.detail)
  private readonly choose = (event: CustomEvent<string>) => {
    const unused = treeTrail(this.nodes, event.detail).at(-1)?.unused
    if (unused) emit(this, 'open-mixer', unused)
  }

  /** Open the folder of a setting and focus its control. A folder can leave
   * one out until another setting asks for it. Then this returns false. */
  async reveal(field: Field) {
    const trail = folderTrail(this.nodes, field)
    const place = trail.at(-1)
    if (!place) return false
    this.expanded = new Set([...this.expanded, ...trail.map(({ id }) => id)])
    this.current = place.id
    await this.updateComplete
    for (const body of this.renderRoot.querySelectorAll<SettingsPanel>(`[slot="${CSS.escape(place.id)}"] > *`)) {
      if (body instanceof SettingList && !(await body.show(field))) continue
      if (await revealSetting(body, field)) return true
    }
    return false
  }

  private body({ id, pieces, fields }: Folder) {
    const { settings, base, pins, tags, changes } = this
    return html`<div slot=${id}>
      ${pieces.map(({ place, folder }) => html`<simulation-folder .place=${place} .folder=${folder} .settings=${settings}
        .base=${base} .pins=${pins} .floodMonitor=${this.floodMonitor} .paused=${this.paused}></simulation-folder>`)}
      ${fields.length ? html`<setting-list located .fields=${fields} .settings=${settings} .pins=${pins}
        .tags=${tags} .changes=${changes}></setting-list>` : nothing}
    </div>`
  }
  protected override render() {
    return html`<tree-view label="All settings" .nodes=${this.nodes} .expanded=${this.expanded}
        ?paged=${this.paged} .current=${this.current} .symbol=${symbol}
        @toggle-node=${this.toggleNode} @enter-node=${this.enter} @choose-node=${this.choose}>
      ${repeat(this.bodies, ({ id }) => id, (folder) => this.body(folder))}
    </tree-view>`
  }
}
customElements.define('settings-folders', SettingsFolders)
