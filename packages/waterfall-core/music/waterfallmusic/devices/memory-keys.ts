// Store a page in A or B, listen to it while holding a button, or recall it.
import { pressMomentary, releaseMomentary } from '@waterfallmusic/sdk/devices/momentary'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'

// A song keeps the fields in this order. Bit i protects row i from recall
// and preview. Store and the readout still take every field into account.
export function memoryActions(
  p: Patch,
  change: Face['change'],
  keys: readonly string[],
  overrides: Patch,
  locked = 0,
) {
  const slot = Math.round(p.memory!) ? 'B' : 'A'
  const store: Patch = {},
    recall: Patch = {}
  for (const [i, key] of keys.entries()) {
    const saved = `memory${slot}${i}`
    store[saved] = p[key]!
    if (!(locked & (1 << i))) recall[key] = p[saved]!
  }
  return {
    slot,
    matches: Object.keys(store).every(key => p[key] === store[key]),
    select: (memory: number) => change({ memory }),
    store: () => change(store),
    recall: () => change(recall),
    preview() {
      const preview = { ...recall, ...overrides }
      const previous: Patch = {}
      for (const key of Object.keys(preview)) previous[key] = p[key]!
      change(preview)
      // A later edit or program change owns the panel once it replaces this preview.
      return () => change(previous, preview)
    },
  }
}

// Lit's `nothing` omits the attribute. The numeric bank also loads without Lit.
const nothing = Symbol.for('lit-nothing')

/** The five buttons stay siblings so the face can lay them out around its own readout. */
export function memoryKeys(
  html: Face['html'],
  { slot, select, store, preview, recall }: ReturnType<typeof memoryActions>,
  look: { slotClass?: string; holdClass?: string; holdStyle?: string },
) {
  const audition = (event: PointerEvent | KeyboardEvent) => pressMomentary(event, preview)
  return html`${['A', 'B'].map(
    (label, i) => html`<button type="button" class=${look.slotClass ?? nothing}
      aria-label=${`Memory ${label}`} aria-pressed=${slot === label} @click=${() => select(i)}>${label}</button>`,
  )}
    <button type="button" @click=${store}>Store ${slot}</button>
    <button type="button" class=${look.holdClass ?? nothing} style=${look.holdStyle ?? nothing}
      aria-label=${`Hold to preview ${slot}`} aria-pressed="false"
      @pointerdown=${audition} @pointerup=${releaseMomentary} @pointercancel=${releaseMomentary} @lostpointercapture=${releaseMomentary}
      @keydown=${audition} @keyup=${releaseMomentary} @blur=${releaseMomentary} @contextmenu=${(e: Event) => e.preventDefault()}>Hold ${slot}</button>
    <button type="button" @click=${recall}>Recall ${slot}</button>`
}
