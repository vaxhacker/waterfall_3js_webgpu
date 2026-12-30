import { html, nothing } from 'lit'
import { indexedSelect, toggleButton } from '@waterfallsim/sdk/controls'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { address, columns, rows, sourceCell, position, counts, placements } from '@calastudio/sdk/document'
import { bendLabel, trace, ports, portName, mouth, rim, longest } from '@calastudio/sdk/flow'
import type { StudioState } from '@calastudio/sdk/state'
import { proof } from '@calastudio/sdk/bench'

function border(state: StudioState, focus: (n: number) => void) {
  const d = state.design,
    book = state.workshop,
    route = trace(d.turns, d.inlet)
  const activeGoal = state.challenge?.target.outlet
  const set = (inlet: number) => {
    if (inlet === d.inlet) return
    state.finishRoute()
    book.patch({ inlet })
    state.notify(`${portName(inlet)} flows to ${portName(trace(d.turns, inlet).outlet)}.`)
  }
  return html`<div class="rim">
    ${proof(state, state.finish === 'flat')}
    ${
      state.guides
        ? html`<div class="coordinates" aria-hidden="true">
      ${Array.from({ length: columns * rows }, (_, n) => {
        const x = n % columns,
          y = Math.floor(n / columns)
        return html`<span ?data-highlight=${sourceCell(x, y) === state.active}>${position(x, y)}</span>`
      })}
    </div>`
        : nothing
    }
    ${ports.map((name, n) => {
      const point = mouth(n),
        [x, y] = rim(point)
      const focusPort = focusedKey((e: KeyboardEvent) => {
        const dir =
          e.key === 'ArrowRight' || e.key === 'ArrowDown'
            ? 1
            : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
              ? -1
              : 0
        if (!dir || e.altKey || e.ctrlKey || e.metaKey) return
        e.preventDefault()
        focus((n + ports.length + dir) % ports.length)
      })
      const role =
        route.outlet === n ? 'outlet' : route.inlet === n ? 'inlet' : activeGoal === n ? 'goal' : ''
      return html`<button class="port" data-port=${n} data-role=${role} data-side=${point.edge}
          aria-label=${`Set inlet at ${name}${role ? `, current ${role}` : ''}`} title=${name}
          aria-pressed=${d.inlet === n} tabindex=${d.inlet === n ? 0 : -1}
          style=${`left:${(100 * x) / columns}%;top:${(100 * y) / rows}%`}
          @keydown=${focusPort} @click=${() => set(n)}></button>`
    })}
  </div>
  <div class="lineup stations">
    <label class="source"><span class="dot"></span>Inlet ${indexedSelect({ label: 'Inlet' }, ports, d.inlet, set)}</label>
    <span class="sink"><span class="dot"></span>Outlet <b>${portName(route.outlet)}</b></span>
  </div>
  <div class="lineup">
    <span>${bendLabel(route)} · ${(route.bends.length / d.speed).toFixed(1)} s</span>
    <button class="quiet" title="Choose the inlet with the most bends" @click=${() => set(longest(d.turns).inlet)}>Longest route</button>
  </div>`
}

export function wall(state: StudioState, focus: (port: number) => void) {
  const d = state.design
  return html`<div class="wall-face pad">
    <div class="lineup">
      <span class="info"><strong>12 × 8</strong> <span>· 96 tiles</span></span>
      <div class="switch">
        ${(['ceramic', 'flat'] as const).map((finish, i) =>
          toggleButton({ text: i ? 'Flat' : 'Live', pressed: state.finish === finish }, () => {
            state.finish = finish
            state.refresh()
          }),
        )}
      </div>
      <button title="Show coordinates" aria-label="Show coordinates" aria-pressed=${state.guides}
        class="guide" @click=${() => {
          state.guides = !state.guides
          state.refresh()
        }}>A1</button>
    </div>
    ${border(state, focus)}
    <details class="key">
      <summary>Inlets and repeat key</summary>
      <p>Choose an inlet along the rim or from the list. The opposite end turns gold. Move around the rim with arrow keys, then press Enter to set an inlet. The longest possible path has 68 bends. Maze reaches it from East 4.</p>
      <p>Flat hides the water in this window. A1 labels the tiles and highlights the six copies of the selected square.</p>
      <div class="legend">${counts(d).map((n, i) => html`<div><b>${i * 90}°</b> ${n} tiles</div>`)}</div>
      <p>${address(state.active)} controls ${placements(state.active).join(', ')}.</p>
    </details>
  </div>`
}
