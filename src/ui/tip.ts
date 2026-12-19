import { css, html, LitElement } from 'lit'

// Delegate from a single overlay so hints can escape scrolling panels and
// nested shadow roots. Native focus descriptions carry the same copy.
class ControlTip extends LitElement {
  static override styles = css`
    :host {
      position: fixed;
      z-index: 100;
      pointer-events: none;
      display: none;
      box-sizing: border-box;
      max-width: min(268px, calc(100vw - 20px));
      padding: 10px 13px;
      border-radius: 10px;
      background: hsl(var(--tint, 194 44%) 7% / 0.95);
      color: #f3fafa;
      border: 1px solid #c5fff234;
      box-shadow: 0 10px 25px #0005;
      font: 500 13px/1.42 system-ui;
      letter-spacing: normal;
      text-shadow: none;
    }
  `
  private timer = 0
  private message = ''
  private readonly events = [
    'pointerover',
    'pointerout',
    'focusin',
    'focusout',
    'keydown',
    'pointerdown',
    'wheel',
    'scroll',
  ] as const
  override connectedCallback() {
    super.connectedCallback()
    for (const event of this.events)
      window.addEventListener(event, this.onEvent, { capture: true, passive: true })
  }
  override disconnectedCallback() {
    for (const event of this.events) window.removeEventListener(event, this.onEvent, true)
    clearTimeout(this.timer)
    super.disconnectedCallback()
  }
  private onEvent = (e: Event) => {
    clearTimeout(this.timer)
    this.style.display = 'none'
    if (e.type !== 'pointerover' && e.type !== 'focusin') return
    if (e instanceof PointerEvent && (e.buttons || e.pointerType === 'touch')) return
    const node = e.composedPath().find((v): v is HTMLElement => v instanceof HTMLElement && !!v.dataset.tip)
    if (!node) return
    this.timer = window.setTimeout(
      async () => {
        if (!node.isConnected) return
        this.message = node.dataset.tip!
        this.requestUpdate()
        await this.updateComplete
        const box = node.getBoundingClientRect()
        this.style.display = 'block'
        this.style.left = Math.max(10, Math.min(innerWidth - this.offsetWidth - 10, box.left)) + 'px'
        this.style.top =
          Math.max(
            8,
            box.bottom + this.offsetHeight + 16 < innerHeight
              ? box.bottom + 8
              : box.top - this.offsetHeight - 8,
          ) + 'px'
      },
      e.type === 'focusin' ? 300 : 460,
    )
  }
  protected override render() {
    return html`<span role="tooltip">${this.message}</span>`
  }
}
customElements.define('control-tip', ControlTip)
