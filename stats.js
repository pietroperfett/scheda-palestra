/* Statistiche: panoramica, giorno, esercizio */
const kpis = a => `<div class="kpis">${a.map(([v, l]) => `<div><b class="mono">${v}</b><span class="m">${l}</span></div>`).join('')}</div>`;
const card = (t, b, s) => `<section class="card chart-card"><h3>${t}</h3>${s ? `<p class="m">${s}</p>` : ''}${b}</section>`;

const weeks = (n, f) => {
  const a = Array(n).fill(0);
  LG().forEach(l => { const i = wkI(l.at) + n - 1; if (i >= 0 && i < n) a[i] += f(l); });
  return a;
};
const wlab = n => Array.from({ length: n }, (_, i) => {
  const d = new Date(lun(Date.now()) - (n - 1 - i) * 6048e5);
  return d.getDate() + '/' + (d.getMonth() + 1);
});

function exdata() {
  const M = {};
  LG().forEach(l => l.ex.forEach(e => {
    const k = dk(e), o = M[k] = M[k] || { k, n: e.n, t: e.t, rows: [] };
    const ss = e.sets, ts = ss.map(s => s.ts).filter(Boolean).sort((a, b) => a - b);
    o.n = e.n;
    o.rows.push({
      at: l.at,
      top: Math.max(...ss.map(s => s.w)),
      e1: Math.max(...ss.map(s => s.w * (1 + s.r / 30))),
      vol: sum(ss.map(s => s.w * s.r)),
      ss, rs: e.rs,
      rest: ts.slice(1).map((t, i) => t - ts[i]).filter(g => g >= 20 && g <= 600)
    });
  }));
  return M;
}

function stPan() {
  const ls = LG();
  if (!ls.length) return emptyState('Ancora nessun dato', 'Salva qualche allenamento per vedere statistiche, record e andamento.');
  const n = 12, ok = ls.filter(l => l.dur > 600 && l.dur <= 10800), by = {}, md = { F: 0, I: 0 }, bg = {}, prs = [], bs = {};
  ls.forEach(l => {
    by[l.dayName] = (by[l.dayName] || 0) + sum(l.ex.map(e => e.sets.length));
    l.ex.forEach(e => {
      md[mc(e.t)] += e.sets.length;
      const g = grp(e.n);
      bg[g] = (bg[g] || 0) + e.sets.length;
      const k = dk(e), top = Math.max(...e.sets.map(s => s.w));
      if (bs[k] > 0 && top > bs[k]) prs.push([l.at, e.n, top]);
      bs[k] = Math.max(bs[k] || 0, top);
    });
  });
  const M = exdata();
  const rr = Object.values(M).map(o => ({
    n: o.n,
    s: o.rows.flatMap(x => x.rest),
    p: avg(o.rows.map(x => x.rs).filter(Boolean))
  })).filter(o => o.s.length >= 3).sort((a, b) => b.s.length - a.s.length).slice(0, 8).map(o => [sh(o.n), Math.round(avg(o.s)), Math.round(o.p) || null]);
  const ds = ls.slice(-14), am = Math.round(avg(ok.map(l => l.dur)) / 60);

  return kpis([
    [ls.length, 'allenamenti'],
    [sum(ls.map(l => sum(l.ex.map(e => e.sets.length)))), 'serie'],
    [fkg(sum(ls.map(vol))), 'volume totale'],
    [ok.length ? fmin(avg(ok.map(l => l.dur))) : '—', 'durata media']
  ])
    + card('Allenamenti a settimana', barC(weeks(n, () => 1), wlab(n), { t: S.days.length, hi: n - 1, label: 'Allenamenti per settimana nelle ultime 12 settimane' }), 'Ultime 12 settimane · linea = obiettivo settimanale')
    + card('Volume settimanale', (() => {
      const vw = weeks(n, vol), k = vw[n - 1] === 0 ? n - 1 : n;
      return lineC([{ pts: vw.slice(0, k).map((v, i) => [i, v]), col: 'var(--ink)', area: 1 }], { xl: [wlab(n)[0], wlab(n)[k - 1]], label: 'Volume settimanale in kg' });
    })(), 'Kg sollevati (serie × ripetizioni × peso) · settimana in corso esclusa se vuota')
    + card('Serie per giorno', comp(Object.entries(by), { c: sum(Object.values(by)), u: 'serie', label: 'Serie per giorno della scheda' }))
    + card('Forza e ipertrofia', comp([['Forza', md.F], ['Ipertrofia', md.I]].filter(x => x[1]), { c: md.F + md.I, u: 'serie', label: 'Serie per tipo di allenamento' }))
    + card('Gruppi muscolari', comp(Object.entries(bg).sort((a, b) => b[1] - a[1]), { c: sum(Object.values(bg)), u: 'serie', label: 'Serie per gruppo muscolare' }))
    + card('Costanza', heat(), 'Ogni quadratino è un giorno: giallo = ti sei allenato')
    + card('Durata allenamenti', barC(ds.map(l => Math.round(l.dur / 60)), ds.map(l => dt(l.at, { day: 'numeric', month: 'numeric' })), {
      t: am, cap: Math.max(am * 1.8, 90), f: v => v + '′',
      cols: ds.map(l => l.dur > 10800 || l.dur < 600 ? 'var(--negative)' : 'var(--ink)'),
      label: 'Durata degli ultimi allenamenti in minuti'
    }), 'Media ' + am + ' min · barre rosse = durata anomala (correggila dal Report)')
    + card('Recupero reale e previsto', rr.length
      ? hbar(rr, { f: fmt }) + '<p class="m">Barra = recupero reale medio, trattino = previsto dalla scheda.</p>'
      : '<p class="m">Il recupero reale si registra dai prossimi allenamenti.</p>')
    + `<section class="card"><h3>Ultimi record</h3>${prs.length
      ? prs.slice(-5).reverse().map(x => `<div class="row"><span class="row-main">${esc(sh(x[1]))}<span class="m"> · ${dt(x[0], { day: 'numeric', month: 'short' })}</span></span><b class="mono">${x[2]} kg</b></div>`).join('')
      : nod()}</section>`;
}

