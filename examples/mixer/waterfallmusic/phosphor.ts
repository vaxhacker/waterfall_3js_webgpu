import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { dials, looks, same } from '@phosphor/sdk/model'
import type { PhosphorVisualizer } from '@phosphor/sdk/visualizer'
import '@phosphor/sdk/visualizer'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { PhosphorAudio } from '@waterfallmusic/sdk/phosphor-audio'

// Only the visual patch comes from the look. The desk never opens the
// standalone player's document, audio sources or video inputs.
const bank = looks.map(({ name, values }) => ({ name, scene: { ...dials.defaults, ...values } }))
const opening = bank.find(look => same(look.scene, dials.defaults)) ?? bank[0]!
const choices = bank.map(({ name }) => ({ id: name, label: name }))

/** The desk owns its preferences and its master. The element owns every frame and reader. */
export function phosphorBackdrop(audio: FallsAudio | undefined, refresh: () => void, failed: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const menu = createRef<HTMLLabelElement>()
  const stage = createRef<PhosphorVisualizer>()
  const openSignal = () => new PhosphorAudio(audio)
  let look = opening
  let paused = false
  let resume = false
  const still = () => paused || (reduced.matches && !resume)
  const change = () => {
    resume = false
    if (stage.value) refresh()
  }
  reduced.addEventListener('change', change)
  return {
    close() {
      reduced.removeEventListener('change', change)
      stage.value?.close()
    },
    focusLook: () => menu.value?.querySelector<HTMLElement>('music-dropdown,select')?.focus(),
    view: () => html`<phosphor-visualizer class="backdrop" inert aria-hidden="true" ${ref(stage)}
      .scene=${look.scene} .paused=${still()} .openSignal=${openSignal}
      @phosphor-error=${failed}></phosphor-visualizer>`,
    get preferences() {
      return { look: look.name, paused }
    },
    restore(saved: { look?: string; paused?: boolean } | undefined) {
      look = bank.find(item => item.name === saved?.look) ?? opening
      paused = saved?.paused === true
    },
    controls: (commit: () => void) => html`<div class="phosphor-controls">
      <label ${ref(menu)}>Look
        ${rowMenu(html, { label: 'Phosphor look' }, choices, look.name, name => {
          look = bank.find(item => item.name === name) ?? opening
          commit()
        })}
      </label>
      <button type="button" @click=${() => {
        paused = !still()
        resume = !paused && reduced.matches
        commit()
      }}>${still() ? 'Resume motion' : 'Pause motion'}</button>
    </div>`,
  }
}
