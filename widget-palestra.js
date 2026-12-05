// Palestra · widget per Scriptable — anelli di progresso stile Apple Fitness
// Dati: li invia l’app Scheda (Impostazioni → Widget). Nessun account richiesto.
// Piccolo, medio e grande. Per cambiare gli obiettivi modifica le costanti qui sotto.

const MIN_STREAK = 2;           // allenamenti a settimana per non spezzare la streak
const KEY = 'gymWidgetTopic';   // dove Scriptable ricorda il codice widget
const GIORNI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const LETTERE = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const FRASI = ['Il ferro non mente.', 'Costanza batte motivazione.', 'Un’altra serie, poi ne parliamo.', 'Le braccia non crescono da sole.', 'Recupera bene, spingi meglio.', 'Il divano può aspettare.', 'Una ripetizione pulita vale tre sporche.', 'Domani ti ringrazi.', 'Forza prima, ego dopo.', 'Segna tutto: i numeri non mentono.', 'Quel bilanciere ti aspetta.', 'Oggi pesa un po’ più di ieri.'];
const COL = {
  mov: ['#FA114F', '#FF7AA2'],   // allenamenti
  ser: ['#7DD321', '#C8FF55'],   // serie
  pes: ['#00B8D4', '#6BF5FF'],   // pesate
  oro: '#FFD60A', verde: '#32D74B', grigio: '#8E8E93', card: '#17171C', bg: '#07070A'
};

// ---------- utilità
const mixHex = (a, b, f) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join('');
};
const FONT = (nome, s) => (Font[nome] ? Font[nome](s) : Font.boldSystemFont(s));
const corto = n => (n || '').split(' ').slice(0, 2).join(' ');
const DAY = 864e5;
const lunedi = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };

// ---------- dati
async function chiediCodice() {
  const a = new Alert();
  a.title = 'Codice widget';
  a.message = 'Incollalo da app Scheda → Impostazioni → Widget';
  a.addTextField('gym-…-w', '');
  a.addAction('Salva');
  a.addCancelAction('Annulla');
  if ((await a.presentAlert()) !== 0) return '';
  const t = a.textFieldValue(0).trim();
  if (t) Keychain.set(KEY, t);
  return t;
}

async function carica(topic) {
  const fm = FileManager.local();
  const cache = fm.joinPath(fm.documentsDirectory(), 'palestra-widget.json');
  let best = null;
  try {
    const r = new Request('https://ntfy.sh/' + topic + '/json?poll=1&since=all&scheduled=1');
    r.timeoutInterval = 15;
    (await r.loadString()).split('\n').forEach(l => {
      try {
        const m = JSON.parse(l);
        if (m.event !== 'message' || !m.message) return;
        const d = JSON.parse(m.message);
        if (d.v === 1 && (!best || d.at > best.at)) best = d;
      } catch (e) {}
    });
  } catch (e) {}
  if (best) fm.writeString(cache, JSON.stringify(best));
  else if (fm.fileExists(cache)) best = JSON.parse(fm.readString(cache));
  return best;
}

function calcola(d) {
  const now = new Date(), m0 = lunedi(now), wk = t => Math.round((lunedi(t) - m0) / (7 * DAY));
  const ses = {}, sets = {}, bw = {};
  d.ses.forEach(([t, n]) => { const w = wk(t * 1000); ses[w] = (ses[w] || 0) + 1; sets[w] = (sets[w] || 0) + n; });
  d.bw.forEach(t => { const w = wk(t * 1000); bw[w] = (bw[w] || 0) + 1; });
  let s = 0, i = (ses[0] || 0) >= MIN_STREAK ? 0 : -1;
  while ((ses[i] || 0) >= MIN_STREAK) { s++; i--; }
  let best = 0, run = 0;
  for (let w = -26; w <= 0; w++) { run = (ses[w] || 0) >= MIN_STREAK ? run + 1 : 0; best = Math.max(best, run); }
  const sd = t => new Date(t).toDateString();
  const oggi = now.getDay();
  let next = null;
  for (let k = 1; k <= 7 && !next; k++) next = d.days.find(x => x.w === (oggi + k) % 7);
  const strip = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const dt = new Date(m0 + i * DAY); dt.setHours(12);
    return { sched: d.days.some(x => x.w === (i + 1) % 7), done: d.ses.some(([t]) => sd(t * 1000) === sd(dt)), today: sd(dt) === sd(now), past: dt < now && sd(dt) !== sd(now) };
  });
  const fa = t => { const g = Math.floor((now - t * 1000) / DAY); return g <= 0 ? 'oggi' : g === 1 ? 'ieri' : g + ' giorni fa'; };
  return {
    n: ses[0] || 0, sets: sets[0] || 0, bw: bw[0] || 0, s, best, strip, tg: d.tg,
    doneToday: d.ses.some(([t]) => sd(t * 1000) === sd(now)),
    today: d.days.find(x => x.w === oggi), next,
    pr: d.pr ? { n: d.pr.n, kg: d.pr.kg, quando: fa(d.pr.at) } : null,
    vecchio: Math.floor((now - d.at) / DAY), msg: ''
  };
}

