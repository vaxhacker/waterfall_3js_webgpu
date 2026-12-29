import { DocumentHistory } from '@waterfallsim/sdk/history'
import { cell, check, number, validateWorld, type Tile, type World } from '@sorcerersimulator/sdk/world'
import {
  act,
  buy,
  choose,
  reveal,
  start,
  validateRun,
  type Move,
  type Run,
} from '@sorcerersimulator/sdk/rules'
import { campaign, emptyFloor } from '@sorcerersimulator/sdk/generate'

export interface Book {
  version: 1
  world: World
  run: Run
}
export function book(world: World = campaign()): Book {
  validateWorld(world)
  return { version: 1, world, run: start(world) }
}
function freeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v)
    for (const child of Object.values(v)) freeze(child)
  }
  return v
}
function snapshot(b: Book) {
  check(b.version === 1, 'Unknown save version')
  validateWorld(b.world)
  validateRun(b.world, b.run)
  return freeze(b)
}
export function decode(source: string): Book {
  check(source.length < 2000000, 'File exceeds 2 million characters')
  const data = JSON.parse(source) as Book
  check(data.version === 1, 'Unknown save version')
  check(data.world && typeof data.world === 'object', 'Missing world')
  return snapshot(data.run === undefined ? book(data.world) : data)
}
export function paint(b: Book, z: number, i: number, kind: Tile, ref = 0) {
  const { world: w, run: r } = b
  number(z, w.floors.length - 1)
  const f = w.floors[z]!
  number(i, f.cells.length - 1)
  if (kind === 'wall') r.outposts[z]![i] = 0
  f.cells[i] = cell(kind, ref)
  r.spent[z]![i] = false
  r.wounds[z]![i] = 0
}
export function appendFloor(b: Book, width: number, height: number) {
  const f = emptyFloor('Depth ' + (b.world.floors.length + 1), width, height)
  f.cells[width + 1] = cell('up')
  b.world.floors.push(f)
  b.run.seen.push(f.cells.map(() => false))
  b.run.spent.push(f.cells.map(() => false))
  b.run.wounds.push(f.cells.map(() => 0))
}

/** Committed states are frozen. A failed transaction cannot leak partial changes. */
export class Project extends EventTarget {
  private history: DocumentHistory<Book>
  constructor(initial: Book = book()) {
    super()
    this.history = new DocumentHistory(snapshot(structuredClone(initial)))
  }
  get state() {
    return this.history.value
  }
  get canUndo() {
    return this.history.canUndo
  }
  get canRedo() {
    return this.history.canRedo
  }
  private changed() {
    this.dispatchEvent(new Event('change'))
  }
  undo() {
    this.history.undo()
    this.changed()
  }
  redo() {
    this.history.redo()
    this.changed()
  }
  private commit(b: Book, group?: string) {
    this.history.edit(snapshot(b), group)
    const s = this.history.snapshot()
    if (s.values.length > 100) {
      const values = s.values.slice(-80)
      this.history = new DocumentHistory(values[0]!)
      for (const v of values.slice(1)) this.history.edit(v)
    }
    this.changed()
  }
  edit(fn: (draft: Book) => void, group?: string) {
    const b = structuredClone(this.state)
    fn(b)
    reveal(b.world, b.run)
    this.commit(b, group)
  }
  private play(fn: (w: World, r: Run) => void) {
    const { world, run } = this.state,
      copy = structuredClone(run)
    fn(world, copy)
    this.commit({ version: 1, world, run: copy })
  }
  move(move: Move) {
    this.play((w, r) => act(w, r, move))
  }
  choose(index: number) {
    this.play((_, r) => choose(r, index))
  }
  buy(index: number) {
    this.play((w, r) => buy(w, r, index))
  }
  restart() {
    this.commit(book(this.state.world))
  }
  replace(w: World) {
    this.commit(book(structuredClone(w)))
  }
  save(planOnly = false) {
    return JSON.stringify(planOnly ? { version: 1, world: this.state.world } : this.state)
  }
  load(source: string) {
    this.commit(decode(source))
  }
}
