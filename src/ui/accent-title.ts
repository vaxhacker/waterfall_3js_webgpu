import type { TemplateResult } from 'lit'

/** Keep a panel's original lettering when its title changes. The single
 * capture group selects which parts get a second ink or a drawn letter. */
export function accentTitle(title: string, pattern: RegExp, highlight: (part: string) => TemplateResult) {
  return title.split(pattern).map((part, index) => index % 2 ? highlight(part) : part)
}
