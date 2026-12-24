/**
 * Lets a template set properties on an element when their names are only known
 * while the app runs.
 */
import { noChange } from 'lit'
import { Directive, directive, type ElementPart, type PartInfo, PartType } from 'lit/directive.js'

/** Sets properties whose names are only known when the app runs. An element
 * compares each with what it had, the same as with a written binding. */
class Properties extends Directive {
  constructor(part: PartInfo) {
    super(part)
    if (part.type !== PartType.ELEMENT) throw Error('properties() belongs on an element')
  }
  override render(_values: Record<string, unknown>) {
    return noChange
  }
  override update({ element }: ElementPart, [values]: [Record<string, unknown>]) {
    Object.assign(element, values)
    return noChange
  }
}
export const properties = directive(Properties)
