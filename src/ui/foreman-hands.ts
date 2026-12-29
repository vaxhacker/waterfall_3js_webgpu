import { nothing, svg, type SVGTemplateResult } from 'lit'
import type { Pen } from '@waterfallsim/studio/ui/ink'

// The foreman's hands. Both point to the left, and a pen can turn them.

/** Where the wrist of a fist is, from its middle. */
export const wrist = { x: 15, y: -4.4 }

/** A right fist seen from the palm, or a left one from a pen that mirrors. It
 * is round something that lies level through 0,0: in front of the palm, behind
 * the fingers. The other pen is at the wrist with its x up the forearm, where
 * the cuff begins so far along. To point with it he lays his first finger along
 * the top of what he holds. */
export function fist({ ink, flat, part, lines }: Pen, forearm: Pen, held: SVGTemplateResult, { cuff = 9, pointing = false } = {}) {
  const palm = '15,-10.8 9,-12.4 3,-12.8 -3,-10.6 -8,-5 -8,1 -2,5 8,6.4 14.4,7.2 19.4,4.6 21,-1 20,-6'
  const joint = '-6.4,0 -4.6,-4.6 0,-6.4 12,-6.8* 12,6.8* 0,6.4 -4.6,4.6'
  // The little finger first. Each covers a bit of the one before it.
  const curled = [
    '9.4,7.4 7.6,5.2 8.4,.4 9.8,-4.4 14.6,-3.4 15,-.4 13.6,4.6 12,7.2',
    '2,9.8 .4,7.4 2.4,1.2 4.6,-4 9.8,-3.6 9.8,-.4 8,5.6 6,9.4',
    '-5.6,11 -7,8.2 -4.6,1.4 -2,-4.4 3.6,-3.8 3.4,0 1,7.2 -1.2,10.8',
  ]
  const first = '-12.8,8.6 -14.2,5.8 -11.6,0 -8.4,-4.8 -3,-4.2 -3.2,-.6 -5.8,5.6 -8.2,8.8'
  const fingers = pointing ? curled : [...curled, first]
  const along = '2,-11.4 -4,-11.6 -10,-9.4 -17,-7.6 -23.4,-6.6 -27.6,-5.4 -29.4,-3 -27.6,-.4 -20,.2 -12,.8 -4,1 2,-2'
  return svg`${ink(palm)}${forearm.ink(joint)}${pointing ? ink(along, 'thin') : nothing}${flat('skin', palm)}${forearm.flat('skin', joint)}
    ${forearm.part('white', `${cuff},-8.6* ${cuff + 5.6},-9.4* ${cuff + 5.6},9.4* ${cuff},8.6*`, 'thin')}
    ${pointing ? svg`${flat('skin', along)}${lines('black', '-10.4,-8.8,.3 -9.4,-6.8,1.1 -9.8,-4.8,.3', '-18.8,-6.4,.3 -18,-4.8,1 -18.4,-3,.3')}` : nothing}
    ${held}
    ${fingers.map((finger) => ink(finger, 'thin'))}${fingers.map((finger) => part('skin', finger, 'fine'))}
    ${lines('shade', ...pointing ? [] : ['-12.7,5.2,.4 -10.4,6.6,1.2 -7.8,6,.4'], '-5.6,8.2,.4 -3.4,9.2,1.2 -1,8.4,.4', '1.8,7.2,.4 3.8,8,1.2 6,7.2,.4', '9,5,.4 10.6,5.7,1 12.4,5.2,.4')}
    ${pointing ? svg`${part('skin', '14,-9 9,-11.6 3,-11 -2.6,-8 -7,-4.8 -11,-2.4 -13.4,.2 -12.8,2.6 -9.8,3.4 -5.6,2 -1.8,-1 1.6,-3.6 5,-4.4 10,-2.6 14,-2', 'thin')}
      ${flat('skin', '18.6,-7.6 14,-10.6 8,-11.6 3,-10.6 1,-5 7,-4.8 10.6,-2.7 14,-1.7 17,-1.9 18.8,-3.4')}
      ${flat('nail', '-13,.4 -11.2,-1.6 -9,-2.3 -8.4,-1.2 -9.6,.4 -11.6,1.5')}
      ${lines('black', '-4.6,1.4,.3 -1,-1.6,1.4 2.4,-4,1.7 6,-4,1.7 9.4,-2.2,1 11.2,-1,.3', '-4.6,-5.4,.3 -3.2,-4.2,.9 -2.8,-2.8,.3')}`
    : svg`${part('skin', '14,-9 9,-12.4 3,-13 -3,-11.6 -8,-7.8 -11.6,-3.2 -13,1.2 -11.4,4 -8.2,3.8 -5.6,.6 -2.6,-2.6 1,-4.6 5,-4.8 10,-2.6 14,-2', 'thin')}
      ${flat('skin', '18.6,-7.6 14,-10.6 8,-12 4,-11.4 2,-5.6 7,-4.8 10.6,-2.7 14,-1.7 17,-1.9 18.8,-3.4')}
      ${lines('shade', '-12.8,1.2,.4 -12.2,-1.3,1 -10,-2.4,1.1 -7.9,-1.2,1 -7.5,1.2,.4')}
      ${flat('nail', '-12.4,1.4 -11.8,-1.1 -10.4,-1.8 -8.7,-1.3 -8,.2 -8.4,2.4 -9.8,3.2 -11.6,2.8')}
      ${lines('black', '-3,-1.9,.3 1.4,-4.2,1.6 6,-4,1.7 9.4,-2.2,1 11.2,-1,.3', '-5.4,-9.2,.3 -4.4,-7.6,.9 -4.7,-5.8,.3')}`}`
}

