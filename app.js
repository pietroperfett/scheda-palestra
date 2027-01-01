/* Logica applicativa, persistenza e interazioni */
function randTopic() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'gym-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/* Peso: prossima scadenza */
const nb = () => {
  if (!S.bwf) return 0;
  const b = S.bw || [];
  if (!b.length) return Date.now();
  const d = new Date(b[b.length - 1].at);
  d.setHours(8, 0, 0, 0);
  d.setDate(d.getDate() + S.bwf);
  return d.getTime();
};

/* Piano del coach */
const SW = new Set(['con', 'al', 'alla', 'di', 'su', 'per', 'sopra', 'la', 'il', 'uno', 'un', 'da', 'del', 'dei', 'e']);
const nz = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
const pk = w => w.slice(0, 5);
function plan(txt) {
  const items = { ...(S.plan && S.plan.items || {}) }, miss = [];
  let cur = null, cnt = 0;
  txt.split(/\n+/).forEach(raw => {
    const ln = raw.replace(/\s+/g, ' ').trim();
    if (!/\d/.test(ln) || /^esercizio\b/i.test(ln)) return;
    const nm = ln.match(/^\D*/)[0], tk = nz(nm).filter(w => !SW.has(w));
    let best = null, bs = .3;
    S.days.forEach(d => d.ex.forEach(e => {
      const et = nz(e.n).filter(w => !SW.has(w));
      const m = et.filter(w => tk.some(t => pk(t) === pk(w))).length;
      if (!m) return;
      const v = m / et.length + m * .05 + (d === cur ? .4 : 0);
      if (v > bs) { bs = v; best = [d, e]; }
    }));
    if (!best) { if (/[x×]/i.test(ln)) miss.push(ln); return; }
    cur = best[0];
    const e = best[1], ew = new Set(nz(e.n).map(pk)), ws = nm.trim().split(' ').filter(Boolean);
    let k = 0;
    while (k < ws.length && nz(ws[k]).length && nz(ws[k]).every(w => ew.has(pk(w)))) k++;
    const t = (ws.slice(k).join(' ') + ' ' + ln.slice(nm.length)).trim();
    const sr = t.match(/(\d+)\s*[x×]\s*(\d+(?:\s*[–-]\s*\d+)?)/i);
    const kg = /sopra|scatto/i.test(t) ? null : (t.match(/(\d+(?:[.,]\d+)?)\s*kg/i) || [])[1];
    cnt++;
    const it = { t, kg: kg ? num(kg) : null, s: sr ? +sr[1] : null, r: sr ? sr[2].replace(/\s/g, '').replace('-', '–') : null };
    S.days.forEach(d2 => d2.ex.forEach(e2 => {
      if (e2 === e || (e2.code && e2.code === e.code && mc(e2.t) === mc(e.t))) items[e2.id] = it;
    }));
  });
  S.plan = { at: Date.now(), items };
  save();
  return { n: cnt, miss };
}

/* Codici esercizio e storico massimali */
const SYN = { dumbbell: 'manubri', scrollate: 'shrug', scrollata: 'shrug' };
const GEN = new Set(['bilan', 'ez', 'legge']);
const ckey = n => [...new Set(nz(n).map(w => SYN[w] || w).filter(w => !SW.has(w) && w !== 'a').map(pk).filter(w => !GEN.has(w)))].sort().join(' ');
function codeFor(n) {
  S.cat = S.cat || {};
  S.cn = S.cn || 0;
  const k = ckey(n);
  if (!S.cat[k]) S.cat[k] = String(++S.cn).padStart(4, '0');
  return S.cat[k];
}
const fcode = (v, n) => {
  v = v.trim();
  return v ? (/^\d+$/.test(v) ? v.padStart(4, '0') : unsafe(v).slice(0, 12)) : codeFor(n);
};
function ensureCodes() {
  S.days.forEach(d => d.ex.forEach(e => { if (!e.code) e.code = codeFor(e.n); }));
  S.db = S.db || {};
  S.days.forEach(d => d.ex.forEach(e => {
    const k = dk(e);
    if (!S.db[k]) S.db[k] = { n: e.n, best: 0, hist: [] };
    else S.db[k].n = e.n;
  }));
}
function dbput(x, at) {
  if (!cd(x)) return;
  S.db = S.db || {};
  const k = dk(x), D = S.db[k] = S.db[k] || { n: x.n, best: 0, hist: [] };
  const top = x.sets.length ? Math.max(...x.sets.map(s => s.w)) : 0;
  D.n = x.n; D.at = at;
  D.last = { sets: x.sets.map(s => ({ ...s })), note: x.note || '' };
  D.best = Math.max(D.best || 0, top);
  D.hist = [{ at, top, sets: x.sets.length }, ...(D.hist || [])].slice(0, 40);
}
function dbbuild() {
  S.db = {};
  S.logs.forEach(l => l.ex.forEach(x => { if (!x.c) x.c = codeFor(x.n); dbput(x, l.at); }));
  S.dbv = 1;
}
function dbfix(g) {
  const ks = new Set(g.ex.map(dk));
  ks.forEach(k => {
    const D = (S.db || {})[k];
    if (D) { D.last = null; D.best = 0; D.hist = []; }
  });
  S.logs.forEach(l => l.ex.forEach(x => { if (ks.has(dk(x))) dbput(x, l.at); }));
}
function migrate3() {
  S.arch = { days: S.days, plan: S.plan, at: Date.now() };
  S.days = newprog();
  S.plan = null;
  let z = 0;
  S.logs.forEach(l => {
    l.ex.forEach(x => {
      const n = x.sets.length;
      x.sets = x.sets.filter(s => s.r > 0);
      z += n - x.sets.length;
      x.c = codeFor(x.n);
    });
    l.ex = l.ex.filter(x => x.sets.length);
  });
  S.logs = S.logs.filter(l => l.ex.length);
  plan(DP3);
  S.progv = 2; S.planv = 3;
  save();
  return { z };
}

