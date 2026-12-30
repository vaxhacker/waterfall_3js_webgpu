import { appTitles, windowTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type TemplateResult } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { icon } from '@waterfallsim/studio/ui/icons'
import { version, versionLabel } from '@waterfallsim/studio/ui/release'
import { action } from '@waterfallsim/studio/ui/shared'

export type HelpSection = 'Controls' | 'Changes' | 'Credits'
interface HelpOverlay {
  bullet: string | undefined
  custom: TemplateResult
  section: HelpSection
  read(section: HelpSection): void
  close(): void
  recenter(): void
  freeze(): void
  options: TemplateResult
}

const help = [
  ['Orbit, zoom, pan', 'Drag · Scroll · Shift + drag'],
  ['Orbit with any tool', 'Alt + drag'],
  ['Select tool · Drop stick', '1 – 5 · 6'],
  ['Fly · Boost', 'WASD · Shift'],
  ['Dive · Rise', 'Q · E'],
  ['Turn upside down', 'I'],
  ['Randomize · Scene JSON', 'X · J'],
  ['Undo · Redo', 'Ctrl/⌘ Z · Shift Z'],
  [appTitles.history, 'Hold Undo'],
  ['Pause or resume', 'Space'],
  ['Step 1/120 second', '.'],
  ['Freeze and orbit droplets', 'B'],
  ['Reset camera and lens', 'R'],
  ['Wide view of the falls', 'Shift + R'],
  ['Previous or next scene', '← → · [  ]'],
  ['Random scene', '0'],
  ['A/B scene crossfader', '/'],
  ['Previous or next tour cue', '← → · PgUp PgDn'],
  ['First or last cue', 'Home · End'],
  ['Hold or resume tour', 'T'],
  ['Leave presentation view', 'Esc'],
  ['Live math', 'Shift + M'],
  ['Explorer · every setting, tags and changes', 'N · Y'],
  ['Open the setting on an Explorer row', 'Shift Enter'],
  ['Scene macros', 'K'],
  [windowTitles.mixer ?? appTitles.mixer, 'M · L'],
  ['Input and sidechain', 'O'],
  [`${appTitles.color} · color EQ, palette, tone and zones`, 'G'],
  [`${appTitles.loupe} · click to pin, wheel to zoom`, '7'],
  ['Open the focused tool editor', 'Hold · ↓'],
  ['Volume, from the sound button', 'Hold · ↓'],
  ['Probe · pin or drag a ramp', 'P'],
  ['Photo · up to 16K', 'Shift P'],
  ['Quick PNG', 'C'],
  ['Copy PNG', 'Shift C · Ctrl/⌘ C'],
  ['Record / stop video', 'V'],
  ['Browse tours · Instant replay', 'F · U'],
  ['Hide or show controls', 'H'],
  ['Keyboard shortcuts', '?'],
]

export function helpOverlay({ bullet, custom, section, read, close, recenter, freeze, options }: HelpOverlay) {
  return html`<dialog
      class="glass help"
      aria-label=${section}
      @cancel=${(e: Event) => {
        e.preventDefault()
        if (section === 'Controls') close()
        else read('Controls')
      }}
      @click=${(e: MouseEvent) => {
        if (e.target !== e.currentTarget) return
        const box = (e.currentTarget as HTMLDialogElement).getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close()
      }}
    >
      <header>
        <h2>${section === 'Controls' ? html`${icon('keys')}Controls` : section}</h2>
        <span class="release-id"><span title=${versionLabel} aria-label="Release version">${versionLabel}</span>
          ${version ? html`<copy-value compact label="Copy version number" .item=${version}></copy-value>` : nothing}</span>
        ${action('close', 'Close', close)}
      </header>
      <nav aria-label="Help pages">
        ${section === 'Controls' ? (['Changes','Credits'] as const).map(page =>
          html`<button type="button" class="credits-link" data-help=${page}
            @click=${() => read(page)}>${page}</button>`)
          : html`<button type="button" class="credits-link" data-help="Controls"
            @click=${() => read('Controls')}>← Controls</button>`}
      </nav>
      ${section === 'Changes' ? html`<release-notes></release-notes>`
        : section === 'Credits' ? html`<company-credits></company-credits>` : html`<p>
        Select Splash, flick across the pool, then ${bullet ? `press ${bullet}` : 'choose Frozen orbit'} mid-flight. Zoom through the suspended droplets
        or advance time one step at a time.
      </p>
      ${custom}
      ${help.map(([label, key]) => html`<div>${label}<kbd>${key}</kbd></div>`)}
      <footer>
        <button
          @click=${() => {
            recenter()
            close()
          }}
        >
          ${icon('focus', 17)} Recenter
        </button>
        <button
          @click=${() => {
            freeze()
            close()
          }}
        >
          ${icon('atom', 17)} Frozen orbit
        </button>
      </footer>
      <a
        class="source"
        target="_blank"
        rel="noopener noreferrer"
        href=${brand.repository}
        >Source on GitHub <span aria-hidden="true">↗</span></a
      >
      <a
        class="source license"
        target="_blank"
        rel="license noopener noreferrer"
        href=${`${brand.repository}/blob/main/LICENSE`}
        >AGPL v3</a
      >
      <div class="mobile-options">
        ${options}
      </div>`}
    </dialog>`
}
