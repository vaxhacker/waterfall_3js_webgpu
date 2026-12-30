import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { controlField, receivingFocus } from '@waterfallsim/studio/ui/events'
import { brand } from '@waterfallsim/studio/app/brand'
import tipStyles from './styles/tip.css'
import { advice } from '@waterfallsim/studio/ui/advice'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'

// Keep the surface separate from the event delegate. A modal dialog makes the
// rest of the document inert, so its hints must also belong to that dialog.
class TipSurface extends LitElement {
  heading = ''
  message = ''
  static override styles = tipStyles
  protected override render() {
    return html`${this.heading && this.heading !== this.message ? html`<strong>${this.heading}</strong>` : nothing}
      <span role="tooltip">${this.message}</span>`
  }
}
customElements.define('tip-surface', TipSurface)

export const hintTargets = 'button,select,summary,input,textarea,a[href],[data-tip],[title],[role=button],[tabindex][aria-description]'
const guidance: Record<string, string> = {
  'Splash settings': 'Shape a single burst, focus a jet or scatter droplets and wakes in every direction.',
  'Skip settings': 'Choose a rock, curve its path with English or start an automatic pattern.',
  'Object settings': 'Choose a floating object and tune how it lands.',
  'Pour settings': 'Choose a nozzle and set the stream direction, pressure and rhythm.',
  'Take a tour': 'Play a sequence of scenes with custom timing and transitions.',
  'Time scale': 'Change playback speed without changing the physics settings.',
  'Time per scene': 'Set the time between transitions. Continuous starts the next transition immediately.',
  'First half': 'Set how long it takes to reach the midpoint of the morph.',
  'Second half': 'Set how long it takes to settle into the new scene.',
  'Reverb space': 'Choose the acoustic space used for the reflections in the mix.',
  'Palette harmony': 'Choose how the suggested colors relate to the current tint.',
  'Use A only': 'Keep the main liquid and reset the blend, marbling and second ingredient.',
  'Reset waterfall design': 'Return to the natural shape and reset the flow direction and ribbon settings.',
  'River view': 'Move the camera upstream to see the river feeding the falls.',
  'Reset nozzle': 'Stop continuous pouring and restore the original nozzle, position and flow.',
  'Test burst': 'Make one splash with the current pattern.',
  'Reset pattern': 'Restore the original splash size, spray and direction.',
  'Bring to boil': 'Remove ice and heat the liquid to 15 degrees above its boiling point.',
  'Switch to sand': 'Replace the main liquid with sand and load its material properties.',
  'Replay entrance': 'Restart the opening camera move.',
  'Restore π': 'Reset the experimental value of pi to about 3.14159.',
  'Bash image': 'Randomize the glitch pattern and raise corruption to at least 0.7.',
  'Reset all tints': 'Restore every material and scene tint, including shadows and highlights.',
  Coherent: 'Start from a curated preset and vary its physics, lighting and lens.',
  'All random': 'Vary the landscape, materials, switches and sliders independently.',
  Strength: 'Set how far the randomized values can move.',
  Tilt: 'Bias random values toward the low or high end of each range.',
  Shape: 'Higher values keep more of the random choices near the middle.',
  'Scene JSON': `Edit a scene snapshot, or import a ${brand.name} image or saved JSON file.`,
  'Copy URL': 'Share the current settings and camera. Save JSON to include thrown objects.',
  'Save JSON': 'Download the scene, camera and physics state for later.',
  Apply: 'Restore the scene from the edited snapshot.',
  'Frame rate': 'Choose how many frames to record per second.',
  'Video bit rate': 'Higher bit rates retain more detail and produce larger files.',
}

export function controlHint(node: HTMLElement) {
  // Slides and tours already have live previews. A static note may still
  // accompany an explicit hint, as it does for the tab audio picker.
  if (node.hasAttribute('aria-describedby') && !node.hasAttribute('aria-description')) return
  const field = node instanceof HTMLLabelElement ? node.control : node
  const label = node.closest('label') ?? (field instanceof HTMLInputElement ? field.labels?.[0] : undefined)
  // Read the label's own text, excluding option lists, values and icons.
  const labelText =
    label &&
    [...label.childNodes]
      .filter((v) => v.nodeType === Node.TEXT_NODE)
      .map((v) => v.textContent)
      .join(' ')
      .trim()
  const name =
    field?.getAttribute('aria-label') ||
    node.getAttribute('aria-label') ||
    (node.matches('.input[data-tip]') && node.querySelector('select')?.ariaLabel) ||
    labelText ||
    node.querySelector('strong')?.textContent ||
    label?.querySelector('span')?.textContent ||
    (node.matches('button,summary,a') ? node.textContent : '') ||
    ''
  const heading = name.replace(/\s+/g, ' ').trim()
  const titled = node.closest<HTMLElement>('[title]')
  const advice =
    node.dataset.tip ||
    node.getAttribute('aria-description') ||
    node.closest<HTMLElement>('[data-tip]')?.dataset.tip
  let message = advice || (Object.hasOwn(guidance, heading) && guidance[heading]) || titled?.title
  if (!message) {
    if (node.matches('.scene')) message = 'Browse the scene library or morph into another preset.'
    else if (node.matches('.card'))
      message = 'Load this scene. Choose Morph to blend it with the current view.'
    else if (node.matches('[role=tab]'))
      message = 'Inspect the live equations for ' + heading.toLowerCase() + '.'
    else if (node.localName === 'summary')
      message = (node.closest('details')?.open ? 'Hide ' : 'Show ') + heading.toLowerCase() + '.'
    else if (node.hasAttribute('aria-expanded'))
      message = (node.ariaExpanded === 'true' ? 'Hide ' : 'Show ') + heading.toLowerCase() + '.'
    else if (node instanceof HTMLSelectElement) message = 'Choose ' + heading.toLowerCase() + '.'
    else if (node.closest('.bank[aria-label="Sound presets"]'))
      message = 'Load this mix while keeping your current volume.'
    else if (node.closest('.choices')) message = 'Apply this pour pattern at the current nozzle position.'
    else if (node.matches('[aria-pressed]'))
      message = node.ariaPressed === 'true' ? 'Currently selected.' : 'Select ' + heading + '.'
  }
  return { heading, message: message || heading, titled }
}

