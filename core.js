/* Stato, utilità, icone e tema */
const K = 'gym.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unsafe = s => String(s ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const num = v => parseFloat(String(v).replace(',', '.')) || 0;
const hms = s => s >= 3600
  ? Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
  : fmt(s);
const sum = a => a.reduce((x, y) => x + y, 0);
const avg = a => a.length ? sum(a) / a.length : 0;
const fk = n => n >= 1e4 ? (n / 1e3).toFixed(1) + 't' : Math.round(n) + '';
const fkg = n => n >= 1e4 ? (n / 1e3).toFixed(1) + ' t' : Math.round(n) + ' kg';
const sh = n => String(n).split(' ').slice(0, 2).join(' ');
const fmin = s => Math.round(s / 60) + ' min';
const dt = (t, o) => new Date(t).toLocaleDateString('it-IT', o);
const tm = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const safeImg = v => {
  const s = String(v || '');
  if (/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(s)) return s;
  return '';
};

const ICONS = {
  dumbbell: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
  chart: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10a4 4 0 0 1 8 0M12 10v3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  chevronRight: '<path d="M9 5l7 7-7 7"/>',
  chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16zM14 6l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 20h14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>'
};
const ICON = (n, s = 20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

let S, firstRun = false;
try { S = JSON.parse(localStorage.getItem(K)); } catch {}
if (!S || typeof S !== 'object' || !Array.isArray(S.days)) {
  /* Primo avvio: si parte direttamente dalla scheda attuale, senza avvisi di migrazione */
  firstRun = true;
  S = { days: [], logs: [], cur: null, t: null, progv: 2, planv: 3, bwf: 2, gt: '17:00' };
}
S.logs = S.logs || [];
S.bw = S.bw || [];
if (!Array.isArray(S.days)) S.days = seed();
S.days.forEach(d => {
  d.ex = d.ex || [];
  if (d.wd == null) d.wd = { 'Giorno A': 1, 'Giorno B': 4, 'Giorno C': 6 }[d.n] ?? -1;
});

/* Preferenze per categoria: attive finché non vengono spente esplicitamente */
const NPf = k => !S.np || S.np[k] !== 0;

const V = { tab: S.cur ? 'sess' : 'home', day: null, edit: false, rep: null };
let pimg = '', iv, wl, quotaWarned = 0;

function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 3200);
}
let saveTimer = null;
function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    localStorage.setItem(K, JSON.stringify(S));
  } catch {
    if (!quotaWarned) { quotaWarned = 1; toast('Memoria piena: esporta un backup e libera spazio'); }
  }
}
function save(now) {
  if (now) { flushSave(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 200);
}

async function copyText(text, btn) {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; }
  } catch {}
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      ok = document.execCommand('copy'); ta.remove();
    } catch {}
  }
  if (ok && btn) flash(btn);
  else if (!ok) toast('Copia non riuscita');
  return ok;
}
function flash(btn) {
  if (!btn) return;
  const prev = btn.innerHTML;
  btn.innerHTML = ICON('check');
  btn.classList.add('copied');
  setTimeout(() => { btn.innerHTML = prev; btn.classList.remove('copied'); }, 1500);
}

/* Programma, esercizi e storico */
const mc = t => t === 'I' ? 'I' : 'F';
const cd = o => o.c || o.code;
const same = (x, e) => x.id === e.id || (cd(x) && cd(x) === cd(e) && mc(x.t) === mc(e.t));
const cdh = e => e.code ? `<span class="code">#${esc(e.code)}</span>` : '';
const dk = o => cd(o) + '|' + mc(o.t);
const dbe = e => (S.db || {})[dk(e)];
const last = e => {
  const D = dbe(e);
  if (D && D.last) return D.last;
  for (let i = S.logs.length - 1; i >= 0; i--) {
    const x = S.logs[i].ex.find(y => same(y, e));
    if (x) return x;
  }
};
const vol = l => sum(l.ex.map(e => sum(e.sets.map(s => s.w * s.r))));
const pc = () => {
  let t = 0, d = 0;
  if (!S.cur) return [0, 0, 0];
  S.cur.ex.forEach(x => x.sets.forEach(z => { t++; d += z.d ? 1 : 0; }));
  return [d, t, t ? Math.round(d / t * 100) : 0];
};
const pl = e => S.plan && S.plan.items && S.plan.items[e.id];
const MONO = n => n ? esc(String(n).replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase()) : '';

/* Foto esercizi: IndexedDB, nello stato resta solo un riferimento leggero.
   Se IndexedDB non è disponibile la foto resta come data URL nello stato. */
const PH = new Map();      // chiave → data URL già caricata
const PHmiss = new Set();  // chiavi non trovate nel database
const PHbusy = new Set();  // chiavi in caricamento
let pdbP = null;
const phKey = v => { const m = /^idb:([a-z0-9]{6,40})$/.exec(String(v || '')); return m ? m[1] : ''; };
const imgUrl = v => phKey(v) ? (PH.get(phKey(v)) || '') : safeImg(v);

