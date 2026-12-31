import {
  Workshop,
  readDesign,
  address,
  columns,
  side,
  sourceCell,
  type Design,
  type Ink,
  type Folio,
} from '@calastudio/sdk/document'
import {
  download,
  pngFile,
  svgFile,
  projectFile,
  readFile,
  collectionFile,
  readCollection,
} from '@calastudio/sdk/files'
import { index, rows } from '@calastudio/sdk/grid'
import { WaterClock } from '@calastudio/sdk/clock'
import { newTarget, routeHint } from '@calastudio/sdk/targets'
import { trace, portName } from '@calastudio/sdk/flow'
import { currentFile } from '@calastudio/sdk/moving'
import type { Shape } from '@calastudio/sdk/art'
import type { Finish } from '@calastudio/sdk/paint'

export type Tool = 'bench' | 'wall' | 'glazes' | 'folio' | 'painter' | 'pump' | 'light'
export type Grid = 'bench' | 'wall'
export type StudioOptions = {
  paused?: boolean
  announce?: (message: string, quiet?: boolean) => void
  deliver?: (file: File) => void
}

/** Share this one presenter among the desktop tools. No simulator host is required. */
export class StudioState {
  readonly workshop: Workshop
  private readonly options: StudioOptions
  private readonly listeners = new Set<() => void>()
  private readonly stop: () => void
  private closed = false
  private openRequest = 0
  private edits = 0
  cursors: Record<Grid, number> = { bench: 9, wall: 25 }
  highlight: number | undefined
  finish: Finish = 'ceramic'
  guides = false
  loading = false
  goal: ReturnType<typeof newTarget>
  requestingHint = false
  private solution: { turns: readonly number[]; outlet: number; hint: number[] | undefined } | undefined
  get challenge() {
    const { inlet, turns } = this.design
    const target = this.goal
    if (!target || target.inlet !== inlet) return undefined
    const solved = target.outlet === trace(turns, inlet).outlet
    if (
      !solved &&
      this.requestingHint &&
      (this.solution?.turns !== turns || this.solution.outlet !== target.outlet)
    ) {
      this.solution = { turns, outlet: target.outlet, hint: routeHint(turns, inlet, target.outlet) }
    }
    return { target, solved, hint: !solved && this.requestingHint ? this.solution?.hint : undefined }
  }
  tryRoute() {
    const { inlet, turns } = this.design
    const previous = this.challenge
    this.requestingHint = false
    const distance = previous?.solved ? Math.min(3, previous.target.moves + 1) : 1
    this.goal = newTarget(turns, inlet, distance, previous?.target.origin)
    this.solution = undefined
    this.notify(
      this.goal
        ? `Guide the stream from ${portName(inlet)} to ${this.goal.name}.`
        : 'Try a different layout first.',
    )
    this.refresh()
  }
  layout(turns: readonly number[]) {
    this.finishRoute()
    this.workshop.patch({ turns })
  }
  resetRoute() {
    if (!this.goal) return
    this.requestingHint = false
    this.workshop.patch({ turns: this.goal.start })
    this.refresh()
  }
  finishRoute() {
    this.goal = undefined
    this.solution = undefined
    this.requestingHint = false
    this.refresh()
  }
  readonly clock: WaterClock
  constructor(workshop = new Workshop(), options: StudioOptions = {}) {
    this.workshop = workshop
    this.options = options
    this.clock = new WaterClock(workshop.design.speed, options.paused ?? false)
    this.clock.setEnabled(workshop.design.glow > 0)
    this.stop = workshop.subscribe(() => {
      this.edits++
      this.clock.setRate(workshop.design.speed)
      this.clock.setEnabled(!this.loading && workshop.design.glow > 0)
      this.refresh()
    })
  }
  get design() {
    return this.workshop.design
  }
  get active() {
    return this.highlight ?? this.cursors.bench
  }
  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  refresh() {
    if (!this.closed) for (const listener of this.listeners) listener()
  }
  notify(message: string, quiet = false) {
    if (!this.closed) this.options.announce?.(message, quiet)
  }
  pause(value: boolean) {
    this.clock.pause(value)
    this.refresh()
  }
  inspect(cell?: number) {
    if (cell !== undefined) index(cell, side * side)
    if (this.highlight === cell) return
    this.highlight = cell
    this.refresh()
  }
  select(kind: Grid, n: number) {
    index(n, kind === 'wall' ? columns * rows : side * side)
    const i = kind === 'wall' ? sourceCell(n % columns, Math.floor(n / columns)) : n
    if (kind === 'wall') this.cursors.wall = n
    else this.cursors.wall = Math.floor(i / side) * columns + (i % side)
    this.cursors.bench = i
    this.highlight = i
    this.refresh()
  }
  turn(cell = this.cursors.bench, steps = 1) {
    index(cell, side * side)
    if (!Number.isSafeInteger(steps)) throw new RangeError('Choose a whole number of turns.')
    this.highlight = cell
    this.workshop.turn(cell, steps)
    const outlet = portName(trace(this.design.turns, this.design.inlet).outlet)
    this.notify(
      `${address(cell)} · ${this.design.turns[cell]! * 90}° · ${this.challenge?.solved ? 'Reached ' : ''}${outlet}`,
      true,
    )
  }
  undo(forward = false) {
    if (forward ? !this.workshop.canRedo : !this.workshop.canUndo) return
    if (forward) this.workshop.redo()
    else this.workshop.undo()
    this.notify(forward ? 'Change restored.' : 'Change undone.', true)
  }
  load(value: Design) {
    const checked = readDesign(value)
    this.finishRoute()
    this.workshop.load(checked)
    this.notify(`Opened ${value.title || value.motif}.`)
  }
  color(ink: Ink, color: string, group?: string) {
    this.workshop.patch({ colors: { ...this.design.colors, [ink]: color } }, group)
  }
  pin() {
    try {
      this.workshop.pin()
      this.notify(`Pinned ${this.design.title || this.design.motif} in Folio.`)
    } catch (e) {
      this.notify((e as Error).message)
    }
  }
  async openFile(file: File, collection = false) {
    if (this.closed) return
    // The newest selection owns the result, even when reading a smaller
    // file finishes first. A change followed by Undo still counts as work.
    const ticket = ++this.openRequest
    const edits = this.edits
    if (this.workshop.previewing) {
      this.notify('Finish the current edit before opening a file.')
      return
    }
    let result: Design | Folio
    try {
      result = collection ? await readCollection(file) : await readFile(file)
    } catch {
      if (this.closed || ticket !== this.openRequest) return
      this.notify(
        collection
          ? 'Choose a Cala folio under 256 KB.'
          : 'Could not open this project. Choose a Cala .json file under 16 KB.',
      )
      return
    }
    if (this.closed || ticket !== this.openRequest) return
    if (edits !== this.edits || this.workshop.previewing) {
      this.notify('The design changed while opening. Choose the file again.')
      return
    }
    if ('pins' in result) {
      this.finishRoute()
      this.workshop.loadFolio(result)
      this.notify(`Opened a folio with ${result.pins.length} ${result.pins.length === 1 ? 'pin' : 'pins'}.`)
    } else this.load(result)
  }
  save(kind: 'svg' | 'png' | 'project' | 'folio' | 'loop', shape: Shape = 'wall') {
    return this.exportFile(saved => {
      const { design } = saved
      if (kind === 'svg') return svgFile(design, shape)
      if (kind === 'project') return projectFile(design)
      if (kind === 'folio') return collectionFile(saved)
      if (kind === 'loop') return currentFile(design)
      return pngFile(design, shape)
    })
  }

  /** Export through the same busy and error states as Folio. Hosts supply their
   * own renderer, so this class never needs a scene, canvas or application shell. */
  async exportFile(render: (saved: Folio) => File | Promise<File>) {
    if (this.loading || this.closed) return
    const before = this.workshop.saved
    try {
      this.loading = true
      // A busy animation loop can starve the browser's PNG encoder. Keep the
      // transport setting intact and yield the frames until the file is ready.
      this.clock.setEnabled(false)
      this.refresh()
      const result = render(before)
      if (!(result instanceof File)) this.notify('Preparing your file…')
      const file = result instanceof File ? result : await result
      if (this.closed) return
      ;(this.options.deliver ?? download)(file)
      this.notify(`Download ready · ${file.name}`)
    } catch {
      this.notify('Could not export this design. Try again or use SVG.')
    } finally {
      this.loading = false
      this.clock.setEnabled(this.design.glow > 0)
      this.refresh()
    }
  }
  dispose() {
    this.closed = true
    this.stop()
    this.clock.dispose()
    this.listeners.clear()
  }
}