/** The back of a left hand that lies on something. Its thumb is behind it, and
 * its wrist is at 0,0. */
export function flatHand({ ink, flat, part, lines }: Pen) {
  const back = '3,-6.8* -4,-7.6 -10,-9 -14,-7 -15,0 -13,7 -8.6,9 -3,7.8 3,6.8*'
  const fingers = [
    '-7,4.6 -14,5.4 -19,7.8 -20.4,10.2 -18.4,11.8 -13.4,11 -7,9.4',
    '-8,-.2 -17,.8 -23.6,3.4 -25.2,6 -23.2,7.8 -16.6,6.4 -8,5.6',
    '-8,-5 -18,-4.6 -25.8,-2.2 -27.6,.6 -25.4,2.6 -18,1.4 -8,.8',
    '-7,-9.2 -16,-9.8 -23,-8 -25.2,-5.4 -23,-3.4 -16,-3.6 -7,-4',
  ]
  return svg`${ink(back)}${fingers.map((finger) => ink(finger, 'thin'))}${flat('skin', back)}${fingers.map((finger) => part('skin', finger, 'fine'))}
    ${flat('skin', '3,-6.8* -4,-7.6 -10,-9 -12.4,-6.4* -11.6,-3.8* -13,-1.6* -12.2,1.2* -13,3.4* -11.4,5.4* -11.6,8* -8.6,9 -3,7.8 3,6.8*')}
    ${lines('black', '-15,-2.9,1 -10.6,-3,1.4 -6,-4.2,.3', '-15.4,2,1 -10.8,1.7,1.4 -5.6,.7,.3', '-14.4,7.2,1 -10.4,6.4,1.3 -6.2,5.2,.3')}
    ${lines('shade', '-19.4,-9,.4 -18,-6.8,1.1 -18.8,-4.6,.4', '-20.6,-3.6,.4 -19.4,-1.4,1.1 -20.2,.9,.4', '-18.8,1.6,.4 -17.8,3.8,1.1 -18.4,6,.4', '-15,6,.4 -14,8,1 -14.6,10.2,.4')}`
}