function stDay() {
  const ls = LG(), names = [...new Set(ls.map(l => l.dayName))];
  if (!names.length) return emptyState('Ancora nessun dato', 'Salva qualche allenamento per vedere le statistiche per giorno.');
  const sel = names.includes(V.sdn) ? V.sdn : names[0];
  const ld = ls.filter(l => l.dayName === sel), ok = ld.filter(l => l.dur > 600 && l.dur <= 10800), by = {};
  ld.forEach(l => l.ex.forEach(e => {
    const o = by[e.n] = by[e.n] || { s: 0, v: 0 };
    o.s += e.sets.length;
    o.v += sum(e.sets.map(s => s.w * s.r));
  }));
  const rows = Object.entries(by).sort((a, b) => b[1].s - a[1].s);
  const ds = ld.slice(-12);
  const dn = rows.slice(0, 6).map(([n, o]) => [sh(n), o.v || o.s]);
  const rest = sum(rows.slice(6).map(([n, o]) => o.v || o.s));
  if (rest) dn.push(['Altri', rest]);
  return `<div class="chips" role="group" aria-label="Scegli giorno">${names.map(n => `<button type="button" class="chip${n === sel ? ' on' : ''}" data-a="sdn" data-v="${esc(n)}" aria-pressed="${n === sel}">${esc(n)}</button>`).join('')}</div>`
    + kpis([
      [ld.length, 'sessioni'],
      [ok.length ? fmin(avg(ok.map(l => l.dur))) : '—', 'durata media'],
      [fkg(avg(ld.map(vol))), 'volume medio'],
      [Math.round(avg(ld.map(l => sum(l.ex.map(e => e.sets.length))))), 'serie a sessione']
    ])
    + card('Volume per sessione', lineC([{ pts: ds.map((l, i) => [i, vol(l)]), col: 'var(--ink)', area: 1 }], {
      xl: [ds[0] ? dt(ds[0].at, { day: 'numeric', month: 'short' }) : '', ds.length ? dt(ds[ds.length - 1].at, { day: 'numeric', month: 'short' }) : ''],
      label: 'Volume per sessione'
    }))
    + card('Durata delle sessioni', barC(ds.map(l => Math.round(l.dur / 60)), ds.map(l => dt(l.at, { day: 'numeric', month: 'numeric' })), {
      f: v => v + '′',
      cols: ds.map(l => l.dur > 10800 || l.dur < 600 ? 'var(--negative)' : 'var(--ink)'),
      t: Math.round(avg(ok.map(l => l.dur)) / 60),
      cap: Math.max(avg(ok.map(l => l.dur)) / 60 * 1.8, 90),
      label: 'Durata delle sessioni in minuti'
    }), 'Linea = media')
    + card('Serie per esercizio', hbar(rows.slice(0, 8).map(([n, o]) => [sh(n), o.s]), { f: x => x }))
    + card('Dove va il volume', comp(dn, { c: fk(sum(dn.map(x => x[1]))), u: 'kg', label: 'Distribuzione del volume per esercizio' }));
}

