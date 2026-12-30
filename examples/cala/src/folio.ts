import { html } from 'lit'
import { live } from 'lit/directives/live.js'
import { guard } from 'lit/directives/guard.js'
import { icon } from '@waterfallsim/studio/ui/icons'
import { artURL } from '@calastudio/sdk/art'
import { pinLimit, opening, validTitle, titleLimit } from '@calastudio/sdk/document'
import { portName } from '@calastudio/sdk/flow'
import { postcard } from '@calastudio/sdk/postcards'
import type { StudioState } from '@calastudio/sdk/state'

type Open = 'project' | 'folio'
export function folio(state: StudioState, open: (name: Open) => void) {
  const book = state.workshop,
    d = state.design
  const remove = (event: MouseEvent, index: number) => {
    const root = (event.currentTarget as HTMLElement).getRootNode() as ShadowRoot
    book.unpin(index)
    state.notify(`Removed pin ${index + 1}.`, true)
    if (event.detail !== 0) return
    queueMicrotask(() => {
      const buttons = root.querySelectorAll<HTMLButtonElement>('.remove')
      const next =
        buttons[Math.min(index, buttons.length - 1)] ?? root.querySelector<HTMLButtonElement>('.pin-current')
      next?.focus()
    })
  }
  const save = (name: Open) => html`<div class="pair">
    <button class="primary" ?disabled=${state.loading} @click=${() => state.save(name)}>${icon('json', 16)} Save ${name}</button>
    <button class="quiet" @click=${() => open(name)}>${icon('folder', 16)} Open ${name}</button>
    <input data-open=${name} type="file" hidden accept=".json,application/json" @change=${(e: Event) => {
      const input = e.target as HTMLInputElement,
        file = input.files?.[0]
      input.value = ''
      if (file) void state.openFile(file, name === 'folio')
    }}>
  </div>`
  return html`<div class="folio-face pad" aria-busy=${state.loading}>
    <label class="project"><span class="section">Design name</span>
      <input maxlength=${titleLimit} type="text" dir="auto" autocomplete="off" spellcheck="false" .value=${live(d.title)}
        @input=${(e: InputEvent) => {
          const input = e.target as HTMLInputElement,
            title = input.value
          if (validTitle(title)) book.patch({ title }, 'name')
          else {
            input.value = book.design.title
            state.notify('Use a single line without control characters.')
          }
        }}
        @blur=${(e: FocusEvent) => {
          ;(e.target as HTMLInputElement).value = book.design.title
          book.commit()
        }}
        @change=${() => book.commit()}>
    </label>
    ${save('project')}
    <p>A project keeps one editable design. Open a file as one undoable edit.</p>
    <div class="edition">
      <span class="section">Courtyard</span>
      <div class="lineup"><span>Postcard PNG</span>
        <button class="quiet" ?disabled=${state.loading} @click=${() => state.exportFile(({ design }) => postcard(design))}>Landscape</button>
        <button class="quiet" ?disabled=${state.loading} @click=${() => state.exportFile(({ design }) => postcard(design, true))}>Portrait</button>
      </div>
      <div class="lineup"><span>Moving water</span>
        <button class="quiet" title=${d.glow ? 'Save an animated SVG' : 'Raise Glow to include moving water'}
          ?disabled=${state.loading || !d.glow} @click=${() => state.save('loop')}>Loop SVG</button>
      </div>
      <span class="section">Flat artwork</span>
      ${(['wall', 'repeat'] as const).map(
        shape => html`<div class="lineup">
        <span>${shape === 'wall' ? 'Wall · 2400 × 1600' : 'Repeat · 800 × 800'}</span>
        ${(['svg', 'png'] as const).map(
          type => html`<button class="quiet" ?disabled=${state.loading}
          aria-label=${`Save ${shape} ${type.toUpperCase()}`} @click=${() => state.save(type, shape)}>${type.toUpperCase()}</button>`,
        )}
      </div>`,
      )}
    </div>
    <div class="lineup"><span class="section">Pins · ${book.pins.length} / ${pinLimit}</span>
      <button class="quiet pin-current" ?disabled=${book.pins.length === pinLimit} @click=${() => state.pin()}>${icon('pin', 16)} Pin current</button>
    </div>
    <p>Pins last this session. Save a folio to keep the current design and every pin.</p>
    ${save('folio')}
    <div class="pins">${book.pins.map(
      (pin, i) => html`<div>
      <button class="recall" aria-label=${`Recall pin ${i + 1} · ${pin.title || pin.motif}`}
        @click=${() => state.load(pin)}>
        ${guard([pin], () => html`<img alt="" src=${artURL(pin, 'repeat')}>`)}
        <span>${pin.title || pin.motif}<small>${pin.motif} · ${portName(pin.inlet)} · ${pin.light}</small></span>
      </button>
      <button class="remove" aria-label=${`Remove pin ${i + 1}`} title="Remove pin" @click=${(e: MouseEvent) => remove(e, i)}>${icon('close', 16)}</button>
    </div>`,
    )}</div>
    <button class="shuffle" @click=${() => state.load(opening)}>${icon('reset', 16)} Original design</button>
    <details class="key"><summary>Using Cala</summary>
      <p>Open tools from the lemon orb. Drag a title to move a window, fold it with the line button or resize from the lower right. On the title or grip, arrows adjust and Home resets.</p>
      <p>Use Ctrl or ⌘ with Z to undo, Shift + Z to redo, or S to save the current project. Editing a text field keeps its own shortcuts.</p>
      <p>The desktop shows the courtyard. Postcards capture the first frame at 1920 × 1200 or 1200 × 1920. Loop SVG keeps the stream moving in compatible viewers even if you pause the preview.</p>
      <p>Closing windows keeps edits. Reloading starts fresh. Save a project or folio before leaving.</p>
    </details>
  </div>`
}
