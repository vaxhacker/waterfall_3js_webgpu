import midi from './midi-maker.svg' with { type: 'text' }
import engraving from './mixer-falls.svg' with { type: 'text' }
import audio from './mixer-maker.svg' with { type: 'text' }

// A silk-screened plate. Leave the centre free for the first-track key.
const print = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
const plate = `--falls:${print(engraving)};
  --enamel:repeating-linear-gradient(0deg,#ffffff03 0 1px,transparent 1px 3px),
    radial-gradient(ellipse at 48% 30%,#223c3e,#17292d 64%,#0d191c);
  --grille:radial-gradient(circle,#081415 1px,#3f5552 1.5px,transparent 2px) 0 0 / 7px 7px,var(--enamel);
  --first-track:var(--falls) center top 7% / 94% 32% no-repeat,
    var(--maker) center bottom 13% / min(88%,410px) 24% no-repeat`

export const audioPlate = `--maker:${print(audio)};${plate}`
export const midiPlate = `--maker:${print(midi)};${plate}`
