import type { ReactiveController, ReactiveControllerHost } from 'lit'
import { EditLinks } from '@waterfallsim/studio/scene/edit-links'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { retireWhenHidden } from '@waterfallsim/studio/ui/scene-gesture'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'

type Host = ReactiveControllerHost & { scene?: object | undefined; settings: Settings }
type Edit = { before: Partial<Settings>; after: Partial<Settings>; links: EditLinks }

/** One local Undo per loaded visit. The owner can rebuild settings during a
 * drag and several visits may have identical values for every edited field. */
export class SceneUndo implements ReactiveController {
  private owner: object | undefined
  private settings: Settings | undefined
  private edit: Edit | undefined
  private gesture?: {
    pointer: number
    input: HTMLInputElement
    source: EventTarget
    previous: Edit | undefined
    layout: Settings
    edit?: Edit
    watch: AbortController
  }

  constructor(private readonly host: Host, private readonly apply: (patch: Partial<Settings>) => void) {
    host.addController(this)
  }
  get available() { return !!this.edit && this.owner === this.host.scene }
  get layout() { return this.gesture?.layout ?? this.host.settings }

  hostUpdate() {
    const replaced = this.settings !== this.host.settings
    this.settings = this.host.settings
    if (this.owner !== this.host.scene || (replaced && this.edit && !this.edit.links.current(this.settings, this.edit.after))) {
      this.owner = this.host.scene
      this.edit = undefined
      this.clear()
    }
  }

  hostUpdated() {
    if (this.gesture && !this.gesture.input.isConnected) this.clear()
  }

  private clear() {
    this.gesture?.watch.abort()
    delete this.gesture
  }

  hostDisconnected() { this.clear() }

  readonly begin = (event: PointerEvent) => {
    const input = event.composedPath()[0]
    if (!event.isPrimary || event.button || event.ctrlKey || !(input instanceof HTMLInputElement) || input.type !== 'range') return
    this.clear()
    const root = input.getRootNode()
    const source = root instanceof ShadowRoot ? root.host : input
    const watch = new AbortController()
    this.gesture = { pointer: event.pointerId, input, source, watch, previous: this.edit, layout: this.host.settings }
    retireWhenHidden(input, watch.signal, () => {
      this.clear()
      this.host.requestUpdate()
    })
    // Keep the final tune from the target before retiring a drag released
    // outside the panel. A second editor taking focus is not a release.
    for (const name of ['pointerup', 'pointercancel', 'blur'])
      window.addEventListener(name, this.finish, { signal: watch.signal })
  }

  readonly finish = (event: Event) => {
    if (!this.gesture || (event instanceof PointerEvent && this.gesture.pointer !== event.pointerId)) return
    if (this.gesture.edit) this.host.requestUpdate()
    this.clear()
  }

  readonly remember = (event: CustomEvent<Partial<Settings>>) => {
    if (this.owner !== this.host.scene) return
    const { detail } = event
    const drag = this.gesture
    const field = drag?.input.dataset.undoField
    const same = drag && event.composedPath()[0] === drag.source && (!field || Object.hasOwn(detail, field)) ? drag : undefined
    // A two-axis gesture may touch a new field long after its first move.
    const prior = Object.fromEntries((Object.keys(detail) as (keyof Settings)[])
      .map(key => [key, this.host.settings[key]]))
    const previous = same?.edit
    const links = previous?.links ?? new EditLinks()
    links.record(this.host.settings, detail)
    const edit = {
      links,
      before: { ...prior, ...previous?.before },
      after: { ...previous?.after, ...detail },
    }
    if (same) same.edit = edit
    if (!matchesRecipe(edit.after, edit.before)) {
      this.edit = edit
      // Cancel must reveal the newer, separate edit in Undo.
      if (drag && !same) drag.previous = edit
    } else if (same) this.edit = same.previous
  }

  readonly restore = () => {
    if (!this.edit || !this.available || !this.edit.links.current(this.host.settings, this.edit.after)) return
    const { before, links } = this.edit
    this.edit = undefined
    this.clear()
    this.apply(links.include(before))
    this.host.requestUpdate()
  }
}
