import { css } from 'lit'
export const sorcererStyles = css`
:host{display:block;position:relative;isolation:isolate;height:100dvh;width:100%;overflow:hidden;--gold:#f3ce8f;--aqua:#ffda8a;--tint:218 36%;--blur:15px;--rim:.3;--sheen:.15;--opacity:.97;--radius:9px;--ui-radius:5px;--dial-size:60px;color:#f6edd8;font:14px/1.4 system-ui,sans-serif}
sorcerer-view,.veil{position:absolute;inset:0}
.veil{background:linear-gradient(#040816cb 0,transparent 23%,transparent 68%,#060917ea 100%),radial-gradient(ellipse at center,transparent 40%,#01041099);pointer-events:none}
nav,.hud,.compass,.actionbar,.partybar,.aim,.story,.notice{position:absolute}
nav{z-index:8;top:10px;left:12px;right:12px;display:flex;align-items:center;gap:4px;pointer-events:none}
nav>*{pointer-events:auto}
nav button,.actionbar button,.partybar button,.notice button{background:linear-gradient(#273446ec,#0b121eeb);border:1px solid #9380659c;color:#ffe6b7;box-shadow:inset 0 0 0 2px #0a0d1855,0 3px 7px #0005;padding:8px 12px;min-height:41px;gap:7px}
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
.story{left:50%;transform:translateX(-50%);bottom:111px;width:min(575px,75vw);font:17px/1.32 Georgia,serif;text-align:center;color:#fff3ce;text-shadow:0 1px 5px #000,0 1px 6px #000;pointer-events:none}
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
.sheet{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr);container-type:inline-size;padding:15px;color:#e1e3de;background:linear-gradient(130deg,#213346,#0d1622 80%);line-height:1.4;overflow-wrap:anywhere}
.sheet[data-app=magic],.sheet[data-app=spellbook]{background:linear-gradient(145deg,#372946,#10182b)}
.sheet[data-app=realm],.sheet[data-app=world]{background:linear-gradient(145deg,#203e37,#0e1c28)}
.sheet[data-app=discussion],.sheet[data-app=inventory]{background:linear-gradient(145deg,#342c2c,#101727)}
.sheet b,.sheet strong{color:#ffdc99}
.sheet b{font:600 19px Georgia,serif}
.sheet p,.sheet small{color:#c3d1dc;margin:0;display:block;font-size:13px}
.sheet button{border:1px solid #bdc6da40;background:#ecf5ff0c;min-height:39px;padding:7px 9px}
.sheet button:enabled:hover,.sheet button[aria-pressed=true]{color:#ffdc99;border-color:#cca673;background:#fbeac319}
.sheet .entry,.sheet .row,.sheet .dial-field{display:flex;gap:8px;align-items:center}
.sheet .row{flex-wrap:wrap}
.sheet .row>*{flex:1}
.sheet .entry>span{flex:1;text-align:left}
.sheet label{min-width:0;display:grid;gap:5px;font-size:13px;color:#d5dfeb}
.sheet label::first-letter{text-transform:uppercase}
.sheet .pair,.plan,.tools{display:grid;align-items:end;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.sheet select,.sheet input{width:100%;min-width:0;min-height:37px;color:#faf1d8;font-size:15px;background:#0e1723;border:1px solid #98846591;border-radius:4px;padding:6px 8px}
.sheet .warning{background:#62272e;color:#ffe5ac;padding:9px}
.sheet .plan{grid-template-columns:minmax(0,1fr) 184px;align-items:start}
.sheet .tools{gap:4px}
.sheet .tools button{font-size:13px;padding:5px;min-height:34px;text-transform:capitalize}
creature-portrait{width:52px;max-width:100%}
@container(max-width:495px){.sheet .plan{grid-template-columns:1fr}.sheet .tools{grid-template-columns:repeat(4,minmax(0,1fr))}.sheet .tools button{font-size:12px}}
@container(max-width:325px){.sheet .tools{grid-template-columns:repeat(3,minmax(0,1fr))}.sheet .pair{grid-template-columns:1fr}}
@media(max-width:1220px){nav button span{display:none}.partybar button{width:160px}.actionbar kbd{display:none}.story{max-width:52vw}}
@media(max-width:930px){.partybar button:not([aria-pressed=true]){display:none}.partybar{bottom:96px;left:14px}.story{bottom:149px;max-width:90vw}.notice{bottom:104px}.actionbar{bottom:23px}nav .optional{display:none}nav strong{padding-right:6px}.aim{top:25%}}
@media(max-width:670px){
 nav{top:6px;left:7px;right:7px;gap:3px}nav .wide,nav strong{display:none}nav button{padding:5px 7px;min-width:35px;min-height:39px}
 .hud{left:12px;top:61px;max-width:65vw}.hud strong{font-size:20px}.hud small{font-size:10px}
 .compass{top:62px;right:12px;left:auto;transform:none}.compass span:before,.compass span:after{display:none}
 .aim{top:27%;font-size:17px}.notice{font-size:12px;bottom:125px}.notice small{font-size:10px}
 .actionbar{display:grid;grid-template-columns:repeat(4,1fr);bottom:12px;width:min(95vw,440px)}
 .actionbar button{min-width:0;min-height:43px;padding:6px;font-size:12px}.actionbar button span{display:none}
 .partybar{bottom:117px}.story{bottom:175px;font-size:15px;width:91vw}.partybar button{width:150px}
 desktop-window:not([floating]){top:58px;--window-height:calc(100dvh - 66px)}
}
@media(max-height:570px){
 .actionbar{display:flex;bottom:8px;width:auto}.actionbar button{min-width:40px}.story{bottom:58px;font-size:13px}
 .partybar,.hud,.notice small,.compass{display:none}.notice{bottom:56px;right:8px}.aim{top:16%;font-size:15px}
 desktop-window:not([floating]){top:55px;--window-height:calc(100dvh - 62px)}
}
@media(max-width:370px){nav .tiny{display:none}.actionbar button{min-width:32px}.notice{right:8px}}
`