const descriptions: ReadonlySet<string> = new Set(Object.values(advice))
/** A view that prints what its settings do carries data-described: empty when
 * it does so for every setting, or the one setting it prints now. Looks out
 * through every shadow root, as an event's own path ends early when the
 * pointer moves inside one control. */
function alreadyPrinted(node: Element, message: string) {
  if (!descriptions.has(message)) return false
  // Different settings, such as Key and Fill power, can share the same advice.
  let owner: string | undefined
  for (let at: Element | undefined = node; at;) {
    if (at instanceof HTMLElement) owner ??= controlField(at)
    const field = at.closest<HTMLElement>('[data-described]')?.dataset.described
    if (field !== undefined) return !field || (field === owner && advice[field as keyof typeof advice] === message)
    const root: Node = at.getRootNode()
    at = root instanceof ShadowRoot ? root.host : undefined
  }
  return false
}

/** A view whose picture must stay clear carries data-no-tips. Its controls
 * keep their descriptions for assistive technology. */
function muted(node: Element) {
  for (let at: Element | undefined = node; at;) {
    if (at.closest('[data-no-tips]')) return true
    const root: Node = at.getRootNode()
    at = root instanceof ShadowRoot ? root.host : undefined
  }
  return false
}

class ControlTip extends LitElement {
  static override properties = { settings: { attribute: false } }
  declare settings?: Settings
  private surface = new TipSurface()
  private timer = 0
  private current: HTMLElement | undefined
  private nativeTitle: { node: HTMLElement; value: string } | undefined
  private listeners = new AbortController()
  private roots = new WeakSet<ShadowRoot>()
  private seen = new WeakSet<Event>()
  private pointerDown = false
  /** A finger pressed last. The focus moves only after a tap, and brings no hint. */
  private touched = false
  private readonly events = [
    'pointerover',
    'pointerout',
    'focusin',
    'focusout',
    'pointerdown',
    'pointerup',
    'pointercancel',
    'wheel',
    'scroll',
    'resize',
    'close',
  ] as const

  override connectedCallback() {
    super.connectedCallback()
    this.listeners = new AbortController()
    this.roots = new WeakSet()
    this.listen(window)
    inputDispatcher.register('observe', this.onEvent, this.listeners.signal)
    window.addEventListener(
      'blur',
      () => {
        this.pointerDown = false
        this.hide()
      },
      { signal: this.listeners.signal },
    )
  }
  override disconnectedCallback() {
    this.hide()
    this.listeners.abort()
    super.disconnectedCallback()
  }

  private listen(root: Window | ShadowRoot) {
    for (const event of this.events) {
      root.addEventListener(event, this.onEvent, {
        capture: true,
        passive: true,
        signal: this.listeners.signal,
      })
    }
  }

  private hide = () => {
    clearTimeout(this.timer)
    this.current = undefined
    this.surface.remove()
    if (this.nativeTitle && !this.nativeTitle.node.title) this.nativeTitle.node.title = this.nativeTitle.value
    this.nativeTitle = undefined
  }

