import { css } from 'lit'

/** Shared brass fittings. Hosts can change the enamel and the stones independently. */
export const fittings = css`
  button:not(.swatch),.cast-key {
    color:#f9e8c7;font-family:Georgia,'Times New Roman',serif;font-size:15px;letter-spacing:.016em;
    border:1px solid #997144;border-top-color:#d1a768;border-bottom-color:#563518;border-radius:4px;
    text-shadow:0 1px 1px #100600;background:
      linear-gradient(100deg,#ffdc8b09,transparent 52%,#0002),
      linear-gradient(#63503b 0,#382e26 11%,#2d241e 40%,#211b17 92%,#3c2e1b 100%);
    box-shadow:0 2px #100a06,0 3px 4px #06030190,inset 0 0 0 2px #15090680,inset 0 0 0 3px #ffe39512;
    min-width:0;overflow-wrap:anywhere;cursor:pointer;touch-action:manipulation;
  }
  button:not(.swatch):enabled:hover,.cast-key:hover{color:#fff2cf;filter:brightness(1.13);border-color:#efcc83}
  button:not(.swatch):enabled:active,button:not(.swatch)[aria-pressed=true]{
    color:var(--jewel,#acf4cc);border-color:#e2bc79;
    background:linear-gradient(#0006,#0001),linear-gradient(115deg,var(--enamel,#266252),#14110f);
    box-shadow:0 1px #c5995f44,inset 0 2px 6px #070300cb,inset 0 0 0 2px #150b06;
  }
  button:disabled{cursor:default;opacity:.58}
  button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid var(--jewel,#ffe3a8);outline-offset:2px}
  input:not([type=range]),select,textarea{
    box-sizing:border-box;width:100%;min-width:0;min-height:37px;border-radius:3px;border:1px solid #896033;
    background:linear-gradient(155deg,#0d0a08,#1e1913);box-shadow:0 1px #ffdf9238,inset 1px 2px 5px #000c;
    color:#fff1d7;padding:6px 8px;font:15px/1.35 system-ui;
  }
  input[type=color]{padding:3px;cursor:pointer}
  input[type=file]::file-selector-button{background:#49351e;color:#ffe5ad;border:1px solid #ac8654;cursor:pointer;border-radius:2px;padding:3px}
  label{color:#e8cf9f;display:grid;gap:5px;min-width:0;font:13px/1.3 system-ui}
  select option{background-color:#241a14;color:#fff1cd}
  :is(p,pre,small,strong,b,.selectable){user-select:text;-webkit-user-select:text}
  ::selection{background:#f8cd7b;color:#171008;text-shadow:none}
`

