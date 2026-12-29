import { html } from 'lit'
import { color, type ColorKey } from '@waterfallsim/studio/scene/color-design'
import { foldCurve } from '@waterfallsim/studio/scene/wavefolder'
import { InsertDevice } from '@waterfallsim/studio/ui/insert-device'
import styles from './styles/wavefolder-device.css'

const programs = {
  'Round trip': { audioFoldMultiply: 48, audioFoldOvertone: 20, audioFoldContour: 18, audioFoldTrim: -4, audioFoldMix: 55 },
  'Odd steps': { audioFoldMultiply: 60, audioFoldOvertone: 0, audioFoldContour: 0, audioFoldTrim: -4, audioFoldMix: 86 },
  'Brass bloom': { audioFoldMultiply: 38, audioFoldOvertone: 68, audioFoldContour: 82, audioFoldTrim: -7, audioFoldMix: 70 },
  'Soft attack': { audioFoldMultiply: 65, audioFoldOvertone: 22, audioFoldContour: -78, audioFoldTrim: -6, audioFoldMix: 57 },
  'Bent wire': { audioFoldMultiply: 86, audioFoldOvertone: 44, audioFoldContour: 12, audioFoldTrim: -6, audioFoldMix: 80 },
}

class WavefolderDevice extends InsertDevice<ColorKey> {
  static override styles = [...super.styles, styles]
  protected readonly design = color
  protected get powerKey() { return 'audioFoldBypass' as const }

  // A transfer plot, available even with the transport stopped. The second
  // curve shows how far Contour can move the folds on a loud attack.
  private plot() {
    const { settings: s, keys: k } = this
    const bias = s[k.audioFoldOvertone] * .009
    const amount = s[k.audioFoldMultiply] * .05
    const contour = s[k.audioFoldContour] * .025
    const path = (drive: number) => {
      const gain = 2 ** Math.min(5, Math.max(0, drive))
      let d = ''
      for (let x = 0; x <= 360; x++) {
        const folded = foldCurve((x / 360 - .5) * gain + bias)
        d += (x ? 'L' : 'M') + x + ' ' + (39 - 32 * folded).toFixed(2)
      }
      return d
    }
    return html`<svg viewBox="0 0 360 78" preserveAspectRatio="none" role="img"
        aria-label="Fold curve at rest and at peak contour"
        data-tip="The gold line shows the fold shape. The dashed line shows how Contour changes it on loud notes.">
      <path class="guide" d="M0 39H360M90 0V78M180 0V78M270 0V78"/>
      <path class="peak" d=${contour ? path(amount + contour) : ''}/>
      <path class="shape" d=${path(amount)}/>
    </svg>`
  }

  protected override render() {
    return html`<section class="chassis" aria-label="Wavefolder">
      ${this.strip('Wavefolder', programs)}
      <div class="plate">
        <div class="title">
          <svg viewBox="0 0 240 31" aria-label="Wavefolder" role="img">
            <path d="M2 3L6 28L13 10L20 28L24 3M25 28L34 3L43 28M29 19H39M45 3L53 28L61 3M83 3H67V28H83M67 15H78
              M100 28V3H116M100 15H111M122 3H139V28H122ZM122 28L139 3M146 3V28H160M166 3V28H175L183 20V11L175 3Z
              M205 3H190V28H205M190 15H201M212 28V3H226L230 8V13L212 18M219 16L236 28"/>
          </svg>
          <div class="route" aria-hidden="true"><i></i> IN <b></b> ∿ <b></b> OUT <i></i></div>
        </div>
        ${this.plot()}
        <small class="key">━ Rest · ┄ Peak contour</small>
      </div>
      <div class="modules">
        ${this.knobs('audioFoldOvertone', 'audioFoldMultiply', 'audioFoldContour', 'audioFoldTrim', 'audioFoldMix')}
      </div>
    </section>`
  }
}
customElements.define('wavefolder-device', WavefolderDevice)
