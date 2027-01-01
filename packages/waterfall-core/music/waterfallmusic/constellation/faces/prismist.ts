import { html, svg } from 'lit'
import { delaySteps } from '@waterfallmusic/sdk/constellation/prismist'
import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'

export const face: Draw = ({ patch: p, change, tick }) => {
  const blue = '#61dafa',
    violet = '#e486ff'
  const frozen = !!p.freeze,
    x = p.pivot!,
    y = (100 - p.tilt!) / 2
  const ticks = Array.from({ length: 9 }, (_, i) => i)
  // This is a map of echo times, not a level meter. Each strip represents a range of FFT bins.
  const rows = Array.from({ length: 56 }, (_, i) => {
    const position = i / 55
    const delay = delaySteps(p, position, tick)
    return { delay, y: 134 - 2.2 * i, x: 12 + 40 * delay }
  })
  function move(event: PointerEvent) {
    const pad = event.currentTarget as HTMLElement
    if (event.type === 'pointerdown') pad.setPointerCapture(event.pointerId)
    if (!pad.hasPointerCapture(event.pointerId)) return
    const rect = pad.getBoundingClientRect()
    const a = Math.round((100 * (event.clientX - rect.left)) / rect.width)
    const b = Math.round(100 - (200 * (event.clientY - rect.top)) / rect.height)
    change({ pivot: Math.max(5, Math.min(95, a)), tilt: Math.max(-100, Math.min(100, b)) })
  }
  const range = (label: string, key: string, min: number, max: number) => html`
    <label style="display:flex;align-items:center;gap:6px;min-width:0">
      <span>${label}</span>
      <input type="range" aria-label=${label} min=${min} max=${max} step="1" .value=${String(p[key])}
        style="min-width:0;flex:1;width:40px;height:28px;margin:0;accent-color:${blue}"
        @input=${(e: Event) => change({ [key]: (e.target as HTMLInputElement).valueAsNumber })}>
      <span style="min-width:5ch;text-align:right;color:${blue}">${p[key]}%</span>
    </label>`
  return html`
    <div style="background:#080b11;border:1px solid #34404e;border-radius:9px;padding:10px;color:#c0d2e2;font:12px ui-monospace,monospace">
      <div style="display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap">
        <strong style="color:${frozen ? violet : blue}">${frozen ? 'HELD · ⅛ LOOP' : 'DELAY MAP'}</strong>
        <span>${256 << p.size!} FFT · ${(128 << p.size!) + 1} bins</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:stretch;margin-top:6px">
        <div style="flex:3 1 220px">
          <svg viewBox="0 0 344 157" style="display:block;width:100%;height:auto" role="img"
            aria-label="Spectral delays over eight sixteenths">
            ${ticks.map(
              i => svg`
              <path d="M${12 + 40 * i} 8v130" stroke=${i % 4 ? '#30394d' : '#556783'} />
              <text x=${12 + 40 * i} y="152" text-anchor="middle" fill="#a8b6c9" font-size="13">${i}</text>`,
            )}
            ${[12, 42, 72, 102, 134].map(i => svg`<path d="M12 ${i}h320" stroke="#2a3244"/>`)}
            ${rows.map(({ delay, x, y }, i) => {
              const muted = p.omit && !delay
              const glow = ((tick % 8) + 8 - delay) % 8
              return svg`
                <path d="M12 ${y}H${x}" stroke="hsl(${188 + i * 1.8},85%,63%)"
                  opacity=${0.16 + 0.55 * Math.exp(-glow * 2)} stroke-width="1.9"/>
                ${
                  !muted && delay && p.feedback
                    ? svg`<path d="M${x} ${y}h${332 - x}" stroke=${violet}
                  stroke-width="1.1" stroke-dasharray="2 ${Math.max(0, delay * 40 - 2)}"
                  opacity=${p.feedback! / 145}/>`
                    : null
                }
                <path d="M${x - 2} ${y}h4" stroke=${muted ? '#3d4250' : glow < 0.4 ? '#fff' : frozen ? violet : blue} stroke-width="2"/>`
            })}
            <path d="M${12 + 40 * (tick % 8)} 7v131" stroke="#f0f6ff" opacity=".65"/>
          </svg>
          <div style="display:flex;justify-content:space-between;gap:4px;color:#acb7cc">
            <span>Frequency</span><span>Delay · steps</span>
          </div>
        </div>
        <div style="flex:1 1 135px;min-width:118px;display:flex;flex-direction:column;gap:2px">
          <div style="position:relative;flex:1;min-height:88px;touch-action:none;cursor:crosshair;border:1px solid #36455d;border-radius:6px;background:#101725"
            @pointerdown=${move} @pointermove=${move} title="Pivot and tilt">
            <svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">
              <path d="M0 50H100 M50 0V100" stroke="#354355" stroke-dasharray="2 2"/>
              <path d="M0 ${100 - y} L${x} 50 L100 ${y}" stroke=${blue} stroke-width="1.6" fill="none"/>
              <path d="M${x} 0V100 M0 ${y}H100" stroke=${violet} stroke-width="0.6" opacity="0.7"/>
            </svg>
            <span style="width:12px;height:12px;border-radius:50%;position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);background:white;box-shadow:0 0 8px ${violet}"></span>
          </div>
          ${range('Pivot', 'pivot', 5, 95)}
          ${range('Tilt', 'tilt', -100, 100)}
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" style="flex:1;min-height:38px;color:${frozen ? '#10151a' : blue};${frozen ? `background:${violet}` : ''}"
          aria-pressed=${String(frozen)} @click=${() => change({ freeze: frozen ? 0 : 1 })}>
          ${frozen ? 'Release loop' : 'Freeze ⅛'}</button>
        <button type="button" style="flex:1;min-height:38px;white-space:normal" aria-pressed=${String(!!p.omit)}
          @click=${() => change({ omit: p.omit ? 0 : 1 })}>${p.omit ? 'Restore zero' : 'Mute zero'}</button>
      </div>
    </div>`
}
