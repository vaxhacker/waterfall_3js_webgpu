/**
 * The probe: aiming at the picture, holding on to one point of it, and handing
 * a sample to whoever asked for one. The box it shows is probe.ts, and
 * renderer/camera/probe/probe.ts reads the pixels.
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Reading } from '../../../renderer/camera/probe/probe'
import type { Lab } from '../../../lab'
import { focusPatch } from '../../../simulation/camera/close-focus'
import { dyePatch, type Pigment, pigmentRamp } from '../../../simulation/water/dye/dye'
import type { ProbeRequest } from '../../../simulation/camera/probe/eyedropper'
import { modulate } from '../../../simulation/modulation/modulation'
import type { Settings } from '../../../simulation/settings/settings'
import { unreachable } from '../../../simulation/core/typed'
import type { ColorConsole, ColorPick, ProbeTransfer } from '../../picture/color/color-console'
import type { SceneProbe } from './probe'

/** What the probe needs from the app around it. */
export interface ProbeShell extends ReactiveControllerHost {
  readonly lab: Lab
  readonly canvas: HTMLCanvasElement
  readonly renderRoot: HTMLElement | DocumentFragment
  /** The scene being edited. */
  readonly editable: Settings
  /** A menu or a show is on, or the controls are hidden. */
  readonly covered: boolean
  /** End the loupe and show the controls. */
  clearPicture(): void
  /** Close the menu that is open, and draw again. */
  closePopup(): void
  tune(patch: Partial<Settings>): void
  hint(message: string): void
  /** Open K0LORS, or bring it to the front. */
  showColor(): Promise<ColorConsole | null | undefined>
}

/** What the next point is for. */
type Purpose =
  | { readonly kind: 'color'; readonly target: ColorPick } // an editor in K0LORS
  | { readonly kind: 'pigment'; readonly pigment: Pigment } // a color of the dye
  | { readonly kind: 'dye' } // where the dye enters the river
  | { readonly kind: 'lens'; readonly aim: 'focus' | 'macro' } // a surface to focus on

export class ProbeController implements ReactiveController {
  // Aiming
  on = false
  reading: Reading | undefined // under the pointer, or at the pin
  private pinning = false // the reading that was asked for last is to stay

  // Held at one point
  private pinned = false
  private pinnedScene = -1 // a pin belongs to the scene it was set in
  /** Where the last pin was in the world. */
  lastMark: Reading['world']

  // Someone waits for a sample
  purpose: Purpose | undefined
  prompt = '' // what to do, on the box

  // The last sample, for K0LORS
  lastColor: string | undefined
  lastRamp: readonly string[] | undefined

  /** Answers an agent that asked what is at a point. */
  private looked: ((reading?: Reading) => void) | undefined

  // To go back to afterwards
  private previousTool: Lab['tool'] | undefined
  private returnTo: HTMLElement | undefined

  constructor(private readonly shell: ProbeShell) {
    shell.addController(this)
  }

  hostConnected() {
    const { lab } = this.shell
    lab.onReading = this.receive
    lab.onProbeReset = this.lose
  }

  /** The box, while it is on screen. */
  get box() {
    return this.shell.renderRoot.querySelector<SceneProbe>('scene-probe')
  }

  /** A point is held in the scene on screen. */
  get holding() {
    return this.pinned && this.pinnedScene === this.shell.lab.index
  }

  readonly toggle = () => {
    this.looked?.()
    const { shell } = this
    const { lab } = shell
    const returnToColor = this.purpose?.kind === 'color'
    const previous = this.returnTo
    this.returnTo = undefined
    this.pinned = this.pinning = false
    this.purpose = undefined
    this.on = !this.on

    if (this.on) {
      shell.clearPicture()
      lab.letGo()
      this.returnTo = focused() ?? shell.canvas
      this.previousTool = lab.tool
      lab.tool = 'Orbit'
      this.aim()
    } else if (this.previousTool && lab.tool === 'Orbit') {
      lab.tool = this.previousTool
    }
    lab.probe = this.on ? { x: 0.5, y: 0.5 } : undefined
    this.reading = undefined
    shell.closePopup()

    void shell.updateComplete.then(() => {
      const desk = shell.renderRoot.querySelector<ColorConsole>('color-console')
      if (this.on || shell.covered) return
      if (returnToColor && desk) desk.focusPick()
      else if (previous?.isConnected && previous.getClientRects().length)
        previous.focus({ preventScroll: true })
      else this.aim()
    })
  }

