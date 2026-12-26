/**
 * Lets a template set properties on an element when their names are only known
 * while the app runs. It runs on every frame for every open window.
 */
import { noChange } from 'lit'
import { Directive, directive, type ElementPart, type PartInfo, PartType } from 'lit/directive.js'

/** A property of an element, and how to read its value. */
export interface Given<Source> {
  readonly property: string
  readonly read: (source: Source) => unknown
}

class Properties extends Directive {
  private given: readonly Given<never>[] | undefined
  private readonly last: unknown[] = [] // what each property was set to

  constructor(part: PartInfo) {
    super(part)
    if (part.type !== PartType.ELEMENT) throw Error('properties() belongs on an element')
  }

  override render(_given: readonly Given<never>[], _source: unknown) {
    return noChange
  }

  override update({ element }: ElementPart, [given, source]: Parameters<Properties['render']>) {
    const sameList = given === this.given
    this.given = given
    // Nothing is made here, since this runs on every frame.
    for (let i = 0; i < given.length; i++) {
      const { property, read } = given[i]!
      const value = read(source as never) // properties() has checked that they fit
      if (sameList && value === this.last[i]) continue
      this.last[i] = value
      ;(element as unknown as Record<string, unknown>)[property] = value // a name known at run time
    }
    return noChange
  }
}
const setProperties = directive(Properties)

/** `<my-element ${properties(given, source)}>` is short for one written
 * `.property=${value}` for each thing in `given`. Pass the same list again and
 * the element is touched only where a value has changed. */
export const properties = <Source>(given: readonly Given<Source>[], source: Source) =>
  setProperties(given, source)
