import type { LitElement } from 'lit'
import { hostCapability } from '@waterfallsim/studio/ui/events'

const request = 'check-short-labels'

/** Call before mounting controls in a place with room for whole words. */
export function spellOut(host: HTMLElement) {
  host.addEventListener(request, event => event.preventDefault())
}

/** Labels are short, unless the enclosing host has room to write them out. */
export function labelWords(host: LitElement) {
  const short = hostCapability(host, request)
  return (brief: string, whole: string) => short() ? brief : whole
}