/* Widget Scriptable */
function wsnap() {
  const now = Date.now(), W = 182 * 864e5, pln = (S.plan && S.plan.items) || {};
  const o = {
    v: 1, at: now,
    ses: S.logs.filter(l => now - l.at < W).map(l => [Math.round(l.at / 1e3), l.ex.reduce((a, e) => a + e.sets.length, 0)]),
    bw: (S.bw || []).filter(b => now - b.at < W).map(b => Math.round(b.at / 1e3)),
    tg: { s: S.days.length, r: S.days.reduce((a, d) => a + d.ex.reduce((b, e) => b + ((pln[e.id] && pln[e.id].s) || e.s), 0), 0), b: S.bwf ? Math.max(1, Math.floor(7 / S.bwf)) : 0 },
    pr: null,
    days: S.days.map(d => ({ n: d.n, u: d.sub, w: d.wd }))
  };
  const best = {};
  S.logs.forEach(l => l.ex.forEach(x => {
    const k = dk(x), top = x.sets.length ? Math.max(...x.sets.map(s => s.w)) : 0;
    if (best[k] > 0 && top > best[k]) o.pr = { n: x.n, kg: top, at: Math.round(l.at / 1e3) };
    best[k] = Math.max(best[k] || 0, top);
  }));
  while (JSON.stringify(o).length > 3800 && o.ses.length > 8) { o.ses.splice(0, 4); o.bw.splice(0, 2); }
  return JSON.stringify(o);
}
async function wsync(force) {
  if (!S.wg || !S.nt || !S.nt.topic) return;
  const now = Date.now();
  if (!force && S.wgt && now - S.wgt < 144e5) return;
  S.wgt = now; save();
  const body = wsnap(), u = 'https://ntfy.sh/' + encodeURIComponent(S.nt.topic + '-w');
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 7000);
  try {
    if (S.wgid) fetch(u + '/' + encodeURIComponent(S.wgid), { method: 'DELETE', signal: ctrl.signal }).catch(() => {});
    await fetch(u, { method: 'POST', headers: { Priority: '1' }, body, signal: ctrl.signal });
    const r = await fetch(u, { method: 'POST', headers: { Priority: '1', Delay: '71h' }, body, signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.id) S.wgid = j.id;
    S.wge = 0;
  } catch { S.wge = 1; } finally { clearTimeout(to); }
  save();
}

/* Sessione */
const dur = c => {
  const lc = Math.max(0, ...c.ex.flatMap(x => x.sets.map(z => z.t || 0)));
  const n = Date.now();
  return Math.round(((lc && n - lc > 27e5 ? lc + 3e5 : n) - c.t0) / 1000);
};
function start(id) {
  const day = S.days.find(x => x.id === id);
  if (!day) return;
  S.cur = {
    day: id, t0: Date.now(),
    ex: day.ex.map(e => {
      const l = last(e), it = pl(e), n = (it && it.s) || e.s;
      return {
        id: e.id, note: '',
        sets: Array.from({ length: n }, (_, i) => {
          const p = l && (l.sets[i] || l.sets[l.sets.length - 1]);
          return { w: it && it.kg != null ? it.kg : p ? p.w || '' : '', r: p ? p.r || '' : '', d: 0 };
        })
      };
    })
  };
  S.t = null;
  save(); V.tab = 'sess'; V.edit = false;
  lock(); scheduleReconcile(true); render();
}
function fin() {
  const c = S.cur;
  if (!c) return;
  const day = S.days.find(y => y.id === c.day);
  if (!day) return;
  const ex = c.ex.map(x => {
    const e = day.ex.find(y => y.id === x.id);
    return e && {
      id: e.id, c: e.code, n: e.n, t: e.t, rs: e.rest, note: (x.note || '').trim(),
      sk: x.sets.filter(z => z.d === 2).length,
      sets: x.sets.filter(z => z.d === 1).map(z => ({ w: num(z.w), r: num(z.r), q: z.q, ts: Math.round((z.t || 0) / 1e3) }))
    };
  }).filter(e => e && e.sets.length);
  if (!confirm(ex.length ? 'Terminare e salvare la sessione?\nDurata ' + hms(dur(c)) : 'Nessuna serie registrata: chiudere senza salvare?')) return;
  let id = null;
  if (ex.length) {
    id = uid();
    S.logs.push({ id, at: Date.now(), dayId: day.id, dayName: day.n, pg: S.pgn || 'Scheda 2', dur: dur(c), ex });
    ex.forEach(x => dbput(x, Date.now()));
  }
  wsync(true);
  S.cur = null; S.t = null;
  save(); scheduleReconcile(true); tick();
  wl && wl.release().catch(() => {});
  V.tab = id ? 'rep' : 'home'; V.rep = id;
  render();
}

