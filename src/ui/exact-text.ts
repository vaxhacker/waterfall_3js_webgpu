import { exactValue } from '../sim/recipe'
import { controls, type Parameter } from '../sim/settings'
import { displayValue } from './parameter-help'
import { endsOf, shareOf, timeAt, type TimeSpan } from './time-span'

/** How the exact value of a setting is typed and read back. Most settings are
 * typed as they are stored. Some are typed as seconds, or as a number of
 * things such as bars. */
export class ExactText {
  constructor(
    private readonly param: Parameter,
    /** How many of the things shown a value of 1 stands for. */
    private readonly count?: number,
    /** The seconds that 0 and 1 stand for. */
    private readonly span?: TimeSpan,
  ) {}

  /** What a text field shows for a value. */
  typed(value: number) {
    const { count, span } = this
    return span ? timeAt(span, value).toFixed(1) : String(count ? Math.round(value * count) : value)
  }
  /** The value of typed text, or nothing if it is not on offer. */
  parse(text: string) {
    const { param, count, span } = this
    if (span) return shareOf(span, text)
    return exactValue(param, count && text.trim() ? String(Number(text) / count) : text)
  }
  /** The value with its unit. */
  words(value: number) {
    return this.span ? `${this.typed(value)} s` : this.count ? this.typed(value) : displayValue(this.param, value)
  }
  /** The value one step on, typed. */
  next(value: number, way: 1 | -1) {
    const { param, count, span } = this, [, low, high, fine] = controls[param]
    if (span) {
      const ends = endsOf(span).map(end => Number(end.toFixed(1)))
      return Math.max(ends[0]!, Math.min(ends[1]!, Number(this.typed(value)) + way / 10)).toFixed(1)
    }
    const per = count ?? 1, step = count ? 1 : fine, digits = String(step).split('.')[1]?.length ?? 0
    return String(Number(Math.max(low * per, Math.min(high * per, Number(this.typed(value)) + way * step)).toFixed(digits)))
  }
  private get ends(): readonly [string | number, string | number] {
    const [, low, high] = controls[this.param], per = this.count ?? 1
    if (!this.span) return [low * per, high * per]
    const [first, last] = endsOf(this.span)
    return [first.toFixed(1), last.toFixed(1)]
  }
  /** From the lowest to the highest value, with the unit. */
  get range() {
    const [low, high] = this.ends
    return `${low} to ${this.span ? `${high} s` : this.count ? high : displayValue(this.param, Number(high))}`
  }
  /** Asks for a value that is on offer. */
  get request() {
    return `Enter ${this.whole ? 'a whole number' : 'a number'} from ${this.ends.join(' to ')}.`
  }
  get whole() { return controls[this.param][3] === 1 }
  get signed() { return Number(this.ends[0]) < 0 }
}
