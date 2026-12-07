/* Rider Toolkit — calculators for mountain bikers and e-scooter riders.
 * Plain JavaScript, no build step. All values are stored in metric units
 * and converted for display when the user picks imperial units.
 */
'use strict';

/* ---------------- Storage ---------------- */

const store = {
  get(key, defaults) {
    try {
      const raw = localStorage.getItem('rt:' + key);
      return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
    } catch {
      return { ...defaults };
    }
  },
  set(key, value) {
    try { localStorage.setItem('rt:' + key, JSON.stringify(value)); } catch { /* private mode etc. */ }
  },
  clear() {
    try {
      Object.keys(localStorage).filter(k => k.startsWith('rt:')).forEach(k => localStorage.removeItem(k));
    } catch { /* ignore */ }
  },
};

const SETTINGS_DEFAULTS = { units: 'metric', currency: guessCurrency() };
let settings = store.get('settings', SETTINGS_DEFAULTS);

function guessCurrency() {
  const lang = (navigator.language || 'en-US').toUpperCase();
  const region = lang.split('-')[1] || '';
  const map = {
    US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', NZ: 'NZD', IN: 'INR', JP: 'JPY',
    CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', ZA: 'ZAR', BR: 'BRL', MX: 'MXN',
    DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', BE: 'EUR', AT: 'EUR', IE: 'EUR',
    PT: 'EUR', FI: 'EUR', GR: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR',
  };
  return map[region] || 'USD';
}

/* ---------------- Units ---------------- */

const UNITS = {
  weight: { metric: 'kg',   imperial: 'lb',  to: v => v * 2.20462,  from: v => v / 2.20462 },
  speed:  { metric: 'km/h', imperial: 'mph', to: v => v * 0.621371, from: v => v / 0.621371 },
  dist:   { metric: 'km',   imperial: 'mi',  to: v => v * 0.621371, from: v => v / 0.621371 },
  temp:   { metric: '°C',   imperial: '°F',  to: v => v * 9 / 5 + 32, from: v => (v - 32) * 5 / 9 },
};
const imperial = () => settings.units === 'imperial';
const unitLabel = kind => (kind && UNITS[kind] ? UNITS[kind][settings.units] : '');
const toDisplay = (kind, v) => (UNITS[kind] && imperial() ? UNITS[kind].to(v) : v);
const fromDisplay = (kind, v) => (UNITS[kind] && imperial() ? UNITS[kind].from(v) : v);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v, step = 1) => Math.round(v / step) * step;
const fmt = (v, digits = 0) =>
  Number(v).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

function money(v) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency', currency: settings.currency,
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(v);
  } catch {
    return settings.currency + ' ' + fmt(v, 2);
  }
}

