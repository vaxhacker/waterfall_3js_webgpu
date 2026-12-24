/**
 * Jumps: from the name of a setting to its control. A jump opens the window
 * that has it, turns that window to the right page, and gives the control the
 * keyboard and a ring. If something else has to be set first, it goes there
 * and says so. window-controller.ts opens the windows.
 */
import type { LitElement, ReactiveController, ReactiveControllerHost } from 'lit'
import type { Lab } from '../lab'
import { unassignedMacro } from '../sim/macros'
import type { Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import type { ColorConsole } from './color-console'
import type { SceneCrossfader } from './crossfader'
import { focusWindow } from './events'
import type { Field } from './fields'
import { type InstrumentId, instrumentEntry, instrumentFor } from './instrument-catalog'
import { JumpLine } from './jump-line'
import type { LfoRack } from './lfo'
import { lift } from './lift'
import type { SoundMixer } from './mixer'
import type { MoonbeamzStudio } from './moonbeamz'
import { type Landing, revealSetting } from './reveal'
import { sensorRoute } from './sensor-layout'
import type { SensorStudio } from './sensor-studio'
import { heldInExplorer, settingEntry, takenOver } from './setting-entry'
import { appFor } from './setting-place'
import { explain, ringJump, spotlight } from './setting-spotlight'
import type { SettingsExplorer } from './settings-explorer'
import type { InputDestination, SideChain } from './sidechain'
import { smallScreen } from './small-screen'
import { studiosReady } from './studio-loader'
import type { StudioWindow } from './studio-window'
import type { WrldsStudio } from './wrlds-studio'
import type { WhitewaterStudio } from './whitewater-studio'
import type { SpheresStudio } from './spheres-studio'
import type { OrreryStudio } from './orrery'
import type { GripHand } from './grip-hand'
import type { ChromaFlow } from './dye'
import type { DryftStudio } from './dryft'
import type { WaterfallDesigner } from './designer'
import type { Beamz } from './beamz'
import type { StudioId, WindowController } from './window-controller'

/** What a jump needs from the app around it. */
export interface JumpShell extends ReactiveControllerHost {
  readonly renderRoot: HTMLElement | DocumentFragment
  readonly windows: WindowController
  readonly lab: Lab
  /** The scene being edited. */
  readonly editable: Settings
  /** Close the menu and show the controls. */
  showControls(): void
  /** Show the A/B mix that is on, with all of its controls. */
  unfoldMix(): Promise<SceneCrossfader | null>
  hint(message: string): void
  /** Take this line off the picture, unless another one has replaced it. */
  dismissHint(message: string): void
  addEventListener(type: string, listener: (event: CustomEvent) => void): void
}

/** Says if no later jump has been asked for. */
type Current = () => boolean
type Reveal = (panel: StudioWindow | null, field: Field) => Promise<Landing> | undefined

export class JumpController implements ReactiveController {
  private readonly line = new JumpLine() // in the order they were asked for
  private guidance = '' // what the last one said
  private fromExplorer = false // it started there, so Explorer stays in view

  constructor(private readonly shell: JumpShell) {
    shell.addController(this)
  }
  hostConnected() {
    const { shell } = this
    // A route editor in any window should name the connected input's lanes.
    shell.addEventListener('open-explorer', this.toExplorer)
    shell.addEventListener('open-section', this.toExplorer)
    shell.addEventListener('open-mix', this.toMix)
    shell.addEventListener('open-input', this.toInput)
    shell.addEventListener('explain-setting', this.explain)
  }

  /** Open an app, at one of its settings if there is one to go to. */
  toApp(id: InstrumentId, field?: Field) {
    return this.run(id, async (current) => {
      const panel = await this.shell.windows.showApp(id)
      this.clearExplorer(panel)
      const view = panel?.querySelector<LitElement>('instrument-view')
      if (view && field) await this.revealInApp(view, field, current)
    })
  }
  /** Open a window of the shell. Like an app, it opens beside an Explorer in front. */
  toWindow(id: StudioId, then?: (panel: StudioWindow | null) => void) {
    // An open window can still be behind the scene library or Help.
    this.shell.showControls()
    return this.run(id, async () => {
      const panel = await this.shell.windows.show(id)
      then?.(panel)
    })
  }

  // Events that name a setting. They come from every window.
  /** To the app that has a control for it. */
  readonly toOwner = ({ detail: field }: CustomEvent<Field>) => this.goToOwner(field)
  /** Every setting has a place in Explorer. */
  readonly toExplorer = ({ detail: field }: CustomEvent<Field>) => this.goToExplorer(field)
  readonly toColor = ({ detail: field }: CustomEvent<Field | null>) =>
    this.goTo('color', field, (panel, field) =>
      panel?.querySelector<ColorConsole>('color-console')?.reveal(field),
    )
  readonly toMixer = ({ detail: field }: CustomEvent<Field | null>) =>
    this.goTo('mixer', field, (panel, field) =>
      panel?.querySelector<SoundMixer>('sound-mixer')?.reveal(field),
    )
  readonly toMacros = ({ detail: field }: CustomEvent<Field | null>) =>
    this.goTo('macros', field, async (panel, field) => {
      const rack = panel?.querySelector<LitElement>('scene-macros')
      if (!rack) return false
      const found = await revealSetting(rack, field)
      if (found || !unassignedMacro(this.shell.editable, field)) return found
      return `This scene does not use ${settingLabel(field)}.`
    })
  readonly toInput = ({ detail: destination }: CustomEvent<InputDestination>) => {
    if (typeof destination === 'string') {
      if (instrumentFor(destination, this.shell.editable) === 'sensor')
        return this.toApp('sensor', destination)
    } else if (destination && this.sensed(destination.target))
      return this.toSensorTarget(destination.target)

    return this.run('input', async (current) => {
      const panel = await this.shell.windows.show('input')
      if (!current()) return
      this.clearExplorer(panel)
      const found = await panel?.querySelector<SideChain>('side-chain')?.reveal(destination)
      if (typeof destination === 'string' && current()) this.landed(destination, found)
    })
  }
  /** Blending is a choice about the scene. Without a mix, show its button. */
  readonly toMix = ({ detail: field }: CustomEvent<Field>) =>
    this.run('scene-crossfader', async (current) => {
      if (!this.shell.lab.crossfader) return this.offerMix()
      const fader = await this.shell.unfoldMix()
      const found = await fader?.reveal(field)
      if (current()) this.landed(field, found)
    })
  private readonly explain = ({ detail: message }: CustomEvent<string>) => this.guide(message)

  private run(place: string, go: (current: Current) => Promise<void>) {
    const { shell } = this
    // A second jump may need no explanation. Retire the last one without
    // clearing an unrelated notice that has arrived in the meantime.
    shell.dismissHint(this.guidance)
    this.guidance = ''
    const fromExplorer = shell.windows.isOpen('explorer') && shell.windows.front === 'explorer'
    this.fromExplorer = fromExplorer

    return this.line.run(place, async (current) => {
      ringJump(fromExplorer)
      try {
        await go(current)
      } finally {
        if (current()) ringJump(false)
      }
      // The editor may have arrived since and made the window taller.
      if (!current()) return
      this.clearExplorer(shell.renderRoot.querySelector<StudioWindow>(`studio-window#${place}`))
    })
  }
  /** Open a window of the shell and go to a setting in it, if one is named. */
  private goTo(id: StudioId, field: Field | null, reveal: Reveal) {
    return this.run(id, async (current) => {
      const panel = await this.shell.windows.show(id)
      if (!field || !current()) return
      this.clearExplorer(panel)
      const found = await reveal(panel, field)
      if (current()) this.landed(field, found)
    })
  }
  private goToOwner(field: Field): Promise<void> | undefined {
    const { editable } = this.shell
    const app = takenOver(field, editable) ?? appFor(field, editable)
    if (app) return this.toApp(app, field)
    return heldInExplorer(field, editable) ? this.goToExplorer(field) : undefined
  }
  private goToExplorer(field: Field): Promise<void> | undefined {
    const { editable } = this.shell
    // While an app holds the choice that gives this one back, that app is the way in.
    if (takenOver(field, editable)) return this.goToOwner(field)
    // Another choice can keep it idle. Go to that one, and say what to do.
    const { focus, hint } = settingEntry(field, editable)
    return this.goTo('explorer', focus, async (panel, field) => {
      const explorer = panel?.querySelector<SettingsExplorer>('settings-explorer')
      return (await explorer?.reveal(field)) ? (hint ?? true) : false
    })
  }

  /** Whether the input of this setting is a sensor in the scene. */
  private sensed(target: Extract<InputDestination, object>['target']) {
    const { editable, lab } = this.shell
    return sensorRoute(editable.chainLanes[target] ?? 0, lab.chain.mode === 'Water')
  }
  private async toSensorTarget(target: Extract<InputDestination, object>['target']) {
    await this.toApp('sensor')
    const view = this.shell.renderRoot.querySelector<LitElement>('#sensor instrument-view')
    await view?.updateComplete
    await view?.shadowRoot?.querySelector<SensorStudio>('sensor-studio')?.openTarget(target)
  }
  private async revealInApp(view: LitElement, field: Field, current: Current) {
    await view.updateComplete
    if (!current()) return
    const root = view.shadowRoot
    const sensor = root?.querySelector<SensorStudio>('sensor-studio')
    const sensed = await sensor?.reveal(field)
    if (sensed) return this.landed(field, sensed)
    const motor = root?.querySelector<OrreryStudio>('orrery-studio')
    const turned = await motor?.reveal(field)
    if (turned) return this.landed(field, turned)
    const designer = root?.querySelector<WaterfallDesigner>('waterfall-designer')
    if (await designer?.reveal(field)) return
    const falls = root?.querySelector<WhitewaterStudio>('whitewater-studio')
    if (await falls?.reveal(field)) return
    const device = root?.querySelector<ChromaFlow | GripHand | SpheresStudio>(
      'chroma-flow, grip-hand, spheres-studio',
    )
    if (await device?.reveal(field)) return
    const worlds = root?.querySelector<WrldsStudio>('wrlds-studio')
    const placed = await worlds?.reveal(field)
    if (placed) return this.landed(field, placed)
    const beam = root?.querySelector<Beamz>('beamz-studio')
    if (await beam?.reveal(field)) return
    const drift = root?.querySelector<DryftStudio>('dryft-studio')
    const drifted = await drift?.reveal(field)
    if (drifted) return this.landed(field, drifted)

    // The windows edit the active A/B side, so its own switches decide
    // which control stands in for a setting that is out of play.
    const { editable } = this.shell
    const entry = takenOver(field, editable) ? settingEntry : instrumentEntry
    const { focus, hint } = entry(field, editable)
    const pages =
      root?.querySelector<LfoRack>('lfo-rack') ??
      root?.querySelector<MoonbeamzStudio>('moonbeamz-studio')
    // The radio that enables the river is intentionally unchecked on Direct feed.
    const option = focus === 'riverEnabled' ? 'River channel' : undefined
    const found = pages ? await pages.reveal(focus) : await revealSetting(view, focus, option)

    // The window was closed, or its editor could not load and says so.
    if (!view.isConnected || !studiosReady() || !current()) return
    if (!found) this.missed(field)
    else if (hint) this.guide(hint)
    else this.landed(field, found)
  }
  private offerMix() {
    const button = this.shell.renderRoot.querySelector<HTMLElement>('.mix-launch')
    const bar = button?.closest<HTMLElement>('.top')
    if (bar) lift(bar)
    if (button) {
      spotlight(button)
      focusWindow(button)
    }
    this.guide('Start an A/B mix to set this.')
  }
  private clearExplorer(panel: StudioWindow | null) {
    const { shell } = this
    if (!this.fromExplorer || !shell.windows.isOpen('explorer') || smallScreen()) return
    const explorer = shell.renderRoot.querySelector('#explorer')
    if (explorer && panel !== explorer) panel?.beside(explorer)
  }

  // What it says when it is there
  /** A jump that ends on a stand-in, or on a control that is idle, says so. */
  private landed(field: Field, found: Landing | undefined) {
    if (!found) this.missed(field)
    else if (typeof found === 'string') this.guide(found)
  }
  /** So does one that ends at an open window without its control. */
  private missed(field: Field) {
    this.guide(`${settingLabel(field)} has no control on show in this window right now.`)
  }
  private guide(message: string) {
    this.guidance = message
    this.shell.hint(message)
    explain(message)
  }
}