export const cabinet = css`
:host{
  --jewel:#a6f0d1;--enamel:#346659;--desk-color:#ebca87;--desk-field-bg:#241d16;--desk-field-ink:#ffefc9;
  --desk-round:4px;--desk-corner:4px;--display:Georgia,'Times New Roman',serif;--desk-title-size:18px;
  --desk-head-ink:#ffe6ae;--desk-face:#f6dfb9;--desk-ruler:1px solid #946c35;
  --desk-panel:linear-gradient(#36281b,#180f09);--desk-paper:#211912;
  --desk-control:linear-gradient(140deg,#795834,#312518 50%,#231911 80%,#684925);
  --desk-button:inset 0 0 0 1px #b58a50,inset 0 0 0 3px #140c055e,0 2px 3px #0008;
  --desk-bar:linear-gradient(#f2c78755,transparent 8%,#0001 82%,#0009),repeating-linear-gradient(2deg,#281b110a 0 2px,#e7b9730b 3px 4px),linear-gradient(105deg,#341e12,#704225 47%,#342017 88%);
  --desk-head-fill:inset 0 -2px #150701,inset 0 -3px #dbab635c;
  --desk-rim:0 0 0 1px #593a1b,0 0 0 2px #b28549,0 0 0 3px #0b0704,0 12px 36px #020305b8,inset 0 1px #f7d49399;
  --window-filter:none;--radius:7px;--tint:33 42%;--rim:.52;
  --grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='142' height='142'%3E%3Cfilter id='a'%3E%3CfeTurbulence baseFrequency='.52' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23a)' opacity='.115'/%3E%3C/svg%3E");
}
desktop-window[front]{--desk-head-ink:#ffedbf;--desk-rim:0 0 0 1px #563010,0 0 0 2px #ebbd70,0 0 0 3px #100c07,0 15px 38px #000b}
desktop-window [slot=wordmark]{font:600 18px/1.1 Georgia,serif;letter-spacing:.04em;text-shadow:0 2px 2px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
desktop-window [slot=wordmark] svg{color:#f8ce7d;flex:none}
.sheet{
  --cloth:#22363b;--enamel:#235e53;--jewel:#a8f5cb;
  display:grid;grid-template-columns:minmax(0,1fr);gap:13px;align-content:start;min-width:0;min-height:100%;
  padding:15px 20px 23px;container-type:inline-size;color:#f6e7ce;overflow-wrap:anywhere;line-height:1.43;
  background:
    linear-gradient(90deg,#140b05 0,#ae7942 1px,#4b2c17 2px,#2d160d 6px,#9b6536 7px,#170c057d 8px,transparent 12px,transparent calc(100% - 12px),#140c07a3 calc(100% - 8px),#936039 calc(100% - 7px),#492510 calc(100% - 6px),#321a0b calc(100% - 2px),#bc8f55 calc(100% - 1px),#140b05),
    var(--grain),
    radial-gradient(ellipse at 50% -20%,#fff0c512,transparent 58%),
    repeating-linear-gradient(127deg,#00000009 0 1px,transparent 1px 4px),
    linear-gradient(135deg,var(--cloth),#161412 100%);
  box-shadow:inset 0 3px 8px #0008,inset 0 -5px #1b0f0a,inset 0 -6px #a5743e;
}
.sheet[data-app=inventory],.sheet[data-app=archive],.sheet[data-app=signs],.sheet[data-app=journal],.sheet[data-app=guide]{--cloth:#593421;--enamel:#8a4e22;--jewel:#ffe0a2}
.sheet[data-app=spellbook],.sheet[data-app=magic],.sheet[data-app=icons]{--cloth:#422541;--enamel:#6b4086;--jewel:#efc7ff}
.sheet[data-app=realm],.sheet[data-app=world],.sheet[data-app=map],.sheet[data-app=plan],.sheet[data-app=script]{--cloth:#1f4137;--enamel:#206350;--jewel:#b2eac3}
.sheet[data-app=light],.sheet[data-app=forge]{--cloth:#4c2c13;--enamel:#963d19;--jewel:#ffcc76}
.sheet[data-app=tactics],.sheet[data-app=events],.sheet[data-app=discussion]{--cloth:#532325;--enamel:#90272f;--jewel:#ffb89c}
.sheet[data-app=creature],.sheet[data-app=bestiary]{--cloth:#242747;--enamel:#325672;--jewel:#a3e6f5}
.sheet[data-app=party],.sheet[data-app=heroes]{--cloth:#22354a;--enamel:#35547f;--jewel:#abdafa}
.sheet b,.sheet strong{color:#ffe2a6;font:600 18px/1.28 Georgia,serif}
.sheet strong{font-size:16px}
.sheet p,.sheet small{color:#ddcebb;display:block;font-size:13px;line-height:1.5;margin:0}
.sheet button{min-height:39px;padding:8px 11px}
.sheet .row,.sheet .entry,.sheet .duel{display:flex;gap:9px;align-items:center}
.sheet .row{flex-wrap:wrap}
.sheet .row>*{flex:1;min-width:0}
.sheet .row>relic-icon{flex:0 0 48px;--icon-size:43px;padding:3px;box-shadow:inset 0 0 9px #0007,0 0 0 1px #a17b46;background:#1b110c;border-radius:5px}
.sheet .entry>span{flex:1;text-align:left;min-width:0}
.sheet .entry>span::first-line{color:#ffe6ae;font:18px Georgia,serif}
.sheet .rehearsal{display:grid;gap:10px;min-width:0;padding:14px 12px;
  border:3px double #ac844d;background:var(--grain,none),linear-gradient(115deg,#301817,#140f0e);
  box-shadow:inset 0 1px 9px #0009,0 2px 5px #09070680}
.sheet .rehearsal>strong{color:#ffcf8f;text-align:center;font-variant:small-caps;letter-spacing:.06em;font-size:19px}
.sheet .rehearsal button{padding-inline:6px}
.sheet .orders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.sheet .entry:not(button){background:#0e0c1877;border-block:1px solid #97724392;padding:7px 8px}
.sheet label::first-letter{text-transform:uppercase}
.sheet .pair,.plan,.tools,.meters{display:grid;align-items:end;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.sheet .meters{gap:13px}
.sheet .duel{background:#190d0c87;border-block:1px solid #b68c53;padding:6px}
.sheet .duel progress{display:block;width:100%;accent-color:#f18664}
.sheet .duel div{flex:1}
.sheet .warning{background:#62272e;color:#ffe5ac;padding:9px}
.sheet .plan{grid-template-columns:minmax(0,1fr) 184px;align-items:start}
.sheet .tools{gap:5px}
.sheet .tools button{font-size:13px;padding:4px;min-height:35px;text-transform:capitalize}
.sheet .swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
.sheet .swatches button{display:grid;justify-items:center;padding:7px 2px;font:13px Georgia,serif}
.sheet .swatches i{background:radial-gradient(at 35% 25%,white 2%,var(--flame) 28%,#000 89%);height:18px;width:18px;border-radius:50%;box-shadow:0 0 0 2px #382412,0 0 0 3px #997446,0 0 10px var(--flame)}
.sheet[data-app=guide] p,.sheet[data-app=journal] p,.sheet[data-app=discussion] p{
  color:#3b2514;font:16px/1.5 Georgia,serif;padding:13px;background:var(--grain),linear-gradient(103deg,#b68d54,#edce94 6%,#f1dbab 35%,#dfbd82 90%,#bd9159);border:1px solid #956a32;box-shadow:0 3px 7px #0006,inset 0 0 8px #78451877
}
.sheet[data-app=guide] p:first-of-type:first-letter{float:left;font:44px/1 Georgia,serif;padding:0 6px 1px 0;color:#7e2420}
.sheet[data-app=archive] input[type=file]{font-size:13px}
.sheet[data-app=script]>div{outline:1px solid #916339;outline-offset:3px}
.sheet[data-app=forge] .bank,.sheet[data-app=heroes] .bank{--knob:94px}
.sheet .lamp{--knob:128px}
creature-portrait{width:58px;max-width:100%}
@container(max-width:495px){.sheet .plan{grid-template-columns:1fr}.sheet .tools{grid-template-columns:repeat(4,minmax(0,1fr))}.sheet .tools button{font-size:12px}}
@container(max-width:325px){.sheet .tools{grid-template-columns:repeat(3,minmax(0,1fr))}.sheet .pair{grid-template-columns:1fr}}
@media(max-width:420px){.sheet{padding:12px 15px 20px;gap:11px}desktop-window [slot=wordmark]{font-size:16px}}
`

export const bankStyle = css`
  .bank{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(78px,100%),1fr));align-items:start;gap:12px 6px;
    padding:14px 9px 11px;background:var(--grain,none),linear-gradient(100deg,#07060691,transparent 52%,#07060691),repeating-linear-gradient(0deg,#ffffff05 0 1px,transparent 2px 3px),#211c16;
    border-radius:5px;border:1px solid #8e6d41;box-shadow:inset 0 1px #080604,inset 0 0 0 3px #1a110b,inset 0 0 0 4px #bda06242,0 3px 5px #08030173}
  @container(max-width:355px){.bank:has(brass-dial:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr))}}
`