  end() {
    if (this.on) this.toggle()
  }

  /** Let go of the point, and aim again. */
  readonly unpin = () => {
    this.pinned = false
    this.pinning = false
    this.reading = undefined
    this.shell.lab.probe = this.box?.reset()
    this.aim()
    this.shell.requestUpdate()
  }

  /** Close step by step, as Escape does. */
  back() {
    if (this.pinned) this.unpin()
    else this.toggle()
  }

  /** The arrow keys aim while the picture has the keyboard. */
  readonly aim = () => this.shell.canvas.focus({ preventScroll: true })
  readonly point = (e: PointerEvent) => {
    if (this.on && !this.pinning) this.box?.pointer(e)
  }

  /** Read this point next, and stay there if it is meant to be kept. */
  readonly inspect = (e: CustomEvent<ProbeRequest | undefined>) => {
    if (this.pinned) {
      this.pinned = false
      this.shell.requestUpdate()
    }
    this.shell.lab.probe = e.detail ?? undefined
    this.pinning = !!e.detail?.commit
  }

  /** The scene can change under a pin. */
  follow() {
    if (this.pinned && !this.holding) this.unpin()
  }

  /** Remember a sample until K0LORS asks for it. */
  readonly keep = ({ detail }: CustomEvent<{ hex: string; ramp?: string[] }>) => {
    this.lastColor = detail.hex
    this.lastRamp = detail.ramp
    this.shell.requestUpdate()
  }

  /** What is at this point of the picture, for an agent. Nothing if the scene
   * changes meanwhile, or if someone opens the probe. */
  look(x: number, y: number, signal?: AbortSignal) {
    if (signal?.aborted) return Promise.resolve(undefined)
    if (this.on)
      return Promise.reject(Error('The person is using Probe. Try again when it is closed.'))
    this.looked?.()
    const { lab } = this.shell
    return new Promise<Reading | undefined>((resolve) => {
      const cancel = () => finish()
      const late = setTimeout(cancel, 8000)
      const finish = (reading?: Reading) => {
        if (this.looked !== finish) return
        signal?.removeEventListener('abort', cancel)
        clearTimeout(late)
        this.looked = undefined
        lab.probe = undefined
        resolve(reading)
      }
      this.looked = finish
      signal?.addEventListener('abort', cancel, { once: true })
      lab.probe = { x, y, commit: true }
      lab.invalidate()
    })
  }

  // Asking for a sample
  /** The next point that is picked goes there. */
  private ask(purpose: Purpose, prompt: string) {
    if (this.on) this.unpin()
    else this.toggle()
    this.purpose = purpose
    this.prompt = prompt
    this.shell.requestUpdate()
  }

  readonly askColor = ({ detail: target, currentTarget }: CustomEvent<ColorPick>) =>
    this.ask({ kind: 'color', target }, (currentTarget as ColorConsole).pickHint)
  readonly askLens = ({ detail: aim }: CustomEvent<'focus' | 'macro'>) => {
    const prompt = aim === 'focus' ? 'Focus · Pick a surface' : 'Macro · Pick a surface for 1∶8'
    this.ask({ kind: 'lens', aim }, prompt)
  }

  askDye() {
    this.ask({ kind: 'dye' }, 'Dye · tap the upper river or aim with arrows and press Enter')
  }

  askPigment(pigment: Pigment) {
    this.ask(
      { kind: 'pigment', pigment },
      `Dye · tap for pigment ${pigment} or drag to sample A, B and C`,
    )
  }

  /** This point will not do. Say what would, and aim again. */
  private askAgain(prompt: string) {
    this.prompt = prompt
    this.unpin()
  }