function duration(hours) {
  const total = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- Icons ---------------- */

const ICON = {
  gauge: '<svg viewBox="0 0 24 24"><path d="M12 13l3.5-3.5"/><path d="M4.9 19.1A9 9 0 1 1 19.1 19.1"/><circle cx="12" cy="13" r="1.2"/></svg>',
  sag: '<svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M8 7l4-4 4 4"/><path d="M8 17l4 4 4-4"/><path d="M5 10h4M5 14h4M15 10h4M15 14h4"/></svg>',
  scooter: '<svg viewBox="0 0 24 24"><circle cx="5" cy="17" r="2.5"/><circle cx="19" cy="17" r="2.5"/><path d="M7.5 17h9"/><path d="M16 4h2l1 10.5"/><path d="M15 4h4"/></svg>',
  plug: '<svg viewBox="0 0 24 24"><path d="M9 2v5M15 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
};

/* ---------------- Field builders ----------------
 * Each field is bound to a key in the tool's state via data-k.
 * Number and range inputs carry data-u (unit kind) for conversion.
 */

function numField({ k, label, unit, min, max, step = 1, hint, digits = 0 }, state) {
  const shown = round(toDisplay(unit, state[k]), step);
  const lo = round(toDisplay(unit, min), step);
  const hi = round(toDisplay(unit, max), step);
  return `
    <div class="field">
      <label for="f-${k}">${esc(label)}</label>
      <div class="input-wrap">
        <input id="f-${k}" type="number" inputmode="decimal" data-k="${k}" data-u="${unit || ''}"
          data-min="${min}" data-max="${max}" min="${lo}" max="${hi}" step="${step}"
          value="${Number(shown.toFixed(digits))}">
        <span class="unit">${esc(unitLabel(unit) || unit || '')}</span>
      </div>
      <div class="hint" data-err-for="${k}">${hint ? esc(hint) : ''}</div>
    </div>`;
}

function rangeField({ k, label, unit, min, max, step = 1, suffix }, state) {
  const shown = round(toDisplay(unit, state[k]), step);
  const lo = Math.ceil(toDisplay(unit, min));
  const hi = Math.floor(toDisplay(unit, max));
  const sfx = suffix || unitLabel(unit);
  return `
    <div class="field">
      <label for="f-${k}">${esc(label)} <span class="val" data-val="${k}">${fmt(shown)} ${esc(sfx)}</span></label>
      <input id="f-${k}" type="range" data-k="${k}" data-u="${unit || ''}" data-sfx="${esc(sfx)}"
        min="${lo}" max="${hi}" step="${step}" value="${shown}">
    </div>`;
}

function segField({ k, label, options }, state) {
  return `
    <div class="field">
      <div class="label" id="l-${k}">${esc(label)}</div>
      <div class="seg" role="group" aria-labelledby="l-${k}">
        ${options.map(([v, text]) =>
          `<button type="button" data-seg="${k}" data-v="${esc(v)}" aria-pressed="${String(state[k]) === String(v)}">${esc(text)}</button>`
        ).join('')}
      </div>
    </div>`;
}

function selectField({ k, label, options, hint }, state) {
  return `
    <div class="field">
      <label for="f-${k}">${esc(label)}</label>
      <select id="f-${k}" data-k="${k}" data-sel="1">
        ${options.map(([v, text]) =>
          `<option value="${esc(v)}" ${String(state[k]) === String(v) ? 'selected' : ''}>${esc(text)}</option>`
        ).join('')}
      </select>
      ${hint ? `<div class="hint">${esc(hint)}</div>` : ''}
    </div>`;
}

const resultBox = (label, value, unit, extra = '') => `
  <div class="result">
    <div class="k">${esc(label)}</div>
    <div class="v${String(value).length > 6 ? ' sm' : ''}">${value}</div>
    <div class="u">${esc(unit)}</div>
    ${extra ? `<div class="x">${extra}</div>` : ''}
  </div>`;

const note = text => `<div class="note">${ICON.info}<div>${text}</div></div>`;

/* ---------------- Tools ---------------- */

const TOOLS = {
  /* ---- MTB tire pressure ---- */
  tire: {
    title: 'Tire pressure',
    desc: 'MTB front and rear PSI',
    group: 'mtb',
    icon: ICON.gauge,
    defaults: { weight: 78, wheel: '29', width: '2.4', setup: 'tubeless', terrain: 'mixed', casing: 'trail' },
    fields(s) {
      return `
        <div class="card">
          ${numField({ k: 'weight', label: 'Rider weight with gear', unit: 'weight', min: 30, max: 160, hint: 'Include pack, water and shoes.' }, s)}
          <div class="row2">
            ${selectField({ k: 'wheel', label: 'Wheel size', options: [['26', '26"'], ['27.5', '27.5"'], ['29', '29"']] }, s)}
            ${selectField({ k: 'width', label: 'Tire width', options: ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.8'].map(w => [w, w + '"']) }, s)}
          </div>
        </div>
        <div class="card">
          ${segField({ k: 'setup', label: 'Setup', options: [['tubeless', 'Tubeless'], ['tubes', 'Inner tubes'], ['inserts', 'Tubeless + inserts']] }, s)}
          ${segField({ k: 'casing', label: 'Tire casing', options: [['light', 'Light / XC'], ['trail', 'Trail'], ['dh', 'Enduro / DH']] }, s)}
          ${segField({ k: 'terrain', label: 'Terrain', options: [['hardpack', 'Hardpack'], ['mixed', 'Mixed'], ['loose', 'Loose / wet'], ['rocky', 'Rocky']] }, s)}
        </div>`;
    },
    compute(s) {
      const width = parseFloat(s.width);
      let rear = 25 - (width - 2.4) * 15;          // wider tire → less pressure
      rear += (s.weight - 75) * 0.12;              // ~1.2 PSI per 10 kg
      rear += { '26': 1, '27.5': 0.5, '29': 0 }[s.wheel] ?? 0;
      rear += { tubeless: 0, tubes: 3, inserts: -1.5 }[s.setup] ?? 0;
      rear += { light: 1, trail: 0, dh: -1.5 }[s.casing] ?? 0;
      rear += { hardpack: 1.5, mixed: 0, loose: -1.5, rocky: 1 }[s.terrain] ?? 0;
      rear = clamp(rear, 14, 40);
      const front = clamp(rear - 3, 12, 38);

      const r = Math.round(rear), f = Math.round(front);
      const bar = p => fmt(p * 0.0689476, 2) + ' bar';
      const tips = [];
      if (s.setup === 'tubes') tips.push('With tubes, going lower risks pinch flats ("snake bites").');
      if (s.terrain === 'rocky') tips.push('Feel rim strikes? Add 1–2 PSI to the rear first.');
      if (s.terrain === 'loose') tips.push('Losing grip in corners? Drop the front 1 PSI at a time.');
      tips.push('Check pressure before every ride — tubeless tires lose air slowly.');
      tips.push('Use a digital gauge; pump gauges can be off by 2–3 PSI.');

      return `
        <div class="results">
          ${resultBox('Front', f, 'PSI', bar(f))}
          ${resultBox('Rear', r, 'PSI', bar(r))}
        </div>
<!--more-->
        <div class="card">
          <ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
        <p class="disclaimer">A starting point, not a rule. Never go above or below the pressure printed on your tire or rim.</p>`;
    },
  },

  /* ---- MTB suspension sag ---- */
  sag: {
    title: 'Suspension sag',
    desc: 'Fork and shock setup',
    group: 'mtb',
    icon: ICON.sag,
    defaults: { weight: 78, style: 'trail', fork: 150, stroke: 60, rear: 'full' },
    fields(s) {
      return `
        <div class="card">
          ${numField({ k: 'weight', label: 'Rider weight with gear', unit: 'weight', min: 30, max: 160 }, s)}
          ${segField({ k: 'style', label: 'Riding style', options: [['xc', 'XC'], ['trail', 'Trail'], ['enduro', 'Enduro / DH']] }, s)}
          ${segField({ k: 'rear', label: 'Bike', options: [['full', 'Full suspension'], ['hardtail', 'Hardtail']] }, s)}
        </div>
        <div class="card">
          ${numField({ k: 'fork', label: 'Fork travel', unit: 'mm', min: 80, max: 220, step: 5 }, s)}
          ${s.rear === 'full' ? numField({ k: 'stroke', label: 'Shock stroke', unit: 'mm', min: 30, max: 90, step: 2.5, digits: 1, hint: 'The second number on the shock size, e.g. 210×55 → 55 mm.' }, s) : ''}
        </div>`;
    },
    compute(s) {
      const forkPct = { xc: [15, 20], trail: [20, 25], enduro: [25, 30] }[s.style];
      const shockPct = { xc: [20, 25], trail: [25, 30], enduro: [30, 35] }[s.style];
      const mid = ([a, b]) => (a + b) / 2;
      const lb = s.weight * 2.20462;
      const forkPsi = round(lb * { xc: 0.62, trail: 0.55, enduro: 0.5 }[s.style], 5);
      const shockPsi = round(lb * { xc: 1.05, trail: 0.95, enduro: 0.85 }[s.style], 5);

      const forkMm = s.fork * mid(forkPct) / 100;
      const shockMm = s.stroke * mid(shockPct) / 100;
      const range = (len, [a, b]) => `${fmt(len * a / 100)}–${fmt(len * b / 100)} mm`;

      return `
        <div class="results ${s.rear === 'full' ? '' : 'one'}">
          ${resultBox('Fork sag', fmt(forkMm), 'mm', `${forkPct[0]}–${forkPct[1]}% · ${range(s.fork, forkPct)}`)}
          ${s.rear === 'full' ? resultBox('Shock sag', fmt(shockMm, 1), 'mm', `${shockPct[0]}–${shockPct[1]}% · ${range(s.stroke, shockPct)}`) : ''}
        </div>
        <div class="results ${s.rear === 'full' ? '' : 'one'}">
          ${resultBox('Fork air, to start', fmt(forkPsi), 'PSI')}
          ${s.rear === 'full' ? resultBox('Shock air, to start', fmt(shockPsi), 'PSI') : ''}
        </div>
<!--more-->
        ${note('Air pressure is only a first guess — every fork and frame is different. Check the chart on your fork leg, then fine-tune using sag.')}
        <div class="card">
          <h2 style="margin-top:0">How to measure sag</h2>
          <ol class="tips">
            <li>Set rebound to fully open and any lockout or climb switch to open.</li>
            <li>Push the O-ring down against the seal.</li>
            <li>Get on the bike in riding gear, standing in attack position, and gently settle in — don't bounce.</li>
            <li>Step off carefully and measure from the seal to the O-ring.</li>
            <li>Too much sag? Add air. Too little? Let some out. Repeat.</li>
          </ol>
        </div>`;
    },
  },

  /* ---- E-scooter range ---- */
  range: {
    title: 'Scooter range',
    desc: 'How far will it go?',
    group: 'scoot',
    icon: ICON.scooter,
    defaults: { mode: 'wh', wh: 468, volts: 36, ah: 13, weight: 78, scooter: 18, speed: 20, hills: 'some', temp: 18 },
    fields(s) {
      return `
        <div class="card">
          ${segField({ k: 'mode', label: 'Battery size', options: [['wh', 'I know the Wh'], ['vah', 'I know volts and Ah']] }, s)}
          ${s.mode === 'wh'
            ? numField({ k: 'wh', label: 'Battery capacity', unit: 'Wh', min: 100, max: 5000, hint: 'Usually on the battery label or spec sheet.' }, s)
            : `<div class="row2">
                 ${numField({ k: 'volts', label: 'Voltage', unit: 'V', min: 24, max: 84 }, s)}
                 ${numField({ k: 'ah', label: 'Capacity', unit: 'Ah', min: 4, max: 60, step: 0.1, digits: 1 }, s)}
               </div>`}
        </div>
        <div class="card">
          <div class="row2">
            ${numField({ k: 'weight', label: 'Rider weight', unit: 'weight', min: 30, max: 160 }, s)}
            ${numField({ k: 'scooter', label: 'Scooter weight', unit: 'weight', min: 8, max: 60 }, s)}
          </div>
          ${rangeField({ k: 'speed', label: 'Cruising speed', unit: 'speed', min: 8, max: 45 }, s)}
          ${segField({ k: 'hills', label: 'Hills', options: [['flat', 'Flat'], ['some', 'Some hills'], ['steep', 'Steep']] }, s)}
          ${rangeField({ k: 'temp', label: 'Temperature', unit: 'temp', min: -15, max: 40 }, s)}
        </div>`;
    },
    model(s, overrides = {}) {
      const p = { ...s, ...overrides };
      const wh = p.mode === 'wh' ? p.wh : p.volts * p.ah;
      const mass = p.weight + p.scooter;
      const rolling = 7 * mass / 93;                // Wh/km from tires and drivetrain
      const air = 0.01 * p.speed * p.speed;         // Wh/km from air drag
      const hills = { flat: 1, some: 1.2, steep: 1.45 }[p.hills] ?? 1;
      const whPerKm = (rolling + air) * hills;
      let tempFactor = 1;
      if (p.temp < 20) tempFactor = 1 - Math.min(0.4, (20 - p.temp) * 0.01);
      else if (p.temp > 35) tempFactor = 0.95;
      const usable = wh * 0.9 * tempFactor;          // BMS keeps ~10% in reserve
      return { wh, whPerKm, km: usable / whPerKm, tempFactor };
    },
    compute(s) {
      const m = this.model(s);
      const best = this.model(s, { speed: 15, hills: 'flat', temp: 20 });
      const pct = clamp(m.km / best.km, 0.02, 1);
      const dist = toDisplay('dist', m.km);
      const ecoSpeed = Math.max(8, s.speed - 5);
      const eco = this.model(s, { speed: ecoSpeed });
      const C = 2 * Math.PI * 70;

      const notes = [];
      if (m.tempFactor < 0.97) notes.push(`Cold battery: about ${fmt((1 - m.tempFactor) * 100)}% less range than on a warm day.`);
      if (s.speed > 25) notes.push('Above ~25 km/h air drag eats your battery fast.');

      return `
        <div class="gauge" role="img" aria-label="Estimated range ${fmt(dist)} ${unitLabel('dist')}">
          <svg viewBox="0 0 180 180">
            <circle class="track" cx="90" cy="90" r="70" stroke-width="14"/>
            <circle class="fill" cx="90" cy="90" r="70" stroke-width="14"
              stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" transform="rotate(-90 90 90)"/>
            <text x="90" y="92" text-anchor="middle" font-size="40" font-weight="700">${fmt(dist)}</text>
            <text x="90" y="116" text-anchor="middle" font-size="14" fill-opacity=".7">${unitLabel('dist')} range</text>
          </svg>
        </div>
        <div class="results">
          ${resultBox('Battery', fmt(m.wh), 'Wh')}
          ${resultBox('Energy use', fmt(imperial() ? m.whPerKm / 0.621371 : m.whPerKm, 1), imperial() ? 'Wh/mi' : 'Wh/km')}
        </div>
<!--more-->
        ${s.speed > ecoSpeed ? `<div class="card"><p style="margin:0">Ride at <strong>${fmt(toDisplay('speed', ecoSpeed))} ${unitLabel('speed')}</strong> instead and you'd get about <strong>${fmt(toDisplay('dist', eco.km))} ${unitLabel('dist')}</strong>.</p></div>` : ''}
        ${notes.map(note).join('')}
        <p class="disclaimer">Estimate for steady riding. Stop-and-go traffic, headwind, low tire pressure and an aging battery all reduce range. Brand claims are usually measured at low speed with a light rider.</p>`;
    },
  },

  /* ---- E-scooter charging ---- */
  charge: {
    title: 'Charging cost',
    desc: 'Time and price per charge',
    group: 'scoot',
    icon: ICON.plug,
    defaults: { wh: 468, volts: 36, amps: 2, from: 20, to: 100, price: 0.2, usage: 12 },
    fields(s) {
      return `
        <div class="card">
          ${numField({ k: 'wh', label: 'Battery capacity', unit: 'Wh', min: 100, max: 5000 }, s)}
          <div class="row2">
            ${numField({ k: 'volts', label: 'Battery voltage', unit: 'V', min: 24, max: 84 }, s)}
            ${numField({ k: 'amps', label: 'Charger output', unit: 'A', min: 0.5, max: 20, step: 0.1, digits: 1, hint: 'On the charger label.' }, s)}
          </div>
        </div>
        <div class="card">
          ${rangeField({ k: 'from', label: 'Charge from', min: 0, max: 95, step: 5, suffix: '%' }, s)}
          ${rangeField({ k: 'to', label: 'Charge to', min: 10, max: 100, step: 5, suffix: '%' }, s)}
          ${numField({ k: 'price', label: `Electricity price (${settings.currency} per kWh)`, unit: settings.currency, min: 0, max: 5, step: 0.01, digits: 2, hint: 'Check your power bill. Change currency in Settings.' }, s)}
        </div>`;
    },
    compute(s) {
      const from = Math.min(s.from, s.to);
      const to = Math.max(s.from, s.to);
      const power = s.volts * 1.1 * s.amps;                 // W into the pack (charge voltage is above nominal)
      const bulkWh = s.wh * Math.max(0, Math.min(to, 80) - from) / 100;
      const taperWh = s.wh * Math.max(0, to - Math.max(from, 80)) / 100;
      const hours = (bulkWh + taperWh * 1.3) / power;       // last 20% charges slower
      const wallKwh = (bulkWh + taperWh) / 0.85 / 1000;     // ~85% charger efficiency
      const cost = wallKwh * s.price;
      const per100Km = (s.usage * 100) / 0.85 / 1000 * s.price;
      const perDist = imperial() ? per100Km * 1.60934 : per100Km;

      return `
        <div class="results">
          ${resultBox('Charge time', duration(hours), `${fmt(from)}% → ${fmt(to)}%`)}
          ${resultBox('Cost', money(cost), `${fmt(wallKwh, 2)} kWh from the wall`)}
        </div>
        <div class="results one">
          ${resultBox(`Riding cost per 100 ${unitLabel('dist')}`, money(perDist), `at about ${fmt(s.usage)} Wh/km`)}
        </div>
<!--more-->
        ${to > 80 ? note('Charging only to 80–90% for everyday rides helps the battery last more years.') : ''}
        <p class="disclaimer">Times are estimates: real chargers slow down as the battery fills and when it's cold. Don't charge below 0 °C or leave it charging unattended overnight.</p>`;
    },
  },
};

/* ---------------- Screens ---------------- */

const app = document.getElementById('app');

function renderHome() {
  const item = ([id, t]) => `
    <a class="tool ${t.group}" href="#/${id}">
      <span class="ic">${t.icon}</span>
      <span><span class="name">${esc(t.title)}</span><br><span class="desc">${esc(t.desc)}</span></span>
      <span class="chev">${ICON.chev}</span>
    </a>`;
  const entries = Object.entries(TOOLS);
  app.innerHTML = `
    <h1>Rider Toolkit</h1>
    <p class="sub">Quick setup numbers for the trail and the street.</p>
    <div class="group-label">Mountain bike</div>
    ${entries.filter(([, t]) => t.group === 'mtb').map(item).join('')}
    <div class="group-label">E-scooter</div>
    ${entries.filter(([, t]) => t.group === 'scoot').map(item).join('')}`;
}

function renderTool(id) {
  const tool = TOOLS[id];
  const state = store.get('tool:' + id, tool.defaults);

  const paint = () => {
    app.innerHTML = `
      <div class="theme-${tool.group}">
        <div class="topbar">
          <a class="back" href="#/" aria-label="Back to tools">${ICON.back}</a>
          <h1>${esc(tool.title)}</h1>
        </div>
        <p class="sub">${esc(tool.desc)}</p>
        <section id="out" aria-label="Result"></section>
        <h2>Your setup</h2>
        <form autocomplete="off" onsubmit="return false">${tool.fields(state)}</form>
        <section id="more"></section>
      </div>`;
    update();
  };

  // compute() returns the headline numbers, then "<!--more-->", then tips and notes.
  const update = () => {
    const [main, more = ''] = tool.compute(state).split('<!--more-->');
    document.getElementById('out').innerHTML = main;
    document.getElementById('more').innerHTML = more;
  };

  const save = () => store.set('tool:' + id, state);

  app.oninput = e => {
    const el = e.target;
    const k = el.dataset.k;
    if (!k) return;

    if (el.dataset.sel) {
      state[k] = el.value;
    } else {
      const unit = el.dataset.u || null;
      const conv = UNITS[unit] ? unit : null;
      const raw = parseFloat(el.value);
      const err = app.querySelector(`[data-err-for="${k}"]`);
      if (el.type === 'number') {
        const min = parseFloat(el.dataset.min), max = parseFloat(el.dataset.max);
        const metric = fromDisplay(conv, raw);
        if (!Number.isFinite(raw) || metric < min - 1e-6 || metric > max + 1e-6) {
          el.setAttribute('aria-invalid', 'true');
          if (err) {
            err.dataset.hint ??= err.textContent;
            err.textContent = `Enter a number from ${el.min} to ${el.max}.`;
            err.style.color = 'var(--scoot)';
          }
          return;
        }
        el.removeAttribute('aria-invalid');
        if (err && err.dataset.hint !== undefined) { err.textContent = err.dataset.hint; err.style.color = ''; }
        state[k] = metric;
      } else {
        state[k] = fromDisplay(conv, raw);
        const label = app.querySelector(`[data-val="${k}"]`);
        if (label) label.textContent = `${fmt(raw)} ${el.dataset.sfx}`;
      }
    }
    save();
    update();
  };

  app.onclick = e => {
    const btn = e.target.closest('[data-seg]');
    if (!btn) return;
    state[btn.dataset.seg] = btn.dataset.v;
    save();
    paint();
    const again = app.querySelector(`[data-seg="${btn.dataset.seg}"][data-v="${btn.dataset.v}"]`);
    if (again) again.focus();
  };

  paint();
}

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  const b = document.getElementById('install');
  if (b) b.classList.remove('hidden');
});

function renderSettings() {
  const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'INR', 'JPY', 'ZAR', 'BRL', 'MXN'];
  if (!currencies.includes(settings.currency)) currencies.unshift(settings.currency);

  app.innerHTML = `
    <h1>Settings</h1>
    <p class="sub">Saved on this device only.</p>
    <div class="card theme-mtb">
      ${segField({ k: 'units', label: 'Units', options: [['metric', 'Metric (kg, km)'], ['imperial', 'Imperial (lb, mi)']] }, settings)}
      ${selectField({ k: 'currency', label: 'Currency', options: currencies.map(c => [c, c]) }, settings)}
    </div>
    <div class="card">
      <h2 style="margin-top:0">Install</h2>
      <p>Add Rider Toolkit to your home screen. It works offline, so it's handy at the trailhead.</p>
      <button id="install" class="btn primary ${deferredInstall ? '' : 'hidden'}" type="button">Install app</button>
      <p class="hint ${deferredInstall ? 'hidden' : ''}" id="install-hint">On iPhone: tap Share, then “Add to Home Screen”. On Android or desktop Chrome: use the install icon in the address bar.</p>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Reset</h2>
      <p>Clear every value you've entered and go back to the defaults.</p>
      <button id="reset" class="btn" type="button">Reset all values</button>
    </div>
    <p class="disclaimer">Rider Toolkit gives estimates to help you get started. Always follow your manufacturer's limits.</p>`;

  app.oninput = e => {
    if (e.target.dataset.k === 'currency') {
      settings.currency = e.target.value;
      store.set('settings', settings);
    }
  };
  app.onclick = async e => {
    const seg = e.target.closest('[data-seg]');
    if (seg) {
      settings[seg.dataset.seg] = seg.dataset.v;
      store.set('settings', settings);
      renderSettings();
      return;
    }
    if (e.target.id === 'install' && deferredInstall) {
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      renderSettings();
    }
    if (e.target.id === 'reset' && confirm('Reset all saved values?')) {
      store.clear();
      settings = store.get('settings', SETTINGS_DEFAULTS);
      renderSettings();
    }
  };
}

/* ---------------- Router ---------------- */

function route() {
  const id = location.hash.replace(/^#\/?/, '');
  app.oninput = null;
  app.onclick = null;

  if (TOOLS[id]) renderTool(id);
  else if (id === 'settings') renderSettings();
  else renderHome();

  const nav = id === 'settings' ? 'settings' : 'home';
  document.querySelectorAll('[data-nav]').forEach(a => {
    const on = a.dataset.nav === nav;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.title = TOOLS[id] ? `${TOOLS[id].title} · Rider Toolkit` : 'Rider Toolkit';
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

/* ---------------- Offline support ---------------- */

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
