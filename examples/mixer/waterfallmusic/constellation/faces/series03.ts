import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  foamreader: p => html`
    <section class="s03-foam" style="--accent:#a2eed2;--hull:#173f37;--light:#fff5d5;--seam:#598776;
      --letter:'Trebuchet MS',sans-serif;--legend:700 12px var(--letter);display:grid;grid-template-columns:minmax(0,1fr);
      gap:7px;background:linear-gradient(#29554c,#113830 44%,#102b28);color:var(--light);border-radius:20px 20px 6px 6px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px 3px">
        ${p.power}
        <span style="font:italic 900 clamp(19px,5cqi,28px)/1 var(--letter);letter-spacing:-.04em;
          color:#fff0bf;overflow-wrap:anywhere;text-shadow:1px 2px #102822">${p.name}</span>
        <i aria-hidden="true" style="flex:1;padding:8px 0;background:repeating-linear-gradient(#092a24 0 2px,#719180 2px 3px,transparent 3px 5px)"></i>
      </div>
      <div role="group" aria-label="Weather map" style="padding:0 6px">${p.dials('texture seed detail', 'dial')}</div>
      ${p.art}
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:2px 6px 8px;border-bottom:3px double #88ac95">
        <b style="font:700 11px var(--letter);letter-spacing:.14em;color:#ffda87;padding-inline:5px">DRIFT</b>
        <div style="min-width:0;flex:1 1 224px;--accent:#ffda87">${p.dials('east south', 'dial')}</div>
      </div>
      ${p.programs}
      ${p.inlet}
      ${p.notice}
      ${p.performance}
      ${p.outlets}
      <div style="justify-self:center;padding:2px 0 8px">${p.brand}</div>
    </section>`,

  fishladder: p => html`
    <section class="s03-fish" style="--accent:#ff987e;--light:#fff2ce;--hull:#163549;--seam:#637f89;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);color:var(--light);background:#112e40;
      display:grid;grid-template-columns:minmax(0,1fr);gap:6px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 8px;
        background:linear-gradient(115deg,#b74633 0 3%,#ff937c 3% 5%,#ffe3a4 5% 6%,#174b5b 6%);border-top:4px solid #ff9071">
        <span style="flex:2 1 135px;padding-left:7%;font:italic bold clamp(22px,6cqi,34px)/1 var(--letter);
          overflow-wrap:anywhere;text-shadow:2px 2px #122d3b">${p.name}</span>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <div style="flex:1 1 155px;min-width:0;--accent:#ffdc86">${p.dials('division')}</div>
        <div style="flex:2 1 219px;min-width:0">${p.programs}</div>
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding:2px 4px 8px;border-bottom:2px dashed #6599a3">
        <div role="group" aria-label="Key" style="flex:1 1 155px;min-width:0;border-top:4px solid #ff987e">
          ${p.dials('root scale')}
        </div>
        <div role="group" aria-label="Range" style="flex:1 1 155px;min-width:0;--accent:#83d6d1;border-top:4px solid var(--accent)">
          ${p.dials('bottom octaves')}
        </div>
      </div>
      ${p.performance}
      ${p.outlets}
      <div style="display:flex;align-items:center;gap:8px;padding:5px">
        <i aria-hidden="true" style="flex:1;border-top:3px solid #ffe4aa;border-bottom:5px solid #f78064"></i>
        ${p.brand}
      </div>
    </section>`,

  cavern: p => html`
    <section class="s03-cavern" style="--hull:#162d2f;--accent:#83dbc5;--light:#e6fff4;--seam:#416369;
      --letter:system-ui,sans-serif;--legend:650 12px var(--letter);color:var(--light);
      display:grid;grid-template-columns:minmax(0,1fr);background:#0d1f22;gap:8px">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:9px;
          background:radial-gradient(#0009 1px,transparent 1.6px) 0 0/5px 5px,#294145;padding:8px">
        ${p.brand}
        <span style="flex:1 1 126px;text-align:right;font:900 clamp(15px,4cqi,22px)/1.1 var(--letter);
          letter-spacing:.05em;color:#ffcd90;text-transform:uppercase;text-shadow:0 2px #101b1d;overflow-wrap:anywhere">${p.name}</span>
      </div>
      ${p.inlet}
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding-left:6px">
        ${p.power}
        <div style="flex:1 1 155px;min-width:0">${p.dials('cone capsule')}</div>
      </div>
      ${p.art}
      ${p.dials('span feedback $level', 'dial')}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;border-left:4px solid #edb16e;padding:4px 6px;background:#302d28;
          --hull:#332e29;--seam:#80684a;--accent:#ffcd90">
        <b style="font:800 11px var(--letter);letter-spacing:.11em;color:var(--accent)">KNOCK</b>
        <div style="flex:1 1 155px;min-width:0">${p.dials('knocks strength')}</div>
      </div>
      ${p.outlets}
      ${p.programs}
      ${p.performance}
      ${p.notice}
    </section>`,

  highmist: p => html`
    <section class="s03-mist" style="--accent:#fca6e5;--hull:#281b3b;--light:#fff0ff;--seam:#755588;
      --letter:'Trebuchet MS',sans-serif;--legend:600 12px var(--letter);color:var(--light);
      background:radial-gradient(ellipse at top,#48214b,transparent 48%),linear-gradient(#19152f,#251739 65%,#17152a);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px">
      <div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;padding:9px 6px 4px">
        <span style="font:italic bold clamp(26px,7cqi,41px)/1.1 Georgia,serif;letter-spacing:-.05em;
          text-align:center;overflow-wrap:anywhere;color:#fff4c0;text-shadow:0 0 5px #ed638a,0 0 15px #ed3490">${p.name}</span>
        ${p.power}
      </div>
      ${p.art}
      ${p.inlet}
      <div role="group" aria-label="Room" style="display:flex;flex-wrap:wrap;gap:4px;border-top:2px solid #ffcb97;--accent:#ffd69f">
        <div style="flex:1 1 155px;min-width:0">${p.dials('pre size', 'dial')}</div>
        <div style="flex:1 1 155px;min-width:0">${p.dials('decay diffuse', 'dial')}</div>
      </div>
      <div style="padding:5px 3px;background:linear-gradient(90deg,#ff75cf20,#a278f330);border-radius:12px">
        ${p.programs}
      </div>
      <div role="group" aria-label="Shimmer" style="border-top:2px solid var(--accent)">
        ${p.dials('pitch mod shimmer', 'rail')}
      </div>
      <div style="--hull:#20203c;--accent:#bcbeff">${p.dials('damp width $level')}</div>
      ${p.performance}
      ${p.outlets}
      ${p.notice}
      <div style="display:flex;align-items:center;justify-content:center;gap:8px;padding-bottom:8px">
        <i aria-hidden="true" style="flex:1;border-top:3px double #aa82ca"></i>
        ${p.brand}
        <i aria-hidden="true" style="flex:1;border-top:3px double #aa82ca"></i>
      </div>
    </section>`,

  rill: p => html`
    <section class="s03-rill" style="--hull:#0e3036;--accent:#52e6de;--light:#d8fbff;--seam:#316970;
      --letter:system-ui,sans-serif;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:6px;color:var(--light);background:#081c23">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:9px;padding:6px 8px">
        <span style="flex:1;color:var(--accent);font:italic 800 clamp(22px,5cqi,32px)/1 var(--letter);
          letter-spacing:-.055em;overflow-wrap:anywhere">${p.name}</span>
        ${p.brand}
        ${p.power}
      </div>
      ${p.programs}
      <div role="group" aria-label="Trigger wave" style="border-left:4px solid var(--accent);padding-left:4px">
        <div style="font:700 11px monospace;color:var(--accent);padding:3px 5px;letter-spacing:.15em">● TRIGGER</div>
        ${p.dials('surge rise ripple', 'dial')}
      </div>
      ${p.art}
      <div role="group" aria-label="Pitch wave" style="--accent:#ffcb74;--hull:#332d24;--seam:#796443;--light:#fff1d8;
          border-right:4px solid var(--accent);padding-right:4px">
        <div style="text-align:right;font:700 11px monospace;color:var(--accent);padding:3px 5px;letter-spacing:.15em">PITCH ◆</div>
        ${p.dials('drift shift fold', 'dial')}
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;--accent:#ffcb74">
        ${p.dials('root scale octaves')}
        ${p.dials('spread color')}
      </div>
      ${p.inlet}
      ${p.notice}
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;background:#132a33;padding:6px">
        <div role="group" aria-label="Velocity">
          ${p.dials('soft loud bend', 'rail')}
        </div>
        <div role="group" aria-label="Gate and polyphony" style="--accent:#d2dceb;--hull:#1b2b36">
          ${p.dials('duration hold voices')}
        </div>
      </div>
      ${p.performance}
      ${p.outlets}
    </section>`,

  frosthold: p => html`
    <section class="s03-frost" style="--accent:#ff78be;--light:#ffe9f6;--hull:#241d2b;--seam:#704664;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);background:#171d24;color:#edf4ff;gap:5px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;padding:6px;gap:7px;background:#242b34">
        ${p.power}
        <i aria-hidden="true" style="flex:1;padding:7px 0;background:repeating-linear-gradient(90deg,#ff78be 0 4px,transparent 4px 7px)"></i>
        <span style="text-transform:uppercase;font:800 clamp(16px,4cqi,23px)/1 var(--letter);
          overflow-wrap:anywhere;letter-spacing:.12em">${p.name}</span>
      </div>
      ${p.inlet}
      <div role="group" aria-label="Slice timing" style="--hull:#19292a;--seam:#43615b;--accent:#a1e894;--light:#e8ffeb">
        ${p.dials('interval scan spacing')}
      </div>
      ${p.art}
      <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;background:#241d2b">
        <div style="flex:3 1 482px;min-width:0">${p.dials('holes scatter blur', 'rail')}</div>
        <div style="flex:1 1 153px;min-width:0">${p.dials('seed', 'dial')}</div>
      </div>
      ${p.programs}
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:5px;
          border-top:1px solid #92d889;--accent:#a1e894;--light:#e8ffeb;--hull:#19292a;--seam:#43615b">
        ${p.brand}
        <div style="flex:1 1 160px;min-width:0">${p.dials('decay $level')}</div>
      </div>
      ${p.outlets}
      ${p.performance}
      ${p.notice}
    </section>`,

  foreverfalls: p => html`
    <style>
      .s03-falls:has([data-key=voices] option[value="1"]:checked) .channel:has([data-key=interval],[data-key=dropoff]),
      .s03-falls:has([data-key=voices] option[value="0"]:checked) .channel:has([data-key=toneInterval],[data-key=toneDropoff]) {display:none}
    </style>
    <section class="s03-falls" style="--hull:#1a3037;--accent:#80ecdb;--light:#e5fffb;--seam:#476d71;
      --letter:Georgia,serif;--legend:600 13px var(--letter);display:grid;grid-template-columns:minmax(0,1fr);gap:8px;
      background:linear-gradient(155deg,#25363b,#101e24 45%,#132c32);color:var(--light)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 8px 0">
        ${p.power}
        <span style="font:italic 500 clamp(23px,6cqi,34px)/1.1 var(--letter);letter-spacing:-.035em;
          color:#ffce8d;overflow-wrap:anywhere">${p.name}</span>
      </div>
      ${p.inlet}
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid #49726f;padding-bottom:7px">
        <div style="flex:1 1 152px;min-width:0">${p.dials('toneCard voices pitch')}</div>
        ${p.brand}
      </div>
      ${p.notice}
      ${p.art}
      <div style="--accent:#ffbd68;--light:#ffe8c6;--hull:#2c3030;--seam:#886c45;
          padding:5px 0 0;background:linear-gradient(135deg,#ffbd68 25%,transparent 26%) 0 0/14px 8px repeat-x">
        ${p.dials('rate interval dropoff toneInterval toneDropoff', 'dial')}
      </div>
      ${p.outlets}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px 6px 9px">
        <div style="flex:2 1 205px;min-width:0">${p.programs}</div>
        <div style="flex:1 1 155px;min-width:0">${p.dials('gain $level', 'rail')}</div>
      </div>
      ${p.performance}
    </section>`,

  knobcreek: p => html`
    <section class="s03-creek" style="--accent:#ffb454;--hull:#252c33;--light:#ffe0ad;--seam:#786350;
      --letter:'Trebuchet MS',sans-serif;--legend:700 12px var(--letter);color:var(--light);background:#151d25;
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:7px;
          background:linear-gradient(#3e3730,#282925);border-top:3px solid #b5834f">
        <span style="flex:1 1 112px;overflow-wrap:anywhere;font:900 clamp(16px,4cqi,23px)/1 var(--letter);
          text-transform:uppercase;letter-spacing:.035em;text-shadow:0 2px #18191a">${p.name}</span>
        <div style="flex:2 1 156px;min-width:0">${p.dials('cycle')}</div>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.programs}
      ${p.art}
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:#1c2832;padding:4px;
          --hull:#182f35;--light:#d8fff8;--accent:#59e1c2;--seam:#45756d">
        <div style="flex:2 1 176px;min-width:0">${p.dials('phase sample')}</div>
        <div style="flex:3 1 234px;min-width:0">${p.dials('squeeze skew bend', 'dial')}</div>
      </div>
      <div role="group" aria-label="Signal blend" style="--accent:#ff9388;--light:#ffdfda;--hull:#362829;--seam:#814e49">
        ${p.dials('motion osc combine', 'rail')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:3px double #a9baff;
          padding:6px;--accent:#a9baff;--light:#e1e7ff;--seam:#646c91;--hull:#1e263c">
        ${p.brand}
        <div style="flex:1 1 155px;min-width:0">${p.dials('$level')}</div>
      </div>
      ${p.outlets}
      ${p.notice}
      ${p.performance}
    </section>`,
}
