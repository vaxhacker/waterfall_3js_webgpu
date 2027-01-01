import { html, nothing, type LitElement } from 'lit'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import type { ShortcutProfile } from '@waterfallsim/studio/ui/app-shortcuts'
import '@waterfallsim/studio/ui/app-shortcuts'
import { ControlLayout } from '@waterfallsim/studio/ui/control-layout'
import { IconOrder } from '@waterfallsim/studio/ui/icon-order'
import { icon } from '@waterfallsim/studio/ui/icons'
import { ToolbarApps } from '@waterfallsim/studio/ui/toolbar-apps'
import { ToolbarConfig, type BarId } from '@waterfallsim/studio/ui/toolbar-config'

type OrderedBar = Exclude<BarId, 'apps'>
type OpenApps = () => ReadonlySet<AppId>
const selectors: Record<OrderedBar, string> = {
  scene: '.bar-pin',
  tools: ':is(.tool-pair,.bar-pin)',
  utilities: ':is(.square,studio-launch,instrument-menu,on-air-light,.copy-image,.save-image,.bar-pin), :scope > .studio-actions > button',
  readouts: ':is(.math-button,.square,flow-action,.bar-pin)',
  corner: ':is(.square,.bar-pin)',
}

export interface ToolbarHost {
  launch(id: AppId): void
  chooseShortcut(index: number): void
  resetLauncher(): void
  selectors?: Partial<Record<OrderedBar, string>>
}

/** One instance per Lit host. Existing bars keep their own DOM, command
 * handlers and focus. The workspace supplies the common movable parts. */
export class ToolbarWorkspace {
  readonly layout: ControlLayout
  readonly bars
  readonly icons
  private readonly apps: ToolbarApps
  private readonly targets

  constructor(private readonly host: LitElement, private readonly actions: ToolbarHost,
    readonly config = new ToolbarConfig()) {
    this.layout = new ControlLayout(() => host.requestUpdate(), this.reset, config)
    this.bars = {
      apps: this.layout.bar('apps'), scene: this.layout.bar('scene'), utilities: this.layout.bar('utilities'),
      tools: this.layout.bar('tools'), readouts: this.layout.bar('readouts'), corner: this.layout.bar('corner'),
    }
    this.targets = Object.values(this.bars)
    const order = (id: OrderedBar) => new IconOrder(id, actions.selectors?.[id] ?? selectors[id], undefined,
      item => (id === 'utilities' ? this.layout.lift(item) : undefined) ?? this.apps.lift(item), config)
    this.icons = {
      scene: order('scene'), tools: order('tools'), utilities: order('utilities'),
      readouts: order('readouts'), corner: order('corner'),
    }
    this.apps = new ToolbarApps(host, this.bars, this.icons, this.bars.apps, config, id => actions.launch(id))
  }

  readonly reset = () => {
    this.layout.reset()
    for (const order of Object.values(this.icons)) order.reset()
    this.actions.resetLauncher()
  }

  setDocked(show: boolean) {
    if (show === this.config.docked) return
    this.config.docked = show
    this.host.requestUpdate()
  }

  // Scenes mounts its grip on the outside and its pins inside the chooser.
  grip(id: BarId) { return this.apps.grip(this.bars[id]) }
  pins(id: OrderedBar, open: OpenApps) { return this.apps.buttons(this.bars[id], open) }
  controls(id: OrderedBar, open: OpenApps) {
    return html`${this.pins(id, open)}${this.grip(id)}`
  }

  panels() {
    return html`${this.layout.panel(this.targets, this.apps.edit)}${this.apps.render()}`
  }

  appDock(open: OpenApps, profile?: ShortcutProfile) {
    if (!this.config.docked) return nothing
    return html`<div class="glass app-dock" role="toolbar" aria-label="App dock">
      ${this.grip('apps')}
      <app-shortcuts dock .profile=${profile} .lift=${this.apps.fromDock} .open=${open()}
        @open-app=${(e: CustomEvent<AppId>) => this.actions.launch(e.detail)}
        @choose-shortcut=${(e: CustomEvent<number>) => this.actions.chooseShortcut(e.detail)}>
      </app-shortcuts>
      <button class="unpin" title="Hide app dock" aria-label="Hide app dock"
        @click=${() => this.setDocked(false)}>${icon('close', 15)}</button>
    </div>`
  }
}
