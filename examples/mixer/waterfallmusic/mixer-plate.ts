import steps from './midi-falls.svg' with { type: 'text' }
import midi from './midi-maker.svg' with { type: 'text' }
import cascade from './mixer-falls.svg' with { type: 'text' }
import audio from './mixer-maker.svg' with { type: 'text' }

const print = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
export const midiCascade = print(steps)

function plate(falls: string, maker: string, metal: string) {
  return `--falls:${print(falls)};--maker:${print(maker)};
    --enamel:linear-gradient(180deg,#ffffff0d,transparent 5%,transparent 91%,#0003),
      repeating-linear-gradient(0deg,#ffffff06 0 1px,#00000008 1px 2px,transparent 2px 4px),
      repeating-linear-gradient(.3deg,transparent 0 3px,#ffffff04 3px 4px,transparent 4px 7px),${metal};
    --grille:radial-gradient(circle,#090a0c99 1px,#ffffff19 1.5px,transparent 2px) 0 0 / 7px 7px,var(--enamel);
    --first-track:var(--falls) center top 7% / 94% 32% no-repeat,
      var(--maker) center bottom 14% / min(88%,390px) 23% no-repeat`
}

export const audioPlate = plate(
  cascade,
  audio,
  'linear-gradient(116deg,#30251f,#554338 23%,#41342c 48%,#332923 70%,#4a3a2d 88%,#2a221f)',
)
export const midiPlate = plate(
  steps,
  midi,
  'linear-gradient(108deg,#17252e,#344852 22%,#253742 40%,#1a2832 73%,#30424d 91%,#202c36)',
)
