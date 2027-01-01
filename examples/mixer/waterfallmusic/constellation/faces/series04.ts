import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  sunbreak: p => html`
    <section class="s04motel" style="
      --hull:#102e3a;--seam:#487577;--light:#fff1c0;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      background:linear-gradient(170deg,#1b4550,#102736 48%,#152c36);padding:6px 0">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px 12px;flex-wrap:wrap;padding:0 5px">
        ${p.power}
        <div style="flex:1 1 135px;min-width:0;text-align:right;color:#fff1bb;font:italic 800 clamp(19px,6.6cqi,32px)/1.05 Georgia,serif;
          text-shadow:1px 2px #b54341,2px 3px #571c33;overflow-wrap:anywhere">${p.name}</div>
      </div>
      <div style="margin:7px 0 5px;padding:6px 4px 0;
        background:linear-gradient(111deg,#fc846c 0 26%,transparent 26% 27%,var(--accent) 27% 66%,transparent 66% 67%,#8eead2 67%) top/100% 3px no-repeat">
        ${p.inlet}${p.notice}
      </div>
      <div role="group" aria-label="Harmony" style="--accent:#8ff1d4;--light:#b9fff1;--hull:#113441">
        ${p.dials('root scale')}
      </div>
      ${p.art}
      <div style="padding:4px 0 7px;background:linear-gradient(#0d1e2d,#1f3644);border-bottom:2px solid #f3a667">
        ${p.dials('perform', 'slide')}
        ${p.performance}
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px 12px;padding:8px 4px 2px">
        <div style="flex:1 1 290px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
      ${p.outlets}
    </section>`,

  glaciermill: p => html`
    <style>
      .s04mill { --hull:#10282f;--seam:#48676a;--light:#bcfff4;--letter:ui-monospace,monospace;
        --legend:600 12px var(--letter);background:linear-gradient(115deg,#15363a,#0d2029 50%,#183338);padding-block:6px }
      .s04mill .s04bench {display:flex;flex-wrap:wrap;gap:0 4px}
      .s04mill .s04bench > div:has(> div) {flex:1 1 318px;min-width:0;margin-top:6px}
      .s04mill .s04bank:has(> div)::before {content:attr(aria-label);display:block;padding:4px 3px 5px;
        border-top:3px double var(--seam);color:var(--light);font:700 11px var(--letter);
        letter-spacing:.13em;text-transform:uppercase}
      .s04mill .s04filter:has(> div) {border-top:3px solid var(--accent)}
    </style>
    <section class="s04mill">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;padding:2px 5px 7px;
        background:repeating-linear-gradient(118deg,transparent 0 4px,#86e8d940 4px 7px) bottom/100% 3px no-repeat">
        <div style="flex:1 1 145px;min-width:0;font:900 clamp(17px,5.3cqi,26px)/1.08 var(--letter);color:var(--light);
          text-transform:uppercase;letter-spacing:-.04em;overflow-wrap:anywhere">${p.name}</div>
        ${p.brand}
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:6px 3px">
        ${p.power}
        <div style="flex:1 1 165px;min-width:0">${p.dials('$level')}</div>
      </div>
      ${p.inlet}${p.notice}${p.programs}
      <div role="group" aria-label="Grain feed" style="margin-top:6px">${p.dials('rate size spray stereo', 'dial')}</div>
      ${p.art}
      <div class="s04bank" role="group" aria-label="Scan &amp; rate">
        ${p.dials('scan curve velocity response track jitter')}
      </div>
      <div class="s04bank" role="group" aria-label="Contour" style="--hull:#30252c;--light:#ffdfc5;--accent:#ffb28e">
        ${p.dials('shape spike', 'dial')}
        ${p.dials('flux mute residual')}
      </div>
      <div class="s04bench">
        <div class="s04bank" role="group" aria-label="Movement" style="--hull:#172e42;--accent:#98d5ff;--light:#cae9ff">
          ${p.dials('period lfo wander', 'dial')}
        </div>
        <div class="s04bank" role="group" aria-label="Frequency modulation" style="--hull:#222c36;--light:#ffeeb0;--accent:#ffe18f">
          ${p.dials('frequency fm fmEnv', 'dial')}
        </div>
      </div>
      <div class="s04bank" role="group" aria-label="Envelope" style="margin-top:6px">
        ${p.dials('attack decay sustain release', 'rail')}
      </div>
      <div class="s04bench">
        <div class="s04filter" role="group" aria-label="Filter A">
          ${p.dials('modeA')}
          ${p.dials('cutoffA qA envA', 'dial')}
        </div>
        <div class="s04filter" role="group" aria-label="Filter B" style="--hull:#172e42;--accent:#98d5ff;--light:#cae9ff">
          ${p.dials('modeB')}
          ${p.dials('cutoffB qB envB', 'dial')}
        </div>
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  threeweirs: p => html`
    <section class="s04circus" style="
      --hull:#301825;--seam:#905246;--light:#ffe9b5;--letter:Georgia,serif;--legend:bold 13px var(--letter);
      background:linear-gradient(105deg,#401821,#27141f 54%,#441824)">
      <div style="text-align:center;padding:9px 6px 7px;overflow-wrap:anywhere;
        font:900 clamp(20px,6.6cqi,34px)/1.12 var(--letter);text-shadow:0 2px #710f2c,0 3px #2c101a;
        color:var(--light);border-bottom:3px double #c89357;
        background:radial-gradient(circle,#ffe2a0 1.4px,transparent 2px) top/14px 6px repeat-x,linear-gradient(100deg,#721029,#a32738,#70102b)">
        ${p.name}
      </div>
      <div style="padding:7px 4px">${p.programs}</div>
      ${p.inlet}${p.notice}
      <div style="display:flex;align-items:center;gap:5px 9px;flex-wrap:wrap;padding:5px 3px 7px">
        <div style="flex:1 1 176px;min-width:0">${p.dials('clock')}</div>
        ${p.power}
      </div>
      ${p.art}
      ${p.dials('dry wet output', 'rail')}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:7px 4px;border-top:3px double #b98855">
        ${p.brand}
        <div style="flex:1 1 175px;min-width:0">${p.dials('$level', 'slide')}</div>
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  sprayglass: p => html`
    <style>
      .s04disco {--hull:#251532;--seam:#875682;--light:#ffd1e7;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
        background:radial-gradient(ellipse at 16% 0%,#4c214a,transparent 45%),linear-gradient(170deg,#1a1028,#241731 70%,#13112a)}
      .s04disco .s04prism {display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 9px}
      .s04disco .s04prism > div {flex:1 1 155px;min-width:0;border-top:2px solid var(--accent)}
      .s04disco .s04silk {display:block;font:italic 800 12px var(--letter);letter-spacing:.15em;
        padding:6px 3px;color:var(--light);text-transform:uppercase}
    </style>
    <section class="s04disco">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;padding:6px;
        background:linear-gradient(117deg,#eb91cf22 15%,transparent 15% 35%,#ee9d8022 35% 52%,#85e7f022 52% 60%,transparent 60%)">
        ${p.brand}${p.power}
      </div>
      <div style="color:#ffe2f8;font:italic 950 clamp(21px,7cqi,35px)/1 var(--letter);letter-spacing:-.045em;
        text-shadow:-1px 2px #b14592,1px -1px #588998;padding:5px 3px 10px;overflow-wrap:anywhere;text-transform:uppercase">
        ${p.name}
      </div>
      ${p.inlet}${p.notice}
      ${p.dials('$level')}
      ${p.art}
      <div class="s04prism" role="group" aria-label="Grain controls">
        <div style="--accent:#ffb374;--light:#ffdeb6">${p.dials('delay', 'dial')}</div>
        <div>${p.dials('pitch', 'dial')}</div>
        <div style="--accent:#78edf4;--light:#adf7ff">${p.dials('size', 'dial')}</div>
      </div>
      ${p.dials('recycle')}
      ${p.programs}
      <div style="display:flex;flex-wrap:wrap;gap:4px 10px;margin:4px 0">
        <div style="flex:1 1 238px;min-width:0;--hull:#2b1831;--accent:#ffb374;--light:#ffcd99">
          <span class="s04silk">Echo</span>
          ${p.dials('echo voices repeats', 'slide')}
        </div>
        <div style="flex:1 1 238px;min-width:0;--hull:#191e38;--accent:#78edf4;--light:#adf7ff">
          <span class="s04silk">Mix</span>
          ${p.dials('smear send duck', 'slide')}
        </div>
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  ricochet: p => html`
    <style>
      .s04skip {--hull:#101925;--light:#b4f7ff;--seam:#36595f;--letter:ui-monospace,monospace;
        --legend:600 12px var(--letter);background:
        linear-gradient(#36555e33 1px,transparent 1px) 0 0/20px 20px,
        linear-gradient(90deg,#36555e33 1px,transparent 1px) 0 0/20px 20px,#0f1420}
      .s04skip .s04impact {display:flex;gap:6px;flex-wrap:wrap;margin:7px 0}
      .s04skip .s04impact > div {min-width:0;flex:1 1 230px;padding-left:3px;border-left:2px solid var(--accent)}
      .s04skip .s04step {font:700 11px var(--letter);text-transform:uppercase;color:var(--light);
        padding:3px 5px 5px;letter-spacing:.13em}
    </style>
    <section class="s04skip">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:6px 4px">
        <div style="flex:1 1 140px;min-width:0;font:italic 900 clamp(22px,8cqi,36px)/1 system-ui,sans-serif;
          text-transform:uppercase;letter-spacing:-.06em;color:var(--accent);overflow-wrap:anywhere">${p.name}</div>
        ${p.power}
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;padding:6px 3px;
        background:repeating-linear-gradient(-48deg,#73e8ea 0 6px,transparent 6px 10px) top/100% 2px no-repeat">
        <div style="flex:1 1 275px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
      ${p.notice}
      <div role="group" aria-label="Launch order">${p.dials('emitters launch interval')}</div>
      ${p.art}
      <div style="--accent:#b8eb6c;--light:#e4ffba;--hull:#18252b;margin-top:5px" role="group" aria-label="Flight">
        ${p.dials('speed scatter seed', 'dial')}
      </div>
      <div class="s04impact">
        <div>
          <div class="s04step">Collisions</div>
          ${p.dials('edge edgeNotes bounces')}
        </div>
        <div style="--accent:#ffae70;--light:#ffd1ae;--hull:#271e29">
          <div class="s04step">Notes</div>
          ${p.dials('grid root scale')}
        </div>
      </div>
      <div role="group" aria-label="Impact mappings" style="--hull:#251d36;--accent:#e4a4ff;--light:#f3d5ff">
        ${p.dials('pitch accent duration')}
      </div>
      <div style="margin-top:9px;background:#0d1720;border-top:1px dashed var(--seam);padding:4px 0">
        ${p.inlet}${p.performance}
      </div>
      ${p.outlets}
    </section>`,

  tributary: p => html`
    <section class="s04tribe" style="
      --hull:#18232b;--light:#ffcd8b;--seam:#445760;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      background:linear-gradient(145deg,#303840,#171e24 33%,#242b32)">
      <div style="display:flex;align-items:baseline;gap:6px 14px;flex-wrap:wrap;padding:7px 4px 10px;
        background:repeating-linear-gradient(to right,#ffa137 0 calc(6.25% - 3px),transparent calc(6.25% - 3px) 6.25%) bottom/100% 4px no-repeat">
        <div style="font:800 clamp(19px,6.6cqi,29px)/1.1 var(--letter);letter-spacing:.07em;color:var(--accent);
          text-transform:uppercase;overflow-wrap:anywhere;margin-right:auto">${p.name}</div>
        ${p.brand}
      </div>
      <div style="padding:5px 3px;background:#151c22">${p.inlet}${p.notice}</div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:6px 3px">
        ${p.power}
        <div style="min-width:0;flex:1 1 270px">${p.programs}</div>
      </div>
      <div style="border-inline-start:4px solid var(--accent);margin:5px 0">
        ${p.dials('seed', 'slide')}
      </div>
      ${p.art}
      <div role="group" aria-label="Note translation" style="margin:7px 0;--hull:#132629;--light:#c1f9e8;--accent:#8cd6cc;
        border-inline-start:4px solid var(--accent)">
        ${p.dials('shift scale')}
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  cinderpool: p => html`
    <style>
      .s04pool {--hull:#2a1c1b;--seam:#866343;--light:#ffe6b9;--letter:Georgia,serif;
        --legend:bold 13px var(--letter);background:linear-gradient(135deg,#472a22,#241b1a 66%,#44251d)}
      .s04pool .s04felt {--hull:#103831;--accent:#93efd5;--light:#c3ffe9;--seam:#4b8071;background:
        radial-gradient(ellipse at 50% 0,#205042,transparent),#132d29;padding:6px 3px}
      .s04pool .s04inlay {display:flex;gap:10px;align-items:center;justify-content:center;
        color:#f6c686;font:bold 12px var(--letter);letter-spacing:.14em;text-transform:uppercase;padding:6px 0}
      .s04pool .s04inlay::before,.s04pool .s04inlay::after {content:'';flex:1;border-top:1px solid #a57245}
    </style>
    <section class="s04pool">
      <div style="display:flex;align-items:center;justify-content:center;gap:6px 12px;flex-wrap:wrap;
        padding:8px 4px;background:linear-gradient(112deg,#10332e,#164339 70%,#133831);border-bottom:3px double #cf975d">
        <div style="flex:1 1 175px;min-width:0;font:italic bold clamp(19px,6cqi,30px)/1.1 var(--letter);
          color:#fff2ce;text-shadow:0 2px #061815;overflow-wrap:anywhere">${p.name}</div>
        ${p.power}
      </div>
      <div style="margin:6px 4px">${p.inlet}${p.notice}</div>
      <div role="group" aria-label="Draw">
        ${p.dials('cards voices', 'dial')}
        ${p.dials('seed life')}
      </div>
      ${p.art}
      ${p.dials('density pitch travel size', 'dial')}
      <div class="s04inlay">Mix</div>
      <div class="s04felt">
        ${p.dials('width color room echo', 'dial')}
        ${p.dials('$level')}
      </div>
      <div style="padding:8px 4px 6px">${p.programs}</div>
      <div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;
        font-size:11px;color:var(--accent);padding-bottom:7px">
        <span aria-hidden="true">◆</span>${p.brand}<span aria-hidden="true">◆</span>
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  spincycle: p => html`
    <section class="s04orbit" style="
      --hull:#101c2b;--seam:#466172;--light:#ffe5b0;--letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      background:radial-gradient(circle at 8% 2%,#233f50,transparent 35%),linear-gradient(#0d1727,#0d1c26)">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px 14px;padding:10px 5px;
        background:repeating-radial-gradient(circle at 0 100%,transparent 0 14px,#78c2c02e 14px 15px,transparent 15px 30px)">
        ${p.power}
        <div style="flex:1 1 165px;min-width:0;color:#ffe6b3;font:600 clamp(17px,5cqi,24px)/1.16 var(--letter);
          letter-spacing:.055em;overflow-wrap:anywhere;text-align:right">${p.name}</div>
      </div>
      ${p.notice}${p.inlet}
      <div role="group" aria-label="Orbit reference" style="border-block:1px solid var(--seam)">
        ${p.dials('body motion reference')}
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:6px 3px;
        --hull:#142b37;--accent:#94e0ca;--light:#c0fff4">
        <div style="min-width:0;flex:1 1 175px">${p.dials('span')}</div>
        <div style="min-width:0;flex:2 1 310px">${p.dials('multiply divide', 'dial')}</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;padding:6px 3px;border-block:1px solid var(--seam)">
        ${p.brand}
        <div style="min-width:0;flex:1 1 295px">${p.programs}</div>
      </div>
      <div role="group" aria-label="Tap geometry" style="margin:6px 0">
        ${p.dials('phase spread', 'dial')}
        ${p.dials('warp quantize')}
      </div>
      <div style="--hull:#192636;--accent:#adbffd;--light:#d4dfff;
        background:linear-gradient(90deg,#ffd177 25%,#94e0ca 25% 50%,#ff8a7b 50% 75%,#adbffd 75%) top/100% 3px no-repeat;padding-top:4px">
        ${p.dials('$level', 'slide')}
        ${p.outlets}
      </div>
      ${p.performance}
    </section>`,
}