const VUOTO = msg => ({ n: 0, sets: 0, bw: 0, s: 0, best: 0, strip: [], tg: { s: 3, r: 66, b: 3 }, doneToday: false, today: null, next: null, pr: null, vecchio: 0, msg });

// ---------- disegno
function disegna(fam, st) {
  const dim = { small: [170, 170], medium: [364, 170], large: [364, 382] }[fam] || [364, 170], k = 3;
  const c = new DrawContext();
  c.size = new Size(dim[0] * k, dim[1] * k); c.opaque = true; c.respectScreenScale = false;
  const R = (x, y, w, h) => new Rect(x * k, y * k, w * k, h * k);
  const fill = (h, a = 1) => c.setFillColor(new Color(h, a));
  const dot = (x, y, r) => c.fillEllipse(R(x - r, y - r, 2 * r, 2 * r));
  const txt = (s, x, y, w, size, col, al = 'l', f = 'boldRoundedSystemFont') => {
    c.setFont(FONT(f, size * k)); c.setTextColor(new Color(col));
    al === 'c' ? c.setTextAlignedCenter() : al === 'r' ? c.setTextAlignedRight() : c.setTextAlignedLeft();
    c.drawTextInRect(String(s), R(x, y, w, size * 1.4));
  };
  const box = (x, y, w, h, r, col, a = 1) => { const p = new Path(); p.addRoundedRect(R(x, y, w, h), r * k, r * k); c.addPath(p); fill(col, a); c.fillPath(); };

  fill(COL.bg); c.fillRect(R(0, 0, dim[0], dim[1]));

  const anelli = (cx, cy, Rr, t) => {
    const vals = [[st.n / st.tg.s, COL.mov], [st.sets / st.tg.r, COL.ser], [st.tg.b ? st.bw / st.tg.b : 0, COL.pes]];
    for (let i = 5; i > 0; i--) { fill(COL.mov[0], 0.022); dot(cx, cy, Rr + i * 5); }
    vals.forEach(([p, col], i) => {
      const r = Rr - t / 2 - i * (t * 1.2), deg = Math.max(0, Math.min(1, p)) * 360;
      c.setLineWidth(t * k); c.setStrokeColor(new Color(col[0], 0.22));
      c.strokeEllipse(R(cx - r, cy - r, 2 * r, 2 * r));
      for (let a = 0; a <= deg; a += 0.7) {
        const th = (a - 90) * Math.PI / 180;
        fill(mixHex(col[0], col[1], deg ? a / deg : 1));
        dot(cx + r * Math.cos(th), cy + r * Math.sin(th), t / 2);
      }
      if (deg > 0) {
        const th = (deg - 90) * Math.PI / 180, ex = cx + r * Math.cos(th), ey = cy + r * Math.sin(th);
        if (deg < 355) { fill(col[1], 0.16); dot(ex, ey, t * 0.62); }
        fill(col[1]); dot(ex, ey, t / 2);
      }
    });
  };

  const stato = corto => {
    let r = st.msg ? [st.msg, COL.grigio]
      : st.doneToday ? ['Fatto oggi ✓', COL.verde]
      : st.today ? ['Oggi: ' + st.today.u, COL.oro]
      : st.next ? ['Prossimo: ' + GIORNI[st.next.w] + (corto ? '' : ' · ' + st.next.u), COL.grigio] : ['', COL.grigio];
    if (st.vecchio >= 4) r = [r[0] + (corto ? ' · ' + st.vecchio + ' g' : ' · dati di ' + st.vecchio + ' g fa'), COL.grigio];
    return r;
  };

  if (fam === 'small') {
    anelli(85, 76, 60, 11.5);
    txt(st.n + '/' + st.tg.s, 55, 65, 60, 19, '#FFFFFF', 'c');
    txt('🔥 ' + st.s, 10, 8, 70, 13, COL.oro);
    const [t, col] = stato(true); txt(t, 6, 146, 158, 11.5, col, 'c', 'semiboldRoundedSystemFont');
    return c.getImage();
  }

  const big = fam === 'large', x0 = big ? 196 : 172, w = big ? 152 : 180;
  const cx = big ? 98 : 88, cy = big ? 108 : 82;
  anelli(cx, cy, big ? 82 : 64, big ? 14.5 : 12.5);
  txt(st.n + '/' + st.tg.s, cx - 32, cy - (big ? 14 : 11), 64, big ? 24 : 19, '#FFFFFF', 'c');

  const righe = [['Allenamenti', COL.mov[1], st.n + '/' + st.tg.s], ['Serie', COL.ser[1], st.sets + '/' + st.tg.r], ['Pesate', COL.pes[1], st.tg.b ? st.bw + '/' + st.tg.b : '—']];
  const y0 = big ? 22 : 12, step = big ? 26 : 21;
  txt('QUESTA SETTIMANA', x0, y0, w, 9.5, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  righe.forEach(([l, col, v], i) => {
    const y = y0 + 18 + i * step;
    fill(col); dot(x0 + 5, y + 8.5, 4.5);
    txt(l, x0 + 16, y, w - 60, 13, '#FFFFFF', 'l', 'semiboldRoundedSystemFont');
    txt(v, x0, y, w, 13, '#FFFFFF', 'r');
  });
  const [t, col] = stato();
  if (!big) {
    const yd = y0 + 18 + 3 * step + 4;
    fill('#FFFFFF', 0.1); c.fillRect(R(x0, yd, w, 1));
    txt('🔥 ' + st.s + (st.s === 1 ? ' settimana' : ' sett.'), x0, yd + 7, w, 13.5, COL.oro);
    txt('record ' + st.best, x0, yd + 9, w, 10.5, COL.grigio, 'r', 'semiboldRoundedSystemFont');
    txt(st.pr ? '🏆 ' + corto(st.pr.n) + ' ' + st.pr.kg + ' kg' : '🏆 —', x0, yd + 28, w, 12.5, '#FFFFFF', 'l', 'semiboldRoundedSystemFont');
    txt(t, x0, 148, w, 11, col, 'l', 'semiboldRoundedSystemFont');
    return c.getImage();
  }

  // grande: stato, striscia della settimana, schede, frase
  const [t2, col2] = stato(true), yy = y0 + 18 + 3 * step + 12;
  txt(t2, x0, yy, w, 12.5, col2, 'l', 'semiboldRoundedSystemFont');
  if (st.next && !st.today && !st.doneToday && !st.msg) txt(st.next.u, x0, yy + 17, w, 11, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  const ys = 234;
  st.strip.forEach((g, i) => {
    const x = 40 + i * 47.3;
    if (g.done) { fill(COL.mov[0]); dot(x, ys, 16); txt('✓', x - 16, ys - 10, 32, 17, '#FFFFFF', 'c'); }
    else if (g.sched && g.today) { c.setLineWidth(2.6 * k); c.setStrokeColor(new Color(COL.oro)); c.strokeEllipse(R(x - 15, ys - 15, 30, 30)); }
    else if (g.sched && g.past) { fill('#FF453A', 0.22); dot(x, ys, 16); txt('×', x - 16, ys - 10, 32, 17, '#FF453A', 'c'); }
    else if (g.sched) { c.setLineWidth(1.6 * k); c.setStrokeColor(new Color('#FFFFFF', 0.28)); c.strokeEllipse(R(x - 15, ys - 15, 30, 30)); }
    else { fill('#FFFFFF', 0.12); dot(x, ys, 3.2); }
    txt(LETTERE[i], x - 10, ys + 22, 20, 10.5, g.today ? COL.oro : COL.grigio, 'c', 'semiboldRoundedSystemFont');
  });
  box(16, 292, 164, 58, 16, COL.card); box(184, 292, 164, 58, 16, COL.card);
  txt('🔥 Streak', 28, 300, 140, 10.5, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  txt(st.s + (st.s === 1 ? ' settimana' : ' settimane'), 28, 314, 140, 17, COL.oro);
  txt('record: ' + st.best, 28, 335, 140, 10, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  txt('🏆 Ultimo record', 196, 300, 140, 10.5, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  txt(st.pr ? st.pr.kg + ' kg' : '—', 196, 314, 140, 17, '#FFFFFF');
  txt(st.pr ? corto(st.pr.n) + ' · ' + st.pr.quando : 'ancora nessuno', 196, 335, 140, 10, COL.grigio, 'l', 'semiboldRoundedSystemFont');
  const q = FRASI[Math.floor(Date.now() / DAY) % FRASI.length];
  txt(q, 16, 360, 332, 12, '#FFFFFF', 'c', 'semiboldRoundedSystemFont');
  return c.getImage();
}

// ---------- principale
async function main() {
  let topic = (args.widgetParameter || '').trim() || (Keychain.contains(KEY) ? Keychain.get(KEY) : '');
  let fam = ['small', 'medium', 'large'].includes(config.widgetFamily) ? config.widgetFamily : 'medium';
  if (config.runsInApp) {
    if (!topic) topic = await chiediCodice();
    if (!topic) return;
    const m = new Alert();
    m.title = 'Anteprima widget';
    ['Piccolo', 'Medio', 'Grande', 'Cambia codice'].forEach(t => m.addAction(t));
    m.addCancelAction('Chiudi');
    const i = await m.presentSheet();
    if (i < 0) return;
    if (i === 3) { await chiediCodice(); return; }
    fam = ['small', 'medium', 'large'][i];
  }
  let st;
  if (!topic) st = VUOTO('Incolla il codice widget');
  else {
    const d = await carica(topic);
    st = d ? calcola(d) : VUOTO('Apri l’app Scheda per i dati');
  }
  const w = new ListWidget();
  w.setPadding(0, 0, 0, 0);
  w.backgroundImage = disegna(fam, st);
  w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);
  if (config.runsInWidget) Script.setWidget(w);
  else if (fam === 'small') await w.presentSmall();
  else if (fam === 'large') await w.presentLarge();
  else await w.presentMedium();
}

await main();
Script.complete();
