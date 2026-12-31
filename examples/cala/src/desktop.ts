import { command, offerPage, scriptPanel } from '@waterfallsim/sdk/automation'
import { projectAutomation } from '@calastudio/sdk/automation'
import { html, LitElement, nothing } from 'lit'
import { Desktop } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/instrument-menu'
import { studioMark } from '@calastudio/sdk/orb'
import { studioTools } from '@calastudio/sdk/tools'
import { Workshop, opening, side, type Design } from '@calastudio/sdk/document'
import { installBackdrop } from '@calastudio/sdk/backdrop'
import { StudioState } from '@calastudio/sdk/state'
import { saveKey, shortcuts } from '@calastudio/sdk/keys'
import styles from './desktop.css'

export interface DesktopOptions {
  initial?: Design
  pins?: readonly Design[]
  paused?: boolean
  /** Only a standalone owner may register browser tools. */
  page?: boolean
  deliver?: (file: File) => void
}

/** The full editor is optional. Each tool also mounts in a separate Studio Desktop. */
export class CalaDesktop extends LitElement {
  static override styles = [...foundation, styles]
  readonly desktop = new Desktop(this, () =>
    this.renderRoot.querySelector<HTMLElement>('instrument-menu')?.focus(),
  )
  private readonly available = new Set<never>()
  readonly state: StudioState
  readonly automation: ReturnType<typeof projectAutomation>
  private readonly page: boolean
  private revoke: (() => void) | undefined
  private disposed = false
  private viewing = false
  private unwatch: (() => void) | undefined
  private message = ''
  private quiet = false
  private timeout?: number
  private readonly key: (e: KeyboardEvent) => void
  private readonly save: (e: KeyboardEvent) => void
  private document: Document | undefined
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private reduce = () => {
    if (this.motion.matches) this.state.pause(true)
  }

