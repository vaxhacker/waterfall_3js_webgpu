import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Settings } from '../sim/settings'
import { matchesRecipe } from './preset-picker'

type Host = ReactiveControllerHost & { scene?: object | undefined; settings: Settings }
type Edit = { before: Partial<Settings>; after: Partial<Settings> }

/** One local Undo per loaded visit. The owner can rebuild settings during a
 * drag and several visits may have identical values for every edited field. */
export class SceneUndo implements ReactiveController {
  private owner: object | undefined
  private settings: Settings | undefined
  private edit: Edit | undefined
  private gesture?: { pointer: number; previous: Edit | undefined; layout: Settings; edit?: Edit }

  constructor(private readonly host: Host, private readonly apply: (patch: Partial<Settings>) => void) {
    host.addController(this)
  }
  get available() { return !!this.edit && this.owner === this.host.scene }
  get layout() { return this.gesture?.layout ?? this.host.settings }

  hostUpdate() {
    const replaced = this.settings !== this.host.settings
    this.settings = this.host.settings
    if (this.owner !== this.host.scene || (replaced && this.edit && !matchesRecipe(this.settings, this.edit.after))) {
      this.owner = this.host.scene
      this.edit = undefined
      delete this.gesture
    }
  }

  hostDisconnected() { delete this.gesture }

  readonly begin = (event: PointerEvent) => {
    const input = event.composedPath()[0]
    if (!event.isPrimary || event.button || !(input instanceof HTMLInputElement) || input.type !== 'range') return
    this.gesture = { pointer: event.pointerId, previous: this.edit, layout: this.host.settings }
  }

  readonly finish = (event: Event) => {
    if (event instanceof PointerEvent && this.gesture?.pointer !== event.pointerId) return
    if (this.gesture?.edit) this.host.requestUpdate()
    delete this.gesture
  }

  readonly remember = ({ detail }: CustomEvent<Partial<Settings>>) => {
    if (this.owner !== this.host.scene) return
    // A two-axis gesture may touch a new field long after its first move.
    const prior = Object.fromEntries((Object.keys(detail) as (keyof Settings)[])
      .map(key => [key, this.host.settings[key]]))
    const previous = this.gesture?.edit
    const edit = {
      before: { ...prior, ...previous?.before },
      after: { ...previous?.after, ...detail },
    }
    if (this.gesture) this.gesture.edit = edit
    if (!matchesRecipe(edit.after, edit.before)) this.edit = edit
    else if (this.gesture) this.edit = this.gesture.previous
  }

  readonly restore = () => {
    if (!this.edit || !this.available || !matchesRecipe(this.host.settings, this.edit.after)) return
    const { before } = this.edit
    this.edit = undefined
    delete this.gesture
    this.apply(before)
    this.host.requestUpdate()
  }
}
