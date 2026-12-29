import { svg } from 'lit'
import { brassDefs, dot, line, spark, times } from '@waterfallsim/studio/ui/brass-art'

export interface Tap { readonly x: number; readonly hue: string; readonly live: boolean; readonly chosen: boolean }

/** The pipe from the gauge to the tubes. `from` is where it leaves the
 * gauge, `level` its run above the tubes and `drop` where each tap ends. */
export function pipework(taps: readonly Tap[], from: number, level: number, drop: (tap: Tap) => number, flowing: boolean) {
  const last = taps.at(-1)?.x ?? from, up = from + 27
  const main = `M${from} 106H${up - 11}Q${up} 106 ${up} 95V${level + 11}Q${up} ${level} ${up + 11} ${level}H${last}`
  // From each tap the pipe also climbs through the rim into the vessel.
  const branches = taps.map(tap => `M${tap.x} ${drop(tap)}V-10`).join('')
  const drawn = main + branches
  return svg`<defs>${brassDefs}</defs>${line(drawn, '#070609', 5)}${line(drawn, '#855d3b', 3.1)}${line(drawn, '#e9bf83')}
    <rect x=${from - 3} y="99" width="15" height="14" rx="2" fill="url(#joint)" stroke="#0e070c"/><rect x=${from + 12} y="101" width="6" height="10" rx="1" stroke="#201212" fill="url(#joint)"/>
    <path d=${`M${from + 1} 100v12M${from + 5} 100v12M${from + 9} 100v12`} stroke="#231819" opacity=".85"/>
    ${level < 40 ? svg`<rect x=${up - 5} y="44" width="10" height="23" rx="5" fill="#0c0911" stroke="#aa7c4b"/>
      ${times(3, j => line(`M${up - 2} ${49 + j * 5}l2.2 3 2.2-3`, flowing ? '#e7c4ff' : '#796877', 1.45))}` : ''}
    ${taps.map(({ x, hue, live }) => svg`${live ? svg`<ellipse cx=${x} cy="-30" rx="9" ry="24" fill=${hue} opacity=".32" style="filter:blur(6px)"/>` : ''}
      <path d=${`M${x - 6} -8h12l-2.5-9h-7z`} fill="url(#joint)" stroke="#0e070c"/>`)}
    ${taps.map(({ x, hue, live, chosen }) => svg`${dot(x, level, chosen ? 5 : 3.5, '#151217', '#a57a47', 1.2)}${dot(x, level, chosen ? 3 : 1.8, live ? hue : '#5e4639')}
      ${chosen && live ? spark(x, level, 5, '#fff') : ''}`)}`
}