function stEx() {
  const M = exdata();
  const ks = Object.values(M).sort((a, b) => b.rows.length - a.rows.length || a.n.localeCompare(b.n));
  if (!ks.length) return emptyState('Ancora nessun dato', 'Salva qualche allenamento per seguire la progressione di un esercizio.');
  const o = M[V.sx] || ks[0], r = o.rows, ss = r.flatMap(x => x.ss), rs = r.flatMap(x => x.rest), rc = {}, rp = {};
  ss.forEach(s => {
    const q = s.q == null ? 'n.d.' : s.q >= 3 ? '3+' : String(s.q);
    rc[q] = (rc[q] || 0) + 1;
    rp[s.r] = (rp[s.r] || 0) + 1;
  });
  const rk = ['0', '1', '2', '3+', 'n.d.'].filter(k => rc[k]).map(k => ['RIR ' + k, rc[k]]);
  const rep = Object.keys(rp).map(Number).sort((a, b) => a - b);
  const prs = [];
  let b = 0;
  r.forEach(x => { if (b > 0 && x.top > b) prs.push(x); b = Math.max(b, x.top); });
  const pres = avg(r.map(x => x.rs).filter(Boolean)), l12 = r.slice(-12);
  return `<label class="sr-only" for="sx">Scegli esercizio</label><select id="sx" class="input sel">${ks.map(k => `<option value="${esc(k.k)}"${k === o ? ' selected' : ''}>${esc(k.n)} · ${mc(k.t) === 'I' ? 'Ipertrofia' : 'Forza'} (${k.rows.length})</option>`).join('')}</select>`
    + kpis([
      [r.length, 'sessioni'],
      [Math.max(...r.map(x => x.top)) + ' kg', 'massimale'],
      [Math.round(Math.max(...r.map(x => x.e1))) + ' kg', '1RM stimato'],
      [fkg(sum(r.map(x => x.vol))), 'volume totale']
    ])
    + card('Progressione', lineC([
      { pts: r.map(x => [x.at, x.top]), col: 'var(--ink)', area: 1 },
      { pts: r.map(x => [x.at, x.e1]), col: 'var(--chart-3)', dash: 1 }
    ], { date: 1, label: 'Progressione del carico massimo' }), 'Linea piena: peso massimo · tratteggiata: 1RM stimato')
    + card('Volume per sessione', barC(l12.map(x => Math.round(x.vol)), l12.map(x => dt(x.at, { day: 'numeric', month: 'numeric' })), { f: fk, hi: l12.length - 1, label: 'Volume per sessione' }))
    + card('Ripetizioni', barC(rep.map(k => rp[k]), rep, { label: 'Serie per numero di ripetizioni' }), 'Quante serie per numero di ripetizioni')
    + card('RIR delle serie', comp(rk, { c: ss.length, u: 'serie', label: 'Distribuzione del RIR' }))
    + card('Recupero', rs.length
      ? hbar([['Reale (media)', Math.round(avg(rs)), Math.round(pres) || null]], { f: fmt }) + '<p class="m">Barra = recupero reale, trattino = previsto.</p>'
      : '<p class="m">Il recupero reale si registra dai prossimi allenamenti.</p>')
    + (prs.length ? `<section class="card"><h3>Record</h3>${prs.slice(-5).reverse().map(x => `<div class="row"><span class="row-main">${dt(x.at, { day: 'numeric', month: 'short', year: 'numeric' })}</span><b class="mono">${x.top} kg</b></div>`).join('')}</section>` : '');
}

function statv() {
  const ps = [...new Set(S.logs.map(pgOf))].sort().reverse(), sc = V.sc || 'pan';
  if (!ps.includes(V.sp) && V.sp !== 'all') V.sp = ps.includes(S.pgn) ? S.pgn : ps[0] || 'Scheda 2';
  const chips = [...ps.map(p => [p, p]), ['all', 'Tutte']].map(([v, l]) => `<button type="button" class="chip${V.sp === v ? ' on' : ''}" data-a="sp" data-v="${esc(v)}" aria-pressed="${V.sp === v}">${esc(l)}</button>`).join('');
  return `<header class="page-head"><div><h1>Statistiche</h1></div></header>
    <div class="seg" role="group" aria-label="Vista statistiche">${[['pan', 'Panoramica'], ['day', 'Giorno'], ['ex', 'Esercizio']].map(([k, l]) => `<button type="button" class="${sc === k ? 'on' : ''}" data-a="ssc" data-v="${k}" aria-pressed="${sc === k}">${l}</button>`).join('')}</div>
    <div class="chips" role="group" aria-label="Filtra scheda">${chips}</div>
    ${sc === 'pan' ? stPan() : sc === 'day' ? stDay() : stEx()}`;
}