/* Finestre native: il focus resta nel dialogo e, alla chiusura, torna da dove era partito */
let sheetBack = [];
function focusTrail(el) {
  const out = [];
  if (!el || !el.dataset) return out;
  const d = el.dataset, base = d.a ? `[data-a="${d.a}"]` : d.t ? `[data-t="${d.t}"]` : '';
  if (!base) return out;
  const extra = ['t', 'e', 'l', 'id', 'x', 's', 'k', 'v', 'd']
    .filter(k => d[k] != null && d[k] !== '' && !(k === 't' && d.a))
    .map(k => `[data-${k}="${d[k]}"]`).join('');
  if (extra) out.push(base + extra);
  out.push(base);
  return out;
}
function openSheet(html, label) {
  const d = $('#sh');
  const wasOpen = d.open;
  if (!wasOpen) sheetBack = focusTrail(document.activeElement);
  $('#shc').innerHTML = html;
  d.setAttribute('aria-label', label || 'Finestra');
  if (!wasOpen) d.showModal();
  else {
    /* Il contenuto è stato sostituito con il dialogo già aperto: il focus va sul primo comando */
    const f = [...d.querySelectorAll('button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), summary')]
      .find(el => el.getClientRects().length);
    if (f) f.focus({ preventScroll: true });
  }
  hydrateImgs($('#shc'));
}
function closeSheet() {
  const d = $('#sh');
  if (d && d.open) d.close();
}
function setsheet(scrollTop = 0, focusSel) {
  S.nt = S.nt || { topic: '', on: 0 };
  if (!S.nt.topic) S.nt.topic = randTopic();
  if (!S.ntlog) S.ntlog = [];
  save();
  openSheet(setsheetHTML(), 'Impostazioni');
  const c = $('#shc');
  if (c) c.scrollTop = scrollTop || 0;
  if (focusSel) {
    const f = document.querySelector('#shc ' + focusSel);
    if (f) f.focus({ preventScroll: true });
  }
}
function reopenSettings(focusSel) {
  const c = $('#shc');
  setsheet(c ? c.scrollTop : 0, focusSel);
}
function plsheet() { openSheet(plsheetHTML(), 'Piano del coach'); }
function bwsheet() { openSheet(bwsheetHTML(), 'Peso corporeo'); }
function sheet(id) {
  const d = S.days.find(x => x.id === V.day);
  if (!d) return;
  const nw = id === 'new';
  const e = nw ? X('', 'I', 3, '8–12', 90, '1–2') : d.ex.find(x => x.id === id);
  if (!e) return;
  V.se = e; V.nw = nw; pimg = e.img || '';
  openSheet(exerciseSheetHTML(e, nw), nw ? 'Nuovo esercizio' : 'Esercizio');
}
function sesheet(l, i, j) {
  V.es = [l.id, i, j];
  openSheet(sesheetHTML(l, i, j), 'Modifica serie');
}
function edsheet(l) {
  V.ed = l.id;
  openSheet(edsheetHTML(l), 'Durata allenamento');
}

