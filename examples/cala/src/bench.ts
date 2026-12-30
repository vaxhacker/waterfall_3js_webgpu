import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { icon } from '@waterfallsim/studio/ui/icons'
import { address, side, layouts, sameTurns, shuffled, update } from '@calastudio/sdk/document'
import { bendLabel, trace, portName } from '@calastudio/sdk/flow'
import { artURL } from '@calastudio/sdk/art'
import { gridKeys } from '@calastudio/sdk/keys'
import type { StudioState } from '@calastudio/sdk/state'

export function repeatGrid(state: StudioState, focus: (cell: number) => void) {
  const hintCells = state.challenge?.hint
  const cell = (n: number) => {
    const degrees = state.design.turns[n]! * 90
    const hint = `${address(n)} · ${degrees}° · Turn six tiles clockwise`
    return html`<div role="gridcell">
      <button class="cell" data-n=${n} data-angle=${degrees} aria-label=${hint}
        tabindex=${n === state.cursors.bench ? 0 : -1}
        ?data-highlight=${state.highlight === n}
        ?data-hint=${hintCells?.includes(n)}
        @pointerenter=${(e: PointerEvent) => {
          if (e.pointerType !== 'touch') state.inspect(n)
        }}
        @focus=${() => state.select('bench', n)}
        @click=${(e: MouseEvent) => {
          state.select('bench', n)
          state.turn(n, e.shiftKey ? -1 : 1)
        }}>
      </button>
    </div>`
  }
  return html`<div class="art bench">
    <cala-sheet .design=${state.design} shape="repeat"></cala-sheet>
    <div class="cells" role="grid" aria-label="Four by four repeat" aria-describedby="instructions"
      @keydown=${gridKeys(state, 'bench', focus)} @pointerleave=${(e: PointerEvent) => {
        if (e.pointerType === 'mouse') state.inspect()
      }}>
      ${Array.from(
        { length: side },
        (_, y) => html`<div class="row" role="row">
        ${Array.from({ length: side }, (_, x) => cell(y * side + x))}
      </div>`,
      )}
    </div>
  </div>`
}

export function proof(state: StudioState, dry = false) {
  return html`<div class="proof" aria-hidden="true">
    <cala-sheet .design=${state.design} shape="wall" finish=${dry ? 'flat' : 'ceramic'}></cala-sheet>
    <cala-current .state=${state} .hiddenFlow=${dry}></cala-current>
  </div>`
}

function challenge(state: StudioState, focus: (n: number) => void) {
  const trial = state.challenge
  const route = trace(state.design.turns, state.design.inlet)
  const returnFocus = (event: MouseEvent) => {
    if (event.detail === 0) focus(state.cursors.bench)
  }
  const description = `${portName(route.inlet)} → ${portName(route.outlet)}`
  const mini = html`<div class="mini">${proof(state)}</div>`
  if (!trial)
    return html`<div class="route lineup">
    ${mini}
    <div><span class="section">${bendLabel(route)}</span><b>${description}</b></div>
    <button class="quiet" title="Find a new outlet in one turn" @click=${(e: MouseEvent) => {
      state.tryRoute()
      returnFocus(e)
    }}>Try a route</button>
  </div>`
  const { target, hint, solved } = trial
  return html`<div class="route goal">
    ${mini}
    <div>
      <div class="lineup">
        <strong>${solved ? 'Reached' : 'Reach'} ${target.name}</strong>
        <button class="quiet" title=${solved ? 'Choose another route' : 'Show one shortest path'}
          @click=${(e: MouseEvent) => {
            if (solved) {
              state.tryRoute()
              returnFocus(e)
            } else {
              state.requestingHint = !state.requestingHint
              state.refresh()
            }
          }}>
          ${solved ? 'Next' : state.requestingHint ? 'Hide' : 'Hint'}</button>
        <button aria-label="End route" title="End route" @click=${(e: MouseEvent) => {
          state.finishRoute()
          returnFocus(e)
        }}>${icon('close', 15)}</button>
      </div>
      <div class="lineup goal-progress">
        <span role="status">${
          solved
            ? 'Route complete'
            : !state.requestingHint
              ? `At ${portName(route.outlet)} · Par ${target.moves}`
              : hint
                ? `Turn ${hint.map(address).join(', ')}`
                : 'Reset for a hint'
        }</span>
        ${solved ? nothing : html`<button class="shuffle" title="Restore the starting layout" @click=${() => state.resetRoute()}>Reset</button>`}
      </div>
    </div>
  </div>`
}

export function bench(state: StudioState, focus: (cell: number) => void) {
  const d = state.design
  return html`<div class="bench-face pad">
    <div class="lineup instruction">
      <span>Turn a tile. Six copies follow.</span>
      <span class="degree">${address(state.active)} · ${d.turns[state.active]! * 90}°</span>
    </div>
    <span class="sr" id="instructions">Use arrows to select. Press Enter or Space to turn. Shift turns backward.</span>
    ${repeatGrid(state, focus)}
    <div class="lineup layout-label">
      <span class="section">Layout · ${layouts.find(item => sameTurns(item.turns, d.turns))?.name ?? 'Custom'}</span>
      <button class="shuffle" @click=${() => state.layout(shuffled(Math.floor(Math.random() * 4294967296)))}>
        ${icon('shuffle', 17)} Shuffle</button>
    </div>
    <div class="layouts">
      ${layouts.map(
        layout => html`<button aria-label=${layout.name} title=${`${layout.name} · ${bendLabel(trace(layout.turns, d.inlet))}`}
        aria-pressed=${sameTurns(layout.turns, d.turns)} @click=${() => state.layout(layout.turns)}>
        ${guard([d.motif, d.colors, d.grout, d.strokes], () => html`<img alt="" draggable="false" src=${artURL(update(d, { turns: layout.turns }), 'repeat')}>`)}
      </button>`,
      )}
    </div>
    ${challenge(state, focus)}
    <details class="key"><summary>How turns work</summary>
      <p>The four rows repeat twice down and three times across. Each quarter turn changes which edges connect. A half turn keeps the connections and rotates the decoration.</p>
      <p>Click or tap to turn. Shift turns backward. Use arrows to select a tile and Enter or Space to turn it.</p>
      <p>Choose Try a route to mark a target one turn away in orange. Next can set a goal up to three turns away. Par is the shortest solution from the start. Reset restores the starting layout. Choose Hint for a path up to three turns from here.</p>
    </details>
  </div>`
}