  // What the picture answers
  private readonly receive = (reading: Reading) => {
    if (this.looked) return this.looked(reading)
    if (this.pinned) return
    const { box } = this
    if (this.pinning) {
      if (!reading.commit) return
      if (this.purpose && box) return this.deliver(this.purpose, reading, box)
      this.lastMark = reading.world
      this.pinned = true
      this.pinnedScene = this.shell.lab.index
      this.pinning = false
      this.shell.lab.probe = undefined
      this.shell.requestUpdate()
    }
    this.reading = reading
    // Straight to the box. The shell need not draw for every pixel.
    if (box) box.reading = reading
  }

  /** The scene or the size of the picture changed under the aim. */
  private readonly lose = (reason: Parameters<Lab['onProbeReset']>[0]) => {
    this.looked?.()
    if (!this.on) return
    const point = this.box?.reset()
    if (reason === 'scene' && this.pinned) this.shell.lab.probe = point
    this.pinned = this.pinning = false
    this.reading = undefined
    this.shell.requestUpdate()
  }

  private deliver(purpose: Purpose, reading: Reading, box: SceneProbe) {
    switch (purpose.kind) {
      case 'color':
        return void this.sendColor(this.colorSample(purpose.target, reading, box))
      case 'pigment':
        return this.fillPigment(purpose.pigment, reading, box)
      case 'dye':
        return this.placeDye(reading.dye)
      case 'lens':
        return this.aimLens(purpose.aim, reading)
      default:
        return unreachable(purpose)
    }
  }

  // Where a sample goes
  /** To the color editor in K0LORS that asked. */
  private async sendColor(sample: ProbeTransfer) {
    this.lastColor = sample.hex
    this.lastRamp = sample.ramp
    this.end()
    const editor = await this.shell.showColor()
    await editor?.receiveProbe(sample)
    await editor?.updateComplete
    editor?.focusPick()
  }

  private colorSample(target: ColorPick, reading: Reading, box: SceneProbe): ProbeTransfer {
    const sample = box.transfer(reading, target)
    if (target !== 'zone') return sample
    const { renderRoot } = this.shell
    const zone = renderRoot.querySelector<ColorConsole>('color-console')?.sampleZone
    return zone ? { ...sample, zone } : sample
  }

  private fillPigment(pigment: Pigment, reading: Reading, box: SceneProbe) {
    const { hex, ramp } = box.transfer(reading, 'stop')
    const patch = ramp ? pigmentRamp(ramp) : dyePatch(pigment, hex)
    this.toggle()
    this.shell.tune(patch)
    this.shell.hint(ramp ? 'Dye pigments sampled' : `Pigment ${pigment} · ${hex}`)
  }

  private placeDye(point: Reading['dye']) {
    if (!point) return this.askAgain('Pick the upper river · Escape cancels')
    const { shell } = this
    this.toggle()
    shell.tune({ ...point, dyeEnabled: true })
    const { sim, chain } = shell.lab
    const live = modulate(shell.editable, sim.signalTime, chain)
    const placed = sim.dye.dispense({ ...live, ...point })
    if (!placed) shell.hint('Source placed')
    else shell.hint(sim.paused ? 'Dye placed · Space resumes' : 'Source placed · Dye released')
    shell.lab.invalidate()
  }

  private aimLens(aim: 'focus' | 'macro', reading: Reading) {
    const { focalPlane, closeup } = reading
    const focus = () =>
      focalPlane === undefined ? undefined : focusPatch(this.shell.editable, focalPlane)
    const patch = aim === 'macro' ? closeup : focus()
    if (!patch) return this.askAgain('Pick a nearer surface · Escape cancels')
    this.toggle()
    this.shell.tune(patch)
    this.shell.hint(aim === 'macro' ? 'Macro · 1∶8' : `Focus · ${focalPlane?.toFixed(2)} m`)
  }
}

/** The element with the keyboard, however deep it is. */
function focused() {
  let element = document.activeElement
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement
  return element instanceof HTMLElement && element !== document.body ? element : undefined
}