function pdb() {
  if (!pdbP) {
    pdbP = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB non disponibile'));
      let r;
      try { r = indexedDB.open('gym-photos', 1); } catch (e) { return rej(e); }
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos'); };
      r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); pdbP = null; }; res(db); };
      r.onerror = () => rej(r.error || new Error('IndexedDB non disponibile'));
      r.onblocked = () => rej(new Error('IndexedDB bloccato'));
    }).catch(e => { pdbP = null; throw e; });
  }
  return pdbP;
}
function ptx(mode, fn) {
  return pdb().then(db => new Promise((res, rej) => {
    let out;
    const tx = db.transaction('photos', mode);
    tx.oncomplete = () => res(out);
    tx.onerror = () => rej(tx.error || new Error('Errore database'));
    tx.onabort = () => rej(tx.error || new Error('Errore database'));
    const r = fn(tx.objectStore('photos'));
    if (r) r.onsuccess = () => { out = r.result; };
  }));
}
const photoGet = key => ptx('readonly', st => st.get(key));
const photoDel = key => ptx('readwrite', st => st.delete(key)).catch(() => {});
const photoKeys = () => ptx('readonly', st => st.getAllKeys()).catch(() => []);
const photoClear = () => ptx('readwrite', st => st.clear()).catch(() => {});

async function photoStore(url) {
  const data = safeImg(url);
  if (!data) return '';
  const key = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  try {
    await ptx('readwrite', st => st.put(data, key));
    PH.set(key, data);
    return 'idb:' + key;
  } catch {
    return data;
  }
}

function phApply(el, url) {
  if (url) {
    el.style.backgroundImage = `url(${url})`;
    el.classList.remove('ti-mono');
    el.removeAttribute('data-mono');
    el.removeAttribute('aria-hidden');
    if (el.dataset.phLabel) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.dataset.phLabel); }
  } else if (el.dataset.mono) {
    el.classList.add('ti-mono');
    el.style.backgroundImage = '';
    el.textContent = el.dataset.mono;
    el.removeAttribute('role');
    el.removeAttribute('aria-label');
    el.setAttribute('aria-hidden', 'true');
  }
}
/* Riempie i segnaposto [data-ph] presenti nel DOM, caricando le foto mancanti */
function hydrateImgs(root) {
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll('[data-ph]').forEach(el => {
    const key = el.dataset.ph;
    const url = PH.get(key);
    if (url) { phApply(el, url); return; }
    if (PHmiss.has(key)) { phApply(el, ''); return; }
    if (PHbusy.has(key)) return;
    PHbusy.add(key);
    photoGet(key).then(u => {
      PHbusy.delete(key);
      if (u) PH.set(key, u); else PHmiss.add(key);
      document.querySelectorAll(`[data-ph="${key}"]`).forEach(x => phApply(x, u || ''));
    }).catch(() => { PHbusy.delete(key); PHmiss.add(key); });
  });
}

function tile(e) {
  const ref = e.img || '', key = phKey(ref), url = imgUrl(ref);
  if (url) return `<div class="ti" style="background-image:url(${url})" role="img" aria-label="Foto ${esc(e.n)}"></div>`;
  if (key) return `<div class="ti" data-ph="${key}" data-mono="${MONO(e.n) || 'EX'}" data-ph-label="Foto ${esc(e.n)}"></div>`;
  return `<div class="ti ti-mono" aria-hidden="true">${MONO(e.n) || 'EX'}</div>`;
}

function sug(e) {
  const l = last(e), it = pl(e);
  if (!l || (it && it.kg != null)) return 0;
  const hi = +((((it && it.r) || e.r).match(/\d+/g) || []).pop());
  const ts = parseInt(e.rir) || 0;
  if (!hi || !l.sets.every(s => s.r >= hi && (s.q == null || s.q >= ts))) return 0;
  return Math.round((Math.max(...l.sets.map(s => s.w)) + (e.step || 2.5)) * 100) / 100;
}

const mq = () => window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
const isDark = () => S.theme ? S.theme === 'dark' : !!(mq() && mq().matches);
function theme() {
  const r = document.documentElement;
  r.setAttribute('data-theme', isDark() ? 'dark' : 'light');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = isDark() ? '#12110f' : '#f7f4ee';
}

function nod() { return '<p class="empty-line">Ancora nessun dato</p>'; }
function emptyState(title, text, action) {
  return `<div class="empty-state"><div class="empty-ico">${ICON('info', 22)}</div><b>${title}</b><p class="m">${text}</p>${action || ''}</div>`;
}

/* Settimane e gruppi muscolari */
const GR = [
  ['Avambracci', /wrist|polsi|supinaz|finger|reverse curl/i],
  ['Gambe', /leg|squat|calf|affondi|romanian|deadlift|stacco/i],
  ['Core', /crunch|addom|plank/i],
  ['Braccia', /curl|tricip|pushdown|hammer/i],
  ['Petto', /panca|croci/i],
  ['Schiena', /remat|lat machine|trazion|pulldown/i],
  ['Spalle', /military|alzate|scroll|shrug|face pull/i]
];
const grp = n => (GR.find(g => g[1].test(n)) || ['Altro'])[0];
const pgOf = l => l.pg || (S.arch && l.at < S.arch.at ? 'Scheda 1' : 'Scheda 2');
const lun = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
const wkI = t => Math.round((lun(t) - lun(Date.now())) / 6048e5);
const LG = () => S.logs.filter(l => V.sp === 'all' || pgOf(l) === V.sp);
