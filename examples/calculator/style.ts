import { css } from 'lit'

export const styles = css`
  :host{display:block;container-type:inline-size;color:#292d2c;font:14px Arial,Helvetica,sans-serif;--orange:#f5622b;
    --mono:'SFMono-Regular',Consolas,'Liberation Mono',monospace;--accent:#b2fc7e; color-scheme:light}
  *{box-sizing:border-box}
  .case { margin:clamp(12px,2.7cqw,46px); padding:0 clamp(16px,2.4cqw,36px) clamp(20px,2.4cqw,38px);
    background:linear-gradient(118deg,#faf9f4 0%,#edece6 29%,#e4e3dc 83%,#e8e7df 100%);
    border-radius:26px;border:1px solid #f7f7ed;
    box-shadow:inset 0 2px 3px white, inset 0 -3px 4px #5552,0 2px 0 #a4a59e,0 5px 0 #b1b2ac,0 7px 0 #969792,0 15px 23px -9px #2224,0 30px 55px -18px #29291d45 }
  header,nav,.tools, .lcd-top, .coords, .run, .row, .line, .preset, .label, .foot, .cap{display:flex;align-items:center}
  header{height:clamp(63px,6.2cqw,94px);justify-content:space-between;gap:14px}
  h1{margin:0;letter-spacing:-.055em;font-size:clamp(20px,2.04cqw,32px);display:flex;align-items:center;font-weight:700;gap:.4em}
  .logo{height:1.24em;width:1.24em}
  nav{gap:6px}
  button,select,input,textarea{color:inherit;font:inherit}
  button,select{cursor:pointer}
  button{border:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:34px;min-height:34px;border-radius:7px;padding:5px 8px;touch-action:manipulation}
  button:disabled{opacity:.38;cursor:default}
  button:hover:not(:disabled){background:#2222}
  :focus-visible{outline:2px solid #209381;outline-offset:2px}
  svg{width:19px;height:19px;flex:none}
  nav button{font-size:clamp(12px,1.02cqw,15px);font-weight:600}
  .divider{width:1px;height:20px;background:#24282333;margin:0 7px}
  .grille{display:flex;gap:5px;transform:skewX(-15deg);margin:0 8px 0 clamp(16px,2.3cqw,38px)}
  .grille i{display:block;width:4px;height:24px;border-radius:8px;background:#5c5d57;box-shadow:inset 1px 2px 2px #25231f,0 1px #fff}
  .deck{display:grid;grid-template-columns:minmax(0,1fr) 34%;gap:clamp(22px,2.6cqw,42px)}
  .work{display:grid;grid-template-rows: minmax(390px,1fr) auto;gap:15px;min-width:0}
  .glass{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto;
    background:#0d1716;color:#b1c3b8;overflow:hidden;isolation:isolate;min-width:0;
    border:7px solid #292e2c;box-shadow:0 2px 1px 1px white,0 0 0 2px #a6a7a1,inset 1px 2px 8px #0009;
    border-radius:15px;font:500 clamp(12px,1.05cqw,16px) var(--mono)}
  .lcd-top,.foot {padding:4px 12px;gap:12px;justify-content:space-between;min-width:0;z-index:1}
  .lcd-top{border-bottom:1px solid #a1d9b52e;min-height:44px;}
  .preset{position:relative;gap:8px;min-width:0;color:var(--accent);font-weight:700}
  .preset svg:first-child{width:23px;height:23px}
  .preset svg:last-of-type{width:14px}
  .preset b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .preset select{position:absolute;inset:0;height:100%;width:100%;opacity:0}
  .preset:focus-within{outline:2px solid var(--accent)}
  .lcd-top .tools{gap:10px;font-size:.89em;letter-spacing:.06em;text-transform:uppercase}
  .lcd-top .tools button{font:inherit;letter-spacing:inherit;min-width:32px;padding:4px}
  .tools .sep{width:1px;background:#adbdba52;height:14px}
  .foot{border-top:1px solid #a1d9b52e;min-height:46px;flex-wrap:wrap;gap:2px}
  .foot button,.tools button{color:inherit}
  .foot button:hover,.tools button:hover,.glass button[aria-pressed=true]{background:#e5ffea17;color:var(--accent)}
  .coords{gap:14px;min-width:0;overflow:auto;white-space:nowrap;font-variant-numeric:tabular-nums}
  .coords b{font-weight:500;color:#f2f7e9}
  .coords button{padding:3px;min-width:24px}
  .run{gap:7px;font-size:.88em}
  .run button{min-width:28px;padding:4px;color:var(--accent)}
  .run svg{width:16px;height:16px}
  input[type=range]{accent-color:#227667;min-width:0;cursor:pointer;margin:0}
  .run input{width:clamp(48px,6.8cqw,110px);accent-color:var(--accent);height:5px}
  .stage{position:relative;min-height:0;overflow:hidden}
  wf-dot-matrix{position:absolute;inset:0;--matrix-glass:#07110f;--matrix-key-size:clamp(31px,2.8cqw,42px);
    --matrix-inset:clamp(7px,1cqw,14px);touch-action:none;cursor:crosshair}
  wf-dot-matrix::part(button){box-shadow:0 2px 6px #0004}
  .result{position:absolute;top:9px;left:50%;transform:translateX(-50%);background:#111e1cf5;color:#ecf6e8;padding:6px 10px;
    box-shadow:0 2px 8px #0004;border:1px solid #d9ffbe3d;max-width:96%;min-width:12em}
  .equations{display:grid;grid-template-rows:auto minmax(0,1fr);gap:5px}
  .cap{justify-content:space-between;min-height:33px;gap:5px}
  .label{font-size:clamp(10px,.85cqw,13px);font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#626660;gap:8px}
  .cap button{font-size:13px;font-weight:600;min-height:30px;padding:3px 5px}
  .cap svg{width:16px;height:16px}
  .rows{height:calc(3 * var(--row) + 2px);--row:clamp(42px,3.63cqw,55px);overflow:auto;border-radius:11px;
    border:1px solid #bbbcb4;background:#f9f9f5b3;box-shadow:inset 0 2px 3px #0000000a,0 1px 1px #fff}
  .row{gap:6px;padding:0 8px;min-height:var(--row);border-bottom:1px solid #d6d5cf;font:500 clamp(15px,1.25cqw,19px) var(--mono)}
  .row:last-child{border-bottom:0}
  .row.selected{box-shadow:inset 3px 0 #343b37;background:#ffffff87}
  .row button{color:#6e736b;min-width:32px;padding:3px}
  .row .ink{padding:4px;min-width:30px;color:#21332f}
  .ink i{display:block;height:18px;width:18px;border:1px solid #0003;border-radius:50%;box-shadow:inset 0 1px 2px #ffffff58}
  .ink[aria-pressed=false] i{background:none!important}
  .row svg{width:17px;height:17px}
  .row label{display:flex;align-items:center;gap:8px;flex:1;min-width:0;height:100%;font-weight:600}
  .row input{font-weight:400;padding:8px 0;width:0;flex:1;background:none;border:0;outline:none}
  .row:focus-within{box-shadow:inset 3px 0 #ef6123;background:#fff}
  .problem{color:#b83914;padding:4px 12px;font:13px Arial}
  .overlay{position:absolute;inset:0;z-index:3;background:#121e1c;color:#e3ebe2;display:flex;flex-direction:column}
  .overlay .cap{flex:none;padding:6px 12px 6px 17px;border-bottom:1px solid #ffffff25;min-height:44px}
  h2{font:600 15px var(--mono);color:var(--accent);margin:0}
  .overlay button,.overlay select,.overlay input:not([type=range]),textarea{background:#21312f;color:#ecf1eb;border:1px solid #ffffff35;border-radius:6px;padding:7px;min-height:34px;min-width:0;max-width:100%}
  .overlay button{font:600 13px Arial;padding:7px 12px}
  .overlay button:hover:not(:disabled):where(:not([aria-pressed=true])){background:#3b504a}
  .overlay button.primary{background:var(--accent);color:#121b19}
  .overlay button.chip[aria-pressed=true]{outline:2px solid white}
  .overlay button.primary:hover{background:#e7ffbd}
  .overlay :focus-visible{outline-color:var(--accent)}
  .panel{overflow:auto;padding:14px 17px;line-height:1.5}
  .line{gap:8px;flex-wrap:wrap;margin-bottom:10px}
  .line label{display:flex;gap:6px;align-items:center}
  .line input[type=number]{width:100px}
  .panel p,pre {margin:4px 0 12px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.45 var(--mono);color:#c2d3c9}
  .fields {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px 14px;margin:8px 0 14px}
  .fields label{display:grid;gap:4px;min-width:0;font-size:13px}
  .fields input[type=range]{height:30px;accent-color:var(--accent)}
  .panel input[type=checkbox]{accent-color:var(--accent);width:17px;height:17px}
  textarea{resize:vertical;width:100%;min-height:105px;line-height:1.5;font-size:14px}
  .overlay button[aria-pressed=true]{color:#102019;background:var(--accent)}
  .panel output, .message {display:block;color:var(--accent);overflow-wrap:anywhere;white-space:pre-wrap}
  .message{color:#ffc08b;padding:8px 14px;background:#312620;font-size:13px}
  .chip{width:34px}
  .chip[aria-pressed=true]{outline:2px solid white}
  table{border-collapse:collapse;text-align:right;width:100%;white-space:nowrap}
  td,th{padding:5px 10px;border-bottom:1px solid #ffffff25}
  .tape button{display:flex;width:100%;justify-content:space-between;gap:8px;background:none;margin:3px 0;font:inherit;text-align:left;overflow-wrap:anywhere}
  .tape button b{color:var(--accent)}
  .entry{display:flex;gap:8px}
  .entry input{flex:1;font-size:18px}
  .preview {height:118px;position:relative;overflow:hidden;border-radius:6px;border:1px solid #758980}
  .preview wf-dot-matrix{cursor:default;pointer-events:none}
  .off {position:absolute;inset:0;background:#17201d;z-index:5}
  .case.expanded{padding:0;margin:0}
  .expanded header,.expanded calculator-keys,.expanded .equations{display:none}
  .expanded .deck,.expanded .work{display:block}
  .expanded .glass{height:100svh;margin-bottom:0}
  @container (min-width:881px){
    .case:not(.expanded){
      --edge:clamp(12px,calc((100svh - 736px) / 3),min(2.7cqw,46px));
      margin:var(--edge);display:grid;grid-template-rows:auto minmax(0,1fr);
      height:clamp(640px,calc(100svh - 2 * var(--edge) - 12px),clamp(713px,59cqw,910px))
    }
    .deck{min-height:0;grid-template-rows:minmax(0,1fr)}
    .work{grid-template-rows:minmax(0,1fr) auto;min-height:0}
    .glass, calculator-keys{min-height:0}
  }
  @container (max-width:1050px) {
    .deck{grid-template-columns:minmax(0,1fr) 37%; gap:20px}
    .coords{gap:9px}.lcd-top .tools{gap:5px}
    .case{margin:15px}
  }
  @container (max-width:880px) {
    .case{padding:0 15px 22px;max-width:680px;margin:12px auto}
    .deck{display:flex;flex-direction:column;gap:22px}
    .deck{--screen:clamp(310px,65cqw,420px)}
    .work{display:contents}
    .glass{position:sticky;top:0;z-index:2;height:var(--screen);margin-bottom:-14px}
    .equations :is(input,button){scroll-margin-top:calc(var(--screen) + 8px)}
    .grille{display:none}
    .rows{--row:42px}
    .glass{border-width:5px}
    calculator-keys{height:clamp(536px,100cqw,615px)}
    .lcd-top .tools{gap:6px}
    .panel{padding:10px}
    .lcd-top .tools button,.coords button,.run button{min-height:30px}
  }
  @container (max-width:600px){
    .case{margin:0;padding:0 11px 16px;border-radius:0}
    .logo{height:1.05em;width:1.05em}
    h1{font-size:clamp(16px,4.9cqw,22px);gap:5px}
    header{height:54px;gap:4px}nav{gap:1px}nav button{padding:3px;min-width:31px}
    nav span,.run input,.tools .mode,.tools .sep:first-of-type{display:none}
    .row{padding:0 4px;gap:2px;font-size:14px}
    .row label{gap:4px}
    .rows:has(label + label){--row:78px;height:calc(2 * var(--row) + 2px)}
    .row:has(label + label){display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;grid-template-rows:1fr 1fr;row-gap:0}
    .row:has(label + label) button{grid-row:1/3}
    .row:has(label + label) label{grid-column:2}
    .divider{margin:0 3px}
    .lcd-top,.foot{padding:2px 7px;gap:4px;min-height:38px}
    .foot{font-size:11px}.run{gap:2px}.coords{gap:7px}
    .preset{gap:5px}
    .line{gap:5px}
    .deck{--screen:clamp(291px,76cqw,360px)}
    .fields{grid-template-columns:repeat(2,minmax(0,1fr))}
    .label{font-size:10px}
    .cap button{font-size:12px}
    .panel{font-size:13px}
    wf-dot-matrix{--matrix-key-size:31px;--matrix-inset:5px}
  }
  @media (max-height:620px) {
    .glass{position:relative}
    .deck{--screen:291px}
  }
  @container (max-width:365px) {
    .run span,.divider{display:none}
    nav button{min-width:28px}nav svg{width:16px}
    .cap button{padding:3px}
  }
`