  constructor(options: DesktopOptions = {}) {
    super()
    const workshop = new Workshop(options.initial ?? opening, options.pins)
    this.state = new StudioState(workshop, {
      paused: options.paused ?? this.motion.matches,
      ...(options.deliver ? { deliver: options.deliver } : {}),
      announce: (message, quiet) => this.notify(message, quiet),
    })
    installBackdrop()
    this.desktop.artwork = studioMark()
    this.page = options.page === true
    this.desktop.install(...studioTools(this.state))
    const windows = () =>
      this.desktop.apps.map(a => ({
        id: a.id,
        title: a.title,
        open: this.desktop.isOpen(a.id),
        active: !this.viewing && this.desktop.active === a.id,
      }))
    const id = { type: 'string', enum: [...this.desktop.apps.map(a => a.id), 'cala-script'] }
    this.automation = projectAutomation(
      workshop,
      [
        command('list_apps', 'List apps', 'Read app identifiers and window state.', {}, [], windows, {
          script: false,
          readOnly: true,
        }),
        command(
          'open_app',
          'Open app',
          'Open or focus a desktop window.',
          { id },
          ['id'],
          async args => {
            await this.launch(String(args.id))
            return windows()
          },
          { script: false },
        ),
        command(
          'close_app',
          'Close app',
          'Close a window without discarding the project.',
          { id },
          ['id'],
          args => {
            this.desktop.close(String(args.id))
            return windows()
          },
          { script: false },
        ),
        command(
          'get_view',
          'Inspect view',
          'Read the current position, one-based selection and motion preference.',
          {},
          [],
          () => ({
            selected: { bench: this.state.cursors.bench + 1, wall: this.state.cursors.wall + 1 },
            active: this.state.active + 1,
            paused: this.state.clock.time.paused,
          }),
          { script: false, readOnly: true },
        ),
        command(
          'select_position',
          'Select position',
          'Select a position without changing the document.',
          {
            position: { type: 'integer', minimum: 1, maximum: side * side },
          },
          ['position'],
          args => {
            this.state.select('bench', Number(args.position) - 1)
            return { position: this.state.active + 1 }
          },
          { script: false },
        ),
        command(
          'set_motion',
          'Set playback',
          'Pause or resume this view without changing the document.',
          { paused: { type: 'boolean' } },
          ['paused'],
          args => {
            this.state.pause(Boolean(args.paused))
            return { paused: this.state.clock.time.paused }
          },
          { script: false },
        ),
      ],
      () => this.state.finishRoute(),
    )
    let panel: HTMLElement | undefined
    this.desktop.install({
      id: 'cala-script',
      title: 'WaterfallScript',
      icon: 'json',
      width: 490,
      description: 'Inspect controls, run commands and undo a whole edit at once.',
      view: () => {
        // Keep input, variables and output together when the window reopens.
        panel ??= scriptPanel(this.automation, 'get_status()')
        return html`${panel}`
      },
    })
    const save = saveKey(this.state)
    this.save = event => {
      // A desktop open inside this one saves its own project.
      if (event.composedPath().find(node => node instanceof CalaDesktop) === this) save(event)
    }
    this.key = shortcuts(
      this.state,
      () => {
        if (this.viewing) this.room()
        else if (this.desktop.active) this.desktop.close(this.desktop.active)
      },
      () => !!this.renderRoot.querySelector('instrument-menu[expanded]'),
    )
  }
  // A control can disappear after an edit and leave the focus on the page itself.
  private readonly pageKey = (event: KeyboardEvent) => {
    if (event.target === this.document?.body) this.key(event)
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.disposed) return
    if (this.page) this.revoke = offerPage(this.automation)
    this.unwatch = this.state.workshop.subscribe(() => this.requestUpdate())
    this.addEventListener('keydown', this.save, true)
    this.addEventListener('keydown', this.key)
    if (this.page) {
      // Moving to another document changes ownerDocument before the disconnect.
      this.document = this.ownerDocument
      this.document.addEventListener('keydown', this.pageKey)
    }
    this.motion.addEventListener('change', this.reduce)
    this.reduce()
  }
  override disconnectedCallback() {
    this.revoke?.()
    this.revoke = undefined
    this.unwatch?.()
    this.unwatch = undefined
    this.removeEventListener('keydown', this.save, true)
    this.removeEventListener('keydown', this.key)
    this.document?.removeEventListener('keydown', this.pageKey)
    this.document = undefined
    this.motion.removeEventListener('change', this.reduce)
    clearTimeout(this.timeout)
    this.message = ''
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    if (matchMedia('(min-width: 1080px) and (min-height: 720px)').matches) void this.desktop.open('cala-pump')
    void this.desktop.open('cala-bench')
  }
  /** Permanent teardown. Detaching and reinserting a live host also works. */
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.remove()
    this.automation.close()
    this.state.dispose()
    this.state.workshop.dispose()
  }
  launch(id: string) {
    this.viewing = false
    this.requestUpdate()
    return this.desktop.open(id)
  }
  private room() {
    if (!this.desktop.active) {
      void this.launch('cala-bench')
      return
    }
    this.viewing = !this.viewing
    this.requestUpdate()
    if (!this.viewing) void this.desktop.open(this.desktop.active ?? 'cala-bench')
  }
  private notify(message: string, quiet = false) {
    this.quiet = quiet
    clearTimeout(this.timeout)
    this.message = message
    this.requestUpdate()
    this.timeout = window.setTimeout(() => {
      this.message = ''
      this.requestUpdate()
    }, 2800)
  }
  protected override render() {
    const state = this.state,
      book = state.workshop
    const scene = this.viewing || !this.desktop.active
    return html`<cala-backdrop aria-hidden="true" .state=${state}></cala-backdrop>
    <div class="utilities">
      <div class="glass brand">
        <instrument-menu .available=${this.available}
          .artwork=${this.desktop.artwork} .extensions=${this.desktop.apps}
          @open-extension=${(e: CustomEvent<string>) => this.launch(e.detail)}></instrument-menu>
        <b>Cala</b>
      </div>
      <nav class="glass" aria-label="Tools">
        ${this.desktop.apps.map(
          a => html`<button class="link" title=${a.title} aria-label=${a.title}
          aria-pressed=${!this.viewing && this.desktop.isOpen(a.id)} ?data-front=${this.desktop.active === a.id && !this.viewing} @click=${() => this.launch(a.id)}>
          ${icon(a.icon, 18)}<span>${a.title}</span></button>`,
        )}
      </nav>
      <div class="glass edits">
        <button class="step" title="Undo" aria-label="Undo" ?disabled=${!book.canUndo} @click=${() => state.undo()}>${icon('undo', 19)}</button>
        <button class="step" title="Redo" aria-label="Redo" ?disabled=${!book.canRedo} @click=${() => state.undo(true)}>${icon('redo', 19)}</button>
        <div class="line"></div>
        <button @click=${this.room} aria-pressed=${scene}>${icon(scene ? 'collapse' : 'expand', 18)}<span>${!this.desktop.active ? 'Open studio' : this.viewing ? 'Restore windows' : 'Show desktop'}</span></button>
      </div>
    </div>
    ${this.desktop.windows(this.viewing)}
    <div class="notice" ?data-quiet=${this.quiet} role="status">${this.message || nothing}</div>`
  }
}

export function openStudio(parent: HTMLElement, options: DesktopOptions = {}) {
  if (!customElements.get('cala-desktop')) customElements.define('cala-desktop', CalaDesktop)
  const Host = customElements.get('cala-desktop') as typeof CalaDesktop
  const element = new Host(options)
  parent.append(element)
  return element
}
