import { css } from 'lit'

export const faceStyles = css`
 :host{display:block;flex:1 0 100%;max-width:100%;min-width:0;container:panel / inline-size;color:#edf3fa;
  font:13px/1.3 system-ui,sans-serif;color-scheme:dark;--lamp:#ffca68;--blue:#79dcea;--lcd:#08141f;--border:#101721;
  --mono:ui-monospace,monospace;--key:linear-gradient(#526173,#394553 55%,#313d48)}
 *{box-sizing:border-box}
 .instrument{border-radius:7px;border:1px solid #101722;outline:none;padding:5px;
  background:linear-gradient(112deg,#7b8895,#43515e 24%,#677784 50%,#35424f);
  box-shadow:inset 0 1px 0 #d0dfed9c,0 3px 6px #0006}
 main{background:linear-gradient(#34424f,#202a35 56%,#283340);border:1px solid #16202a;box-shadow:0 1px #c7d8f178;min-width:0;border-radius:4px;padding:0 10px}
 button,input,select{font:inherit;min-width:0}
 select,button,input[type=search],.ow-controls button,.ow-controls select{border-radius:3px;min-height:29px;border:1px solid #111c28;
  box-shadow:inset 0 1px #dee9ff35,0 1px 1px #040a1377;background:var(--key);color:#f1f7ff;padding:4px 9px;text-shadow:0 1px #0007}
 button,select{cursor:pointer}
 select, .ow-controls select{background:#15222f;font:600 12px var(--mono);color:#deedff;text-overflow:ellipsis;max-width:100%}
 button:hover:not(:disabled),.ow-controls button:hover{border-color:var(--blue);filter:brightness(1.13)}
 button:disabled{opacity:.49;cursor:default}
 button:focus-visible,input:focus-visible,select:focus-visible,.ow-trace:focus-visible{outline:2px solid var(--lamp);outline-offset:1px}
 button[aria-pressed=true],.ow-controls button[aria-pressed=true]{color:var(--lamp);background:#151e27;border-color:#070e16;box-shadow:inset 0 1px 5px #050a10,0 1px #e1eeff31}
 .head,.keyboard,.tools,.program,.find,.pages,.row,.item,.banks{display:flex;align-items:center;gap:5px}
 .head{background:linear-gradient(102deg,#485666,#5a6a7b 50%,#394652);box-shadow:inset 0 1px #e3f5ff55,0 1px #8799ab45;
  gap:14px;justify-content:space-between;margin:0 -10px 7px;padding:7px 11px;border-bottom:1px solid #15202b;position:relative}
 .mark{font:italic 950 clamp(18px,2.2cqi,28px)/1 Arial,sans-serif;letter-spacing:-1.5px;white-space:nowrap;
   display:flex;align-items:center;color:#f0f5fc;text-shadow:0 2px #1a2837}
 .mark span{color:#8be9fa}
 .mark small{margin-left:11px;font:600 11px var(--mono);letter-spacing:1px;color:#d9e6f0}
 .mark i{margin-right:9px;width:29px;height:26px;display:inline-block;transform:skew(-10deg);
   background:repeating-linear-gradient(90deg,#98e8ff 0 3px,transparent 3px 5px);
   clip-path:polygon(0 41%,20% 30%,35% 0,58% 23%,76% 43%,100% 31%,100% 70%,74% 57%,53% 77%,33% 100%,20% 69%,0 59%)}
 .program{flex:1 1 380px;max-width:560px;min-width:0;gap:3px}
 .program>button{height:41px}
 .program .selector,.library{background:linear-gradient(#101e2b,#08121b);box-shadow:inset 0 2px 5px #03070d,0 1px 0 #bed6ec6b;border:1px solid #0c121a}
 .selector{flex:1;text-align:left;display:flex;align-items:center;gap:12px;min-width:0;font:600 14px var(--mono);text-shadow:0 0 6px #ffbe4335}
 .selector b,.number,.chevron{color:var(--lamp);font-size:16px}
 .number{border-right:1px solid #384554;padding-right:10px;font-weight:400}
 .chevron{margin-left:auto}
 .selector small,.item small{font:11px/1.25 var(--mono);color:#a6c8dd;text-transform:uppercase}
 .title,.selector b,.selector small,.item span,.item b,.item small{min-width:0;white-space:nowrap;overflow:hidden;display:block;text-overflow:ellipsis}
 .tools button{min-height:32px;font-size:12px;font-weight:650}
 .star{font-size:20px;padding:0 8px}
 .library{position:fixed;margin:0;border-radius:6px;padding:11px;color:#e6f0fa;box-shadow:0 18px 50px #03050bd4,0 0 0 1px #9ab0c4;overscroll-behavior:contain;
  max-width:calc(100vw - 20px);color-scheme:dark;overflow:auto}
 .library::backdrop{background:#07101d55}
 .library strong{font-size:17px;letter-spacing:-.6px}
 .library small,.pages{font:11px var(--mono)}
 .count,.pages small{color:#abd9eb;white-space:nowrap;margin-right:auto}
 .library .find input{background:#0b131e;box-shadow:inset 0 0 0 1px #4b6072;min-height:33px;flex:1;max-width:240px}
 .find select{max-width:135px;height:32px}
 .banks{margin:10px 0 6px;gap:2px;flex-wrap:wrap}
 .banks button{flex:1;font-size:12px;padding-inline:7px}
 .banks button[aria-pressed=true],.ow-modes button[aria-pressed=true]{color:#181f26;border-color:#3d2916;
  background:linear-gradient(#ffe29a,#ecac45);box-shadow:inset 0 1px #fff7,0 1px 6px #fbaf3724;text-shadow:none}
 .sounds{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 .item{min-width:0;border:1px solid #314152;border-radius:3px;padding:4px;background:#192737;gap:4px}
 .item[data-picked]{border-color:#ffbe57;background:#302d27;color:var(--lamp)}
 .item .listen{flex:none;font-size:11px;width:34px;height:34px;padding:0;color:var(--blue)}
 .item .listen[aria-pressed=true]{color:var(--lamp)}
 .item button[data-id]{display:flex;flex:1;align-items:center;justify-content:space-between;text-align:left;gap:6px;
   background:none;color:inherit;border:none;box-shadow:none;padding:3px}
 .item button[data-id]:hover{color:var(--lamp)}
 .item b{font-size:14px;margin-bottom:2px}
 .item svg{width:69px;min-width:38px;color:var(--blue);background:#08121c}
 .item[data-picked] svg{color:var(--lamp)}
 .pages{margin-top:8px;gap:10px}
 .pages button{min-width:32px}
 .pages button:not(:first-child),.find button{font-size:19px;padding:1px 7px;line-height:1}
 .ow-controls{--ow-ink:var(--lcd);--ow-line:#516375;--ow-mint:var(--blue);--ow-gold:var(--lamp);--ow-mono:var(--mono);color:#edf2fa}
 .ow-bar{align-items:stretch;gap:8px;margin-bottom:5px}
 .ow-bar .ow-modes{flex:1 1 310px}
 .ow-bar .ow-switches{flex:1 1 auto}
 .ow-modes{background:#101820;border-radius:4px}
 .ow-modes button{border-radius:0;letter-spacing:.035em}
 .ow-switches button::before{width:7px;height:7px;vertical-align:1px;background:#23303e;box-shadow:0 1px #d6edff4d,inset 0 1px 2px #0009}
 .ow-switches button[aria-pressed=true]::before{box-shadow:0 0 6px currentColor}
 .ow-screen{border-color:#0b131e;background:var(--lcd);box-shadow:inset 0 2px 6px #000b,0 1px #aecae451;border-radius:3px}
 .ow-screen .ow-caption{font-size:11px;min-height:25px;line-height:1.1}
 .ow-controls .ow-display{color:#d4e6f6;background:#203242;padding:1px 3px}
 .ow-wave,.ow-trace{height:94px;background:linear-gradient(transparent 49.5%,#40759490 50%,transparent 50.8%),
   linear-gradient(90deg,#35546b66 1px,transparent 1px) 0 0 / 8.333% 100%,linear-gradient(#35546b55 1px,transparent 1px) 0 0/100% 25%,linear-gradient(#11283b,#0a1925)}
 .ow-wave{color:#77deef}
 .ow-trace{touch-action:none}
 .ow-cycle{flex:0 0 39%;color:var(--blue)}
 .ow-frame{margin-left:auto;color:var(--lamp);padding-inline:6px}
 .ow-caption b{font:700 10px var(--mono);color:#ff9870}
 .ow-controls .perspective{font:600 11px var(--mono);min-height:20px;padding:1px 7px;flex:0 0 auto;min-width:36px;margin-left:5px}
 .ow-regions,.ow-pitch{display:grid;align-items:center;gap:0 15px}
 .ow-regions[data-split]{grid-template-columns:minmax(0,3fr) minmax(0,4fr)}
 .ow-pitch[data-unison]{grid-template-columns:minmax(0,6fr) minmax(0,3fr)}
 .ow-tuning,.ow-regions .ow-row,.ow-unison,.ow-tabs{gap:4px 14px;padding:5px 0}
 .ow-tuning,.ow-unison{border-top:0}
 .ow-pitch{border-top:1px solid #506074;--ow-fill:#8dd5ff}
 .ow-pitch label:not(.ow-slider){display:grid;gap:0;font-size:11px}
 .ow-pitch select{font-size:11px;padding:1px 3px;min-height:24px}
 .ow-tuning{--ow-fill:#92cafa;grid-template-columns:.7fr 1.1fr 1fr 1fr .7fr 1fr}
 .ow-controls .ow-slider{font-size:12px;line-height:15px;color:#e5edf5;font-weight:550}
 .ow-controls .ow-slider b{font-size:11px}
 .ow-controls .ow-slider input[type=range]{height:20px;background:linear-gradient(90deg,currentColor var(--progress),#121b24 var(--progress)) center/100% 4px no-repeat}
 .ow-controls .ow-slider input::-webkit-slider-thumb{background:linear-gradient(#b9c4cf 40%,#293440 41% 55%,#9aaabc 56%);border-radius:2px;width:12px;height:13px}
 .ow-tone{grid-template-columns:minmax(0,5fr) minmax(0,3.25fr);padding:0 0 6px;gap:6px}
 .ow-tone section,.ow-env,.ow-mod section{border:1px solid #111b25;background:linear-gradient(140deg,#435264,#2e3c4c);
   border-radius:4px;box-shadow:inset 0 1px #bad0ec42,0 1px #cad7eb30;padding:6px 8px}
 .ow-tone section{--accent:var(--lamp)}
 .ow-tone section+section{--accent:#ffa387}
 .ow-tone .ow-switches{gap:4px}
 .ow-tone .ow-switches button[aria-pressed=true]{color:var(--accent);background:#192431;border-color:#131822}
 .ow-dials{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:4px}
 .ow-tone section+section .ow-dials{grid-template-columns:repeat(3,1fr)}
 .ow-knob{position:relative;display:grid;grid-template-rows:17px 50px 16px;text-align:center;justify-items:center;align-items:center;min-width:0;color:#f5f7fa;font-size:12px;font-weight:600;user-select:none}
 .ow-knob i{width:42px;aspect-ratio:1;border-radius:50%;position:relative;display:grid;place-items:center;
 background:conic-gradient(from 221deg,var(--accent) var(--fill),#121c27 var(--fill) 278deg,transparent 278deg)}
 .ow-knob i:before{content:'';position:absolute;inset:2px;border-radius:inherit;background:radial-gradient(#202b35 63%,#0d161e);box-shadow:0 2px 4px #0009}
 .ow-knob em{display:block;position:absolute;inset:5px;border-radius:50%;background:radial-gradient(circle at 42% 30%,#eff2f5,#a5b6c5 54%,#627585 68%,#141f2a 71%);box-shadow:0 1px 2px #000}
 .ow-knob em:after{content:'';position:absolute;inset:0;background:linear-gradient(#152331,#16222c) center 5% / 3px 38% no-repeat;border-radius:50%;transform:rotate(var(--turn))}
 .ow-knob[data-field=cutoff] i,.ow-knob[data-field=fmAmount] i{width:49px}
 .ow-knob b{font:600 11px var(--mono);color:var(--accent);background:#101c29;border-radius:2px;min-width:62px;padding:2px 4px}
 .ow-knob input{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:ns-resize;touch-action:none}
 .ow-knob:has(input:focus-visible) i,.ow-knob:hover i{outline:1px solid #a7f3ff;outline-offset:2px}
 .ow-tabs{grid-template-columns:minmax(250px,1.8fr) repeat(4,1fr);border:0;background:#1a2430;padding:4px 9px;border-radius:3px}
 .ow-envs{margin:6px 0}
 .ow-env-grid{gap:6px}
 .ow-env-graph,.ow-mod .ow-lfo-scope{background:linear-gradient(90deg,#344f6666 1px,transparent 1px) 0 0 /12.5% 100%,linear-gradient(#344f6666 1px,transparent 1px) 0 0/100% 25%,#091725;border-radius:2px}
 .ow-env-graph{height:76px}
 .ow-env-head{margin-bottom:4px}
 .ow-env-head span{font-size:12px}
 .ow-env-values label,.ow-env-shape .ow-env-slider{font-size:12px}
 .ow-env-values input[type=number],.ow-mod select{background:#152330;border-color:#1a2736}
 .ow-env-values input[type=number]{font-size:12px}
 .ow-env-values{margin:5px 0 1px}
 .ow-env-shape{gap:1px}
 .ow-env-slider input[type=range]{height:18px}
 .ow-mod{margin:0 0 7px;padding-top:6px;border:0}
 .keyboard{gap:10px;border-top:1px solid #536273;padding:6px 0}
 .row{flex:1;gap:5px}
 .row label,.row span,.keyboard button,footer{font:600 11px var(--mono);white-space:nowrap}
 .row label{display:flex;align-items:center;gap:6px;padding-inline:3px}
 .row input{accent-color:var(--lamp);width:72px;height:18px;margin:0}
 .stop{margin-left:auto}
 .keyboard .launch{color:#a9edff}
 footer{display:flex;gap:8px;justify-content:space-between;color:#bccbdd;font-size:10px;font-weight:450;flex-wrap:wrap;padding:0 0 6px;white-space:normal}
 .error{padding:7px;color:#ffb996}
 @media(max-width:590px){
   .sounds{grid-template-columns:minmax(0,1fr)}
   .find{flex-wrap:wrap}.find select{max-width:42%}.find input[type=search]{flex-basis:52%}
   .find button{order:-1}.find strong,.find .count{order:-2}.find .count{margin-right:auto}
   .library{padding:7px}.banks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.banks button{padding:4px 2px;font-size:12px}.pages{gap:4px}
 }
 @container wave (width<1110px){
   .ow-pitch[data-unison]{grid-template-columns:1fr}
   .ow-unison{grid-template-columns:100px 1fr 1fr}
   .ow-regions[data-split]{grid-template-columns:1fr}
 }
 @container wave (width<805px){
   .ow-tone,.ow-pitch[data-unison]{grid-template-columns:minmax(0,1fr)}
   .ow-tuning{grid-template-columns:repeat(3,minmax(0,1fr))}
   .ow-tabs{grid-template-columns:repeat(4,minmax(0,1fr))}.ow-tabs .ow-modes{grid-column:1/-1}
   .ow-env-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 }
 @container wave (width<600px){
   .ow-scopes{flex-direction:column}
   .ow-row:not(.ow-behavior),.ow-tabs,.ow-tuning{grid-template-columns:repeat(2,minmax(0,1fr))}
   .ow-unison{grid-template-columns:.85fr 1fr 1fr}
   .ow-dials{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:7px}
   .ow-behavior .ow-slider,.ow-unison .ow-slider{grid-template-columns:minmax(0,1fr);text-align:center}
   .ow-behavior,.ow-unison{gap:3px}
   .ow-slider b{white-space:normal}.ow-bar .ow-switches{flex-wrap:wrap}
   .ow-scopes .ow-cycle{flex-basis:auto}
 }
 @container wave (width<366px){
   .ow-env-grid{grid-template-columns:1fr}
   .ow-tone .ow-switches{flex-wrap:wrap}
   .ow-controls button{padding:4px 5px}
   .ow-controls .ow-slider{font-size:11px}
   .ow-modes button{font-size:11px}
   .ow-tone section{padding-inline:4px}
   .ow-knob,.ow-knob b{font-size:10px}
   .ow-knob b{min-width:0}
 }
 @container panel (width<930px){
   .head{gap:6px}.mark small{display:none}.row,.keyboard{flex-wrap:wrap}.row{flex:1 0 auto;width:100%}.row label{flex:1;justify-content:center}
 }
 @container panel (width<715px){
   .head{flex-wrap:wrap}.program{order:3;max-width:none;flex-basis:100%}.title b{font-size:14px}
   .tools button{font-size:11px;min-height:26px;padding:2px 6px}.mark{font-size:18px}.mark i{width:20px}
 }
 @container panel (width<440px){
   .mark{font-size:16px}.mark i,.number{display:none}.head{padding:6px}.title small{font-size:10px}
   main{padding:0 5px}.head{margin-inline:-5px}.instrument{padding:3px}.selector{gap:5px}
   .tools button{font-size:10px;padding:1px 4px}.tools{gap:3px}.mark{letter-spacing:-1px}
   .row label{order:3}.row input{width:57px}.row{gap:4px}.row button{padding:4px 5px}
 }
 @media(pointer:coarse){.ow-controls button,.item button,.banks button,.keyboard button{min-height:35px}.ow-controls .ow-slider input[type=range]{height:28px}}
`
