import { compile } from '@calculatorsimulator/sdk/math'

export const registers = 'BCDFGHIJKLMOPQRSUVWYZ'
export interface Evaluation {
  degrees?: boolean
  cursor?: number
  phase?: number
}

/** Each host gets its own Ans, registers and forty-entry tape. */
export class CalculationTape {
  private answer = 0
  private readonly memory = new Map<string, number>()
  private entries: { expression: string; result: number }[] = []

  get ans() {
    return this.answer
  }
  set ans(n: number) {
    if (!Number.isFinite(n)) throw RangeError('Ans must be finite.')
    this.answer = n
  }
  get history() {
    return structuredClone(this.entries)
  }
  get lastExpression() {
    return this.entries.at(-1)?.expression ?? ''
  }

  recall(name: string) {
    if (name.length !== 1 || !registers.includes(name)) throw RangeError('Invalid memory register.')
    return this.memory.get(name) ?? 0
  }
  store(name: string, value = this.answer) {
    this.recall(name)
    if (!Number.isFinite(value)) throw RangeError('Store a finite value.')
    this.memory.set(name, value)
  }
  evaluate(expression: string, { degrees = false, cursor = 0, phase = 0 }: Evaluation = {}) {
    if (expression.length > 320) throw RangeError('Use up to 320 characters.')
    const input = expression.replace(/(?<![A-Za-z])[A-Z]\b/g, s =>
      registers.includes(s) ? '(' + this.recall(s) + ')' : s,
    )
    const result = compile(input, degrees)(cursor, phase, this.answer)
    if (!Number.isFinite(result)) throw Error('Undefined result. Check the domain.')
    return result
  }
  submit(expression: string, options?: Evaluation) {
    const result = this.evaluate(expression, options)
    this.answer = result
    this.entries = [...this.entries.slice(-39), { expression, result }]
    return result
  }
}
