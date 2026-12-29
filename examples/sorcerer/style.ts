import { css } from 'lit'
import { fittings, bankStyle, cabinet } from '@sorcerersimulator/sdk/finish'
export const sorcererStyles = css`
${fittings}
:host{display:block;position:relative;isolation:isolate;height:100dvh;width:100%;overflow:hidden;--gold:#f3ce8f;--aqua:#ffda8a;--tint:218 36%;--blur:15px;--rim:.3;--sheen:.15;--opacity:.97;--radius:9px;--ui-radius:5px;--dial-size:60px;color:#f6edd8;font:14px/1.4 system-ui,sans-serif}
sorcerer-view,.veil{position:absolute;inset:0}
.veil{background:linear-gradient(#040816cb 0,transparent 23%,transparent 68%,#060917ea 100%),radial-gradient(ellipse at center,transparent 40%,#01041099);pointer-events:none}
nav,.hud,.compass,.actionbar,.partybar,.aim,.story,.notice{position:absolute}
nav{z-index:8;top:10px;left:12px;right:12px;display:flex;align-items:center;gap:4px;pointer-events:none}
nav>*{pointer-events:auto}
nav button,.actionbar button,.partybar button,.notice button{color:#ffe6b7;padding:8px 12px;min-height:41px;gap:7px}
nav button:hover,.actionbar button:hover,.partybar button:hover,nav button[aria-pressed=true],.notice button:hover{border-color:#ffda8a;background:#3a3330}
nav button:disabled,.sheet button:disabled{opacity:.48;cursor:default}
nav strong{font:600 clamp(18px,2vw,25px) Georgia,serif;padding:0 14px 0 5px;color:#ffe1ab;text-shadow:0 2px 7px #000}
nav .spacer{flex:1}
nav button{font-size:13px;padding:5px 10px;--icon-size:23px}
.hud{left:23px;top:80px;text-shadow:0 1px 4px black;pointer-events:none;max-width:35vw;overflow-wrap:anywhere}
.hud strong{display:block;font-size:clamp(19px,2.1vw,32px);font-family:Georgia,serif;line-height:1.15;font-weight:400}
.hud small,.compass small,.aim small{font:600 11px/2 system-ui;text-transform:uppercase;color:var(--gold);letter-spacing:.16em}
.compass{top:76px;left:50%;transform:translateX(-50%);display:grid;justify-items:center;text-shadow:0 2px 4px #000}
.compass span{color:#f7d396;letter-spacing:4px;font:15px Georgia,serif}
.compass span:before,.compass span:after{content:'';display:inline-block;width:min(86px,6vw);height:1px;margin:0 12px 5px;background:linear-gradient(90deg,transparent,#d6aa64)}
.compass span:after{transform:rotate(180deg)}
.aim{top:23%;left:50%;transform:translateX(-50%);display:grid;justify-items:center;text-align:center;color:#ffebbe;text-shadow:0 2px 5px #000;font:20px Georgia,serif;pointer-events:none}
.aim progress,.sheet progress{width:150px;height:8px;accent-color:#e07658}
.story{left:50%;transform:translateX(-50%);bottom:117px;width:min(575px,75vw);font:17px/1.32 Georgia,serif;text-align:center;color:#fff3ce;text-shadow:0 1px 5px #000,0 1px 6px #000;pointer-events:none}
.story b{display:block;font-size:25px;color:#ffe298}
.actionbar{bottom:28px;left:50%;transform:translateX(-50%);display:flex;gap:5px;align-items:center;--icon-size:24px}
.actionbar button{min-width:47px;font-size:14px;padding:8px}
.actionbar .primary{color:#241709;background:linear-gradient(#ffe4a2,#c48c46);font-weight:700}
.primary:hover{filter:brightness(1.15)}
.actionbar kbd{font:10px monospace;opacity:.78}
.partybar{bottom:25px;left:20px;display:grid;gap:5px}
.partybar button{font:15px Georgia,serif;display:grid;grid-template-columns:auto auto;text-align:left;gap:4px 10px;justify-content:stretch;width:195px}
.partybar small{font:11px system-ui;text-align:right}
.partybar progress{width:100%;height:6px;grid-column:1/-1;accent-color:#80dcb1}
.partybar button[aria-pressed=true]{border-color:#f4c276}
.notice{right:16px;bottom:29px;color:#ffe0a1;text-align:right;font-size:13px;text-shadow:0 2px 5px #000}
.notice small{display:block;color:#d7dfea;font-size:11px;margin-top:6px}
.notice button{margin-left:6px}
desktop-window:not([floating]){top:70px;left:clamp(8px,17px + var(--desktop-slot)*19px,100vw - var(--window-width) - 10px);--window-height:calc(100dvh - 82px)}
desktop-window#desktop-discussion:not([floating]){left:calc(50% - min(205px,50vw - 8px));top:15%;--window-height:80dvh}
${cabinet}
${bankStyle}
nav{padding:5px 8px;border-block:1px solid #a57536;box-shadow:0 3px 9px #0009,inset 0 0 0 2px #130b07,inset 0 0 0 3px #c08c3e42;background:var(--grain),repeating-linear-gradient(2deg,#27180e2b 0 2px,#87542f17 3px 4px),linear-gradient(90deg,#261309f7,#57341df2,#24150df7);border-radius:6px}
nav button:not(.swatch){font-size:14px;padding:6px 9px;gap:6px;flex:none}
nav strong{font-variant:small-caps;letter-spacing:.025em;font-size:23px}
nav .lantern{color:#ffd889}
.actionbar,.partybar{--enamel:#265b54;--jewel:#c1ffcd}
.actionbar button:not(.swatch){font-size:15px}.actionbar{padding:6px;border-radius:7px;border:1px solid #a57c4c;background:var(--grain),linear-gradient(#4f3321,#201008);box-shadow:0 3px 14px #000b,inset 0 0 0 2px #100700}
.actionbar .primary:not(.swatch){background:linear-gradient(#f6d592,#d89c4a 55%,#b78037);color:#2b1707;text-shadow:0 1px #ffe2a78c}
.partybar button:not(.swatch){background:linear-gradient(95deg,#3c2619ed,#1e1915f5);font:16px Georgia,serif}
.partybar button[aria-pressed=true]:not(.swatch){background:linear-gradient(95deg,#173b39,#17211e);border-color:#f3ce86;color:#ffecb3}
.partybar progress,.aim progress{appearance:none;background:#130d09;border-radius:3px;box-shadow:0 0 0 1px #9d754a60;overflow:hidden}
.partybar progress::-webkit-progress-bar,.aim progress::-webkit-progress-bar{background:#130d09}
.partybar progress::-webkit-progress-value{background:linear-gradient(#96efa4,#32866c)}
.aim progress::-webkit-progress-value{background:linear-gradient(#ffae87,#be4130)}
@media(max-width:1310px){nav strong{font-size:19px}nav button:not(.swatch){padding-inline:6px}}
@media(max-width:1260px){nav button span{display:none}}
@media(max-width:670px){nav{padding:3px 4px}nav button:not(.swatch){padding-inline:4px;min-width:32px}nav .lantern{display:none}.actionbar button:not(.swatch){font-size:13px}.actionbar .primary:only-child{grid-column:1/-1}.actionbar{padding:4px}}
@media(max-width:355px){nav button:not(.swatch){min-width:28px;padding-inline:3px}}
@media(max-width:1220px){nav button span{display:none}.partybar button{width:160px}.actionbar kbd{display:none}.story{max-width:52vw}}
@media(max-width:930px){.partybar button:not([aria-pressed=true]){display:none}.partybar{bottom:96px;left:14px}.story{bottom:149px;max-width:90vw}.notice{bottom:104px}.actionbar{bottom:23px}nav .optional{display:none}nav strong{padding-right:6px}.aim{top:25%}}
@media(max-width:670px){
 nav{top:6px;left:7px;right:7px;gap:3px}nav .wide,nav strong{display:none}nav button{padding:5px 7px;min-width:35px;min-height:39px}
 .hud{left:12px;top:64px;max-width:65vw}.hud strong{font-size:20px}.hud small{font-size:10px}
 .compass{top:65px;right:12px;left:auto;transform:none}.compass span:before,.compass span:after{display:none}
 .aim{top:27%;font-size:17px}.notice{font-size:12px;bottom:125px}.notice small{font-size:10px}
 .actionbar{display:grid;grid-template-columns:repeat(4,1fr);bottom:12px;width:min(95vw,440px)}
 .actionbar button{min-width:0;min-height:43px;padding:6px;font-size:12px}.actionbar button span{display:none}
 .partybar{bottom:117px}.story{bottom:178px;font-size:15px;width:91vw}.partybar button{width:150px}
 desktop-window:not([floating]){top:58px;--window-height:calc(100dvh - 66px)}
}
@media(max-height:570px){
 .actionbar{display:flex;bottom:8px;width:auto}.actionbar button{min-width:40px}.story{bottom:58px;font-size:13px}
 .partybar,.hud,.notice small,.compass{display:none}.notice{bottom:56px;right:8px}.aim{top:16%;font-size:15px}
 desktop-window:not([floating]){top:55px;--window-height:calc(100dvh - 62px)}
}
@media(max-width:370px){nav .tiny{display:none}.actionbar button{min-width:32px}.notice{right:8px}}
`
