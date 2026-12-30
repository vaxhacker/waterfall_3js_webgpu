import { css } from 'lit'
import { fittings, bankStyle, cabinet } from '@sorcerersimulator/sdk/finish'

export const sorcererStyles = css`
${fittings}
:host {
  display:block;position:relative;isolation:isolate;height:100dvh;width:100%;overflow:hidden;
  --gold:#f3ce8f;--aqua:#ffda8a;--tint:218 36%;--blur:15px;--rim:.3;--sheen:.15;--opacity:.97;
  --radius:9px;--ui-radius:5px;--dial-size:60px;color:#f6edd8;font:14px/1.4 system-ui,sans-serif;
  --edge:max(12px,env(safe-area-inset-left),env(safe-area-inset-right));
  --bar-top:max(10px,env(safe-area-inset-top));--readings:calc(var(--bar-top) + 66px);
  --foot:max(24px,env(safe-area-inset-bottom));
}
${cabinet}
${bankStyle}
sorcerer-view,.veil {position:absolute;inset:0}
.veil {
  pointer-events:none;
  background:linear-gradient(#05070ae0,transparent 26% 68%,#060812ed),
    radial-gradient(ellipse at center,transparent 43%,#02040b85);
}
desktop-window:not([floating]) {
  top:calc(var(--readings) - 4px);left:clamp(8px,17px + var(--desktop-slot)*19px,100vw - var(--window-width) - 10px);
  --window-height:calc(100dvh - var(--readings) - 6px);
}
desktop-window#desktop-discussion:not([floating]) {left:calc(50% - min(205px,50vw - 8px));top:15%;--window-height:80dvh}
.sheet progress {width:150px;height:8px;accent-color:#e07658}
.sheet button:disabled {opacity:.48}

/* Both rails use the same walnut stock and recessed brass pins. */
nav,.actionbar {
  display:flex;align-items:center;gap:5px;padding:6px 14px;
  border:1px solid #a67a41;border-top-color:#dab173;border-radius:7px;
  box-shadow:0 2px #120900,0 5px 13px #000a,inset 0 0 0 2px #190e06,inset 0 0 0 3px #cf904458;
  background:var(--grain),linear-gradient(#d0904e30,transparent 12% 75%,#070302a6),
    repeating-linear-gradient(2deg,#27180e2b 0 2px,#87542f17 3px 4px),
    linear-gradient(90deg,#281609fa,#53331ef7 40%,#381d10f7 80%,#20120bfd);
}
nav:after,.actionbar:before,.actionbar:after {
  content:'';width:7px;height:7px;border-radius:50%;box-shadow:0 -1px 1px #0d0601,0 1px #bc8748;
  background:linear-gradient(48deg,transparent 40%,#271206 45% 55%,transparent 60%),
    radial-gradient(at 35% 25%,#fff0ba,#aa7539 50%,#2e180a);
}
nav {
  position:absolute;z-index:8;top:var(--bar-top);left:var(--edge);right:var(--edge);
  padding:5px 8px;pointer-events:none;
}
nav>* {pointer-events:auto}
nav strong {
  padding:0 14px 0 4px;color:#ffe1ab;text-shadow:0 2px 2px #1a0b07;
  font:600 small-caps 23px/1 Georgia,serif;letter-spacing:.025em;
}
nav button:not(.swatch) {min-height:41px;min-width:41px;gap:6px;padding:5px 9px;--icon-size:23px}
nav button span {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
nav .spacer {flex:1}
nav .lantern {color:#ffd889}
nav button:disabled {opacity:.48}
nav button:enabled:active,.deck button:enabled:active {translate:0 1px}
nav instrument-menu {--desk-panel-color:#21170ffb;--desk-text:#d9c49f}

/* Leave the full height of the central aisle clear, even with a target. */
.hud,.compass,.aim,.notice {
  position:absolute;pointer-events:none;text-shadow:0 1px 2px #020203,0 2px 6px #000,0 0 12px #000;
  font-variant-numeric:tabular-nums;
}
.hud {left:calc(var(--edge) + 11px);top:calc(var(--readings) + 6px);width:31vw}
.hud strong {display:block;font:clamp(21px,2.1vw,32px)/1.15 Georgia,serif;color:#fff3d8}
.hud small,.aim small {
  display:block;font:600 11px/1.9 system-ui;text-transform:uppercase;color:var(--gold);letter-spacing:.14em;
}
.hud strong,.hud small,.aim span,.partybar span,.spell span {
  overflow:hidden;white-space:nowrap;text-overflow:ellipsis;
}
.compass {
  top:var(--readings);right:calc(var(--edge) + 6px);display:flex;align-items:center;
  filter:drop-shadow(0 3px 4px #000b);
}
.compass div {
  display:grid;text-align:center;min-width:106px;margin-right:-26px;padding:5px 28px 5px 11px;
  background:var(--grain),linear-gradient(110deg,#1a3535,#0b1716);
  border:1px solid #b8894d;border-radius:14px 0 0 14px;
  box-shadow:inset 0 0 0 2px #160d05,inset 0 0 0 3px #ad814862;
}
.compass span {color:#ffdf9c;font:small-caps 20px/1.22 Georgia,serif;letter-spacing:.035em}
.compass small {color:#b7f1dc;font:600 12px/1.55 system-ui;letter-spacing:.08em}
.compass svg {width:clamp(88px,7.6vw,112px)}
.needle {transform:rotate(var(--bearing));transform-box:view-box;transform-origin:center}
@media(prefers-reduced-motion:no-preference) {
  .needle {transition:transform var(--travel) cubic-bezier(.32,.07,.2,1.22)}
}
.aim {
  top:calc(var(--readings) + 7px);left:50%;transform:translateX(-50%);width:min(28vw,270px);
  text-align:center;color:#ffebbe;font:21px/1.25 Georgia,serif;
}
.aim span {display:block}
.aim progress {display:block;width:78%;height:8px;margin:5px auto 2px}
.aim:before {
  content:'';position:absolute;inset:-12px -10%;z-index:-1;pointer-events:none;
  background:radial-gradient(ellipse,#090606d9 5%,transparent 71%);
}
.notice {
  bottom:calc(var(--foot) + 6px);right:calc(var(--edge) + 10px);
  max-width:19vw;text-align:right;font:17px/1.25 Georgia,serif;color:#ffe8ac;
}
.notice div {display:flex;align-items:center;justify-content:flex-end;gap:5px;--icon-size:20px}
.notice svg {width:19px}
.notice small {display:block;margin-top:4px;font:12px/1.4 system-ui;color:#e1ddcf}
.notice small.warning {color:#ffcf95}

/* The roster sits beside the controls on desktop and above them on phones. */
.deck {
  position:absolute;inset:auto var(--edge) var(--foot);display:flex;flex-direction:column;
  align-items:center;gap:18px;pointer-events:none;
}
.deck button,.story {pointer-events:auto}
.deck button small {-webkit-user-select:none;user-select:none}
.story {
  background:radial-gradient(ellipse,#090606bb,transparent 72%);width:min(575px,52vw);max-height:16dvh;
  overflow:auto;overflow-wrap:anywhere;scrollbar-width:thin;text-align:center;text-wrap:balance;
  color:#fff3ce;text-shadow:0 1px 3px #000,0 1px 6px #000,0 0 10px #000;font:18px/1.35 Georgia,serif;
}
.story b {display:block;font-size:25px;color:#ffe298}
.partybar {
  position:absolute;left:8px;bottom:0;display:grid;gap:6px;width:clamp(175px,18vw,225px);
}
.partybar button:not(.swatch) {
  display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;min-height:46px;gap:6px;
  padding:6px 10px;font:17px/1.15 Georgia,serif;text-align:left;
  background:var(--grain),linear-gradient(110deg,#463124f7,#1e1611f5 76%);
}
.partybar button[aria-pressed=true]:not(.swatch) {
  background:var(--grain),linear-gradient(110deg,#17483e,#0f211efc);
  border-color:#f3ce86;color:#ffecb3;box-shadow:inset 0 0 0 2px #0c0805,0 2px 6px #000a;
}
.partybar span:before {
  content:'';display:inline-block;width:7px;height:7px;margin:0 8px 2px 2px;rotate:45deg;
  background:#190f0a;box-shadow:0 0 0 1px #aa814c,0 0 0 2px #180e09;
}
.partybar button[aria-pressed=true] span:before {
  background:radial-gradient(at 20% 20%,white,#7ff8c8 62%,#053e38);
  box-shadow:0 0 0 1px #eabe72,0 0 7px #95ffda;
}
.partybar small {
  display:grid;grid-template-columns:minmax(0,1fr);gap:3px;text-align:center;
  color:#d2ffe0;font:600 11px/1.4 system-ui;
}
.partybar .mana {color:#cbe6ff}
.partybar progress {width:100%;height:6px}
.partybar progress,.aim progress {
  --liquid:linear-gradient(#bcffd2,#46b77b 48%,#126048);
  appearance:none;background:#130d09;border-radius:2px;border:0;
  box-shadow:0 0 0 1px #080504,0 0 0 2px #b28a535e;overflow:hidden;
}
.partybar .mana progress {--liquid:linear-gradient(#cff4ff,#6ea9ed 48%,#3552a0)}
.aim progress {--liquid:linear-gradient(#ffc094,#db6144 48%,#962e28)}
.partybar progress::-webkit-progress-bar,.aim progress::-webkit-progress-bar {background:#130d09}
.partybar progress::-webkit-progress-value,.aim progress::-webkit-progress-value {background:var(--liquid)}
.partybar progress::-moz-progress-bar,.aim progress::-moz-progress-bar {background:var(--liquid)}
.actionbar {max-width:56vw;--icon-size:24px;padding-inline:7px}
.actionbar:before,.actionbar:after {flex:none;margin:0 2px}
.actionbar:after {rotate:90deg}
.actionbar button:not(.swatch) {min-height:44px;min-width:58px;padding:6px 9px;gap:6px;font-size:16px}
.actionbar kbd {
  padding:2px 4px;color:#f8dda8;border-radius:3px;background:#0d0b097d;
  box-shadow:inset 0 1px 2px #0c0703,0 1px #d6b5844d;font:600 11px/1.1 system-ui;
}
.actionbar button.primary:enabled {
  background:linear-gradient(#ffebaf,#eab357 52%,#c58b3c);color:#2b1707;
  padding-inline:14px;flex:none;font-weight:bold;text-shadow:0 1px #ffe2a78c;white-space:nowrap;
}
.primary kbd {background:#543319;color:#ffe9bb}
.actionbar .spell:not(.swatch) {min-width:90px;color:#ffdfb6;--enamel:#6b4086;--jewel:#efc7ff}
.spell span {max-width:130px}
.spell .compact,.step small {display:none}

@media(max-width:1340px) {
  nav strong {font-size:19px;padding-right:6px}
  nav button:not(.swatch) {padding-inline:6px;font-size:14px}
}
@media(max-width:1200px) {
  nav button span {display:none}
  .actionbar kbd {display:none}
  .actionbar button:not(.swatch) {min-width:46px;padding-inline:8px}
  .actionbar button.primary:enabled {padding-inline:9px}
}
@media(max-width:930px) {
  :host {--foot:max(14px,env(safe-area-inset-bottom))}
  nav .optional {display:none}
  .deck {gap:9px}
  .partybar {
    position:static;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));
    width:min(100%,585px);gap:5px;
  }
  .partybar button:not(.swatch) {
    grid-template-columns:repeat(2,minmax(0,1fr));padding:4px 6px 6px;gap:2px 6px;text-align:center;
    font-size:15px;min-height:51px;
  }
  .partybar span {grid-column:1/-1}
  .partybar small {font-size:10px}
  .partybar progress {height:5px}
  .notice {top:calc(var(--readings) + 59px);bottom:auto;left:calc(var(--edge) + 11px);text-align:left;max-width:32vw;font-size:15px}
  .notice div {justify-content:flex-start;--icon-size:17px;gap:3px}
  .notice small:not(.warning) {display:none}
  .actionbar {max-width:100%}
  .story {width:min(575px,95%);font-size:16px}
}
@media(max-width:800px) {
  nav strong {display:none}
  nav button:not(.swatch) {flex:1}
}
@media(max-width:740px) {
  .compass {right:var(--edge)}
  .compass svg {width:78px}
  .compass div {min-width:95px}
  .compass span {font-size:17px}
  .aim {top:calc(var(--readings) + 96px);width:min(66vw,242px);font-size:18px}
  .aim small {font-size:10px}
  .hud,.notice {width:calc(100% - 180px);max-width:none;left:calc(var(--edge) + 4px)}
}
@media(max-width:590px) {
  :host {
    --edge:max(8px,env(safe-area-inset-left),env(safe-area-inset-right));
    --bar-top:max(6px,env(safe-area-inset-top));--readings:calc(var(--bar-top) + 55px);
  }
  nav {gap:3px;padding:3px 4px}
  nav:after,nav .spacer,nav .lantern,nav .wide {display:none}
  nav button:not(.swatch) {padding:4px 2px;min-width:0;min-height:40px;--icon-size:21px}
  .hud {top:calc(var(--readings) + 3px)}
  .hud,.notice {width:calc(100% - 161px)}
  .hud small {font-size:10px;letter-spacing:.07em}
  .hud strong {font-size:20px}
  .notice {top:calc(var(--readings) + 49px);font-size:14px}
  .compass svg {width:72px}
  .compass div {padding:4px 24px 4px 7px;min-width:86px;margin-right:-23px}
  .compass small {font-size:11px}
  .actionbar {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:5px;width:min(100%,440px)}
  .actionbar button:not(.swatch) {min-width:0;font-size:15px;padding:5px;gap:4px}
  .actionbar .spell:not(.swatch) {min-width:0;--icon-size:21px}
  .actionbar:before,.actionbar:after,.spell span {display:none}
  .spell .compact {display:inline-block}
  .actionbar button:only-child {grid-column:1/-1}
  .story {font-size:15px}
}
@media(max-width:370px) {
  nav .tiny {display:none}
  .hud small {font-size:9px;letter-spacing:.035em}
  .partybar button:not(.swatch) {padding-inline:4px}
}
@media(max-width:590px) and (min-height:571px), (max-width:499px) {
  .actionbar button.step {flex-direction:column;gap:2px;padding:4px 1px}
  .step small {display:block;font:500 10px/1.1 system-ui;white-space:nowrap}
}
@media(max-height:570px) {
  :host {--foot:max(8px,env(safe-area-inset-bottom))}
  .deck {gap:5px}
  .story {font-size:14px;max-height:12dvh}
  .story b {font-size:17px}
  .compass svg {width:62px}
  .compass div {padding-block:3px}
  .notice {top:calc(var(--readings) + 53px);bottom:auto;left:calc(var(--edge) + 4px);text-align:left;font-size:13px}
  .notice div {justify-content:flex-start}
  .notice small:not(.warning) {display:none}
  .hud {top:var(--readings);left:calc(var(--edge) + 4px)}
  .hud strong {font-size:20px}
  .aim {font-size:16px}
}
@media(max-height:500px), (max-height:570px) and (min-width:500px) {
  .partybar {display:none}
}
@media(max-height:570px) and (min-width:500px) {
  .aim {top:var(--readings);width:28vw}
  .hud,.notice {width:31vw}
  .actionbar {display:flex;width:auto}
  .actionbar button:not(.swatch) {min-width:42px}
  .actionbar .spell:not(.swatch) {min-width:68px}
}
@media(max-height:455px) {
  .actionbar button:not(.swatch) {min-height:40px}
  .aim {top:var(--readings);width:31vw}
  .hud,.notice {width:31vw}
}
@media(max-height:455px) and (max-width:499px) {
  .compass div {display:none}
  .aim {left:55%;width:35vw}
  .aim small {letter-spacing:.01em}
}
`
