/* Scheda Palestra · dati iniziali e programmi del coach */
const uid = () => {
  try {
    const a = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(a, n => (n % 36).toString(36)).join('');
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
};

const T = { F: ['Forza', 'f'], I: ['Ipertrofia', 'i'], FI: ['Forza / Ipertrofia', 'f'] };

const X = (n, t, s, r, rest, rir, note = '') => ({
  id: uid(), n, t, s, r, rest, rir, note, step: 2.5, img: ''
});

function seed() {
  return [
    { id: uid(), n: 'Giorno A', sub: 'Upper + forza', req: 1, wd: 1, ex: [
      X('Squat con bilanciere', 'F', 3, '4–6', 180, '2', 'Scendi controllato, busto stabile, non sacrificare la profondità.'),
      X('Panca piana con bilanciere', 'F', 3, '4–6', 180, '2', 'Scapole stabili, piedi piantati. Usa i fermi del rack.'),
      X('Trazioni alla sbarra', 'I', 3, '6–10', 150, '1–2', 'Sotto le 6 rep pulite: lat machine 3 × 8–12.'),
      X('Romanian deadlift', 'I', 2, '8–10', 120, '2', 'Bacino indietro, bilanciere vicino alle gambe, schiena neutra.'),
      X('Alzate laterali con manubri', 'I', 4, '12–20', 75, '1–2', 'Niente slancio, braccia leggermente piegate.'),
      X('Curl manubri su panca inclinata', 'I', 3, '8–12', 90, '1–2', 'Gomiti fermi, sfrutta l’allungamento.'),
      X('Estensioni tricipiti al cavo sopra la testa', 'I', 3, '10–15', 90, '1–2', 'Allunga bene, gomiti fermi.'),
      X('Crunch al cavo', 'I', 2, '12–15', 75, '2', 'Fletti l’addome, non tirare con le braccia.'),
      X('Reverse curl', 'I', 2, '12–15', 90, '1–2', 'Avambracci'),
      X('Wrist curl', 'I', 2, '15–20', 60, '1–2', 'Avambracci')
    ] },
    { id: uid(), n: 'Giorno B', sub: 'Full body + braccia', req: 1, wd: 4, ex: [
      X('Military press con bilanciere', 'F', 3, '5–8', 150, '2', 'Addome contratto, glutei attivi, niente iperestensione lombare.'),
      X('Rematore con bilanciere', 'FI', 3, '6–10', 150, '2', 'Busto inclinato e stabile, niente slancio.'),
      X('Panca inclinata con manubri', 'I', 3, '8–12', 120, '1–2', 'Inclinazione 20–30°.'),
      X('Leg press', 'I', 3, '8–12', 120, '2', 'Bacino appoggiato, schiena stabile.'),
      X('Leg curl', 'I', 2, '10–15', 90, '1–2'),
      X('Hammer curl', 'I', 3, '8–12', 90, '1–2', 'Presa neutra, polsi dritti.'),
      X('Pushdown al cavo con corda', 'I', 3, '10–15', 90, '1–2'),
      X('Face pull', 'I', 2, '15–20', 75, '2'),
      X('Calf raises con manubri', 'I', 2, '12–20', 75, '1–2'),
      X('Dumbbell shrug', 'I', 2, '12–15', 90, '1–2', 'Contrazione breve in alto, scendi lento.'),
      X('Finger curl', 'I', 2, '15–20', 60, '1–2', 'Avambracci'),
      X('Supinazione con manubrio leggero', 'I', 2, '12–15', 60, '1–2', 'Carico leggero, lenta, per lato.')
    ] },
    { id: uid(), n: 'Giorno C', sub: 'Leg day', req: 0, wd: 6, ex: [
      X('Front squat', 'I', 3, '6–10', 150, '2'),
      X('Leg extension', 'I', 3, '10–15', 90, '1–2'),
      X('Affondi con manubri', 'I', 2, '10–12', 120, '2', 'Per gamba.'),
      X('Romanian deadlift', 'I', 3, '8–10', 120, '2'),
      X('Leg curl', 'I', 3, '10–15', 90, '1–2'),
      X('Calf raises', 'I', 4, '12–20', 75, '1–2')
    ] }
  ];
}

const DP3 = `Panca piana 44 kg di dischi
Rematore bilanciere 44 kg di dischi
Military press 14 kg di dischi
Curl inclinato 12 kg per manubrio
Squat 66 kg di dischi
Romanian deadlift 46 kg di dischi
Leg press 160 kg
Leg curl 30 kg (fino a 32,5 kg)
Panca inclinata manubri 18 kg per manubrio`;

const DP2 = `Esercizio Carico Serie × ripetizioni
Military press 12 kg dischi 3×5–8
Rematore bilanciere 40 kg dischi 3×8–10
Panca inclinata 16 kg/manubrio 3×8–12
Leg press 160 kg 3×8–10
Leg curl 32,5 kg* 2×10–15
Hammer curl 12 kg/manubrio 3×8–12
Pushdown 35 kg 3×8–12
Face pull 20 kg* 2×15–20
Calf raises 34 kg dischi 2×12–20
Shrug 16 kg/manubrio* 2×12–15
Finger curl 20 kg 2×12–15
Supinazione 5 kg 2×15–20`;

const DP = `Squat 64 kg – 3 × 4–6
Panca piana 40 kg – 3 × 4–6
Trazioni Lat machine 3 × 8–12 oppure trazioni assistite
Romanian deadlift 40 kg – 2 × 8–10
Alzate laterali 5 kg per manubrio – 4 × 12–20
Curl inclinato 12 kg – 3 × 8–12
Estensioni tricipiti sopra la testa 15 kg – 3 × 10–15
Crunch al cavo 25 kg – 2 × 12–15
Reverse curl 7,5 kg – 2 × 12–15
Wrist curl 10 kg – 2 × 15–20
Rematore bilanciere 40 kg – 3 × 8–10
Panca inclinata 16 kg per manubrio – 3 × 8–12
Leg press 140 kg – 3 × 8–12
Leg curl 30 kg – 2 × 10–15
Hammer curl 12 kg – 3 × 8–12
Pushdown corda 35 kg – 3 × 10–15
Face pull Prova uno scatto sopra 15 kg – 2 × 15–20
Calf raises 26 kg – 2 × 12–20
Shrug Prova uno scatto sopra 12 kg – 2 × 12–15
Finger curl 12 kg – 2 × 15–20
Supinazione 5 kg – 2 × 12–15`;

function newprog() {
  const E = (n, t, s, r, rest, rir, note = '', step = 2.5) => {
    const e = X(n, t, s, r, rest, rir, note);
    e.code = codeFor(n);
    e.step = step;
    return e;
  };
  return [
    { id: uid(), n: 'Martedì', sub: 'Upper forza', req: 1, wd: 2, ex: [
      E('Panca piana bilanciere', 'F', 3, '4–6', 180, '2', 'Scapole stabili, piedi piantati. Usa i fermi del rack.'),
      E('Rematore bilanciere', 'F', 3, '6–10', 150, '2', 'Busto inclinato e stabile, niente slancio.'),
      E('Lat machine', 'F', 3, '8–12', 120, '2'),
      E('Military press', 'F', 2, '6–10', 120, '2', 'Addome contratto, glutei attivi, niente iperestensione lombare.'),
      E('Alzate laterali al cavo', 'I', 3, '12–20', 80, '1–2', 'Parti leggero. Il braccio sale di lato, senza slanci: cerca tensione continua.', 1),
      E('Curl manubri su panca inclinata', 'I', 3, '8–12', 120, '1–2', 'Gomiti fermi, sfrutta l’allungamento.', 1),
      E('Estensioni tricipiti sopra la testa al cavo', 'I', 3, '10–15', 105, '1–2', 'Allunga bene, gomiti fermi.'),
      E('Reverse curl EZ', 'I', 2, '12–15', 90, '1–2', '', 1.25)
    ] },
    { id: uid(), n: 'Giovedì', sub: 'Lower forza + braccia', req: 1, wd: 4, ex: [
      E('Squat bilanciere', 'F', 3, '4–6', 180, '2', 'Scendi controllato, busto stabile, profondità piena.'),
      E('Romanian deadlift', 'F', 3, '8–10', 150, '2', 'Bacino indietro, bilanciere vicino alle gambe, schiena neutra.'),
      E('Leg press', 'I', 2, '8–12', 120, '2'),
      E('Leg curl', 'I', 3, '10–15', 90, '1–2'),
      E('Leg extension', 'I', 2, '12–15', 90, '1–2'),
      E('Calf raise alla leg press', 'I', 3, '12–20', 90, '1–2'),
      E('Curl al cavo con barra dritta', 'I', 2, '10–15', 90, '1–2'),
      E('Pushdown al cavo con corda', 'I', 2, '10–15', 90, '1–2'),
      E('Wrist curl', 'I', 2, '12–20', 75, '1–2', 'Avambracci su cosce o panca, muovi solo i polsi, movimento completo e controllato.', 1)
    ] },
    { id: uid(), n: 'Sabato', sub: 'Upper ipertrofia + braccia', req: 1, wd: 6, ex: [
      E('Panca inclinata manubri', 'I', 3, '8–12', 120, '1–2', 'Inclinazione 20–30°.'),
      E('Lat machine', 'I', 3, '8–12', 120, '1–2'),
      E('Rematore manubrio a un braccio', 'I', 2, '10–12', 105, '1–2'),
      E('Face pull', 'I', 2, '15–20', 80, '2'),
      E('Scrollate manubri', 'I', 2, '10–15', 90, '1–2', 'Spalle verso le orecchie, pausa di un secondo in alto, discesa controllata. Niente rotazioni.', 2),
      E('Curl al cavo con barra dritta', 'I', 3, '10–15', 105, '1–2'),
      E('Pushdown al cavo con corda', 'I', 3, '10–15', 105, '1–2'),
      E('Estensioni polsi (reverse wrist curl)', 'I', 2, '15–20', 60, '1–2', '', 1),
      E('Supinazione con manubrio', 'I', 2, '12–15', 60, '1–2', 'Per lato. Gomito fermo, carico leggero.', 1)
    ] }
  ];
}
