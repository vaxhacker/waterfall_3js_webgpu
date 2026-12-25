/**
 * Puts the numbers of a frame where globals.ts says they belong. Every field
 * is bound to its place once, so a frame only runs the writers.
 */
import { keysOf } from '../../simulation/core/typed'
import { type BlockName, type Globals, globalFields, globals, globalsRoom } from './globals'
import type { GlobalsFrame } from './globals-frame'

/** Where the numbers of one field go. A writer fills all of them each frame,
 * because the last frame is still in there. */
export class Slot {
  constructor(
    readonly name: string,
    readonly size: number,
    private readonly at: number,
    private readonly numbers: Float32Array,
  ) {}

  /** The four numbers of a `vec4f`. */
  set(x: number, y: number, z: number, w: number) {
    const { at, numbers } = this
    numbers[at] = x
    numbers[at + 1] = y
    numbers[at + 2] = z
    numbers[at + 3] = w
  }

  /** Takes over a list that has just as many numbers. */
  copy(values: ArrayLike<number>) {
    const { at, numbers, size } = this
    for (let i = 0; i < size; i++) numbers[at + i] = values[i]!
  }
}

type SlotFor<Type> = Type extends 'vec4f' ? Pick<Slot, 'set' | 'copy'> : Pick<Slot, 'copy'>

/** The fields of a block, and `all` for a list that fills the whole of it. */
export type Slots<Block extends BlockName> = {
  readonly [Field in keyof Globals[Block]]: SlotFor<Globals[Block][Field]>
} & { readonly all: Pick<Slot, 'copy'> }

/** One function for each block of the table. Leaving one out does not compile. */
export type Writers = {
  readonly [Block in BlockName]: (frame: GlobalsFrame, to: Slots<Block>) => void
}

/** The numbers of one renderer. It keeps the array and the slots, and fills all
 * of them again for each frame. */
export class PackedGlobals {
  readonly numbers = new Float32Array(globalsRoom)
  private readonly steps: readonly ((frame: GlobalsFrame) => void)[]

  constructor(writers: Writers) {
    this.steps = keysOf(globals).map((block) => this.bind(block, writers))
  }

  write(frame: GlobalsFrame) {
    for (const step of this.steps) step(frame)
  }

  private bind<Block extends BlockName>(block: Block, writers: Writers) {
    const write = writers[block]
    const to = this.slots(block)
    return (frame: GlobalsFrame) => write(frame, to)
  }

  private slots<Block extends BlockName>(block: Block) {
    const fields = globalFields.filter((field) => field.block === block)
    const size = fields.reduce((sum, field) => sum + field.size, 0)
    const all = new Slot(block, size, fields[0]!.at, this.numbers)
    const own = fields.map(({ name, size, at }) => [name, new Slot(name, size, at, this.numbers)])
    // The names come from the table that the type is made of.
    return { ...Object.fromEntries(own), all } as Slots<Block>
  }
}
