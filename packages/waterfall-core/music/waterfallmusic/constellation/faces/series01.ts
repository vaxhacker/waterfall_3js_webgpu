import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  catchwater: p => html`
    <section class="s01-cast" style="
      --accent:#dcff43;--hull:#0e3235;--light:#f3ff9a;--seam:#568476;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;color:#f1fff4;
      background:linear-gradient(165deg,#225447,#0a222a 45%,#123939)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 5px;
        background:repeating-linear-gradient(-60deg,var(--accent) 0 5px,transparent 5px 9px) bottom/100% 3px no-repeat">
        <svg aria-hidden="true" viewBox="0 0 54 32" style="width:11%;max-width:48px;fill:var(--accent)">
          <path d="M1 5 15 13Q36 -4 53 16 35 36 15 19L1 28 6 16Z"/>
          <path d="m20 10 4 8 4-11m3 0 4 10 2-9" fill="#103333"/>
          <circle cx="44" cy="14" r="2.5" fill="#103333"/>
          <path d="M35 21v6a4 4 0 0 0 8 0l-3 1" stroke="#ff8c68" stroke-width="2" fill="none"/>
        </svg>
        <span style="flex:1 1 140px;font:italic 950 clamp(17px,5.4cqi,29px)/1.04 system-ui;
          color:var(--accent);letter-spacing:-.04em;text-transform:uppercase;overflow-wrap:anywhere">${p.name}</span>
        ${p.power}
      </div>
      ${p.notice}
      ${p.programs}
      ${p.art}
      ${p.dials('scale mute', 'dial')}
      ${p.performance}
      <div role="group" aria-label="Companion notes" style="--accent:#ff936b;--light:#ffd5aa;--hull:#163433;
        padding:4px 3px 2px;border-top:2px solid var(--accent)">
        <div style="color:var(--accent);font:800 11px var(--letter);letter-spacing:.14em;padding:2px 5px 5px">COMPANION</div>
        ${p.dials('pair chooseB', 'slide')}
        ${p.dials('intervalA intervalB', 'rail')}
      </div>
      <div role="group" aria-label="Strike" style="--accent:#64f3df;--light:#c0fff2">
        ${p.dials('velocity vary', 'dial')}
        ${p.dials('gate randomGate')}
      </div>
      <div role="group" aria-label="Delay" style="--accent:#ff9dd6;--light:#ffd7ee;--hull:#1b2e37">
        ${p.dials('delay randomDelay dry')}
      </div>
      ${p.inlet}
      ${p.outlets}
      <div style="display:flex;justify-content:flex-end;padding:3px 6px;
        background:repeating-linear-gradient(90deg,#8fe4c8 0 1px,transparent 1px 7px) left center/55% 5px no-repeat">
        ${p.brand}
      </div>
    </section>`,

  negspace: p => html`
    <section class="s01-neon" style="
      --accent:#d1aaff;--hull:#231832;--light:#efddff;--seam:#7e598f;
      --letter:system-ui,sans-serif;--legend:650 12px var(--letter);color:#fff4ff;
      display:grid;grid-template-columns:minmax(0,1fr);gap:9px;
      background:radial-gradient(ellipse 75% 220px at 40% 0,#52244c,transparent),#160f22">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:3px 6px">
        ${p.power}
        ${p.brand}
      </div>
      <div style="display:flex;align-items:center;justify-content:center;gap:3%;color:#ffa9cf;padding:2px 0 7px">
        <i aria-hidden="true" style="flex:1;border-block:1px solid #ff80b8;padding:2px"></i>
        <span style="text-align:center;font:italic 900 clamp(18px,6.4cqi,35px)/1.1 system-ui;
          letter-spacing:.03em;text-transform:uppercase;color:#ffe3f3;overflow-wrap:anywhere;
          text-shadow:0 1px #fa448d,0 0 6px #ff558f,0 0 17px #ff54877a">${p.name}</span>
        <i aria-hidden="true" style="flex:1;border-block:1px solid #ff80b8;padding:2px"></i>
      </div>
      ${p.notice}
      <div role="group" aria-label="Kick mask response" style="--accent:#ff7caf;--light:#ffd7e8;--hull:#35162d">
        ${p.dials('sidechain density', 'dial')}
      </div>
      ${p.art}
      ${p.dials('octave span shift')}
      ${p.programs}
      <div style="display:flex;flex-wrap:wrap;gap:7px">
        <div role="group" aria-label="Velocity range" style="flex:1 1 210px;max-width:100%;padding-inline-start:6px;--accent:#ff85b7;--light:#ffcede;border-left:2px solid var(--accent)">
          ${p.dials('soft hard')}
        </div>
        <div role="group" aria-label="Gate range" style="flex:1 1 210px;max-width:100%;padding-inline-start:6px;--accent:#72f4da;--light:#d3fff7;border-left:2px solid var(--accent)">
          ${p.dials('short long')}
        </div>
      </div>
      <div style="--hull:#0f2329;--accent:#79f4db;--light:#cefdf5;padding:5px 3px;background:#0d1e23">
        <div style="font:700 11px monospace;letter-spacing:.17em;color:var(--accent);padding:3px 6px 6px">RHYTHM WEIGHTS</div>
        ${p.dials('sixteenth eighth quarter dotted', 'rail')}
      </div>
      ${p.performance}
      ${p.inlet}
      ${p.outlets}
    </section>`,

  mouthriver: p => html`
    <section class="s01-choir" style="
      --accent:#ffbd65;--hull:#401d31;--light:#ffe4a2;--seam:#985354;
      --letter:Georgia,serif;--legend:700 13px var(--letter);color:#fff4db;
      display:grid;grid-template-columns:minmax(0,1fr);row-gap:6px;
      background:radial-gradient(ellipse at 50% -5%,#9a3d4b,transparent 36%),linear-gradient(#481426,#260f25 75%,#411728)">
      <div style="text-align:center;padding:15px 6px 9px;
        background:radial-gradient(circle,#fffadd 1px,#f8bd64 2px,transparent 3px) top/14px 10px repeat-x">
        <span style="color:#ffedbe;font:italic bold clamp(24px,8.2cqi,45px)/1.1 Georgia,serif;
          text-shadow:0 2px #842834,0 4px #3a0f24;overflow-wrap:anywhere">${p.name}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;
        padding:6px;border-block:1px solid #e8a56980;background:#311529">
        ${p.brand}
        ${p.power}
      </div>
      ${p.notice}
      ${p.programs}
      ${p.inlet}
      ${p.dials('span')}
      ${p.art}
      <div role="group" aria-label="Voice and filter" style="--hull:#271929;--accent:#86e7d5;--light:#cdfff8;
        background:var(--hull);padding:5px;display:grid;grid-template-columns:minmax(0,1fr);gap:5px">
        ${p.dials('bend wheel', 'rail')}
        ${p.dials('resonance $level', 'dial')}
      </div>
      <div role="group" aria-label="Syllable envelope" style="padding:4px 0;border-bottom:3px double #efa970">
        ${p.dials('length slide', 'dial')}
        ${p.dials('attack release')}
      </div>
      ${p.performance}
      ${p.outlets}
    </section>`,

  icesieve: p => html`
    <section class="s01-fizz" style="
      --accent:#86eeff;--hull:#092a48;--light:#ddfbff;--seam:#497e9c;
      --letter:system-ui,sans-serif;--legend:650 12px var(--letter);color:#eefaff;
      display:grid;grid-template-columns:minmax(0,1fr);gap:6px;
      background:linear-gradient(153deg,#235e83,#0b2f50 36%,#081e36 68%,#155879)">
      <div style="padding:6px 6px 8px;display:flex;align-items:center;gap:5px 8px;flex-wrap:wrap;
        background:radial-gradient(circle at 1% 15%,#f7ffff,transparent 30%),linear-gradient(160deg,#e5fbff,#82dfff);
        border-radius:3px 20px 3px 14px;box-shadow:inset 0 -3px #5cb7d2">
        <span style="color:#0b3458;flex:1 1 145px;font:italic 950 clamp(19px,6.5cqi,35px)/1 system-ui;
          letter-spacing:-.045em;overflow-wrap:anywhere;text-shadow:1px 2px 0 #fff">${p.name}</span>
        <svg aria-hidden="true" viewBox="0 0 32 40" style="width:8%;max-width:32px;fill:#fff8;stroke:#116284;stroke-width:1.6">
          <circle cx="10" cy="28" r="8"/><circle cx="23" cy="16" r="5"/><circle cx="11" cy="6" r="3"/>
          <path d="M20 31h9m-4.5-4.5v9" stroke="#db464e" stroke-width="3"/>
        </svg>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      <div role="group" aria-label="Sieve input" style="border-top:1px solid #8ddefd">
        ${p.dials('trim amount', 'dial')}
      </div>
      ${p.art}
      <div role="group" aria-label="Spectral shifts" style="--accent:#ffce74;--light:#fff0c5;--hull:#143355">
        ${p.dials('pitch shift')}
      </div>
      <div role="group" aria-label="Character and return" style="padding:0 3px 5px;border-bottom:2px dotted #8ad5f4">
        ${p.dials('drive $level', 'rail')}
      </div>
      ${p.programs}
      ${p.outlets}
      ${p.performance}
      <div style="display:flex;justify-content:center;color:#d4faff;padding:4px">${p.brand}</div>
    </section>`,

  manymouths: p => html`
    <section class="s01-diner" style="
      --accent:#7af2d2;--hull:#0d3437;--light:#cdfbea;--seam:#57837a;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);color:#fff4cf;
      display:grid;grid-template-columns:minmax(0,1fr);row-gap:6px;
      background:linear-gradient(115deg,#24534c,#0b3030 33%,#103638)">
      <div style="display:flex;gap:6px;align-items:center;text-align:center;padding:6px 0;
        background:linear-gradient(#b4e1d7,#fff6d5 28%,#e0e9df 55%,#afc5bc 58%,#d1e9d8)">
        <span aria-hidden="true" style="flex:1 1 10%;padding:2px;border-block:4px double #a3374f"></span>
        <span style="flex:0 1 auto;overflow-wrap:anywhere;letter-spacing:-.025em;color:#6d1831;
          text-shadow:1px 1px #fffce8;font:italic 900 clamp(22px,7.1cqi,36px)/1 Georgia,serif">${p.name}</span>
        <span aria-hidden="true" style="flex:1 1 10%;padding:2px;border-block:4px double #a3374f"></span>
      </div>
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:0 3px">
        ${p.power}
        <div style="flex:1 1 175px;max-width:100%">${p.dials('division')}</div>
      </div>
      ${p.notice}
      ${p.inlet}
      ${p.art}
      <div role="group" aria-label="Output motion" style="--accent:#ffdd88;--light:#ffedbc;
        background:#112d2e;border-block:3px double #d6d2aa;padding:5px">
        ${p.dials('glide $level', 'dial')}
      </div>
      ${p.outlets}
      ${p.performance}
      <div style="background:#301c25;--hull:#40252c;--accent:#ffe6ac;--seam:#a87969;
        padding:9px 5px 5px;border-top:4px double #e2c197">
        ${p.programs}
        <div style="display:flex;align-items:center;gap:4%;justify-content:center;padding:8px 2px 4px">
          <span aria-hidden="true" style="flex:1;padding:4px;background:repeating-conic-gradient(#f5ddb6 0 25%,#713244 0 50%) left/16px 16px"></span>
          ${p.brand}
          <span aria-hidden="true" style="flex:1;padding:4px;background:repeating-conic-gradient(#f5ddb6 0 25%,#713244 0 50%) left/16px 16px"></span>
        </div>
      </div>
    </section>`,

  mistcell: p => html`
    <section class="s01-mist" style="
      --accent:#7ce7de;--hull:#113443;--light:#bbfff3;--seam:#387485;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);color:#e9feff;
      display:grid;grid-template-columns:minmax(0,1fr);row-gap:8px;
      background:linear-gradient(90deg,#85e9e408 1px,transparent 1px) 0 0/16px 16px,
        linear-gradient(#85e9e408 1px,transparent 1px) 0 0/16px 16px,#082834">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:9px;padding:5px 3px">
        <svg viewBox="0 0 40 30" aria-hidden="true" style="width:12%;max-width:39px;fill:#79e8dd">
          <path d="M0 0h8v8H0zm22 0h8v8h-8zM11 11h8v8h-8zM0 22h8v8H0z"/>
          <path d="M33 11h7v8h-7zM22 22h8v8h-8z" fill="#ffb779"/>
          <path d="m26 11 4 4-4 4-4-4z" fill="#fff"/>
        </svg>
        <span style="flex:1 1 109px;font:700 clamp(17px,5.6cqi,30px)/1.1 var(--letter);
          letter-spacing:.08em;color:#d6fff8;text-transform:uppercase;overflow-wrap:anywhere">${p.name}</span>
        ${p.power}
      </div>
      ${p.notice}
      ${p.inlet}
      <div role="group" aria-label="Cycles" style="display:flex;flex-wrap:wrap;gap:5px">
        <div style="flex:1 1 170px;max-width:100%;border-top:3px solid var(--accent)">${p.dials('cycleA', 'dial')}</div>
        <div style="flex:1 1 170px;max-width:100%;--accent:#ffb779;--light:#ffe2b7;border-top:3px solid var(--accent)">${p.dials('cycleB', 'dial')}</div>
      </div>
      ${p.art}
      ${p.dials('layers drift seed')}
      ${p.programs}
      <div role="group" aria-label="Pitch and voicing" style="--hull:#102738;border-left:3px solid #85d7fc;padding-inline-start:6px">
        ${p.dials('root chord order mono')}
      </div>
      <div role="group" aria-label="Note articulation" style="--accent:#ffc185;--light:#ffe8c3;--hull:#1e3744">
        ${p.dials('accent gate ghost', 'dial')}
      </div>
      ${p.performance}
      ${p.outlets}
      <div style="display:flex;justify-content:flex-start;padding:2px 3px">${p.brand}</div>
    </section>`,

  watershed: p => html`
    <section class="s01-watershed" style="
      --accent:#5ae4df;--hull:#1b252c;--light:#a4fff6;--seam:#435b64;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);color:#eef5f8;
      display:grid;grid-template-columns:minmax(0,1fr);gap:5px;
      background:linear-gradient(100deg,#1e292f,#11191f 55%,#192328)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:6px 4px">
        <div style="flex:1 1 155px">
          <span style="display:block;color:#83fdf1;font:800 clamp(20px,6.9cqi,33px)/1 system-ui;
            letter-spacing:.015em;text-transform:uppercase;overflow-wrap:anywhere">${p.name}</span>
          <svg viewBox="0 0 160 15" style="display:block;width:100%;max-width:270px;fill:none;stroke-width:1.6" aria-hidden="true">
            <path d="M0 8h5Q12 -2 19 8T33 8 47 8H54" stroke="#64e0de"/>
            <path d="m56 8 7-5 14 10 14-10 7 5h7" stroke="#a7c9d4"/>
            <path d="M108 8h7V3h12v10h12V3h12v5h9" stroke="#ff839d"/>
          </svg>
        </div>
        ${p.brand}
        ${p.power}
      </div>
      ${p.notice}
      ${p.inlet}
      <div role="group" aria-label="Stack and articulation" style="display:grid;align-items:start;gap:5px;
        grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr))">
        ${p.dials('stack spread', 'dial')}
        ${p.dials('stride gate')}
      </div>
      ${p.art}
      <div role="group" aria-label="Oscillator modulation" style="background:#0d1419;border-left:2px solid #5ae4df;padding:4px">
        ${p.dials('fromA fromC', 'rail')}
        ${p.dials('fm tap sync')}
        ${p.dials('ring')}
      </div>
      <div role="group" aria-label="Effect chain" style="--accent:#ff8ca3;--light:#ffc9d0;--hull:#27232d;--seam:#814c5a;
        padding:4px;border-left:2px solid var(--accent);background:var(--hull)">
        ${p.dials('route')}
        ${p.dials('drive tone echo $level', 'dial')}
      </div>
      ${p.outlets}
      ${p.performance}
      ${p.programs}
    </section>`,

  tinharp: p => html`
    <section class="s01-harp" style="
      --accent:#ffc16f;--hull:#15353b;--light:#ffe0a4;--seam:#896e47;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);color:#fff4dc;
      display:grid;grid-template-columns:minmax(0,1fr);row-gap:7px;
      background:radial-gradient(ellipse at 50% 15%,#20464d,transparent 60%),#0c242c">
      <div style="padding:7px 3px;text-align:center;border-block:3px double #d59958;
        background:repeating-linear-gradient(1deg,#fec58909 0 1px,transparent 1px 5px),linear-gradient(100deg,#49291f,#643728,#402720)">
        <span style="display:block;text-align:center;font:700 clamp(21px,6.8cqi,36px)/1.15 Georgia,serif;
          color:#ffe1a0;letter-spacing:.04em;font-variant:small-caps;overflow-wrap:anywhere;
          text-shadow:0 2px 1px #230f0a">${p.name}</span>
        <div style="display:flex;align-items:center;justify-content:center;gap:9px;margin-top:5px">
          <i aria-hidden="true" style="flex:1;padding:5px;background:repeating-linear-gradient(#d3a476 0 1px,transparent 1px 3px)"></i>
          ${p.brand}
          <i aria-hidden="true" style="flex:1;padding:5px;background:repeating-linear-gradient(#d3a476 0 1px,transparent 1px 3px)"></i>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:0 3px">
        ${p.power}
        <div style="flex:1 1 182px;max-width:100%">${p.inlet}</div>
      </div>
      ${p.notice}
      ${p.dials('blend band', 'dial')}
      ${p.dials('scale transpose')}
      ${p.art}
      <div role="group" aria-label="Stroke" style="--accent:#86e3cd;--light:#d0ffec;--seam:#417972">
        ${p.dials('rate vary strum')}
        ${p.dials('spacing ring shine delay', 'dial')}
      </div>
      ${p.programs}
      <div role="group" aria-label="Springs and output" style="--hull:#352723;--seam:#875d3e;
        padding:4px 0;border-block:1px solid #ba8d57;background:#432c23">
        ${p.dials('spread space $level', 'dial')}
      </div>
      ${p.performance}
      ${p.outlets}
    </section>`,
}
