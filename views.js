/* Viste: home, giorno, sessione, report e finestre */
function todayCard() {
  const n = new Date(), td = S.days.find(d => d.wd === n.getDay());
  if (!td || S.logs.some(l => l.dayId === td.id && new Date(l.at).toDateString() === n.toDateString())) return '';
  return `<button type="button" class="today-card" data-a="day" data-d="${esc(td.id)}">
    <span class="today-copy"><b class="today-title">Oggi in palestra</b><span class="today-sub">${esc(td.n)} · ${esc(td.sub)} · ${td.ex.length} esercizi</span></span>
    <span class="today-go">${ICON('chevronRight',22)}</span>
  </button>`;
}

function home() {
  const due = S.bwf && Date.now() >= nb();
  const dateLine = dt(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' });
  let top = '';
  if (S.cur) {
    const day = S.days.find(d => d.id === S.cur.day);
    const [d, t, p] = pc();
    top = `<section class="today-card resume-card">
      <div class="today-copy"><b class="today-title">Sessione in corso</b><span class="today-sub">${esc(day ? day.n : 'Allenamento')} · ${d}/${t} serie · ${p}%</span></div>
      <button type="button" class="btn on-accent" data-a="res">${ICON('play',18)} Riprendi</button>
    </section>`;
  } else top = todayCard();

  const rows = S.days.map(d => {
    const lg = [...S.logs].reverse().find(l => l.dayId === d.id);
    return `<button type="button" class="list-row" data-a="day" data-d="${esc(d.id)}">
      <span class="row-main"><span class="row-title">${esc(d.n)}</span><span class="m">${esc(d.sub)} · ${d.ex.length} esercizi</span></span>
      <span class="row-side"><span class="m">${lg ? 'Ultima: ' + dt(lg.at, { day: 'numeric', month: 'short' }) : 'Mai svolto'}</span>${ICON('chevronRight',18)}</span>
    </button>`;
  }).join('');

  return `<header class="page-head">
    <div><h1>Scheda</h1><p class="sub first-letter">${dateLine}</p></div>
    <button type="button" class="icon-btn" data-a="set" aria-label="Apri impostazioni">${ICON('settings')}</button>
  </header>
  ${top}
  ${due ? `<div class="notice"><span class="notice-ico">${ICON('scale')}</span><div class="notice-copy"><b>Peso di oggi</b><p class="m">Registra la pesata del mattino</p></div><button type="button" class="btn small secondary" data-a="bw">Registra</button></div>` : ''}
  <h2 class="section-title">Giorni della scheda</h2>
  <div class="list-card">${rows || emptyState('Nessun giorno', 'Aggiungi il primo giorno della scheda.')}</div>
  <button type="button" class="text-btn add-day" data-a="nd">${ICON('plus',16)} Aggiungi giorno</button>`;
}

function dayv() {
  const d = S.days.find(x => x.id === V.day);
  if (!d) return home();
  const ex = d.ex.map(e => {
    const l = last(e), it = pl(e);
    const meta = `<div class="meta-line"><span class="tag">${T[e.t][0]}</span><span class="sr mono">${(it && it.s) || e.s} × ${esc((it && it.r) || e.r)}</span><span>Rec ${fmt(e.rest)}</span><span>RIR ${esc(e.rir)}</span></div>`;
    const inner = `${tile(e)}<span class="row-main"><span class="ex-name">${esc(e.n)}${cdh(e)}</span>${meta}${l ? `<span class="m">Ultima volta · massimo <span class="mono">${Math.max(...l.sets.map(s => s.w))} kg</span></span>` : ''}${it ? `<span class="m">Coach · ${esc(it.t)}</span>` : ''}</span>${V.edit ? `<span class="row-side">${ICON('chevronRight',18)}</span>` : ''}`;
    return V.edit
      ? `<button type="button" class="list-row ex-row" data-a="ex" data-e="${esc(e.id)}">${inner}</button>`
      : `<div class="list-row ex-row">${inner}</div>`;
  }).join('');

  return `<div class="page-nav">
      <button type="button" class="text-btn" data-a="back">${ICON('chevronLeft',18)} Scheda</button>
      <button type="button" class="text-btn" data-a="edit">${V.edit ? 'Fine' : 'Modifica'}</button>
    </div>
    <header class="page-head compact"><div><h1>${esc(d.n)}</h1><p class="sub">${esc(d.sub)}</p></div></header>
    ${d.ex.length ? `<div class="list-card">${ex}</div>` : emptyState('Nessun esercizio', 'Aggiungi il primo esercizio a questo giorno.', V.edit ? '' : '<p class="m">Tocca Modifica per iniziare.</p>')}
    ${V.edit
      ? `<button type="button" class="btn secondary" data-a="ex" data-e="new">${ICON('plus',18)} Aggiungi esercizio</button>
         <button type="button" class="btn secondary" data-a="rn">Rinomina giorno</button>
         <button type="button" class="btn secondary danger-text" data-a="dd">${ICON('trash',18)} Elimina giorno</button>`
      : `<button type="button" class="btn primary" data-a="start" ${d.ex.length ? '' : 'disabled'}>${ICON('play',18)} Avvia sessione</button>`}`;
}

function sess() {
  const c = S.cur;
  if (!c) return home();
  const day = S.days.find(x => x.id === c.day);
  if (!day) return home();
  const al = pc()[2] === 100;
  let nxt = null;
  c.ex.forEach((x, xi) => x.sets.forEach((s, si) => { if (!nxt && !s.d) nxt = [xi, si]; }));
  const cards = c.ex.map((x, xi) => {
    const e = day.ex.find(y => y.id === x.id);
    if (!e) return '';
    const l = last(e), it = pl(e), sg = sug(e), dn = x.sets.length && x.sets.every(z => z.d);
    const target = `${(it && it.s) || e.s} × ${esc((it && it.r) || e.r)}`;
    const sets = x.sets.map((s, si) => {
      const dis = s.d ? ' disabled' : '';
      const a = `data-x="${xi}" data-s="${si}"`;
      const cls = s.d === 1 ? ' ok' : s.d === 2 ? ' no' : (nxt && nxt[0] === xi && nxt[1] === si ? ' next' : '');
      const ckLabel = s.d === 1 ? 'Segna come non fatta' : s.d === 2 ? 'Ripristina serie' : 'Segna come completata';
      const rLabel = `RIR serie ${si + 1}: ${s.q == null ? 'non impostato' : s.q}`;
      return `<div class="set${cls}" data-set="${xi}:${si}">
        <div class="set-top">
          <span class="set-n"><b>${si + 1}</b> Serie</span>
          <button type="button" class="rr${s.q == null ? '' : ' on'}" data-a="rr" ${a}${dis} aria-label="${rLabel}"><small>RIR</small><b>${s.q == null ? '–' : s.q}</b></button>
          <button type="button" class="ck" data-a="ck" ${a} aria-label="${ckLabel}">${s.d === 2 ? ICON('x',18) : ICON('check',18)}</button>
        </div>
        <div class="st">
          <button type="button" data-a="w" ${a} data-v="-1"${dis} aria-label="Diminuisci peso serie ${si + 1}">${ICON('minus',18)}</button>
          <input inputmode="decimal" autocomplete="off" data-k="w" ${a} value="${esc(s.w)}" placeholder="kg" aria-label="Peso in kg serie ${si + 1}"${dis}>
          <button type="button" data-a="w" ${a} data-v="1"${dis} aria-label="Aumenta peso serie ${si + 1}">${ICON('plus',18)}</button>
        </div>
        <div class="st">
          <button type="button" data-a="r" ${a} data-v="-1"${dis} aria-label="Diminuisci ripetizioni serie ${si + 1}">${ICON('minus',18)}</button>
          <input inputmode="numeric" autocomplete="off" data-k="r" ${a} value="${esc(s.r)}" placeholder="${esc((((it && it.r) || e.r)).split('–')[0])}" aria-label="Ripetizioni serie ${si + 1}"${dis}>
          <button type="button" data-a="r" ${a} data-v="1"${dis} aria-label="Aumenta ripetizioni serie ${si + 1}">${ICON('plus',18)}</button>
        </div>
      </div>`;
    }).join('');
    return `<section class="card ex-card">
      <div class="ex-head">${tile(e)}
        <div class="ex-title">
          <h3>${esc(e.n)}${cdh(e)}<button type="button" class="icon-btn tiny" data-a="cp" data-n="${esc(e.n)}" aria-label="Copia nome esercizio">${ICON('copy',15)}</button></h3>
          <div class="meta-line"><span class="tag">${T[e.t][0]}</span><span class="sr mono">${target}</span><span>Rec ${fmt(e.rest)}</span><span>RIR ${esc(e.rir)}</span></div>
        </div>
      </div>
      ${it ? `<p class="coach-note"><span class="coach-label">Coach</span> ${esc(it.t)}</p>` : ''}
      ${sg && !dn ? `<div class="suggest-row"><span>${ICON('arrowUp',16)} Sali a <b class="mono">${sg} kg</b></span><button type="button" class="btn small secondary" data-a="sg" data-x="${xi}" data-kg="${sg}">Applica</button></div>` : ''}
      ${e.note ? `<p class="nt">${esc(e.note)}</p>` : ''}
      ${l ? `<div class="last-time"><p class="m">Ultima volta · ${l.sets.map(s => `<span class="mono">${s.w}×${s.r}</span>`).join(' ')}</p>${l.note ? `<p class="m">Nota: ${esc(l.note)}</p>` : ''}</div>` : ''}
      <div class="sets">${sets}</div>
      <button type="button" class="text-btn add-set" data-a="add" data-x="${xi}">${ICON('plus',16)} Serie</button>
      ${dn ? `<label class="sr-only" for="note-${xi}">Nota esercizio ${esc(e.n)}</label><textarea class="nta" id="note-${xi}" rows="2" data-k="note" data-x="${xi}" placeholder="Nota su questo esercizio (la ritrovi nel report)">${esc(x.note)}</textarea>` : ''}
    </section>`;
  }).join('');

  return `<div id="pg" class="session-top">
      <div class="session-top-row">
        <b id="el" class="pill-timer mono">00:00</b>
        <span id="pgt" class="pt mono">0% · 0/0 serie</span>
        <button type="button" class="text-btn danger-text" data-a="fin">Termina</button>
      </div>
      <div class="bar"><div id="pgb"></div></div>
    </div>
    <header class="page-head compact"><div><h1>${esc(day.n)}</h1><p class="sub">${esc(day.sub)}</p></div></header>
    ${cards}
    ${al ? `<button type="button" class="btn accent big-finish" data-a="fin">Termina allenamento</button>` : ''}`;
}

function seg() {
  return `<div class="seg" role="group" aria-label="Sezione report">
    <button type="button" class="${V.rt === 'bw' ? '' : 'on'}" data-a="rt" data-t="wk" aria-pressed="${V.rt !== 'bw'}">Allenamenti</button>
    <button type="button" class="${V.rt === 'bw' ? 'on' : ''}" data-a="rt" data-t="bw" aria-pressed="${V.rt === 'bw'}">Peso</button>
  </div>`;
}

function bwv() {
  const all = S.bw || [], b = [...all].reverse();
  const w7 = all.filter(x => Date.now() - x.at < 7 * 864e5);
  const av = w7.length ? avg(w7.map(x => x.kg)) : 0;
  const rows = b.map((x, i) => {
    const p = b[i + 1], d = p ? Math.round((x.kg - p.kg) * 10) / 10 : 0;
    return `<div class="list-row static-row">
      <span class="row-main"><span class="row-title mono">${x.kg} kg</span><span class="m">${dt(x.at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${tm(x.at)}</span></span>
      <span class="row-side">${p ? `<span class="m mono ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : ''}${d} kg</span>` : ''}
      <button type="button" class="icon-btn tiny" data-a="bwd" data-id="${esc(x.id)}" aria-label="Elimina misurazione del ${dt(x.at, { day: 'numeric', month: 'long' })}">${ICON('trash',16)}</button></span>
    </div>`;
  }).join('');
  return `<header class="page-head"><div><h1>Report</h1></div></header>${seg()}
    <div class="card summary-card"><div><p class="m">Media ultimi 7 giorni</p><b class="metric mono">${av ? av.toFixed(1) + ' kg' : '—'}</b></div><button type="button" class="btn small secondary" data-a="bw">Registra</button></div>
    ${b.length ? `<div class="list-card">${rows}</div>` : emptyState('Nessuna pesata', 'Registra il peso corporeo per vedere media e variazioni.')}`;
}

const AN = l => {
  const a = [];
  if (l.dur > 10800) a.push('durata ' + hms(l.dur));
  if (l.dur < 300) a.push('durata troppo breve');
  const z = l.ex.reduce((n, e) => n + e.sets.filter(s => !(s.r > 0)).length, 0);
  if (z) a.push(z + ' serie con 0 ripetizioni');
  return a;
};
const avgDur = l => {
  const o = S.logs.filter(x => x !== l && x.dur > 600 && x.dur <= 10800);
  const s = o.filter(x => x.dayName === l.dayName), a = s.length ? s : o;
  return a.length ? Math.round(avg(a.map(x => x.dur))) : 0;
};

function repv() {
  const l = S.logs.find(x => x.id === V.rep);
  if (l) return det(l);
  if (V.rt === 'bw') return bwv();
  const rows = [...S.logs].reverse().map(l => `<button type="button" class="list-row" data-a="rep" data-l="${esc(l.id)}">
    <span class="row-main"><span class="row-title">${esc(l.dayName)}${AN(l).length ? `<span class="warn-mark" aria-label="Da controllare">${ICON('alert',15)}</span>` : ''}</span>
      <span class="m">${dt(l.at, { day: 'numeric', month: 'short', year: 'numeric' })} · ${tm(l.at)} · ${hms(l.dur)}</span>
      <span class="m mono">${l.ex.reduce((a, e) => a + e.sets.length, 0)} serie · ${fkg(vol(l))} di volume</span></span>
    <span class="row-side">${ICON('chevronRight',18)}</span>
  </button>`).join('');
  return `<header class="page-head"><div><h1>Report</h1><p class="sub">${S.logs.length} ${S.logs.length === 1 ? 'sessione salvata' : 'sessioni salvate'}</p></div></header>${seg()}
    ${S.logs.length ? `<div class="list-card">${rows}</div>` : emptyState('Nessuna sessione salvata', 'Avvia un allenamento dalla scheda. Qui trovi durata, serie e volume.')}
    <div class="button-row backup-row"><button type="button" class="btn secondary" data-a="exp">${ICON('download',18)} Esporta backup</button><button type="button" class="btn secondary" data-a="imp">${ICON('upload',18)} Importa backup</button></div>
    <p class="m center small">${S.lastBackup ? 'Ultimo backup: ' + new Date(S.lastBackup).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' }) : 'Nessun backup ancora'}</p>`;
}

function det(l) {
  const i = S.logs.indexOf(l), an = AN(l);
  const cards = l.ex.map((e, ei) => {
    const pv = S.logs.slice(0, i).map(q => q.ex.find(z => same(z, e))).filter(Boolean);
    const p = pv[pv.length - 1];
    const mx = e.sets.length ? Math.max(...e.sets.map(s => s.w)) : 0;
    const d = p && p.sets.length ? Math.round((mx - Math.max(...p.sets.map(s => s.w))) * 100) / 100 : 0;
    const rc = pv.length && pv.some(q => q.sets.some(s => s.w < mx));
    return `<section class="card ex-card">
      <div class="log-ex-head"><h3>${esc(e.n)}${e.c ? `<span class="code">#${esc(e.c)}</span>` : ''}${rc ? '<span class="tag record-tag">Record</span>' : ''}</h3>${p ? `<b class="delta mono ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : ''}${d || '0'} kg</b>` : ''}</div>
      ${e.sets.map((s, k) => `<button type="button" class="set-row" data-a="se" data-l="${esc(l.id)}" data-i="${ei}" data-j="${k}">
        <span class="set-idx mono">${k + 1}</span>
        <span class="set-val mono">${s.w} kg × ${s.r}${s.q != null ? ` · RIR ${s.q}` : ''}</span>
        ${s.r > 0 ? '' : `<span class="warn-mark" aria-label="Ripetizioni mancanti">${ICON('alert',15)}</span>`}
        ${ICON('chevronRight',16)}
      </button>`).join('')}
      ${e.sk ? `<p class="m warn-text">${e.sk} ${e.sk > 1 ? 'serie non fatte' : 'serie non fatta'}</p>` : ''}
      ${e.note ? `<p class="nt">Nota: ${esc(e.note)}</p>` : ''}
    </section>`;
  }).join('');
  return `<div class="page-nav"><button type="button" class="text-btn" data-a="repb">${ICON('chevronLeft',18)} Report</button><button type="button" class="text-btn danger-text" data-a="dl">Elimina</button></div>
    <header class="page-head compact"><div><h1>${esc(l.dayName)}</h1><p class="sub first-letter">${new Date(l.at).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' })}</p></div></header>
    <div class="log-summary"><button type="button" class="pill-btn" data-a="ed" data-l="${esc(l.id)}">${ICON('clock',16)} <span class="mono">${hms(l.dur)}</span> ${ICON('edit',14)}</button><span class="m">${fkg(vol(l))} di volume${l.ed ? ' · modificato' : ''}</span></div>
    ${an.length ? `<div class="card alert-card"><b class="warn-text">${ICON('alert',18)} Controlla questi dati</b><p class="m">${an.join(' · ')}. Tocca una serie o la durata per correggerli.</p></div>` : ''}
    ${cards}`;
}

function sheetHead(title, actionLabel, actionAttr, actionClass = '') {
  return `<div class="sheet-head"><button type="button" class="text-btn" data-a="sc">Annulla</button><h1 class="sheet-h1">${title}</h1><button type="button" class="text-btn ${actionClass}" ${actionAttr}>${actionLabel}</button></div>`;
}

function sesheetHTML(l, i, j) {
  const s = l.ex[i].sets[j];
  return `<div class="sheet-body">${sheetHead('Modifica serie', 'Salva', 'data-a="sse"')}
    <p class="m sheet-sub">${esc(l.ex[i].n)} · serie ${j + 1}</p>
    <label for="ew">Peso (kg)</label><input id="ew" class="input" inputmode="decimal" value="${esc(s.w)}">
    <label for="er">Ripetizioni</label><input id="er" class="input" inputmode="numeric" value="${esc(s.r)}">
    <label for="eq">RIR</label><select id="eq" class="input"><option value="">—</option>${[0, 1, 2, 3, 4].map(v => `<option value="${v}"${s.q === v ? ' selected' : ''}>${v}</option>`).join('')}</select>
    <button type="button" class="btn secondary danger-text spaced" data-a="sdl">${ICON('trash',18)} Elimina serie</button>
  </div>`;
}

function edsheetHTML(l) {
  const av = avgDur(l), h = Math.floor(l.dur / 3600), m = Math.round(l.dur % 3600 / 60);
  return `<div class="sheet-body">${sheetHead('Durata allenamento', 'Salva', 'data-a="sed"')}
    <p class="m sheet-sub">Durata registrata: <b class="mono">${hms(l.dur)}</b>${l.dur0 ? ' (originale ' + hms(l.dur0) + ')' : ''}</p>
    <div class="field-grid"><div><label for="eh">Ore</label><input id="eh" class="input" type="number" inputmode="numeric" min="0" value="${h}"></div><div><label for="em">Minuti</label><input id="em" class="input" type="number" inputmode="numeric" min="0" max="59" value="${m}"></div></div>
    ${av ? `<button type="button" class="btn secondary" data-a="eav">Usa la media (${Math.round(av / 60)} min)</button><p class="m note">Media dei tuoi allenamenti “${esc(l.dayName)}”, esclusi quelli anomali. Usala solo se la durata registrata è sbagliata.</p>` : ''}
  </div>`;
}

function exerciseSheetHTML(e, nw) {
  const ref = pimg || e.img || '', key = phKey(ref), img = imgUrl(ref);
  const mono = MONO(e.n || 'Esercizio') || 'EX';
  const preview = img
    ? `<div class="ti ti-lg" id="pv" style="background-image:url(${img})" role="img" aria-label="Anteprima esercizio"></div>`
    : key
      ? `<div class="ti ti-lg" id="pv" data-ph="${key}" data-mono="${mono}" data-ph-label="Anteprima esercizio"></div>`
      : `<div class="ti ti-lg ti-mono" id="pv" aria-hidden="true">${mono}</div>`;
  return `<div class="sheet-body">${sheetHead(nw ? 'Nuovo esercizio' : 'Esercizio', 'Salva', 'data-a="ss"')}
    <div class="preview-wrap">${preview}<button type="button" class="btn secondary small" data-a="pic">${ICON('upload',16)} Scegli foto</button></div>
    <input type="file" accept="image/*" id="fi" hidden>
    <label for="fn">Nome</label><input id="fn" class="input" value="${esc(e.n)}" placeholder="Nome esercizio" autocomplete="off">
    <label for="ft">Tipo</label><select id="ft" class="input">${Object.keys(T).map(k => `<option value="${k}"${k === e.t ? ' selected' : ''}>${T[k][0]}</option>`).join('')}</select>
    <div class="field-grid three">
      <div><label for="fs">Serie</label><input id="fs" class="input" type="number" inputmode="numeric" min="1" value="${e.s}"></div>
      <div><label for="fr">Ripetizioni</label><input id="fr" class="input" value="${esc(e.r)}" placeholder="4–6"></div>
      <div><label for="fe">Recupero (s)</label><input id="fe" class="input" type="number" inputmode="numeric" min="0" value="${e.rest}"></div>
    </div>
    <div class="field-grid">
      <div><label for="fq">RIR</label><input id="fq" class="input" value="${esc(e.rir)}"></div>
      <div><label for="fp">Passo (kg)</label><input id="fp" class="input" type="number" inputmode="decimal" step="any" value="${e.step}"></div>
    </div>
    <label for="fc">Codice <span class="m">(stesso codice = stessi pesi tra i giorni)</span></label><input id="fc" class="input" value="${esc(e.code || '')}" placeholder="automatico">
    <label for="fo">Note</label><textarea id="fo" class="input" rows="3">${esc(e.note)}</textarea>
    ${nw ? '' : `<button type="button" class="btn secondary danger-text spaced" data-a="sd">${ICON('trash',18)} Elimina esercizio</button>`}
  </div>`;
}

function bwsheetHTML() {
  const b = S.bw || [], l = b.length ? b[b.length - 1].kg : '';
  return `<div class="sheet-body">${sheetHead('Peso corporeo', 'Salva', 'data-a="bws"')}
    <div class="st weight-stepper"><button type="button" data-a="bwp" data-v="-.1" aria-label="Diminuisci di 0,1 kg">${ICON('minus',20)}</button><input id="bwv" inputmode="decimal" autocomplete="off" value="${l}" placeholder="kg" aria-label="Peso in kg"><button type="button" data-a="bwp" data-v=".1" aria-label="Aumenta di 0,1 kg">${ICON('plus',20)}</button></div>
    <p class="m center">${dt(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })} · ${tm(Date.now())}</p>
  </div>`;
}

function plsheetHTML() {
  return `<div class="sheet-body"><div class="sheet-head"><button type="button" class="text-btn" data-a="set">Indietro</button><h1 class="sheet-h1">Piano del coach</h1><button type="button" class="text-btn" data-a="pla">Applica</button></div>
    <p class="m sheet-sub">Incolla il messaggio del coach: una riga per esercizio, ad esempio “Squat 64 kg – 3 × 4–6”. Le righe non riconosciute vengono segnalate.</p>
    <label class="sr-only" for="plt">Piano del coach</label><textarea id="plt" class="input" rows="14" placeholder="Incolla qui il piano"></textarea>
  </div>`;
}

function setsheetHTML() {
  const f = S.bwf;
  const themeBtn = (v, l) => `<button type="button" class="${(S.theme || '') === v ? 'on' : ''}" data-a="th" data-v="${v}" aria-pressed="${(S.theme || '') === v}">${l}</button>`;
  const bwBtn = (v, l) => `<button type="button" class="${f === v ? 'on' : ''}" data-a="bwf" data-v="${v}" aria-pressed="${f === v}">${l}</button>`;
  const widget = S.wg ? `<p class="m note">Invia i progressi al widget dell’app Scriptable. Viaggiano su un topic separato, senza notifiche.</p>
    <p class="m">Codice da incollare nello script:</p>
    <div class="topic-row"><code class="topic">${esc(S.nt.topic)}-w</code><button type="button" class="icon-btn" data-a="wgcp" aria-label="Copia codice widget">${ICON('copy')}</button></div>
    <p class="m">${S.wgt ? 'Ultimo invio: ' + dt(S.wgt, { day: 'numeric', month: 'short' }) + ' · ' + tm(S.wgt) : 'Nessun invio ancora'}${S.wge ? ' · errore di rete' : ''}</p>` : '';
  return `<div class="sheet-body">
    <div class="sheet-head"><h1 class="sheet-h1">Impostazioni</h1><button type="button" class="text-btn" data-a="sc">Fine</button></div>
    <h2 class="section-title">Aspetto</h2>
    <div class="card"><div class="seg" role="group" aria-label="Tema">${themeBtn('', 'Automatico')}${themeBtn('light', 'Chiaro')}${themeBtn('dark', 'Scuro')}</div></div>
    ${notifSettingsHTML()}
    <h2 class="section-title">Peso corporeo</h2>
    <div class="card"><p class="m">Promemoria alle 8:00.</p><div class="seg" role="group" aria-label="Promemoria peso">${bwBtn(2, 'Ogni 2 giorni')}${bwBtn(7, 'Ogni settimana')}${bwBtn(0, 'Mai')}</div></div>
    <h2 class="section-title">Widget</h2>
    <div class="card"><button type="button" class="btn ${S.wg ? 'secondary' : 'primary'}" data-a="wgt">${S.wg ? 'Disattiva widget' : 'Attiva widget'}</button>${widget}</div>
    <h2 class="section-title">Suono</h2>
    <div class="card"><p class="m">Il bip suona a fine recupero quando l’app è aperta.</p><button type="button" class="btn secondary" data-a="bpt">${ICON('bell',18)} Prova il bip</button></div>
    <h2 class="section-title">Piano del coach</h2>
    <div class="card"><p class="m">${S.plan ? 'Aggiornato il ' + dt(S.plan.at, { day: 'numeric', month: 'long' }) + ' · ' + Object.keys(S.plan.items || {}).length + ' esercizi' : 'Nessun piano'}</p><button type="button" class="btn secondary" data-a="pl">Incolla nuovo piano</button></div>
  </div>`;
}