  private onEvent = (e: Event) => {
    if (this.seen.has(e)) return
    this.seen.add(e)
    if (e.type === 'pointerdown') this.pointerDown = true
    if (e.type === 'pointerdown' || e.type === 'keydown') this.touched = e instanceof PointerEvent && e.pointerType === 'touch'
    if (e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'keydown') this.pointerDown = false
    if (e.type === 'scroll' && this.current?.matches(':focus') && !this.surface.isConnected) return
    if (e.type !== 'pointerover' && e.type !== 'focusin') {
      if (
        e instanceof PointerEvent &&
        e.type === 'pointerout' &&
        e.relatedTarget instanceof Node &&
        this.current?.contains(e.relatedTarget)
      )
        return
      this.hide()
      return
    }

    // Moving between siblings in one shadow tree can hide focus and hover
    // events from the window. Subscribe once to each tree as we enter it.
    const path = e.composedPath()
    // Several independent desks can share one page. Scope initial visits
    // to the owning desk, then follow movements inside its nested roots.
    if (this.hasAttribute('scoped') && e.currentTarget === window && !path.includes(this.getRootNode())) return
    for (const item of path) {
      if (item instanceof ShadowRoot && !this.roots.has(item)) {
        this.roots.add(item)
        this.listen(item)
      }
    }
    const node = path.find((v): v is HTMLElement => v instanceof HTMLElement && v.matches(hintTargets))
    if (this.current && node === this.current) return
    this.hide()
    if (!node || (e.type === 'focusin' && (this.touched || receivingFocus(node))) || this.pointerDown || (e instanceof PointerEvent && (e.buttons || e.pointerType === 'touch')))
      return
    // A tip would cover the menu that its button has just opened.
    if (node.ariaHasPopup && node.ariaExpanded === 'true') return
    if (muted(node)) return
    const hint = controlHint(node)
    if (!hint?.message) return
    if (alreadyPrinted(node, hint.message)) return
    this.current = node
    if (hint.titled?.title) {
      // Avoid a second native tooltip appearing underneath the themed one.
      this.nativeTitle = { node: hint.titled, value: hint.titled.title }
      hint.titled.title = ''
    }
    const dialog = path.find((v): v is HTMLDialogElement => v instanceof HTMLDialogElement)
    this.timer = window.setTimeout(
      () => {
        if (this.current !== node || !node.isConnected || !node.getClientRects().length) return this.hide()
        const tip = this.surface
        tip.heading = hint.heading
        tip.message = hint.message
        tip.popover = 'manual'
        tip.style.visibility = 'hidden'
        const parent = dialog ?? this.renderRoot
        parent.appendChild(tip)
        tip.requestUpdate()
        void tip.updateComplete.then(() => {
          if (!tip.isConnected || this.current !== node) return
          tip.showPopover?.()
          this.place()
          tip.style.visibility = 'visible'
        })
      },
      this.settings?.tipDelay ?? (e.type === 'focusin' ? 300 : 460),
    )
  }

  protected override shouldUpdate() {
    return !this.hasUpdated || this.surface.isConnected
  }
  protected override updated(changes: PropertyValues<this>) {
    if (!this.surface.isConnected) return
    if (!this.current?.isConnected) return this.hide()
    // Live simulation updates need no layout reads unless the hint itself changes.
    const before = changes.get('settings')
    if (
      before?.tipWidth !== this.settings?.tipWidth ||
      before?.tipSize !== this.settings?.tipSize ||
      before?.tipOpacity !== this.settings?.tipOpacity
    )
      this.place()
  }

  private place() {
    const node = this.current
    if (!node?.isConnected) return this.hide()
    const tip = this.surface
    const vars = tip.style
    vars.setProperty('--tip-width', (this.settings?.tipWidth ?? 268) + 'px')
    vars.setProperty('--tip-opacity', String((this.settings?.tipOpacity ?? 95) / 100))
    vars.setProperty('--tip-size', (this.settings?.tipSize ?? 13) + 'px')
    const box = node.getBoundingClientRect()
    let width = tip.offsetWidth
    let height = tip.offsetHeight
    // The largest text at the narrowest width can be taller than a phone
    // in landscape. Use more of the available width before covering focus.
    const room = Math.max(box.top, innerHeight - box.bottom) - 17
    const wider = Math.min(innerWidth - 20, controls.tipWidth[2])
    if (height > room && width < wider) {
      vars.setProperty('--tip-width', wider + 'px')
      width = tip.offsetWidth
      height = tip.offsetHeight
    }
    const center = box.left + (box.width - width) / 2
    const left = Math.max(10, Math.min(innerWidth - width - 10, center))
    const below = box.bottom + 9
    const bottom = innerHeight - height - 8
    let top = Math.max(8, Math.min(bottom, below <= bottom ? below : box.top - height - 9))
    // A window can open under a stationary pointer. Keep its hover tip
    // clear of both the highlighted control and the instructions beside it.
    const ring = document.querySelector<HTMLElement>('setting-spotlight:not([leaving])')
    if (ring && ring.style.visibility !== 'hidden') {
      const obstacles = [ring, ring.shadowRoot?.querySelector('span')]
        .flatMap((el) => el ? [el.getBoundingClientRect()] : [])
        .filter((r) => r.left < left + width && left < r.right)
      if (obstacles.some((r) => r.top < top + height && top < r.bottom)) {
        const under = Math.max(box.bottom, ...obstacles.map((r) => r.bottom)) + 9
        const over = Math.min(box.top, ...obstacles.map((r) => r.top)) - height - 9
        if (under <= bottom) top = under
        else if (over >= 8) top = over
        else return this.hide()
      }
    }
    vars.left = left + 'px'
    vars.top = top + 'px'
  }
}
customElements.define('control-tip', ControlTip)
