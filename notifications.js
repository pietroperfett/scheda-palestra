/* Notifiche via ntfy: job dichiarativi, riconciliazione e diagnostica */
const NTB = () => `https://ntfy.sh/${encodeURIComponent(S.nt && S.nt.topic || '')}`;
const NT = () => !!(S.nt && S.nt.on && S.nt.topic);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const appLink = () => {
  try { return /^https?:$/.test(location.protocol) ? location.origin + location.pathname : ''; } catch { return ''; }
};

function nlog(title, ok, info, sec) {
  S.ntlog = [{ t: Date.now(), l: title, ok, i: info || '', s: sec || 0 }, ...(S.ntlog || [])].slice(0, 8);
  save();
}

async function npost(h, body, sec) {
  if (!NT()) return null;
  const headers = { ...h };
  if (sec != null) headers.Delay = Math.max(0, Math.round(sec)) + 's';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(NTB(), { method: 'POST', headers, body, signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    nlog(h.Title, r.ok, r.ok ? '' : 'HTTP ' + r.status + (j.error ? ' · ' + j.error : ''), sec);
    return r.ok && j.id ? j.id : null;
  } catch (e) {
    nlog(h.Title, false, e && e.name === 'AbortError' ? 'tempo scaduto' : 'nessuna risposta dal server', sec);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function ndel(id) {
  if (!id || !S.nt || !S.nt.topic) return;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    await fetch(`${NTB()}/${encodeURIComponent(id)}`, { method: 'DELETE', signal: ctrl.signal });
  } catch {} finally {
    clearTimeout(timer);
  }
}

function notifHeaders(d) {
  const h = { Title: d.title, Priority: String(d.priority || '4') };
  if (d.click) h.Click = d.click;
  return h;
}

function weightBaseAt() {
  const b = S.bw || [];
  if (!b.length) return 0;
  const d = new Date(b[b.length - 1].at);
  d.setHours(8, 0, 0, 0);
  d.setDate(d.getDate() + S.bwf);
  return d.getTime();
}

function desiredJobs() {
  const out = {};
  if (!NT()) return out;
  const now = Date.now();
  const link = appLink();
  /* Include anche i job che partono entro 10 secondi: servono a riconoscere
     quelli già programmati e a non annullarli mentre stanno per arrivare. */
  const add = (key, due, title, body, priority) => {
    const sec = (due - now) / 1000;
    if (sec <= 0 || sec > 259200) return;
    out[key] = { due, title, body, priority: priority || '4', click: link, sig: [due, title, body, priority || '4'].join('|') };
  };

  if (S.t && !S.t.done && S.t.k && NPf('rec')) {
    add('rest', S.t.end, S.t.ti || 'Recupero finito', S.t.msg || 'Prossima serie');
  }

  if (S.cur && NPf('open')) {
    const due = S.cur.t0 + 9000 * 1000;
    if (due > now + 10000) add('open', due, 'Sessione ancora aperta', 'Se hai finito, termina la sessione per registrare la durata corretta.', '3');
  }

  if (NPf('gym')) {
    const [hh, mm] = (S.gt || '17:00').split(':').map(Number);
    for (let k = 0; k <= 3; k++) {
      const d = new Date(now);
      d.setDate(d.getDate() + k);
      d.setHours(hh || 17, mm || 0, 0, 0);
      const t = d.getTime(), sec = (t - now) / 1000;
      if (sec < 10 || sec > 259200) continue;
      const dd = S.days.find(x => x.wd === d.getDay());
      if (!dd) continue;
      if (k === 0 && S.logs.some(l => new Date(l.at).toDateString() === d.toDateString())) continue;
      const ds = S.logs.filter(l => l.dayName === dd.n && l.dur > 600 && l.dur <= 10800).map(l => l.dur);
      const est = ds.length ? Math.round(ds.reduce((a, b) => a + b, 0) / ds.length / 60) : 70;
      add('gym:' + t, t, 'Oggi si allena', `${dd.n} · ${dd.sub}\n${dd.ex.length} esercizi · circa ${est} min`);
    }
  }

  if (S.bwf && NPf('peso')) {
    const times = new Set();
    const base = weightBaseAt();
    if (base) { times.add(base); times.add(base + 864e5); }
    if (base < now + 6e4) {
      const n = new Date();
      n.setHours(8, 0, 0, 0);
      if (n.getTime() < now + 6e4) n.setDate(n.getDate() + 1);
      times.add(n.getTime());
      times.add(n.getTime() + 864e5);
    }
    for (const t of times) add('weight:' + t, t, 'Peso di oggi', 'Registra la pesata del mattino.', '3');
  }

  return out;
}

let navBusy = false, navPending = false, navTimer = null, navRetry = null, navFailed = false;

function scheduleReconcile(immediate) {
  clearTimeout(navTimer);
  navTimer = setTimeout(() => { reconcileJobs(); }, immediate ? 0 : 350);
}

/* Aggiorna lo stato nella schermata Impostazioni senza perdere la posizione */
function refreshSettingsIfOpen() {
  if (diagRunning) return;
  const d = document.getElementById('sh'), c = document.getElementById('shc');
  if (!d || !d.open || !c || !c.querySelector('#nttopic')) return;
  const a = document.activeElement;
  if (a && c.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  const top = c.scrollTop;
  let key = '';
  if (a && c.contains(a) && a.dataset && a.dataset.a) {
    key = '[data-a="' + a.dataset.a + '"]';
    if (a.dataset.k != null) key += '[data-k="' + a.dataset.k + '"]';
    if (a.dataset.v != null) key += '[data-v="' + a.dataset.v + '"]';
  }
  c.innerHTML = setsheetHTML();
  c.scrollTop = top;
  if (key) {
    const f = c.querySelector(key);
    if (f && !f.disabled) f.focus({ preventScroll: true });
  }
}

async function cancelAllJobs() {
  const cur = S.njobs || {};
  for (const o of Object.values(cur)) {
    if (o && o.id) await ndel(o.id);
  }
  S.njobs = {};
  save();
}

async function reconcileJobs() {
  if (navBusy) { navPending = true; return; }
  navBusy = true;
  navFailed = false;
  try {
    if (!NT()) {
      const keys = Object.keys(S.njobs || {});
      if (keys.length) {
        for (const key of keys) {
          const old = S.njobs[key];
          if (old && old.id && old.due > Date.now()) await ndel(old.id);
          delete S.njobs[key];
        }
        save();
      }
      return;
    }
    const desired = desiredJobs();
    const cur = S.njobs = S.njobs || {};
    const now = Date.now();
    for (const key of Object.keys(cur)) {
      const old = cur[key], d = desired[key];
      if (!d) {
        /* Non più desiderato: annulla solo se non è già partito */
        if (old && old.id && old.due > now) await ndel(old.id);
        delete cur[key];
        continue;
      }
      const stale = old.sig !== d.sig || Math.abs(old.due - d.due) > 1500;
      if (!stale) continue;
      /* Se sta per partire non si può più sostituire: meglio lasciarlo consegnare */
      if (old.due <= now + 1500) continue;
      /* Nuova scadenza troppo vicina per ntfy (minimo 10 s): resta il vecchio */
      if (d.due - now < 10000) continue;
      if (old.id) await ndel(old.id);
      delete cur[key];
    }
    for (const [key, d] of Object.entries(desired)) {
      if (cur[key]) continue;
      const sec = Math.round((d.due - Date.now()) / 1000);
      if (sec < 10) continue;
      const id = await npost(notifHeaders(d), d.body, sec);
      if (id) cur[key] = { id, due: d.due, sig: d.sig };
      else { navFailed = true; break; }
    }
    save();
  } finally {
    navBusy = false;
    if (navPending) { navPending = false; scheduleReconcile(true); }
    else {
      refreshSettingsIfOpen();
      if (navFailed) {
        clearTimeout(navRetry);
        navRetry = setTimeout(() => scheduleReconcile(true), 20000);
      }
    }
  }
}

function nevent(title, body) {
  if (!NT() || !NPf('evt')) return null;
  return npost({ Title: title, Priority: '4', ...(appLink() ? { Click: appLink() } : {}) }, body);
}

async function adoptLegacyJobs() {
  if (S.njobV === 1) return;
  const ids = new Set();
  (S.bwn || []).forEach(o => o && o.id && ids.add(o.id));
  (S.gwn || []).forEach(o => o && o.id && ids.add(o.id));
  if (S.nid) ids.add(S.nid);
  if (S.cur && S.cur.fid) ids.add(S.cur.fid);
  S.njobV = 1;
  S.njobs = {};
  S.bwn = []; S.gwn = []; S.nid = null; S.ndue = null;
  if (S.cur) delete S.cur.fid;
  save();
  for (const id of ids) await ndel(id);
}

async function initNotifications() {
  try { await adoptLegacyJobs(); } catch {}
  scheduleReconcile(true);
}

/* ---------- Diagnostica ---------- */
let diagRunning = false, diagCtrl = null;

function cancelDiag() {
  if (diagCtrl) {
    diagCtrl.aborted = true;
    if (diagCtrl.es) diagCtrl.es.close();
  }
}

async function waitUntil(fn, ctrl, ms, step) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (ctrl.aborted) return false;
    if (fn()) return true;
    await sleep(step || 250);
  }
  return false;
}

async function runDiag() {
  if (diagRunning) return;
  if (!NT()) return;
  diagRunning = true;
  const ctrl = diagCtrl = { aborted: false, es: null };
  const box = document.getElementById('ntd');
  const btn = document.getElementById('ntdiagbtn');
  const cancel = document.getElementById('ntcancel');
  if (box) box.innerHTML = '';
  if (btn) btn.disabled = true;
  if (cancel) cancel.hidden = false;
  const say = (s, cls) => {
    const el = document.getElementById('ntd');
    if (!el) return;
    const p = document.createElement('p');
    p.className = 'diag-line' + (cls ? ' ' + cls : '');
    p.textContent = s;
    el.appendChild(p);
  };
  let es = null;
  try {
    say('Collego il server…');
    es = new EventSource(NTB() + '/sse');
    ctrl.es = es;
    const got = {};
    es.onmessage = e => {
      try {
        const j = JSON.parse(e.data);
        if (j.event === 'message') got[j.id] = Date.now();
      } catch {}
    };
    const opened = await new Promise(resolve => {
      let done = false;
      const finish = v => { if (!done) { done = true; clearTimeout(t); resolve(v); } };
      const t = setTimeout(() => finish(false), 4500);
      es.onopen = () => finish(true);
      es.onerror = () => { if (!done) finish(false); };
      if (ctrl.aborted) finish(false);
    });
    if (ctrl.aborted) { say('Controllo annullato.', 'warn'); return; }
    if (!opened) { say('Server non raggiunto. Controlla la connessione e riprova.', 'err'); return; }
    say('Server raggiunto.', 'ok');

    const link = appLink();
    const t0 = Date.now();
    say('Invio la notifica di prova…');
    const a = await npost({ Title: 'Prova notifica', Priority: '4', ...(link ? { Click: link } : {}) }, 'Se leggi questo messaggio, le notifiche funzionano.');
    if (ctrl.aborted) { say('Controllo annullato.', 'warn'); return; }
    if (!a) { say('Invio rifiutato: ' + (((S.ntlog || [])[0] || {}).i || 'errore'), 'err'); return; }
    say('Messaggio accettato dal server. Attendo la pubblicazione…');
    const gotA = await waitUntil(() => !!got[a], ctrl, 10000, 250);
    if (ctrl.aborted) { say('Controllo annullato.', 'warn'); return; }
    say(gotA ? `Pubblicato in ${((got[a] - t0) / 1000).toFixed(1)} s.` : 'Pubblicazione non confermata entro 10 secondi.', gotA ? 'ok' : 'warn');

    const ND = 15;
    const t1 = Date.now();
    say(`Invio il messaggio programmato tra ${ND} secondi…`);
    const b = await npost({ Title: 'Prova programmata', Priority: '4', ...(link ? { Click: link } : {}) }, `Questo messaggio doveva arrivare dopo ${ND} secondi.`, ND);
    if (ctrl.aborted) { say('Controllo annullato.', 'warn'); return; }
    if (!b) { say('Programmazione rifiutata dal server.', 'err'); return; }
    say('Messaggio programmato accettato. Attendo l’arrivo…');
    const gotB = await waitUntil(() => !!got[b], ctrl, (ND + 15) * 1000, 250);
    if (ctrl.aborted) { say('Controllo annullato.', 'warn'); return; }
    say(gotB ? `Messaggio programmato arrivato dopo ${((got[b] - t1) / 1000).toFixed(1)} s.` : 'Il messaggio programmato non è arrivato entro il tempo previsto.', gotB ? 'ok' : 'err');
    if (gotA && gotB) say('Ora guarda il telefono: dovrebbero essere arrivate due notifiche. Se qui è tutto a posto ma non ne vedi, controlla le impostazioni di iOS o di ntfy.', 'hint');
  } catch (e) {
    if (!ctrl.aborted) say('Controllo interrotto: ' + ((e && e.message) || 'errore di rete'), 'err');
  } finally {
    if (es) es.close();
    diagRunning = false;
    diagCtrl = null;
    if (btn) btn.disabled = false;
    if (cancel) cancel.hidden = true;
  }
}

async function sendTest(btn) {
  if (!NT()) return;
  const out = document.getElementById('nttestres');
  if (btn) btn.disabled = true;
  if (out) { out.textContent = 'Invio in corso…'; out.className = 'm'; }
  const link = appLink();
  const id = await npost({ Title: 'Prova notifica', Priority: '4', ...(link ? { Click: link } : {}) }, 'Se leggi questo messaggio, le notifiche funzionano.');
  if (out) {
    out.textContent = id ? 'Notifica di prova accettata dal server.' : 'Invio non riuscito: ' + (((S.ntlog || [])[0] || {}).i || 'controlla la connessione');
    out.className = 'm ' + (id ? 'ok-text' : 'err-text');
  }
  if (btn) btn.disabled = false;
}

/* ---------- Impostazioni ---------- */
const NOTIF_TYPES = [
  ['rec', 'Recupero e prossima serie', 'Avvisi durante il recupero, con la serie successiva'],
  ['evt', 'Record e tappe', 'Quando superi un massimale o raggiungi metà allenamento'],
  ['gym', 'Promemoria palestra', 'Nei giorni in cui hai una scheda in calendario'],
  ['peso', 'Promemoria peso', 'All’orario e con la frequenza che scegli qui sotto'],
  ['open', 'Sessione rimasta aperta', 'Dopo 2 ore e 30 di sessione non terminata']
];

function notifSettingsHTML() {
  const nt = S.nt || { topic: '', on: 0 };
  const on = NT();
  const jobs = Object.keys(S.njobs || {}).length;
  const log = S.ntlog || [];
  const last = log[0];
  const lastFail = last && !last.ok;
  const statusDetail = on
    ? (jobs ? `${jobs} ${jobs === 1 ? 'promemoria programmato' : 'promemoria programmati'}` : 'Nessun promemoria in programma')
    : 'Serve l’app ntfy per ricevere gli avvisi anche con Scheda chiusa.';
  const setup = `<ol class="steps">
    <li>Installa <b>ntfy</b> sul telefono.</li>
    <li>In ntfy tocca <b>+</b>, scegli il server <b>ntfy.sh</b> e incolla il topic qui sotto.</li>
    <li>Torna qui e attiva le notifiche.</li>
  </ol>`;
  const topicRow = `<div class="topic-row">
    <code class="topic" id="nttopic">${esc(nt.topic)}</code>
    <button type="button" class="icon-btn" data-a="ntcp" aria-label="Copia topic">${ICON('copy')}</button>
    <button type="button" class="icon-btn" data-a="ntregen" aria-label="Genera un nuovo topic">${ICON('refresh')}</button>
  </div>`;
  const types = NOTIF_TYPES.map(([k, label, desc]) => `<div class="switch-row">
    <div><span class="switch-label">${label}</span><span class="m">${desc}</span></div>
    <button type="button" class="switch" role="switch" aria-checked="${on && NPf(k)}" aria-label="${label}" data-a="np" data-k="${k}"${on ? '' : ' disabled'}><span></span></button>
  </div>`).join('');
  const switchHint = on ? '' : '<p class="m note">Le categorie si attivano dopo aver acceso le notifiche.</p>';
  const logs = log.length
    ? log.map(x => `<div class="log-row ${x.ok ? '' : 'bad'}"><span class="mono">${tm(x.t)}</span><span>${esc(x.l)}</span><span>${x.ok ? 'accettato' + (x.s ? ' · tra ' + x.s + ' s' : '') : esc(x.i)}</span></div>`).join('')
    : '<p class="m">Nessun invio recente.</p>';

  return `<section aria-labelledby="notif-title">
    <h2 class="section-title" id="notif-title">Notifiche</h2>
    <div class="card status-card">
      <div class="status-head">
        <span class="status-dot ${on ? 'on' : ''}" aria-hidden="true"></span>
        <div><b>${on ? 'Notifiche attive' : 'Notifiche spente'}</b><p class="m">${statusDetail}</p></div>
      </div>
      ${lastFail ? `<p class="err-text small">Ultimo invio non riuscito: ${esc(last.i)}</p>` : ''}
      <button type="button" class="btn ${on ? 'secondary' : 'primary'}" data-a="nton">${on ? 'Disattiva notifiche' : 'Attiva notifiche'}</button>
    </div>
    <div class="card">
      <h3>Collegamento ntfy</h3>
      ${on ? `<details class="details"><summary>Come è collegato ntfy</summary>${setup}${topicRow}</details>` : `${setup}${topicRow}`}
      <p class="m note">Il topic funziona come una password: chi lo conosce può leggere e inviare messaggi. Non condividerlo e non includerlo nei backup.</p>
    </div>
    <div class="card">
      <h3>Cosa ricevere</h3>
      <div class="switch-list">${types}</div>
      ${switchHint}
      <div class="field-row">
        <label for="gt">Ora promemoria palestra</label>
        <input type="time" id="gt" class="input time-input" value="${S.gt || '17:00'}">
      </div>
    </div>
    <div class="card">
      <h3>Verifica</h3>
      <p class="m">Il controllo invia una notifica subito e una tra 15 secondi, poi aspetta che il server le pubblichi. Richiede circa 30 secondi.</p>
      <div class="button-row">
        <button type="button" class="btn secondary" data-a="nttest" id="nttestbtn" ${on ? '' : 'disabled'}>Invia prova</button>
        <button type="button" class="btn secondary" data-a="ntdiag" id="ntdiagbtn" ${on ? '' : 'disabled'}>Controllo completo</button>
      </div>
      <p id="nttestres" class="m" aria-live="polite"></p>
      <div id="ntd" class="diag" aria-live="polite"></div>
      <button type="button" class="btn ghost danger-text" data-a="ntcancel" id="ntcancel" hidden>Annulla controllo</button>
      ${on ? '' : '<p class="m">Attiva prima le notifiche per usare le prove.</p>'}
    </div>
    <details class="card details">
      <summary>Ultimi invii</summary>
      <div class="log-list">${logs}</div>
    </details>
    <details class="card details">
      <summary>Se il telefono non mostra i banner</summary>
      <p class="m">Impostazioni iOS → Notifiche → ntfy: consenti notifiche, banner e suoni, recapito immediato. In ntfy verifica che il topic non sia silenziato e prova a toglierlo e rimetterlo. Se il controllo qui sopra è verde ma il telefono resta muto, il problema è in queste impostazioni.</p>
    </details>
  </section>`;
}

/* Cambio topic: annulla i job sul vecchio canale prima di cambiare */
async function regenerateTopic() {
  if (!confirm('Generare un nuovo topic? Il codice attuale smetterà di funzionare e andrà aggiornato anche in ntfy.')) return;
  await cancelAllJobs();
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  S.nt = S.nt || {};
  S.nt.topic = 'gym-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  save();
  scheduleReconcile(true);
}
