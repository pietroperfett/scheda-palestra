/* Grafici SVG leggeri, senza dipendenze */

function barC(v, lab, o = {}) {
  if (!v.length || !Math.max(...v)) return nod();
  const W = 340, h = o.h || 136;
  const mx = (o.cap || Math.max(...v, o.t || 0)) * 1.12;
  const bw = (W - 24) / v.length;
  const st = Math.ceil(v.length / 8);
  const Y = y => h - 22 - Math.min(y, mx) / mx * (h - 38);
  const col = o.col || 'var(--chart-bar)';
  const grid = [0, .5, 1].map(f =>
    `<line x1="12" x2="${W - 12}" y1="${Y(mx * f).toFixed(1)}" y2="${Y(mx * f).toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`
  ).join('');
  const bars = v.map((y, i) => {
    const w = Math.min(bw * .62, 34);
    const x = 12 + i * bw + (bw - w) / 2;
    const c = (o.cols && o.cols[i]) || (i === o.hi ? 'var(--chart-accent)' : col);
    const val = v.length <= 14 && y > 0 ? `<text x="${(x + w / 2).toFixed(1)}" y="${(Y(y) - 5).toFixed(1)}" text-anchor="middle" class="cv">${o.f ? o.f(y) : y}</text>` : '';
    const label = i % st === 0 ? `<text x="${(x + w / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" class="cl">${lab[i] ?? ''}</text>` : '';
    const edge = c === 'var(--chart-accent)' ? ' stroke="var(--accent-edge)" stroke-width="1"' : '';
    return `<rect x="${x.toFixed(1)}" y="${Y(y).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0, h - 22 - Y(y)).toFixed(1)}" rx="${Math.min(4, w / 3).toFixed(1)}" fill="${c}"${edge}/>${val}${label}`;
  }).join('');
  const target = o.t ? `<line x1="12" x2="${W - 12}" y1="${Y(o.t).toFixed(1)}" y2="${Y(o.t).toFixed(1)}" stroke="var(--chart-3)" stroke-width="1.5" stroke-dasharray="4 4"/>` : '';
  return `<svg viewBox="0 0 ${W} ${h}" class="ch" role="img" aria-label="${esc(o.label || 'Grafico a barre')}">${grid}${bars}${target}</svg>`;
}

function lineC(ser, o = {}) {
  const all = ser.flatMap(s => s.pts);
  if (all.length < 2) return nod();
  const W = 340, h = o.h || 148;
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pd = (y1 - y0) * .2 || 1, lo = Math.max(0, y0 - pd), hi = y1 + pd;
  const X = x => 40 + (x - x0) / ((x1 - x0) || 1) * (W - 54);
  const Y = y => h - 24 - (y - lo) / (hi - lo) * (h - 40);
  const xl = o.xl || (o.date ? [dt(x0, { day: 'numeric', month: 'short' }), dt(x1, { day: 'numeric', month: 'short' })] : ['', '']);
  const grid = [0, .5, 1].map(f => {
    const v = lo + (hi - lo) * f;
    return `<line x1="40" x2="${W - 14}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="34" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" class="cl">${fk(v)}</text>`;
  }).join('');
  const lines = ser.map(s => {
    const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const a0 = s.pts[0], a1 = s.pts[s.pts.length - 1];
    const area = s.area ? `<path d="${d}L${X(a1[0]).toFixed(1)} ${h - 24}L${X(a0[0]).toFixed(1)} ${h - 24}Z" fill="${s.col}" opacity=".12"/>` : '';
    const dots = (s.pts.length <= 14 ? s.pts : [a1]).map(p =>
      `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.2" fill="${s.col}" stroke="var(--surface)" stroke-width="1.5"/>`
    ).join('');
    return `${area}<path d="${d}" fill="none" stroke="${s.col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ' stroke-dasharray="5 5"' : ''}/>${dots}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${h}" class="ch" role="img" aria-label="${esc(o.label || 'Grafico di andamento')}">${grid}${lines}<text x="40" y="${h - 6}" class="cl">${xl[0]}</text><text x="${W - 14}" y="${h - 6}" text-anchor="end" class="cl">${xl[1]}</text></svg>`;
}

/* Ripartizione: barra impilata + righe ordinate, senza colori casuali */
function comp(parts, o = {}) {
  const rows = (parts || []).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1]);
  const t = sum(rows.map(p => p[1]));
  if (!t) return nod();
  const max = rows[0][1];
  const pct = v => Math.round(v / t * 100) + '%';
  const stack = rows.map((p, i) => `<i class="cb-s${Math.min(i, 4)}" style="width:${(p[1] / t * 100).toFixed(2)}%"></i>`).join('');
  const list = rows.map(p => `<div class="cb-row">
      <div class="cb-head"><span>${esc(p[0])}</span><b class="mono">${pct(p[1])}</b></div>
      <div class="cb-track"><i style="width:${Math.max(2, p[1] / max * 100).toFixed(1)}%"></i></div>
    </div>`).join('');
  const aria = rows.map(p => p[0] + ' ' + pct(p[1])).join(', ');
  return `<div class="cb" role="img" aria-label="${esc((o.label || 'Ripartizione') + ': ' + aria)}">
    ${rows.length > 1 ? `<div class="cb-stack" aria-hidden="true">${stack}</div>` : ''}
    <div class="cb-rows">${list}</div>
    ${o.u ? `<p class="m cb-total">Totale ${esc(String(o.c ?? fk(t)))} ${esc(o.u)}</p>` : ''}
  </div>`;
}

function hbar(rows, o = {}) {
  if (!rows.length) return nod();
  const mx = Math.max(...rows.map(r => Math.max(r[1], r[2] || 0))) || 1;
  const f = o.f || (x => x);
  return rows.map((r, i) => {
    const col = i === 0 ? 'var(--chart-accent)' : 'var(--chart-bar)';
    const prev = r[2] != null ? `<u style="left:${Math.min(100, r[2] / mx * 100)}%"></u>` : '';
    return `<div class="hb"><div class="nav"><span class="m" style="color:var(--ink)">${esc(r[0])}</span><span class="m mono">${f(r[1])}${r[2] != null ? ' · previsto ' + f(r[2]) : ''}</span></div><div class="trk"><i${i === 0 ? ' class="acc"' : ''} style="width:${Math.min(100, r[1] / mx * 100)}%;background:${col}"></i>${prev}</div></div>`;
  }).join('');
}

function heat() {
  const w = 16, m0 = lun(Date.now()), cnt = {};
  LG().forEach(l => {
    const k = new Date(l.at).toDateString();
    cnt[k] = (cnt[k] || 0) + sum(l.ex.map(e => e.sets.length));
  });
  let s = '';
  for (let c = 0; c < w; c++) for (let r = 0; r < 7; r++) {
    const d = new Date(m0 - (w - 1 - c) * 6048e5 + r * 864e5);
    if (d > Date.now()) continue;
    const n = cnt[d.toDateString()] || 0;
    s += `<rect x="${12 + c * 20}" y="${r * 20 + 4}" width="16" height="16" rx="4" fill="${n ? 'var(--chart-accent)' : 'var(--raised)'}" opacity="${n ? Math.min(1, .45 + n / 40).toFixed(2) : 1}"/>`;
  }
  return `<svg viewBox="0 0 ${24 + w * 20} 150" class="ch" role="img" aria-label="Costanza: giorni allenati nelle ultime 16 settimane">${s}</svg>`;
}