/* Timer di recupero e notifiche collegate */
function rest(sec, k, msg, ti) {
  S.t = { end: Date.now() + sec * 1000, tot: sec, k, msg, ti };
  save();
  clearInterval(iv);
  iv = setInterval(tick, 250);
  tick();
  scheduleReconcile();
}
const nx = (c, x, s) => {
  const L = [];
  c.ex.forEach((q, i) => q.sets.forEach((z, j) => L.push([i, j, z])));
  const k = L.findIndex(a => a[0] === x && a[1] === s);
  return L.slice(k + 1).find(a => !a[2].d) || L.find(a => !a[2].d) || null;
};
const nmx = (c, x, s) => {
  const n = nx(c, x, s), dy = S.days.find(y => y.id === c.day);
  if (!n) return { t: 'Recupero finito', b: 'Hai finito tutte le serie.\nControlla e termina l’allenamento.' };
  const q = c.ex[n[0]], e = dy.ex.find(y => y.id === q.id) || { n: 'prossima serie' }, z = n[2], it = pl(e);
  const rg = (it && it.r) || e.r || '', kg = z.w !== '' && z.w != null ? num(z.w) : 0;
  const rp = z.r ? String(z.r) : rg, cur = dy.ex.find(y => y.id === c.ex[x].id);
  const chg = n[0] !== x, pend = c.ex.reduce((a, y) => a + y.sets.filter(u => !u.d).length, 0);
  const t = pend === 1 ? 'Ultima serie' : chg ? 'Cambio esercizio' : 'Recupero finito';
  const l1 = (chg && cur ? cur.n + ' fatto\nOra: ' : '') + e.n + ' · serie ' + (n[1] + 1) + ' di ' + q.sets.length;
  const l2 = (kg ? kg + ' kg' : '') + (kg && rp ? ' × ' : '') + rp + (e.rir ? ' · RIR ' + e.rir : '');
  return { t, b: l1 + '\n' + l2 + (pend === 1 ? '\nUltima serie' : '') };
};
const nreD = () => { clearTimeout(nreD.t); nreD.t = setTimeout(nre, 900); };
function nre() {
  const c = S.cur;
  if (!c || !S.t || S.t.done || !S.t.k) return;
  const [x, s] = S.t.k.split(':').map(Number);
  const m = nmx(c, x, s);
  if (m.b !== S.t.msg || m.t !== S.t.ti) {
    S.t.msg = m.b; S.t.ti = m.t; save();
    scheduleReconcile();
  }
}
function tick() {
  const bar = $('#tm');
  if (!bar) return;
  if (!S.t) { bar.hidden = true; bar.classList.remove('dn'); clearInterval(iv); return; }
  const left = Math.ceil((S.t.end - Date.now()) / 1000);
  bar.hidden = false;
  if (left <= 0) {
    if (!S.t.done) {
      S.t.done = 1; save();
      if (Date.now() - S.t.end < 6000) beep().catch(() => {});
      scheduleReconcile();
    }
    bar.classList.add('dn');
    $('#tt').textContent = 'Recupero finito';
    $('#tp').style.transform = 'scaleX(1)';
    if (Date.now() - S.t.end > 60000) { S.t = null; save(); tick(); }
    return;
  }
  bar.classList.remove('dn');
  $('#tt').textContent = fmt(left);
  $('#tp').style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - left / S.t.tot))})`;
}
async function lock() { try { wl = await navigator.wakeLock.request('screen'); } catch {} }

/* Audio del recupero */
const mkwav = () => {
  const sr = 22050, n = Math.floor(sr * .9), b = new DataView(new ArrayBuffer(44 + n * 2));
  const ws = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  ws(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); ws(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / sr, k = t % .3; let v = 0;
    if (k < .15) { const e = Math.min(1, k / .008, (.15 - k) / .012); v = Math.sin(2 * Math.PI * 880 * t) * .6 * e; }
    b.setInt16(44 + i * 2, v * 32767, true);
  }
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
};
const bp = new Audio();
try { bp.src = mkwav(); } catch {}
bp.preload = 'auto';
let bpu = 0;
function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
    if (bpu || !bp.paused) return;
    bp.muted = true;
    Promise.resolve(bp.play()).then(() => { bp.pause(); bp.currentTime = 0; bp.muted = false; bpu = 1; }).catch(() => { bp.muted = false; });
  } catch {}
}
function beep() {
  if (document.hidden) return Promise.reject();
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; bp.muted = false; bp.currentTime = 0; } catch {}
  return Promise.resolve(bp.play());
}

/* Backup: export senza segreti, import validato */
function cleanForExport() {
  const o = JSON.parse(JSON.stringify(S));
  for (const k of ['nt', 'ntlog', 'njobs', 'njobV', 'bwn', 'gwn', 'nid', 'ndue', 'wg', 'wgid', 'wgt', 'wge', 'cur', 't', 'db', 'cat', 'cn', 'arch']) delete o[k];
  return o;
}
/* Copia per il backup: include le foto come data URL, così il file resta autonomo */
async function exportData() {
  const o = cleanForExport();
  for (const d of o.days || []) for (const e of d.ex || []) {
    const k = phKey(e.img);
    if (k) e.img = PH.get(k) || (await photoGet(k).catch(() => '')) || '';
  }
  return o;
}
async function exp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const nm = `scheda-backup_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}.json`;
  const f = new File([JSON.stringify({ app: 'scheda-palestra', v: 2, exportedAt: d.toISOString(), data: await exportData() }, null, 1)], nm, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: nm });
    else {
      const u = URL.createObjectURL(f);
      const a = document.createElement('a'); a.href = u; a.download = nm; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
  } catch { return; }
  S.lastBackup = d.getTime(); save(); render(true);
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.days)) throw new Error('Formato non valido');
  const o = JSON.parse(JSON.stringify(raw));
  for (const k of ['nt', 'ntlog', 'njobs', 'njobV', 'bwn', 'gwn', 'nid', 'ndue', 'wg', 'wgid', 'wgt', 'wge', 'cur', 't', 'db', 'cat', 'cn', 'arch']) delete o[k];
  const clamp = (n, a, b, d) => Number.isFinite(+n) ? Math.max(a, Math.min(b, +n)) : d;
  const nid = (v, p) => { const s = unsafe(v).slice(0, 24); return s || p + uid(); };
  const ids = new Set();
  o.days = o.days.slice(0, 100).map((d, di) => {
    if (!d || typeof d !== 'object') throw new Error('Giorno non valido');
    const did = nid(d.id, 'g' + di + '-');
    return {
      id: did, n: String(d.n || 'Giorno').slice(0, 80), sub: String(d.sub || '').slice(0, 120),
      req: d.req ? 1 : 0, wd: Number.isInteger(+d.wd) && +d.wd >= 0 && +d.wd <= 6 ? +d.wd : -1,
      ex: (Array.isArray(d.ex) ? d.ex.slice(0, 80) : []).map((e, ei) => {
        if (!e || typeof e !== 'object') throw new Error('Esercizio non valido');
        const t = ['F', 'I', 'FI'].includes(e.t) ? e.t : 'I';
        return {
          id: nid(e.id, 'e' + di + '-' + ei + '-'), n: String(e.n || 'Esercizio').slice(0, 120), t,
          s: Math.round(clamp(e.s, 1, 20, 3)), r: String(e.r || '8–12').slice(0, 20),
          rest: Math.round(clamp(e.rest, 0, 900, 90)), rir: String(e.rir || '2').slice(0, 12),
          note: String(e.note || '').slice(0, 1000), step: clamp(e.step, .25, 50, 2.5),
          img: safeImg(e.img), code: e.code ? unsafe(e.code).slice(0, 12) : ''
        };
      })
    };
  });
  o.days.forEach(d => d.ex.forEach(e => ids.add(e.id)));
  o.logs = (Array.isArray(o.logs) ? o.logs.slice(0, 5000) : []).map((l, li) => {
    if (!l || typeof l !== 'object') return null;
    const ex = (Array.isArray(l.ex) ? l.ex.slice(0, 80) : []).map(e => {
      if (!e || typeof e !== 'object') return null;
      const sets = (Array.isArray(e.sets) ? e.sets.slice(0, 50) : []).map(s => ({
        w: clamp(s.w, 0, 1000, 0), r: Math.round(clamp(s.r, 0, 200, 0)),
        q: s.q == null ? undefined : Math.round(clamp(s.q, 0, 10, 0)),
        ts: Math.round(clamp(s.ts, 0, 9e9, 0))
      }));
      return sets.length ? {
        id: nid(e.id, 'e-' + li + '-'), c: e.c ? unsafe(e.c).slice(0, 12) : '',
        n: String(e.n || 'Esercizio').slice(0, 120), t: ['F', 'I', 'FI'].includes(e.t) ? e.t : 'I',
        rs: Math.round(clamp(e.rs, 0, 900, 90)), note: String(e.note || '').slice(0, 1000),
        sk: Math.round(clamp(e.sk, 0, 50, 0)), sets
      } : null;
    }).filter(Boolean);
    if (!ex.length) return null;
    return {
      id: nid(l.id, 'l' + li + '-'), at: +l.at || Date.now(), dayId: unsafe(l.dayId).slice(0, 24),
      dayName: String(l.dayName || 'Allenamento').slice(0, 80), pg: String(l.pg || 'Scheda 2').slice(0, 40),
      dur: Math.round(clamp(l.dur, 0, 86400, 0)), ex,
      ed: l.ed ? 1 : 0, dur0: l.dur0 ? Math.round(clamp(l.dur0, 0, 86400, 0)) : undefined
    };
  }).filter(Boolean);
  o.bw = (Array.isArray(o.bw) ? o.bw.slice(0, 5000) : []).map((b, bi) => b && typeof b === 'object' ? {
    id: nid(b.id, 'b' + bi + '-'), at: +b.at || Date.now(), kg: clamp(b.kg, 20, 400, 0)
  } : null).filter(b => b && b.kg);
  if (o.plan && typeof o.plan === 'object' && o.plan.items && typeof o.plan.items === 'object') {
    const items = {};
    for (const [k, v] of Object.entries(o.plan.items)) {
      if (!ids.has(k) || !v || typeof v !== 'object') continue;
      items[k] = { t: String(v.t || '').slice(0, 300), kg: v.kg == null ? null : clamp(v.kg, 0, 1000, null), s: v.s == null ? null : Math.round(clamp(v.s, 1, 30, 1)), r: v.r == null ? null : String(v.r).slice(0, 20) };
    }
    o.plan = { at: +o.plan.at || Date.now(), items };
  } else delete o.plan;
  o.theme = ['light', 'dark'].includes(o.theme) ? o.theme : undefined;
  const gtm = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(o.gt || ''));
  o.gt = gtm ? gtm[0] : '17:00';
  o.bwf = [0, 2, 7].includes(+o.bwf) ? +o.bwf : 2;
  o.pgn = String(o.pgn || 'Scheda 2').slice(0, 40);
  if (o.np && typeof o.np === 'object') {
    const np = {};
    for (const k of ['rec', 'evt', 'gym', 'peso', 'open']) if (o.np[k] === 0 || o.np[k] === 1) np[k] = o.np[k];
    o.np = np;
  } else delete o.np;
  o.progv = 2; o.planv = 3; o.dbv = 0;
  return o;
}

/* Migrazione foto da data URL a IndexedDB, pulizia delle foto orfane */
let phMig = Promise.resolve();
function migratePhotos() {
  phMig = phMig.then(async () => {
    let changed = false;
    for (const d of S.days || []) for (const e of d.ex || []) {
      if (/^data:image\//i.test(e.img || '')) {
        const ref = await photoStore(e.img);
        if (ref && ref !== e.img) { e.img = ref; changed = true; }
      } else if (e.img && !phKey(e.img)) e.img = '';
    }
    const used = new Set();
    (S.days || []).forEach(d => (d.ex || []).forEach(e => { const k = phKey(e.img); if (k) used.add(k); }));
    for (const k of await photoKeys()) if (!used.has(k)) { PH.delete(k); PHmiss.delete(k); await photoDel(k); }
    if (changed) { save(); render(true); if ($('#sh').open) hydrateImgs($('#shc')); }
  }).catch(() => {});
  return phMig;
}

function initImport() {
  $('#bi').addEventListener('change', async ev => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    try {
      const J = JSON.parse(await f.text()), raw = J.data || J;
      const clean = sanitizeState(raw);
      const w = J.exportedAt ? new Date(J.exportedAt).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' }) : 'data sconosciuta';
      if (!confirm('Ripristinare il backup del ' + w + '? I dati attuali verranno sostituiti. Le impostazioni delle notifiche resteranno quelle di questo dispositivo.')) return;
      await cancelAllJobs();
      await photoClear(); PH.clear(); PHmiss.clear();
      S = clean;
      S.nt = { topic: randTopic(), on: 0 };
      S.njobs = {}; S.njobV = 1; S.ntlog = [];
      ensureCodes();
      dbbuild();
      save();
      await migratePhotos();
      theme();
      V.tab = 'home'; V.rep = null; V.day = null; V.edit = false;
      migrateLegacy();
      scheduleReconcile(true);
      render();
      toast('Backup ripristinato');
    } catch { alert('File di backup non valido'); }
  });
}

function migrateLegacy() {
  // completo le parti mancanti dopo un import o un aggiornamento
  if (S.bwf == null) S.bwf = 2;
  if (!S.gt) S.gt = '17:00';
  if (S.nt && !S.nt.topic) S.nt.topic = randTopic();
  (S.days || []).forEach(d => {
    d.sub = d.sub || '';
    (d.ex || []).forEach(e => {
      if (!T[e.t]) e.t = 'I';
      if (e.step == null || !(e.step > 0)) e.step = 2.5;
    });
  });
  (S.logs || []).forEach(l => {
    l.pg = l.pg || 'Scheda 2';
    (l.ex || []).forEach(e => { if (!T[e.t]) e.t = 'I'; });
  });
}

/* Render */
function render(keep) {
  if (S.cur && !S.days.some(d => d.id === S.cur.day)) { S.cur = null; S.t = null; save(); scheduleReconcile(true); }
  const y = scrollY, v = V.tab;
  $('#app').innerHTML = v === 'day' ? dayv() : v === 'sess' && S.cur ? sess() : v === 'rep' ? repv() : v === 'st' ? statv() : home();
  hydrateImgs($('#app'));
  const active = v === 'rep' ? 'rep' : v === 'st' ? 'st' : 'home';
  document.querySelectorAll('#tabs button').forEach(b => {
    const on = b.dataset.t === (v === 'rep' ? 'rep' : v === 'st' ? 'st' : 'home');
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  el(); pg();
  scrollTo(0, keep ? y : 0);
  void active;
}
function el() {
  const e = $('#el');
  if (e && S.cur) e.textContent = hms(Math.max(0, Math.floor((Date.now() - S.cur.t0) / 1000)));
}
function pg() {
  const b = $('#pgb');
  if (!b || !S.cur) return 0;
  const [d, t, p] = pc();
  b.style.transform = `scaleX(${p / 100})`;
  const lbl = $('#pgt');
  if (lbl) lbl.textContent = p + '% · ' + d + '/' + t + ' serie';
  return p;
}

/* Azioni */
const isF = t => t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

document.addEventListener('input', ev => {
  const t = ev.target, D = t.dataset;
  if (!D.k || !S.cur) return;
  const x = S.cur.ex[+D.x];
  if (!x) return;
  if (D.k === 'note') x.note = t.value;
  else if (x.sets[+D.s]) x.sets[+D.s][D.k] = t.value;
  save();
  if (D.k !== 'note') nreD();
});

document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'gt') { S.gt = t.value || '17:00'; save(); scheduleReconcile(true); }
  if (t.id === 'sx') { V.sx = t.value; render(true); }
  if (t.id === 'fi' && t.files && t.files[0]) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 240;
      const m = Math.min(im.width, im.height);
      c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 240, 240);
      pimg = c.toDataURL('image/jpeg', .78);
      const p = $('#pv');
      if (p) { p.className = 'ti ti-lg'; p.style.backgroundImage = `url(${pimg})`; p.textContent = ''; p.dataset.mono = ''; p.setAttribute('role', 'img'); p.setAttribute('aria-label', 'Anteprima esercizio'); }
      URL.revokeObjectURL(im.src);
    };
    im.src = URL.createObjectURL(t.files[0]);
  }
});

document.addEventListener('click', async ev => {
  const btn = ev.target.closest('[data-a]');
  if (!btn) return;
  const D = btn.dataset, a = D.a;
  const d = S.days.find(x => x.id === V.day), c = S.cur, x = +D.x, s = +D.s;
  const xe = () => S.days.find(y => y.id === c.day).ex.find(y => y.id === c.ex[x].id);

  switch (a) {
    case 'tab': V.tab = D.t; V.rep = null; V.edit = false; break;
    case 'rt': V.rt = D.t; break;
    case 'day': V.day = D.d; V.tab = 'day'; V.edit = false; break;
    case 'back': V.tab = 'home'; break;
    case 'edit': V.edit = !V.edit; break;
    case 'ex': if (!V.edit && D.e !== 'new') return; sheet(D.e); return;
    case 'pic': $('#fi') && $('#fi').click(); return;
    case 'sc': closeSheet(); return;
    case 'ss': {
      const e = V.se;
      if (!e) return;
      const oldRef = e.img || '';
      let ref = pimg || '';
      if (/^data:image\//i.test(ref)) ref = await photoStore(ref);
      else if (ref && !phKey(ref)) ref = '';
      Object.assign(e, {
        n: $('#fn').value.trim() || 'Esercizio', t: $('#ft').value,
        s: Math.max(1, +$('#fs').value || 3), r: $('#fr').value || '8–12',
        rest: Math.max(0, +$('#fe').value || 90), rir: $('#fq').value || '2',
        step: num($('#fp').value) || 2.5, note: $('#fo').value,
        img: ref, code: fcode($('#fc').value, $('#fn').value.trim() || 'Esercizio')
      });
      if (V.nw) { d.ex.push(e); ensureCodes(); }
      if (phKey(oldRef) && oldRef !== ref) photoDel(phKey(oldRef));
      save(); closeSheet(); return;
    }
    case 'sd': {
      if (!V.se || !confirm('Eliminare questo esercizio?')) return;
      const oldRef = V.se.img || '';
      d.ex = d.ex.filter(y => y !== V.se);
      if (phKey(oldRef)) photoDel(phKey(oldRef));
      save(); closeSheet(); return;
    }
    case 'nd': {
      const n = prompt('Nome del giorno (es. Giorno D)');
      if (!n) return;
      S.days.push({ id: uid(), n: n.slice(0, 80), sub: (prompt('Descrizione (es. Push)') || '').slice(0, 120), req: 0, wd: -1, ex: [] });
      save(); break;
    }
    case 'rn': {
      const n = prompt('Nome', d.n);
      if (n) { d.n = n.slice(0, 80); d.sub = (prompt('Descrizione', d.sub) ?? d.sub).slice(0, 120); save(); }
      break;
    }
    case 'dd':
      if (S.cur && S.cur.day === d.id) { alert('Termina prima la sessione in corso.'); return; }
      if (confirm('Eliminare il giorno e i suoi esercizi?')) { S.days = S.days.filter(y => y !== d); save(); V.tab = 'home'; }
      break;
    case 'start': start(D.d || (S.days.find(z => z.id === V.day) || {}).id); return;
    case 'res': V.tab = 'sess'; break;
    case 'w': {
      const z = c.ex[x].sets[s];
      if (z.d) return;
      const v = Math.max(0, Math.round((num(z.w) + D.v * (xe().step || 2.5)) * 100) / 100);
      z.w = v;
      const inp = btn.parentElement.querySelector('input');
      if (inp) inp.value = v;
      save(); nreD(); return;
    }
    case 'r': {
      const z = c.ex[x].sets[s], e = xe();
      const lo = parseInt((pl(e) || {}).r || e.r) || 1;
      if (z.d) return;
      let v = num(z.r);
      v = !v ? (D.v > 0 ? lo : 0) : Math.max(0, v + +D.v);
      z.r = v || '';
      const inp = btn.parentElement.querySelector('input');
      if (inp) inp.value = z.r;
      save(); nreD(); return;
    }
    case 'rr': {
      const z = c.ex[x].sets[s];
      if (z.d) return;
      const q = [1, 2, 3, 4, 0];
      z.q = z.q == null ? 1 : (q[q.indexOf(z.q) + 1] ?? null);
      save(); break;
    }
    case 'ck': {
      const z = c.ex[x].sets[s], e = xe(), o = z.d;
      z.d = (o + 1) % 3;
      z.t = z.d === 1 ? Date.now() : 0;
      if (o === 1 && S.t && S.t.k === x + ':' + s) { S.t = null; scheduleReconcile(true); tick(); }
      const p = pc()[2];
      if (z.d === 1) {
        unlock();
        if (p < 100) {
          const mm = nmx(c, x, s);
          rest(e.rest, x + ':' + s, mm.b, mm.t);
        } else { S.t = null; scheduleReconcile(true); tick(); }
        const hist = Math.max((dbe(e) || {}).best || 0, ...S.logs.flatMap(g => g.ex.filter(y => same(y, e)).flatMap(y => y.sets.map(q => q.w))));
        const w = num(z.w), pw = (c.pw = c.pw || {})[e.id] || 0, prv = Math.max(hist, pw);
        if (hist > 0 && w > prv) {
          c.pw[e.id] = w;
          nevent('Nuovo record', 'Nuovo massimale su ' + e.n + ': ' + w + ' kg\n+' + Math.round((w - prv) * 100) / 100 + ' kg sul precedente (' + prv + ' kg)');
        }
        const m = [100, 50].find(k => p >= k && (c.m || 0) < k);
        if (m) {
          c.m = m;
          const pn = pc(), body = pn[0] + ' serie su ' + pn[1] + ' in ' + hms(Math.max(0, Math.floor((Date.now() - c.t0) / 1000)));
          if (m === 100) nevent('Allenamento completato', body + '. Termina la sessione per salvarla.');
          else nevent('Metà allenamento', body + '.');
        }
      }
      nre(); save(); render(true);
      if (p === 100 && z.d) setTimeout(() => { const g = $('.big-finish'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150);
      return;
    }
    case 'add': {
      const q = c.ex[x].sets, p = q[q.length - 1] || {};
      q.push({ w: p.w || '', r: p.r || '', d: 0 }); save(); nre(); break;
    }
    case 'sg':
      c.ex[x].sets.forEach(z => { if (!z.d) z.w = +D.kg; });
      save(); scheduleReconcile(); break;
    case 'fin': fin(); return;
    case 'rep': V.rep = D.l; break;
    case 'repb': V.rep = null; break;
    case 'dl': {
      if (!confirm('Eliminare questo report?')) return;
      const gone = S.logs.find(l => l.id === V.rep);
      S.logs = S.logs.filter(l => l.id !== V.rep); V.rep = null;
      if (gone) dbfix(gone);
      save(); wsync(true); break;
    }
    case 'exp': exp(); return;
    case 'imp': $('#bi') && $('#bi').click(); return;
    case 'tm':
      if (S.t) {
        S.t.end += D.v * 1000; S.t.tot = Math.max(5, S.t.tot + +D.v); S.t.done = 0;
        save(); tick(); scheduleReconcile();
      }
      return;
    case 'tx': S.t = null; save(); scheduleReconcile(true); tick(); return;
    case 'cp': copyText(D.n, btn); return;
    case 'ssc': V.sc = D.v; break;
    case 'sp': V.sp = D.v; break;
    case 'sdn': V.sdn = D.v; break;
    case 'se': {
      const l = S.logs.find(y => y.id === D.l);
      if (l) sesheet(l, +D.i, +D.j);
      return;
    }
    case 'sse': {
      const [id, i, j] = V.es, l = S.logs.find(y => y.id === id);
      if (!l) return;
      const s2 = l.ex[i].sets[j], q = $('#eq').value;
      s2.w = num($('#ew').value); s2.r = num($('#er').value);
      if (q === '') delete s2.q; else s2.q = +q;
      l.ed = 1; dbfix({ ex: [l.ex[i]] }); save(); wsync(true); closeSheet(); return;
    }
    case 'sdl': {
      const [id, i, j] = V.es, l = S.logs.find(y => y.id === id);
      if (!l || !confirm('Eliminare questa serie?')) return;
      const e2 = l.ex[i];
      e2.sets.splice(j, 1); l.ed = 1;
      if (!e2.sets.length) l.ex.splice(i, 1);
      dbfix({ ex: [e2] });
      if (!l.ex.length) { S.logs = S.logs.filter(y => y !== l); V.rep = null; }
      save(); wsync(true); closeSheet(); return;
    }
    case 'ed': {
      const l = S.logs.find(y => y.id === D.l);
      if (l) edsheet(l);
      return;
    }
    case 'eav': {
      const l = S.logs.find(y => y.id === V.ed);
      if (!l) return;
      const av = avgDur(l);
      $('#eh').value = Math.floor(av / 3600); $('#em').value = Math.round(av % 3600 / 60);
      return;
    }
    case 'sed': {
      const l = S.logs.find(y => y.id === V.ed);
      if (!l) return;
      const d2 = (+$('#eh').value || 0) * 3600 + (+$('#em').value || 0) * 60;
      if (d2 < 60) { toast('Durata non valida'); return; }
      l.dur0 = l.dur0 || l.dur; l.dur = d2; l.ed = 1; save(); wsync(true); closeSheet(); return;
    }
    case 'np': {
      S.np = S.np || {};
      S.np[D.k] = NPf(D.k) ? 0 : 1;
      save(); scheduleReconcile(true); reopenSettings('[data-a="np"][data-k="' + D.k + '"]'); return;
    }
    case 'wgt': {
      S.wg = S.wg ? 0 : 1; save();
      if (!S.wg && S.wgid) { ndel(S.wgid); S.wgid = null; save(); }
      reopenSettings('[data-a="wgt"]');
      if (S.wg) wsync(true);
      return;
    }
    case 'wgcp': copyText((S.nt.topic || '') + '-w', btn); return;
    case 'th': S.theme = D.v || null; save(); theme(); reopenSettings('[data-a="th"][data-v="' + D.v + '"]'); return;
    case 'set': setsheet(); return;
    case 'ntcp': copyText(S.nt.topic || '', btn); return;
    case 'ntregen': await regenerateTopic(); reopenSettings('[data-a="ntregen"]'); return;
    case 'nton': {
      S.nt = S.nt || { topic: '', on: 0 };
      if (S.nt.on) { S.nt.on = 0; save(); await reconcileJobs(); }
      else { if (!S.nt.topic) S.nt.topic = randTopic(); S.nt.on = 1; save(); scheduleReconcile(true); }
      reopenSettings('[data-a="nton"]'); return;
    }
    case 'nttest': await sendTest(btn); return;
    case 'ntdiag': runDiag(); return;
    case 'ntcancel': cancelDiag(); return;
    case 'bwf': S.bwf = +D.v; save(); scheduleReconcile(true); reopenSettings('[data-a="bwf"][data-v="' + D.v + '"]'); return;
    case 'bpt':
      beep().then(() => { bpu = 1; btn.textContent = 'Bip riprodotto'; })
        .catch(() => { btn.textContent = 'Audio bloccato: controlla il volume'; });
      return;
    case 'pl': plsheet(); return;
    case 'pla': {
      const r = plan($('#plt').value);
      closeSheet();
      alert('Piano applicato: ' + r.n + ' esercizi' + (r.miss.length ? '\nNon riconosciuti:\n' + r.miss.join('\n') : ''));
      return;
    }
    case 'bw': bwsheet(); return;
    case 'bwp': { const i = $('#bwv'); i.value = Math.round((num(i.value) + +D.v) * 10) / 10; return; }
    case 'bws': {
      const kg = num($('#bwv').value);
      if (kg < 20 || kg > 300) { toast('Peso non valido: inserisci un valore tra 20 e 300 kg'); return; }
      (S.bw = S.bw || []).push({ id: uid(), at: Date.now(), kg });
      save(); closeSheet(); scheduleReconcile(true); wsync(true); return;
    }
    case 'bwd':
      if (confirm('Eliminare questa misurazione?')) { S.bw = S.bw.filter(y => y.id !== D.id); save(); scheduleReconcile(true); }
      break;
    default: return;
  }
  render(['add', 'edit', 'sg', 'bwd'].includes(a));
});

/* Dialog: alla chiusura si torna alla vista aggiornata, con il focus sull'elemento di partenza */
$('#sh').addEventListener('close', () => {
  if (typeof cancelDiag === 'function') cancelDiag();
  render(true);
  const trail = sheetBack;
  sheetBack = [];
  for (const sel of trail) {
    const f = document.querySelector(sel);
    if (f && !f.disabled) { f.focus({ preventScroll: true }); break; }
  }
});
/* Tab e Maiusc+Tab girano dentro il dialogo senza uscire sulla pagina */
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Tab' || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const d = $('#sh');
  if (!d || !d.open) return;
  const f = [...d.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  if (!f.length) { ev.preventDefault(); return; }
  const first = f[0], last = f[f.length - 1], a = document.activeElement;
  if (!d.contains(a)) { ev.preventDefault(); first.focus(); return; }
  if (ev.shiftKey && (a === first || a === d || a === $('#shc'))) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && a === last) { ev.preventDefault(); first.focus(); }
});

/* Tastiera e viewport */
document.addEventListener('focusin', ev => {
  const t = ev.target;
  if (!isF(t)) return;
  document.documentElement.classList.add('kb');
  setTimeout(() => {
    if (document.activeElement !== t) return;
    const vh = window.visualViewport ? visualViewport.height : innerHeight;
    const r = t.getBoundingClientRect();
    if (r.top < 100 || r.bottom > vh * .62) t.scrollIntoView({ block: 'center' });
  }, 320);
});
document.addEventListener('focusout', () => setTimeout(() => { if (!isF(document.activeElement)) document.documentElement.classList.remove('kb'); }, 120));

/* Ciclo di vita */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { bpu = 0; flushSave(); return; }
  tick();
  if (S.cur) lock();
  scheduleReconcile(true);
  wsync();
  render(true);
});
document.addEventListener('pointerdown', () => { if (S.cur && !bpu) unlock(); }, { passive: true });
window.addEventListener('pagehide', () => { flushSave(); });
window.addEventListener('beforeunload', () => { flushSave(); });

/* Avvio */
initImport();
if (S.bwf == null) S.bwf = 2;
if (!S.gt) S.gt = '17:00';
let mg = null;
if (firstRun) {
  S.days = newprog();
  S.days.forEach(d => { d.ex = d.ex || []; if (d.wd == null) d.wd = -1; });
  S.progv = 2; S.planv = 3;
  plan(DP3);
} else if ((S.progv || 0) < 2 && !S.cur) mg = migrate3();
else {
  if (!S.plan) plan(DP);
  if ((S.planv || 0) < 2) { plan(DP2); S.planv = 2; }
}
ensureCodes();
if (S.dbv !== 1) dbbuild();
ensureCodes();
theme();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { theme(); render(true); }); } catch {}
S.nt = S.nt || { topic: randTopic(), on: 0 };
if (!S.nt.topic) S.nt.topic = randTopic();
S.njobV = S.njobV || 0;
migrateLegacy();
save();
initNotifications();
wsync();
if (S.t) { iv = setInterval(tick, 250); tick(); }
if (S.cur) lock();
render();
migratePhotos();
if (mg) setTimeout(() => alert('Nuova scheda caricata: Martedì, Giovedì e Sabato.\nStorico conservato: i pesi si ritrovano tramite il codice di ogni esercizio.' + (mg.z ? '\nRimosse ' + mg.z + ' serie registrate con 0 ripetizioni.' : '')), 600);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
