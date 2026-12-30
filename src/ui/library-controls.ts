import { html, nothing } from 'lit'
import { choiceIds, toggleChoice } from '@waterfallsim/studio/scene/library-choices'
import { tagKey } from '@waterfallsim/studio/scene/library-search'
import { mostStars } from '@waterfallsim/studio/scene/star-ratings'
import { icon } from '@waterfallsim/studio/ui/icons'

/** The storage key and validation belong to each catalog. A failed read or
 * a read-only browser must never prevent the local controls from working. */
export function loadStars<Id extends string>(key: string, decode: (data: string | null) => Set<Id>) {
  try {
    return decode(localStorage.getItem(key))
  } catch {
    return new Set<Id>()
  }
}

export function toggleStar<Id extends string>(
  key: string, saved: ReadonlySet<Id>, id: Id, decode: (data: string | null) => Set<Id>, aliases?: ReadonlyMap<string, Id>,
) {
  try {
    // Apply the button's intended change to the latest list from every tab.
    const stored = choiceIds(localStorage.getItem(key), aliases)
    if (saved.has(id)) stored.delete(id)
    else stored.add(id)
    const text = JSON.stringify([...stored])
    localStorage.setItem(key, text)
    return decode(text)
  } catch {
    // Keep the temporary set until the document closes.
    return toggleChoice(saved, id)
  }
}

/** Add several at once, from a shared list. False if nothing could be saved. */
export function addStars(key: string, ids: Iterable<string>, aliases?: ReadonlyMap<string, string>) {
  try {
    const stored = choiceIds(localStorage.getItem(key), aliases)
    for (const id of ids) stored.add(id)
    localStorage.setItem(key, JSON.stringify([...stored]))
    return true
  } catch {
    return false
  }
}

// Native buttons stay in the library's own shadow root. Scene tiles delegate
// clicks to the gallery, while the Apps directory receives a local callback.
export function favoriteButton(name: string, saved: boolean, click?: (event: MouseEvent) => void, tabIndex = 0) {
  return html`<button type="button" class="favorite" tabindex=${tabIndex} aria-label=${'Favorite ' + name} aria-pressed=${saved}
    title=${saved ? 'Remove from favorites' : 'Save in favorites on this device'}
    @click=${click}>${icon('star', 15)}</button>`
}

export function favoritesOnly(starred: boolean, count: number, toggle: (event: MouseEvent) => void) {
  return html`<button type="button" class="tag saved" aria-label="Favorites only" aria-pressed=${starred}
    title="Show favorites saved on this device" @click=${toggle}>
    ${icon('star', 14)}${count || nothing}
  </button>`
}

export function ratedOnly(rated: boolean, count: number, things: string, toggle: (event: MouseEvent) => void) {
  return html`<button type="button" class="tag rated" aria-pressed=${rated}
    title=${`Show only the ${things} you have rated, best first`} @click=${toggle}>Rated · ${count}</button>`
}

/** A rating to look at. The one to click is star-rating. */
export const starsGiven = (stars: number) =>
  html`<span class="stars" role="img" aria-label=${`Rated ${stars} of ${mostStars}`}>${
    Array.from({ length: mostStars }, (_, i) => html`<span ?data-on=${i < stars}>${icon('star', 13)}</span>`)}</span>`

export function keywordButton(label: string, active: ReadonlySet<string>, choose: () => void) {
  const key = tagKey(label)
  return html`<button type="button" class="tag" aria-label=${'Filter by ' + label}
    aria-pressed=${active.has(key)} @click=${choose}>${key}</button>`
}
