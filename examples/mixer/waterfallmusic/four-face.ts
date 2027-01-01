/** Static shadow DOM. Tape labels and recording status are set as text by the controller. */
export const fourFace = `
<style>
  :host {
    display: block;
    container: four / inline-size;
    min-width: 0;
    width: 100%;
    color: #ecf2ee;
    color-scheme: dark;
    font: 12px Arial, sans-serif;
    text-shadow: none;
    background: #111c26;
  }
  main { width: min(1240px,100%); min-width: 0; margin: 0 auto; padding: 4px 4px 8px }
  [hidden] { display: none !important }
  * { box-sizing: border-box }
  .row, .lcd, .keys, .shelf { display: flex; align-items: center; justify-content: space-between; gap: 6px }
  small, label { font: bold 10px/1.3 Arial; letter-spacing: .9px; text-transform: uppercase }
  button, input { font: inherit; color: inherit; cursor: pointer }
  button { border: 1px solid #151c22; border-radius: 4px; padding: 7px; background: linear-gradient(#485662,#273440);
    box-shadow: 0 2px 2px #111b,inset 0 1px #fff3; font-weight: bold; font-size: 11px }
  button:active, button.on { background: #ffe4a5; color: #1b2732; box-shadow: inset 0 2px 3px #36251566 }
  button:hover:not(:disabled) { filter: brightness(1.18) }
  button:disabled { cursor: default; opacity: .48 }
  button:focus-visible, input:focus-visible, [tabindex]:focus-visible { outline: 2px solid #ffbd58;
    outline-offset: 2px }
  input[type=range] { accent-color: #e1b45e; min-width: 0; width: 100%; margin: 0 }

  /* Brushed panel and stereo bridge. */
  .machine { border: 1px solid #637284; border-top: 5px solid #63778b; border-bottom: 9px solid #101b26;
    border-radius: 15px;
    background: radial-gradient(ellipse at 70% 20%,#b2c8d415,transparent 50%),repeating-linear-gradient(111deg,transparent 0 3px,#161e2410 3.2px 4px),linear-gradient(144deg,#577894,#3a536d 38%,#2e455c 64%,#243649);
    box-shadow: inset 2px 0 #91a8b3,inset 0 1px #dde3da,0 24px 50px #000b,0 4px #030608; padding: 14px 17px 16px }
  .top { display: grid; grid-template-columns: minmax(0,1.45fr) minmax(0,1fr); gap: 16px }
  .brand { color: #eef1e6; display: flex; align-items: center; justify-content: space-between; position: relative;
    gap: 12px; padding: 2px 4px 12px; min-width: 0 }
  .word { padding-block: 4px; font: 1000 clamp(13px,1.58cqi,21px)/1 Arial,sans-serif; letter-spacing: -.7px;
    white-space: nowrap; border-block: 2px solid }
  .model { font: italic 1000 30px/.95 Arial; color: #e9eff5; letter-spacing: -1px; font-size: clamp(19px,2.1cqi,25px);
    white-space: nowrap }
  .model span { color: #f4b45f }
  .brand small { display: block; margin-top: 6px; font-size: 8px; letter-spacing: 1.9px }
  .meter { box-shadow: inset 0 4px 10px #000,0 1px #7c8d99; border: 3px solid #13202c; border-radius: 6px;
    background: linear-gradient(174deg,#101b23,#0c1117); padding: 6px 10px }
  .lcd { color: #f6cb82; font: 12px monospace; letter-spacing: 1px }
  .lcd b { color: #ffc269 }
  canvas { display: block; width: 100%; contain: inline-size }
  #vu { height: 45px }
  #waves { touch-action: none }

  /* Console. On a phone the seven tags pick a single full-width strip. */
  .strips { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); border: 1px solid #162332;
    border-radius: 4px; overflow: hidden; margin-top: 0; background: #2c4359; box-shadow: 0 1px #abc9da55; flex: 1 }
  .strip { display: flex; align-items: center; flex-direction: column; border-right: 1px solid #14212f;
    box-shadow: inset 1px 0 #ffffff19; background: #16212e23; padding: 7px 4px 8px; justify-content: space-evenly;
    min-width: 0 }
  .strip.ret { background: #1323384a }
  .strip.sel { box-shadow: inset 0 3px var(--mark); background: #edfafa13 }
  .tag { width: 94%; background: var(--mark); color: #142332; font-weight: 900; border: 1px solid #192633;
    overflow: hidden; font-size: 10px; text-transform: uppercase; letter-spacing: .8px; padding: 7px 0 }
  .strip.sel .tag { outline: 1px solid #fff; outline-offset: 1px }
  .rot { display: flex; align-items: center; justify-content: center; gap: 4px; width: 100%; position: relative;
    min-height: 42px; cursor: ns-resize; user-select: none; touch-action: none }
  .rot span { font: bold 9px Arial; width: 26px; letter-spacing: 0; color: #dde6ed }
  .dial { position: relative; width: 32px; height: 32px; border-radius: 50%;
    background: repeating-conic-gradient(from 0deg,#c8d2d8 0 2deg,transparent 2deg 30deg); display: inline-block;
    flex-shrink: 0 }
  .dial:before { content: ""; position: absolute; inset: 3px;
    background: radial-gradient(ellipse at 40% 20%,#596775,#15212c 70%); border: 2px solid #18222b;
    box-shadow: inset 1px 2px 1px #fff3,1px 3px 3px #000b; border-radius: 50% }
  .dial:after { content: ""; position: absolute; inset: 5px 5px; border-radius: 50%; transform: rotate(var(--turn));
    box-shadow: inset 0 0 4px #fff6;
    background: linear-gradient(90deg,transparent 43%,#21262d 44% 56%,transparent 57%) top center/100% 47% no-repeat,radial-gradient(circle at 36% 23%,#ffffff45,#0000 65%),var(--ink) }
  .rot:focus, .rot:hover { background: #1c2c3b }
  .rot:hover span, .rot:focus span { color: #ffe2a8 }
  .group { display: grid; width: 100%; border-bottom: 1px solid #192632; border-top: 1px solid #ffffff22; padding: 0 }
  .lamp { height: 5px; background: #111b27; width: 80%; margin: 1px auto 6px; border-radius: 2px;
    box-shadow: inset 0 0 3px #000 }
  .lamp i { display: block; height: 100%; background: #ffb44d; width: 0; box-shadow: 0 0 4px #f79439 }
  .mute { font-size: 9px; letter-spacing: 1px; margin: 3px 0; height: 24px; padding: 3px 9px; white-space: nowrap }
  .mute.on, #print.on { background: #ff705f; color: #151b20 }
  .fader { display: flex; justify-content: center; align-items: center; width: 100%; gap: 5px;
    background: repeating-linear-gradient(#c2d4de82 0 1px,transparent 1px 12.5px) left center/8px 100% no-repeat;
    height: 139px; margin: 6px 0 }
  .fader input { -webkit-appearance: none; appearance: none; writing-mode: vertical-lr; direction: rtl;
    border-radius: 5px; height: 100%; width: 24px;
    background: linear-gradient(90deg,transparent 8px,#0c141d 9px 14px,#8b9ba685 15px,transparent 16px);
    box-shadow: none; margin: 0 4px; min-width: 24px }
  .fader input::-webkit-slider-thumb { appearance: none; width: 31px; height: 31px; border: 1px solid #111923;
    border-radius: 3px; box-shadow: 0 4px 4px #000a;
    background: linear-gradient(#fff9,transparent 22%,transparent 42%,#28354a 43% 55%,transparent 56%,transparent 80%,#9c998c 95%),repeating-linear-gradient(#eeeada 0 2px,#c5c4b7 2px 3px) }
  .fader input::-moz-range-thumb { background: var(--mark); width: 28px; height: 25px }
  .bar { height: 100%; width: 6px;
    background: repeating-linear-gradient(#09111c 0 1px,transparent 1px 5px),linear-gradient(#ee6d56 10%,#eebb55 10% 28%,#6bdfbe 28%);
    position: relative }
  .bar i { display: block; height: 100%; background: #102432 }
  .name { color: #dce2dd; margin: 0 auto; text-align: center; font: bold 11px Arial; letter-spacing: .5px }

  .detail { background: #1525339e; border: 1px solid #152231; border-top-color: #657888; padding: 12px;
    border-radius: 5px; margin-top: 8px }
  .detail label { display: grid; gap: 4px; font-size: 9px; color: #b9cbd4 }
  .detail b { color: #ffbe69; font-size: 13px }
  .tune { display: grid; gap: 14px; margin-top: 10px; grid-template-columns: 1fr 1.3fr; align-items: center }
  #graph { touch-action: none; background: #0a141a; cursor: move; border-radius: 4px; height: 132px }
  #params { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px 14px }
  .face { min-width: 0; display: flex; flex-direction: column; gap: 8px }
  .bed { background: linear-gradient(140deg,#0b0e15,#172331); border-radius: 10px;
    box-shadow: inset 0 6px 9px #000c,0 2px #718293; border: 3px solid #172634; margin: 0 0 11px; position: relative;
    margin-bottom: 8px }
  .bed svg { width: 100%; display: block; user-select: none; overflow: visible; touch-action: pan-y }
  .grab { cursor: grab; touch-action: none }
  .grab:active { cursor: grabbing }
  .keys button { flex: 1; color: #142432; border-radius: 4px; font-weight: 900;
    background: linear-gradient(#e5e4d7 60%,#a5a99e 97%); box-shadow: 0 4px 0 #0e1722,0 6px 5px #09141d77;
    padding: 12px 0 10px; white-space: nowrap; min-width: 0 }
  .keys button.on { background: #78dbbd; transform: translateY(2px) }
  .keys #print { color: #610d24; background: #f27770 }
  .keys #print.on { background: #ff3355; color: white }
  .keys { margin: 10px 0 }
  .shelf { margin-top: 8px; min-width: 0 }
  .shelf button { flex: 1; border-radius: 2px; text-align: left; font: italic bold 12px Georgia,serif; color: #1c252d;
    background: #dbd9cb; border-left: 7px solid #babcb1; padding: 7px 4px; border-block: 2px solid #1c2631;
    min-width: 0; white-space: nowrap; text-overflow: ellipsis; overflow: hidden }
  .shelf button.on { background: #fff2d3; border-left-color: #ff3684 }
  .status { display: flex; gap: 8px; align-items: center; margin-top: 7px; flex-wrap: wrap }
  .status label { font-size: 9px; flex: 1; min-width: 0 }
  .status button { white-space: nowrap; padding: 6px 8px }
  #marks { margin-top: 10px }
  #msg { color: #d0e2e4; font: 11px/1.45 monospace; margin-top: 6px;
    min-height: 16px; overflow-wrap: anywhere }
  #lcdpos { font-size: 16px }
  #master { margin-top: 8px; flex-wrap: wrap }
  .side { display: flex; flex-direction: column; min-width: 0; justify-content: start }
  .side>div:first-child { flex: 1; min-width: 0 }
  .meter, .tune>*, .top>* { min-width: 0 }
  .strip .fader { position: relative }
  .fader:before { content: "0"; position: absolute; left: 5%; color: #e2e5da; font: 10px monospace; top: 40px }
  #readouts { margin-top: 3px; font: 11px monospace; display: flex; justify-content: space-between; color: #d8e5e6 }
  #master button { font-size: 10px; min-height: 30px; white-space: nowrap }
  .bed:after { content: ''; pointer-events: none; position: absolute; inset: 0;
    box-shadow: inset 0 -2px 8px #0c1826cb; border-radius: 8px;
    background: linear-gradient(114deg,transparent 8%,#efffff0a 8.1%,transparent 8.35%,transparent 83%,#eef2dd14 83.4%,transparent 84%) }
  .strip .rot { min-height: 35px }
  .strip .group:first-of-type { margin-top: 5px }
  .strip .rot span { font-size: 10px }

  #stereo { display: flex; align-items: center; background: linear-gradient(#1d3145,#1a2938); gap: 12px;
    box-shadow: 0 1px #ffffff33,inset 0 1px 3px #121b28; border-radius: 5px; padding: 7px 10px }
  #stereo>b { color: #ffbe86; font: 900 11px/1.25 Arial; text-transform: uppercase; letter-spacing: 1.4px }
  #post { flex: 1; display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px }
  .unit { min-width: 0 }
  .unit>span { display: block; color: #c9d8e2; letter-spacing: 1.1px; text-transform: uppercase;
    font: 700 10px/1.6 Arial }
  .unit music-dropdown { margin-top: 2px }
  music-dropdown { --drop-line: #0d1823; --drop-lit: #84e0c5; --drop-field: #0f1b29; --drop-field-over: #223a51;
    --drop-menu: #202d3c; --drop-menu-ink: #f1efe3; min-width: 0; display: block }
  music-dropdown::part(field) { box-shadow: inset 0 1px 3px #0005,0 1px #f2f2ff29 }
  #settings { display: grid; grid-template-columns: 1fr repeat(5,minmax(0,1fr)); gap: 12px }
  #settings b { align-self: center; line-height: 1.45 }
  #params label:has(input:disabled) { opacity: .5 }

  #fx { box-shadow: inset 0 2px 5px #0006,0 1px #abc9da58; background: #152838; border: 1px solid #0d2031;
    border-radius: 5px; padding: 6px }
  .fxhead { display: flex; gap: 6px; align-items: center; min-height: 25px; padding: 0 3px 5px }
  .fxhead strong { font: 800 11px Arial; letter-spacing: 1.65px; text-transform: uppercase; margin-right: auto }
  .fxhead span { color: #acbfd2; margin-right: 4px; font: 11px Arial }
  .fxhead button, .sendend button { border-radius: 3px; min-width: 58px; padding: 4px 10px; font-size: 10px }
  .sendbox { --ac: #7fe2c6; display: grid;
    grid-template-columns: minmax(115px,1.65fr) repeat(4,minmax(0,1fr)) minmax(65px,1fr); align-items: center;
    padding: 6px 7px; gap: 8px; border-left: 3px solid var(--ac); background: linear-gradient(90deg,#203e44,#163036);
    border-radius: 2px }
  .fxb { --ac: #ffbd70; background: linear-gradient(90deg,#44372c,#2b2a2b); margin-top: 4px }
  .sendbox music-dropdown { --drop-lit: var(--ac) }
  .bushead { display: grid; gap: 4px; min-width: 0 }
  .bushead strong { font: 800 13px Arial; color: var(--ac); letter-spacing: .3px }
  .bushead strong:before { content: "A"; display: inline-block; width: 16px; background: var(--ac); color: #14202c;
    text-align: center; border-radius: 2px; font-size: 11px; line-height: 16px; margin-right: 6px }
  .fxb .bushead strong:before { content: "B" }
  .send { display: grid; gap: 3px; min-width: 0; align-items: center }
  .send button { display: flex; flex-wrap: wrap; justify-content: space-evenly; align-items: center; gap: 3px;
    background: #0e1a25aa; box-shadow: inset 0 1px 2px #0005; border: 1px solid #58636a; font-size: 11px;
    font-weight: 600; min-height: 32px; padding: 4px 2px; font-variant-numeric: tabular-nums; line-height: 1.15 }
  .send button.used { background: var(--ac); color: #132530; border-color: #0005;
    box-shadow: inset 0 1px #fff7,0 2px 3px #0a0b0d99 }
  .send button output { font: bold 11px monospace }
  .send button:not(.used) output { color: var(--ac) }
  .send input[type=range] { accent-color: var(--ac); height: 15px }
  .sendend { display: grid; gap: 5px; text-align: center; color: var(--ac); font: 11px monospace }
  .sendend button { font-weight: bold; font-family: Arial; color: white; padding: 7px 0 }
  .sendend button.on { background: var(--ac); color: #18242b }
  #fx[data-monitor="1"] .fxa, #fx[data-monitor="2"] .fxb { outline: 1px solid var(--ac) }
  #fx[data-monitor="3"] .sendbox { filter: saturate(.45) }
  .effectTrim { display: flex; gap: 4px; margin-top: 5px; align-items: center; padding: 0 2px }
  .effectTrim label { flex: 1; display: flex; align-items: center; gap: 8px; white-space: nowrap; font-size: 10px;
    color: #89e0c4; min-width: 0 }
  .effectTrim label+label { padding-left: 15px; color: #ffbd70 }
  .effectTrim input { max-width: 150px; accent-color: currentColor }
  .effectTrim output { width: 64px; letter-spacing: 0; font: 11px monospace }

  /* Exposed wiring, switches and the PHATCAMP latch. */
  #retro { position: relative; isolation: isolate; display: grid; margin-top: 10px; gap: 4px;
    background: repeating-linear-gradient(11deg,#0000 0 5px,#807d6e13 5.5px 6px),linear-gradient(160deg,#25352e 0%,#28372b 47%,#191c19 48%,#2a2d2e 67%,#172026);
    padding: 11px 16px 12px; box-shadow: inset 0 0 0 1px #a39b75,0 3px 5px #0d1418; border: 2px solid #141b1a;
    border-radius: 5px 12px 6px 4px; transform: rotate(-.28deg); min-width: 0 }
  .wire { position: absolute; inset: -5px -4px; width: calc(100% + 8px); height: calc(100% + 8px); z-index: -1;
    overflow: visible; pointer-events: none }
  .patch, .filterbank, .contacts, .gatestrip { display: flex; justify-content: space-between; align-items: center;
    gap: 5px }
  .patch { padding: 3px 3px 1px }
  .bender { display: flex; justify-content: space-evenly; align-items: center; flex: 1; min-width: 0 }
  .patch .bender:nth-child(2) { transform: rotate(2deg) }
  .patch .bender:nth-child(3) { transform: rotate(-1.5deg) }
  .patch .toggle { min-width: 56px; min-height: 60px; background: none; border: 0; box-shadow: none;
    text-shadow: 1px 2px 1px #090909; position: relative; color: #f4edcc; padding: 37px 1px 0;
    font: bold 10px monospace; letter-spacing: .03em; text-transform: uppercase }
  .toggle:before, .toggle:after { content: ""; position: absolute; left: 50% }
  .toggle:before { width: 24px; height: 24px; top: 5px; transform: translateX(-50%); border: 3px solid #1d1c1a;
    background: radial-gradient(#151411 0 35%,#e0ddca 37% 42%,#54575a 45%,#eeecda 69%,#202322 72%);
    border-radius: 50%; box-shadow: 2px 4px 3px #0c0e12 }
  .toggle:after { width: 9px; top: 18px; margin-left: -4px; height: 19px;
    background: linear-gradient(90deg,#434446,#fcffff 42%,#bcb9ab 67%,#64625d); border: 1px solid #2d2f30;
    border-radius: 5px; box-shadow: 1px 3px 3px #0009; transition: transform 90ms }
  .toggle.lit:after { transform: translate(0,-16px) }
  .toggle.lit { color: #ffd779; text-shadow: 0 0 8px #ef9b5d }
  .contacts { gap: 8px; min-height: 28px; padding: 0 8px }
  .contacts #work { font: bold 9px monospace; letter-spacing: 1px; background: #1c201d; color: #d3d4b7;
    padding: 2px 4px }
  .contacts #pins { display: flex; gap: 7px; align-items: center; background: #25241c; padding: 5px }
  #pins i { width: 6px; height: 6px; border-radius: 50%; background: #682b16; box-shadow: 0 1px 2px #110f06 }
  #pins i.lampOn { background: #ffcd6c; box-shadow: 0 0 7px #ffab34 }
  .patchkey, #phat { min-height: 35px; background: linear-gradient(#585b55,#252520); border: 1px solid #0b0e11;
    border-bottom: 3px solid #0a0b0a; border-radius: 3px; box-shadow: inset 0 1px #fffa,1px 2px 2px #000b;
    text-transform: uppercase; letter-spacing: .4px; font-size: 10px; padding: 7px }
  .contacts .patchkey { padding: 3px 6px; min-height: 22px; min-width: 78px; background: #282e2c; color: #d5dbd2 }
  .patchkey:before, #phat small:before { content: ""; background: #210f0b; display: inline-block; width: 6px;
    height: 6px; border-radius: 50%; margin-right: 5px; box-shadow: 0 -1px #121516; vertical-align: middle }
  .patchkey.lit:before, #phat.lit small:before { background: #ff9b4d; box-shadow: 0 0 5px #ff6427 }
  .patchkey.lit { background: linear-gradient(#403a31,#2b2420); color: #ffda8b; border-bottom-width: 1px;
    box-shadow: inset 2px 1px 4px #090a09 }
  .filterbank { padding-top: 5px; gap: 2px }
  .filterbank #phat { background: linear-gradient(#676458,#59584d); padding: 4px 3px; transform: rotate(-2deg);
    min-height: 45px }
  .filterbank #phat span { display: block; background: #131514; font: bold 11px monospace; color: #fff9ef;
    text-shadow: 1px 1px #000,-1px -1px #73726a; letter-spacing: 1px; padding: 3px 4px;
    box-shadow: 0 1px #111,inset 0 1px #464941; transform: rotate(-2deg) }
  #phat small { display: block; font: 700 9px monospace; margin-top: 5px }
  .filterbank #phat.lit { color: #fff6a4; box-shadow: inset 2px 3px 4px #241d13 }
  [data-dial] { position: relative; display: grid; justify-items: center; min-width: 48px; cursor: ns-resize;
    touch-action: none; user-select: none; color: #fff1cc; text-shadow: 1px 1px 1px #111; gap: 1px }
  [data-dial] span { font: bold 9px Arial; text-transform: uppercase }
  [data-dial] output { font: 11px monospace; color: #f3c581; background: #1b1e19b0; padding-inline: 3px }
  [data-dial] .dial { --ink: #e2dac2; width: 34px; height: 34px }
  #potgrind .dial { --ink: #ee784f }
  #potrate .dial { --ink: #75bcb7 }
  #potres .dial { --ink: #d7b678 }
  .gatestrip { gap: 9px; padding: 5px 10px 0; font: bold 10px monospace }
  .gatestrip output { color: #ffc977; min-width: 68px; font: bold 11px monospace; text-align: right;
    letter-spacing: 0; text-transform: none }
  .gatestrip input#sweep { appearance: none; height: 26px;
    background: linear-gradient(transparent 9px,#070a0c 10px 15px,#69655d 16px,transparent 17px),repeating-linear-gradient(90deg,#afa995 0 1px,transparent 1px 11px) left 1px/100% 6px no-repeat;
    border-radius: 2px; min-width: 0 }
  .gatestrip input::-webkit-slider-thumb { appearance: none; width: 22px; height: 27px; border-radius: 3px;
    border: 1px solid #171816;
    background: linear-gradient(90deg,#5c271e,#d84e31 35%,#fff2c9 42% 58%,#cc5338 62%,#6f2822);
    box-shadow: 2px 2px 3px #000a }
  #retro.bypassed :is(.patch, #potres, #potgrind, [data-switch=ladder], [data-switch=od], .gatestrip) { opacity: .65;
    filter: grayscale(.85) }

  /* The four hit areas share a canvas. Keep its edges aligned with the jog targets. */
  #scrub { --ht: 30px; --begin: 26px; --end: 118px; position: relative; margin-top: 4px }
  #scrub #waves { width: calc(100% - var(--end) - var(--begin)); height: calc(var(--ht)*4); left: var(--begin);
    position: absolute; top: 0; pointer-events: none }
  #syncAll, .readhead button { border: 1px solid #4e6f7d; border-radius: 3px; color: #e6f3f6; box-shadow: none;
    background: #20313e; font-size: 10px; letter-spacing: 0; padding: 4px 5px }
  .readhead { display: grid; grid-template-columns: var(--begin) minmax(0,1fr) 76px 42px; height: var(--ht);
    align-items: center; font: 11px monospace }
  .readhead b { color: #b6d3dd }
  .readhead label { display: flex; align-items: center; justify-content: center; gap: 2px; font: 10px monospace;
    text-transform: none; color: #8699a8; letter-spacing: 0 }
  .readhead input { min-width: 0; width: 52px; padding: 4px 2px; color: #c6d6db; background: #16242d;
    border: 1px solid #334149; text-align: right; font: 10px monospace; cursor: text; padding-inline: 1px }
  .readhead label.shifted input { color: #ffcf77; border-color: #c78036 }
  .readhead label.shifted+button { border-color: #ab7c42; color: #ffcf77 }
  .jog { display: flex; align-items: center; justify-content: center; position: relative; height: 100%;
    cursor: ew-resize; touch-action: none; user-select: none }
  .jog:hover, .jog:focus, .jog.grabbing { background: #a4d2ed20 }
  .jog.grabbing { outline: 1px solid #ffce85 }
  .jog:after { content: ''; position: absolute; width: 6px; left: calc(var(--mark) - 3px); top: 0;
    border-top: 4px solid #ffd073; border-inline: 3px solid transparent; box-sizing: border-box }
  .mainhead { margin-top: 2px }
  .mainhead b { color: #ffbd66 }
  .mainhead .jog { height: 89%; color: #dde1de; border-block: 1px solid #47535b;
    background: repeating-linear-gradient(90deg,#0e1920 0 3px,#26343e 3px 5px); box-shadow: inset 0 3px 6px #000 }
  .mainhead .jog strong { font: bold 10px monospace; letter-spacing: 1.2px; text-shadow: 0 1px 2px #000 }
  .mainhead .jog.grabbing { color: #ffce7a }
  .mainhead .jog:after { border-block: 0; background: #f9ba68; width: 2px; height: 100%; opacity: .7 }
  #fx .sendend output { font-variant-numeric: tabular-nums }
  #scrub .jog:focus-visible { outline-offset: -2px }
  .send button span { white-space: nowrap }
  #marks .row label { flex: 1; min-width: 0 }
  .brand > div:first-child { min-width: 0 }
  .bender .toggle { flex: 0 1 auto; padding-inline: 0 }

  /* Follow the desktop window as it resizes, even on wide displays. */
  @container four (max-width: 1090px) {
    .top { gap: 10px }
    .machine { padding-inline: 10px }
    .sendbox { gap: 4px; padding: 5px 4px }
    .tag { font-size: 9px; letter-spacing: 0 }
    .strip .rot span { font-size: 9px }
    .effectTrim label { gap: 4px }
    .filterbank .patchkey { font-size: 9px; padding: 4px }
    .contacts #work { font-size: 8px }
    #retro { padding-inline: 8px }
    .strip .rot { gap: 1px }
    .word { font-size: 16px }
    .model { font-size: 19px }
  }

  @container four (max-width: 1020px) {
    .lcd { letter-spacing: 0 }
    .tag { font-size: 9px }
    .status button { padding: 6px 4px }
    .lcd, .lcd b, #readouts { font-size: 10px }
  }

  @container four (max-width: 980px) {
    .top { gap: 10px }
    .rot span { width: auto }
    .dial { width: 27px; height: 27px }
    .tag { font-size: 9px }
    .status { flex-wrap: wrap }
    .machine { padding: 10px }
  }

  @media (max-height: 920px) {
    @container four (min-width: 826px) {
      .machine { padding: 9px 12px }
      .face { gap: 6px }
      .bed { width: min(100%,386px); margin: 0 auto 6px }
      .brand { padding-bottom: 7px }
      .meter { padding: 4px 8px }
      .status { margin-top: 4px }
      .status button { padding: 5px 7px }
      #vu { height: 45px }
      .keys { margin: 7px 0 }
      .keys button { padding: 10px 0 }
      .shelf { margin-top: 6px }
      #stereo { padding: 4px 8px }
      .strip { padding-block: 6px }
      .strip .rot { min-height: 32px }
      .strip .dial { width: 30px; height: 30px }
      .fader { height: 112px }
      .fader:before { top: 34px }
      .group { padding: 0 }
      #fx { padding: 5px }
      .fxhead { padding-bottom: 3px }
      .sendbox { padding-top: 4px; padding-bottom: 4px }
      .send button { min-height: 29px }
      .strip .group:first-of-type { margin-top: 2px }
    }
  }

  @container four (min-width: 826px) and (max-width: 960px) {
    .strip .rot { flex-direction: column; min-height: 41px }
    .top { grid-template-columns: 1.25fr 1fr }
    .filterbank .patchkey { letter-spacing: 0 }
    #post { gap: 4px }
    .sendbox { grid-template-columns: 106px repeat(4,minmax(0,1fr)) 54px }
    .send input[type=range] { min-width: 0 }
    .send button { font-size: 10px; min-height: 34px }
    .sendend button { min-width: 0 }
    .unit>span { font-size: 9px }
    .strip .mute { padding-inline: 4px }
    .word { font-size: 15px }
  }

  @container four (max-width: 825px) {
    .top { display: grid; grid-template-columns: minmax(0,1fr); gap: 8px }
    .rot { flex-direction: column; gap: 1px; height: 49px }
    .dial { width: 32px; height: 32px }
    .rot span { font-size: 9px }
    .shelf button { font-size: 11px }
    .machine { padding: 10px 7px }
    .keys button { font-size: 10px }
    .keys { gap: 3px; grid-row: 4; margin: 0 }
    .tune { grid-template-columns: 1fr }
    .strip { padding: 6px 1px }
    .tag { letter-spacing: 0 }
    .mute { padding: 6px 2px }
    .fader { background: none; gap: 2px }
    .bar { width: 4px }
    .name { font-size: 9px }
    #vu { height: 45px }
    .face, .side, .side>div:first-child { display: contents }
    .brand { grid-row: 1; padding: 2px 0 }
    .bed { grid-row: 2; width: min(100%,382px); margin: 0 auto }
    .side .meter { grid-row: 3 }
    .status { grid-row: 5; margin: 0; gap: 4px }
    #stereo { grid-row: 7 }
    #fx { grid-row: 8 }
    #retro { grid-row: 9 }
    .face .meter { grid-row: 10; min-height: 91px }
    .strips { grid-row: 11 }
    #marks { grid-row: 6; margin-top: 0 }
    .shelf { grid-row: 12 }
    #master { grid-row: 13 }
    #msg { grid-row: 14 }
    .status button { padding: 6px }
    .model { font-size: 18px }
    .effectTrim label { white-space: normal }
    #settings { grid-template-columns: repeat(3,minmax(0,1fr)) }
    .strip .rot { min-height: 45px; height: 49px }
    #stereo>b { display: none }
    .brand small { font-size: 7px }
    .word { font-size: clamp(12px,4cqi,18px) }
  }

  @container four (max-width: 590px) {
    .strips { grid-template-rows: 46px auto; gap: 2px; padding: 3px }
    .strip { display: contents }
    .strip>:not(.tag) { display: none }
    .tag { grid-row: 1; width: 100%; height: 44px; font-size: clamp(7px,2.2cqi,9px); letter-spacing: -.12px;
      padding-inline: 0 }
    .strip.sel .tag { outline: 2px solid #ffc865; outline-offset: -2px }
    .strip.sel .group { display: flex; grid-column: 1/-1 }
    .strip.sel .rot { display: flex; justify-content: center; min-width: 40px }
    .strip.sel>.rot { grid-column: 1/3 }
    .strip.sel .lamp { display: block; grid-column: 3/-1; align-self: center }
    .strip.sel .mute { grid-column: 3/5; display: block; height: 44px }
    .strip.sel .fader { display: flex; grid-column: 1/-1; margin: 0; background: none; height: 39px; grid-row: 5 }
    .strip.sel .fader input { writing-mode: horizontal-tb; direction: ltr; width: 94%; height: 32px; margin: 0;
      background: linear-gradient(transparent 36%,#111b23 37% 60%,#8599a3 61% 64%,transparent 65%) }
    .fader:before, .strip.sel .bar { display: none }
    .strip.sel .group .rot { width: 25%; flex: 1 }
    .strip.sel .name { display: block; align-self: center; font-size: 12px; grid-row: 4; grid-column: 5/-1 }
    .status { display: grid; grid-template-columns: auto 1fr auto auto }
    .detail { padding: 8px }
    #settings { gap: 12px }
    #settings b { width: 100% }
    .shelf button { padding: 8px 2px; font-size: 10px }
    #master { font-size: 10px }
    #readouts { font-size: 9px }
    .meter { padding: 5px 6px }
    .lcd { font-size: 9px }
    .machine { padding: 7px 6px }
    .sendbox { grid-template-columns: repeat(4,minmax(0,1fr)); gap: 5px; padding: 5px; row-gap: 3px }
    .bushead { grid-column: 1/4; display: flex; gap: 8px; align-items: center }
    .bushead strong { font-size: 12px; white-space: nowrap }
    .bushead music-dropdown { flex: 1 }
    .sendend { grid-row: 1; grid-column: 4; justify-content: center; display: grid; gap: 2px }
    .sendend button { min-width: 60px; padding: 5px 2px }
    .send button { min-height: 42px; font-size: 10px; line-height: 1; align-content: center }
    .send input[type=range] { height: 22px }
    .fxhead strong { font-size: 10px; letter-spacing: .5px }
    #stereo { padding: 5px 7px; gap: 4px }
    .effectTrim label { font-size: 9px; flex-wrap: wrap; gap: 3px }
    .effectTrim input { max-width: 74px; width: 62px }
    .gatestrip { gap: 5px; padding-inline: 7px }
    .bender .toggle { min-width: 48px; font-size: 9px }
    .unit>span { letter-spacing: .3px; font-size: 9px }
    .filterbank .patchkey { padding: 4px; font-size: 9px; letter-spacing: 0 }
    .filterbank #phat span { font-size: 9px }
    .keys button { font-size: 10px }
    #params { grid-template-columns: repeat(2,minmax(0,1fr)) }
    #post { gap: 4px }
    .filterbank .patchkey:before { display: block; margin: 0 auto 5px }
    .contacts #work { font-size: 8px; letter-spacing: 0 }
    #retro { margin-top: 2px }
    [data-dial] span { font-size: 8px }
    [data-dial] { min-width: 43px }
    .word { font-size: clamp(12px,4cqi,16px) }
    .status label { font-size: 8px; min-width: 0 }
    .fxhead span { font-size: 10px }
    .brand { padding-inline: 3px }
    #work { padding: 1px }
    .strip.sel .fader input::-webkit-slider-thumb {
      background: linear-gradient(90deg,#fff8,transparent 42%,#19212d 43% 55%,transparent 56%,#5555),repeating-linear-gradient(90deg,#eeeada 0 2px,#c5c4b7 2px 3px) }
    .sendend output { display: block; font-size: 10px }
    .effectTrim output { width: 43px }
    .status button { min-height: 34px }
    .mainhead .jog strong { white-space: nowrap; letter-spacing: 0; text-align: center }
    .side .meter { min-width: 0 }
    .effectTrim label+label { padding-left: 4px }
  }

  @media (max-height: 860px) {
    @container four (min-width: 826px) {
      #scrub { --ht: 26px }
      .bed { width: min(100%,346px) }
      .patch .toggle { min-height: 55px }
      .brand small { margin-top: 4px }
      .strip .fader { height: 100px }
      .strip .fader:before { top: 30px }
      .strip .rot { min-height: 30px }
      .shelf { margin: 6px 0 0 }
      .side .meter { padding-block: 4px }
      .strip .mute { margin: 0 }
      .group .rot .dial { width: 28px; height: 28px }
    }
  }

  @container four (max-width: 600px) {
    #scrub { --ht: 44px; --begin: 21px; --end: 114px }
    .readhead { grid-template-columns: var(--begin) minmax(0,1fr) 70px 44px }
    .readhead button, .readhead input { height: 37px }
    #syncAll { padding: 7px }
    .mainhead .jog strong { font-size: 9px; letter-spacing: 0 }
    .readhead input { font-size: 11px }
    .readhead input:focus { position: relative; z-index: 1; flex: none; width: 88px; margin-left: -36px; font-size: 16px }
  }
  @media (pointer: coarse) {
    #scrub { --ht: 44px }
    .readhead button, .readhead input { height: 37px }
  }

  /* The recording strip sits above both the tape deck and the mixing console. */
  .capture {
    display: grid;
    grid-template-columns: minmax(140px, 210px) minmax(0, 1fr) 64px auto;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
    padding: 6px 10px;
    border-radius: 5px;
    background: linear-gradient(#263d52,#1a2a38);
    box-shadow: inset 0 1px 3px #0f1a2780, 0 1px #cfe2e850;
    border: 1px solid #102230;
  }
  .monitorRow { display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;color:#ffa8c9 }
  .monitorRow button { padding:4px 8px;min-height:26px }
  .monitorRow button.on {background:#ff90b8}
  .capture label { display: grid; gap: 3px; min-width: 0; color: #c9d8e2; letter-spacing: 1.1px }
  .capture input { width: 100%; min-width: 0; height: 30px; padding: 4px 6px; cursor: text; border-radius: 3px;
    color: #ffc776; background: #0e1922; border: 1px solid #0b161f; font: 15px monospace; box-shadow: 0 1px #fff3 }
  #tapeName { border-left: 6px solid #ff3186; background: #f7ebd1; color: #202332; font: bold italic 16px Georgia,serif;
    text-transform: none; letter-spacing: normal }
  .source-panel { display: grid; gap: 2px; align-content: center; min-width: 0; align-self: stretch; padding: 5px 9px;
    border: 1px solid #132331; border-radius: 4px; background: #0b141c; box-shadow: inset 0 2px 5px #0008, 0 1px #fff2 }
  #source, #captureState { overflow-wrap: anywhere; line-height: 1.35 }
  #source { color: #91e4cb; font: bold 12px monospace }
  #captureState { font-size: 11px; color: #f3d59a }
  #captureState:empty { display: none }
  .capture-keys { display: flex; align-items: center; justify-content: center; gap: 6px }
  .capture-keys button { min-height: 40px; padding: 9px 12px; font-size: 12px }
  #capture { color: #3c0e19; background: linear-gradient(#ff9d92,#f67670 78%,#bd5852);
    box-shadow: inset 0 1px #ffd2b4, 0 3px 0 #091520; font-weight: 900 }
  #capture:before { content: ''; display: inline-block; width: 8px; height: 8px; background: #761325; border-radius: 50%;
    margin-right: 6px; box-shadow: inset 0 1px 2px #430720 }
  #capture:active { transform: translateY(2px); box-shadow: inset 0 2px #8a353a }
  @container four (max-width: 760px) {
    .capture { grid-template-columns: minmax(0,1fr) 54px auto; gap: 6px; padding: 5px }
    .source-panel { grid-row: 2; grid-column: 1 / -1; padding: 4px 7px }
    .capture-keys { gap: 4px; align-self: end }
    .capture-keys button { min-height: 35px; padding: 4px 7px; font-size: 11px }
    .capture-keys:has(#cancelCapture:not([hidden])) #capture:disabled { display: none }
    #source { font-size: 11px }
    .capture input { font-size: 16px }
    #bars { padding-inline: 3px }
  }
  @container four (max-width: 355px) {
    main { padding-inline: 1px }
    .brand { gap: 5px }
    .brand small { letter-spacing: 1px }
    .word { letter-spacing: -0.8px }
    .model { font-size: 16px }
    .meter { padding-inline: 4px }
    .fxhead span { display: none }
    .fxhead { gap: 3px }
    .fxhead button { min-width: 44px; padding-inline: 6px }
    #lcdpos { font-size: 12px }
    #syncAll { padding-inline: 3px }
    .mainhead .jog strong { font-size: 8px }
    .patch .toggle { min-width: 40px; letter-spacing: 0; font-size: 8px }
    .filterbank .patchkey { padding-inline: 2px; font-size: 8px }
    .filterbank #phat span { padding-inline: 2px; letter-spacing: 0 }
    .patch, .contacts, .gatestrip { padding-inline: 1px; gap: 2px }
    #work { font-size: 7px }
    #retro { padding-inline: 5px }
    [data-dial] { min-width: 38px }
    [data-dial] span { font-size: 7px }
    [data-dial] output { font-size: 9px; padding-inline: 1px }
    .capture { grid-template-columns: minmax(0, 1fr) 51px auto }
    .status button { padding-inline: 3px }
    .unit>span { font-size: 8px }
  }
  @media (prefers-reduced-motion: reduce) {
    .toggle:after { transition: none }
  }
</style>
<main aria-label="Waterfall Four">
  <div class="machine">
    <section class="capture" aria-label="Record to cassette">
      <label>
        Tape label
        <input id="tapeName" type="text" maxlength="18" autocomplete="off" spellcheck="false" value="Tape 1" />
      </label>
      <div class="source-panel">
        <div class="monitorRow"><strong>Tape Out</strong><output id="outLevel"></output><button type="button" id="only" title="Silence song monitoring while leaving capture unchanged">Tape Only</button><button type="button" id="muteTape" title="Mute the cassette at the speakers">Mute</button>
          <button type="button" id="link" title="Follow song play and stop. Tape speed and loop stay independent.">Link Play</button>
        </div>
        <span id="source">Main stereo · 1 + 2</span>
        <span id="captureState" role="status"></span>
      </div>
      <label>
        Bars
        <input id="bars" type="number" min="1" max="64" step="1" value="1" required />
      </label>
      <div class="capture-keys">
        <button type="button" id="capture">Record song</button>
        <button type="button" id="cancelCapture" hidden>Cancel</button>
      </div>
    </section>
    <div class="top">
      <div class="face">
        <div class="meter">
          <div class="lcd">
            <b>STEREO OUT</b>
            <span>300 ms • dBFS</span>
            <span id="level">−∞ dBFS</span>
          </div>
          <canvas id="vu" aria-label="Stereo RMS and peak meters"></canvas>
          <div id="readouts">
            <span id="bp">PARALLEL GR 0.0</span>
            <span id="sp">LIMIT GR 0.0</span>
            <span id="tp">TP −∞</span>
          </div>
        </div>
        <div id="stereo">
          <b>
            Stereo
            <br />
            output
          </b>
          <div id="post"></div>
        </div>
        <section id="fx" aria-label="Effects sends"></section>
        <div class="strips" id="strips"></div>
      </div>
      <div class="side">
        <div>
          <div class="brand">
            <div>
              <div class="word">WATERFALL PORTABLE AUDIO CO.</div>
              <small>SUBSIDIARY OF WATERFALL CO.</small>
            </div>
            <div class="model">
              FOUR
              <span>/</span>
            </div>
          </div>
          <div class="bed">
            <svg
              viewBox="0 0 460 278"
              aria-label="Pink cassette with two exposed reels and a loose ribbon"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="shell" x2=".22" y2="1">
                  <stop stop-color="#ff81bf" />
                  <stop offset=".34" stop-color="#ff418e" />
                  <stop offset=".83" stop-color="#fd1479" />
                  <stop offset="1" stop-color="#bd1054" />
                </linearGradient>
                <linearGradient id="metal" x2=".25" y2="1">
                  <stop stop-color="#7a8390" />
                  <stop offset=".37" stop-color="#fff" />
                  <stop offset=".55" stop-color="#88959d" />
                  <stop offset="1" stop-color="#333e4c" />
                </linearGradient>
                <pattern id="lines" width="3" height="4" patternUnits="userSpaceOnUse">
                  <path d="M0 1H3" stroke="#871445" opacity=".38" />
                </pattern>
                <pattern id="paper" width="4" height="4" patternUnits="userSpaceOnUse">
                  <path d="M0 1H4" stroke="#59412a" opacity=".07" />
                </pattern>
                <radialGradient id="oxide">
                  <stop stop-color="#70392a" />
                  <stop offset=".76" stop-color="#281619" />
                  <stop offset=".89" stop-color="#533028" />
                  <stop offset="1" stop-color="#211415" />
                </radialGradient>
                <g id="screw">
                  <circle r="6" fill="#341431" />
                  <circle r="5" fill="url(#metal)" />
                  <path d="M-3 0H3 M0 -3V3" stroke="#252027" stroke-width="1.7" transform="rotate(31)" />
                </g>
                <g id="hub">
                  <circle r="31" fill="#1c1620" stroke="#f693b8" stroke-width="2" />
                  <circle r="25" stroke="#f7f1d2" stroke-width="9" />
                  <circle r="19" fill="#171b22" stroke="#efe3c4" stroke-width="8" stroke-dasharray="8 11.897" />
                  <circle r="12" fill="url(#metal)" stroke="#111827" stroke-width="3" />
                  <circle r="6" fill="#333846" />
                </g>
                <clipPath id="labelArea"><rect x="104" y="34" width="226" height="31" /></clipPath>
                <clipPath id="window"><rect x="100" y="81" width="260" height="86" rx="41" /></clipPath>
              </defs>
              <path
                d="M21 52H9V17H37L33 27L38 33L27 37L32 45Z M431 47L423 36L435 31L429 15H451V51Z"
                fill="#6a7380"
                stroke="#111924"
                stroke-width="4"
              />
              <path d="M32 22H10M434 21H453" stroke="url(#metal)" stroke-width="7" />
              <rect x="46" y="21" width="368" height="222" rx="14" fill="#0009" />
              <rect x="46" y="15" width="368" height="219" rx="12" fill="url(#shell)" stroke="#ac124f" stroke-width="3" />
              <rect
                x="49"
                y="17"
                width="362"
                height="211"
                rx="10"
                stroke="#ff9dca"
                stroke-width="1.8"
                fill="url(#lines)"
              />
              <rect x="65" y="31" width="330" height="156" rx="8" fill="#a01851" />
              <rect x="68" y="33" width="324" height="151" rx="6" fill="#f8e7c3" />
              <rect x="68" y="33" width="324" height="151" rx="6" fill="url(#paper)" />
              <path d="M68 63H392 M68 72H392" stroke="#433749" stroke-width="1" />
              <rect x="78" y="40" width="23" height="20" fill="#2c2935" />
              <text x="84" y="56" fill="#fff1cc" font-size="16" font-weight="bold">A</text>
              <text
                id="cassetteName"
                x="112"
                y="59"
                font-family="Georgia,serif"
                font-weight="bold"
                font-style="italic"
                font-size="22"
                transform="rotate(-2 115 64)"
                clip-path="url(#labelArea)"
                fill="#262238"
              >
                Tape 1
              </text>
              <text id="cassetteNumber" x="337" y="58" font-weight="900" fill="#212631" font-size="19">01</text>
              <path d="M68 84H392V98H68Z" fill="#fd2673" />
              <path d="M68 101H392V115H68Z" fill="#fd7d42" />
              <path d="M68 118H392V132H68Z" fill="#fec454" />
              <g clip-path="url(#window)">
                <rect x="100" y="81" width="260" height="86" fill="#15121a" />
                <circle id="packL" cx="145" cy="124" r="75" fill="url(#oxide)" />
                <circle id="packR" cx="315" cy="124" r="46" fill="url(#oxide)" />
                <path d="M190 109H270M190 139H270" stroke="#fc968b" opacity=".45" />
                <path
                  d="M198 117V127M213 117V127M228 117V132M243 117V127M258 117V127"
                  stroke="#e9ddd2"
                  stroke-width="2"
                />
              </g>
              <rect x="100" y="81" width="260" height="86" rx="41" stroke="#29252c" stroke-width="4" fill="none" />
              <g transform="translate(145 124)"><use href="#hub" id="wheelL" /></g>
              <g transform="translate(315 124)"><use href="#hub" id="wheelR" /></g>
              <g fill="transparent" class="grab">
                <circle
                  cx="145"
                  cy="124"
                  r="40"
                  data-reel="L"
                  tabindex="0"
                  aria-label="Left reel. Hold to brake or drag to wind."
                />
                <circle
                  cx="315"
                  cy="124"
                  r="40"
                  data-reel="R"
                  tabindex="0"
                  aria-label="Right reel. Hold to brake or drag to wind."
                />
              </g>
              <text
                x="230"
                y="179"
                font-family="monospace"
                text-anchor="middle"
                font-size="9"
                font-weight="bold"
                letter-spacing="2"
                fill="#371b2b"
              >
                FOUR TRACK • STEREO
              </text>
              <path d="M98 231L115 195H345L362 231Z" fill="url(#shell)" stroke="#bd1156" stroke-width="2" />
              <g fill="#24212a" stroke="#ff89bb" stroke-width="2">
                <circle cx="137" cy="217" r="9" />
                <circle cx="323" cy="217" r="9" />
                <rect x="163" y="206" width="26" height="17" rx="5" />
                <rect x="271" y="206" width="26" height="17" rx="5" />
              </g>
              <use href="#screw" x="59" y="28" />
              <use href="#screw" x="401" y="28" />
              <use href="#screw" x="59" y="220" />
              <use href="#screw" x="401" y="220" />
              <use href="#screw" x="230" y="208" />
              <rect x="204" y="228" width="52" height="26" rx="6" fill="url(#metal)" />
              <path d="M213 240H247" stroke="#573522" stroke-width="6" />
              <path id="tape" d="M76 231Q230 243 384 231" fill="none" stroke="#82452c" stroke-width="7" />
              <path
                id="pull"
                d="M76 231Q230 243 384 231"
                fill="none"
                stroke="transparent"
                stroke-width="42"
                tabindex="0"
                class="grab"
                aria-label="Drag ribbon down to bend pitch"
              />
              <g fill="url(#metal)" stroke="#17141c" stroke-width="3">
                <circle cx="76" cy="232" r="11" />
                <circle cx="384" cy="232" r="11" />
              </g>
              <path d="M224 268L230 261L236 268" fill="none" stroke="#ff4c96" stroke-width="2" />
            </svg>
          </div>
          <div class="meter">
            <div class="lcd">
              <b id="state">STOP</b>
              <span>SCRUB &nbsp; / &nbsp; DELAY</span>
              <button type="button" id="syncAll">Sync all</button>
              <span id="lcdpos">00.00</span>
            </div>
            <div id="scrub"><canvas id="waves" aria-hidden="true"></canvas></div>
          </div>
          <div class="keys" role="group" aria-label="Cassette controls">
            <button type="button" id="back" title="Cue cassette">I◀ CUE</button>
            <button type="button" id="reverse" title="Reverse cassette">◀ REV</button>
            <button type="button" id="stop" title="Stop cassette">■ STOP</button>
            <button type="button" id="play" title="Play cassette">▶ PLAY</button>
            <button type="button" id="print" title="Print a stereo mix">● PRINT</button>
          </div>
          <div class="status">
            <button type="button" id="loop" title="Loop cassette between A and B" class="on">A ↔ B</button>
            <label>
              Speed &nbsp;
              <output id="rateVal">1.00×</output>
              <input id="rate" aria-label="Tape speed" type="range" min=".25" max="2" step=".01" value="1" />
            </label>
            <button type="button" id="player" title="Player loop controls">Player</button>
            <button type="button" id="bank" class="on">424 sound</button>
          </div>
          <div id="marks" hidden>
            <div class="row">
              <label>
                A
                <output id="va"></output>
                <input type="range" id="a" aria-label="Cassette loop start" min="0" max=".9" value="0" step=".01" />
              </label>
              <label>
                B
                <output id="vb"></output>
                <input type="range" id="b" aria-label="Cassette loop end" min=".1" max="1" value="1" step=".01" />
              </label>
              <button type="button" id="reset">Full loop</button>
            </div>
          </div>
          <section id="retro" aria-label="Circuit modifications">
            <svg class="wire" viewBox="0 0 450 214" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="holes" width="9" height="9" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="#0b100f" stroke="#a69770" stroke-width=".45" opacity=".55" />
                </pattern>
                <filter id="shade" width="150%" height="150%">
                  <feDropShadow dx="1.2" dy="2.2" stdDeviation=".65" flood-opacity=".84" />
                </filter>
                <linearGradient id="lead" x2=".23" y2="1">
                  <stop stop-color="#faffff" />
                  <stop offset=".47" stop-color="#545861" />
                  <stop offset=".7" stop-color="#dedcd8" />
                  <stop offset="1" stop-color="#343742" />
                </linearGradient>
                <g id="stud" filter="url(#shade)">
                  <circle r="5" fill="url(#lead)" />
                  <path d="M-3 1L3 -1" stroke="#1c1c1d" stroke-width="1.5" />
                </g>
              </defs>
              <path fill="url(#holes)" stroke="#b19a61" d="M14 5L438 8 444 110 408 118 12 110Z" />
              <g fill="none" stroke="#c9ad60" opacity=".65">
                <path d="M19 80H34L58 56H319L354 23H408M14 83H35L59 59H328L360 27H409M14 88H35L60 63H330L365 31H408" />
              </g>
              <g stroke-width="4.2" fill="none" filter="url(#shade)" stroke-linecap="round">
                <path d="M16 14C-8 63 3 125 100 117S170 125 184 93" stroke="#981e24" />
                <path d="M209 92Q223 135 293 109C372 82 469 154 432 21" stroke="#cf9324" />
                <path d="M102 105C164 143 247 92 273 113S469 152 438 17" stroke="#101516" />
                <path d="M17 20C166 -9 299 30 339 12S462 -1 430 89" stroke="#146e70" />
              </g>
              <g stroke-width="1.1" fill="none" stroke-linecap="round">
                <path d="M15 13C-9 62 2 124 99 116S169 124 183 92" stroke="#f26b5d" />
                <path d="M208 91Q222 134 292 108C371 81 468 153 431 20" stroke="#ffe09a" />
                <path d="M102 104C164 142 247 91 273 112S469 151 438 16" stroke="#687373" />
              </g>
              <use href="#stud" x="16" y="15" />
              <use href="#stud" x="432" y="20" />
              <use href="#stud" x="102" y="105" />
              <use href="#stud" x="183" y="94" />
              <use href="#stud" x="208" y="92" />
              <use href="#stud" x="12" y="200" />
              <use href="#stud" x="438" y="202" />
            </svg>
            <div class="patch">
              <div class="bender">
                <button type="button" data-switch="motor" class="toggle">Motor</button>
                <div id="potsag"></div>
              </div>
              <div class="bender">
                <button type="button" data-switch="selector" class="toggle">Selector</button>
                <div id="potrate"></div>
              </div>
              <div class="bender">
                <button type="button" data-switch="rep" class="toggle">Repeat</button>
                <div id="potrepeat"></div>
              </div>
            </div>
            <div class="contacts">
              <button type="button" data-switch="mods" class="patchkey">Mods on</button>
              <span id="pins">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </span>
              <span id="work">STEREO &nbsp; / &nbsp; PRE-PRINT</span>
            </div>
            <div class="filterbank">
              <button type="button" data-switch="sub" id="phat">
                <span>PHATCAMP</span>
                <small>50 Hz CUT</small>
              </button>
              <button type="button" class="patchkey" data-switch="od">Overdrive</button>
              <div id="potgrind"></div>
              <button type="button" class="patchkey" data-switch="ladder">Ladder</button>
              <div id="potres"></div>
            </div>
            <label class="gatestrip">
              <span>Shut</span>
              <input type="range" id="sweep" min="0" max="1000" value="710" aria-label="Stereo ladder cutoff and gate" />
              <span>Open</span>
              <output id="hz">Off</output>
            </label>
          </section>

          <div class="shelf" id="shelf" role="group" aria-label="Cassettes"></div>
          <div class="row" id="master">
            <span id="info">Blank tape</span>
            <button type="button" id="listen" disabled>Listen to print</button>
            <button type="button" id="toPad" title="Send a print of up to 30 s to the first empty Sampler pad" disabled>To Sampler</button>
            <button type="button" id="save" disabled>Export cassette WAV</button>
          </div>
          <div id="msg" aria-live="polite"></div>
        </div>
      </div>
    </div>
    <div class="detail">
      <div id="settings" class="row"></div>
      <div class="tune">
        <div><canvas id="graph" aria-label="EQ curve. Drag points to set gain and frequency."></canvas></div>
        <div id="params"></div>
      </div>
    </div>
  </div>
</main>
`
