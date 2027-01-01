// =====================================================
//  MUSIK OCH VATTENLJUD: allt spelas av kod, inga ljudfiler
//  Två låtar går i samma takt: en lugn i basen och en piggare ute i det vilda.
//  De tonar över i varandra när du går ut genom kanjonen.
// =====================================================
const TAKT = 0.34;                                            // sekunder mellan stegen. Lägre = snabbare musik
const ACKORD = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59], [48, 55, 59, 64], [40, 47, 52, 55], [41, 48, 52, 57], [43, 50, 53, 59]];
// Melodierna: 8 steg per grupp. 72 = tonen C, 0 = tyst. Testa att byta siffror!
const LUGN = [
  76, 0, 0, 79, 0, 0, 74, 0,   72, 0, 0, 0, 76, 0, 0, 0,   69, 0, 0, 72, 0, 0, 76, 0,   74, 0, 0, 0, 0, 0, 0, 0,
  79, 0, 0, 83, 0, 0, 79, 0,   76, 0, 0, 0, 74, 0, 0, 0,   72, 0, 0, 69, 0, 0, 72, 0,   74, 0, 0, 0, 71, 0, 0, 0,
];
const PIGG = [
  72, 0, 76, 79, 0, 76, 79, 0,   81, 0, 79, 76, 0, 72, 0, 0,   77, 0, 76, 72, 0, 69, 72, 0,   74, 0, 79, 0, 74, 0, 0, 0,
  84, 0, 83, 79, 0, 76, 79, 0,   83, 0, 79, 76, 0, 71, 0, 0,   69, 0, 72, 76, 0, 77, 76, 0,   74, 0, 71, 0, 74, 0, 79, 0,
];
const musik = { steg: 0, nasta: 0, vild: 0, vatten: 0, plask: 0 };   // vild: 0 = i basen, 1 = ute

function startaMusik(buffert) {
  const A = ljudmotor, volym = (v, till) => { const g = A.createGain(); g.gain.value = v; g.connect(till); return g; };
  musik.brus = buffert;
  musik.ut = volym(INSTALLNINGAR.musikVolym, A.destination);
  musik.bas = volym(0, musik.ut);
  musik.ute = volym(0, musik.ut);
  const eko = A.createDelay(2), igen = volym(0.35, eko);      // ett svagt eko gör allt mjukare
  eko.delayTime.value = TAKT * 3;
  eko.connect(igen);
  eko.connect(volym(0.5, musik.ut));
  for (const g of [musik.bas, musik.ute]) g.connect(volym(0.35, eko));
  // Vattenljud: brus som sväller som vågor
  musik.sjo = volym(0, A.destination);
  for (const [hz, styrka, fart] of [[420, 0.5, 0.13], [1300, 0.13, 0.21]]) {
    const kalla = A.createBufferSource(), filter = A.createBiquadFilter(), vag = volym(styrka * 0.6, musik.sjo), lfo = A.createOscillator();
    kalla.buffer = buffert;
    kalla.loop = true;
    kalla.playbackRate.value = 0.7 + fart;
    filter.type = hz < 1000 ? 'lowpass' : 'bandpass';
    filter.frequency.value = hz;
    lfo.frequency.value = fart;
    lfo.connect(volym(styrka * 0.4, vag.gain));
    kalla.connect(filter).connect(vag);
    kalla.start();
    lfo.start();
  }
}

// En ton. mjukt = hur långsamt den börjar
function spelaNot(not, t, langd, styrka, typ, ut, mjukt = 0.01) {
  const o = ljudmotor.createOscillator(), v = ljudmotor.createGain();
  o.type = typ;
  v.gain.value = 0;                                           // annars knäpper det i början
  o.frequency.value = 440 * 2 ** ((not - 69) / 12);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(styrka, t + mjukt);
  v.gain.exponentialRampToValueAtTime(0.0008, t + langd);
  o.connect(v).connect(ut);
  o.start(t);
  o.stop(t + langd + 0.05);
}
function spelaBrus(t, langd, styrka, typ, hz, slutHz, ut) {
  const b = ljudmotor.createBufferSource(), f = ljudmotor.createBiquadFilter(), v = ljudmotor.createGain();
  b.buffer = musik.brus;
  f.type = typ;
  v.gain.value = 0;
  f.frequency.setValueAtTime(hz, t);
  f.frequency.exponentialRampToValueAtTime(slutHz, t + langd);
  v.gain.setValueAtTime(styrka, t);
  v.gain.exponentialRampToValueAtTime(0.0005, t + langd);
  b.connect(f).connect(v).connect(ut);
  b.start(t, slump(0, 1.5), langd + 0.02);
}
function spelaTrumma(t) {                                     // en mjuk bastrumma
  const o = ljudmotor.createOscillator(), v = ljudmotor.createGain();
  v.gain.value = 0;
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  v.gain.setValueAtTime(0.16, t);
  v.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(v).connect(musik.ute);
  o.start(t);
  o.stop(t + 0.25);
}

function spelaSteg(n, t) {
  const i = n % 64, s = i % 8, ackord = ACKORD[i >> 3];
  if (musik.vild < 0.98) {                                    // basen: långa mjuka ackord och en speldosa
    if (s === 0) {
      ackord.forEach(not => spelaNot(not + 12, t, TAKT * 9, 0.032, 'sine', musik.bas, 0.9));
      spelaNot(ackord[0], t, TAKT * 7, 0.06, 'sine', musik.bas, 0.3);
    }
    if (LUGN[i]) { spelaNot(LUGN[i], t, 1.8, 0.055, 'sine', musik.bas); spelaNot(LUGN[i] + 12, t, 0.7, 0.012, 'sine', musik.bas); }
  }
  if (musik.vild > 0.02) {                                    // det vilda: bas, plock, trummor och melodi
    if (s === 0 || s === 3 || s === 6) spelaNot(ackord[0], t, TAKT * 2, 0.1, 'triangle', musik.ute);
    spelaNot(ackord[[1, 2, 3, 2, 1, 3, 2, 3][s]] + 12, t, 0.35, 0.03, 'triangle', musik.ute);
    if (s % 4 === 0) spelaTrumma(t);
    spelaBrus(t, 0.07, s % 4 === 2 ? 0.05 : 0.024, 'highpass', 6000, 6000, musik.ute);   // skakägg
    if (PIGG[i] && n % 128 < 112) { spelaNot(PIGG[i], t, 0.7, 0.055, 'triangle', musik.ute); spelaNot(PIGG[i] + 12, t, 0.25, 0.012, 'sine', musik.ute); }
  }
}

// Hur nära vatten du är: 0 = långt bort, 1 = vid strandkanten eller i sjön
const naraVatten = () => Math.max(1 - mjuk(0, 55, Math.hypot(spelare.x - 140, spelare.z - 60) - 42), ...SMASJOAR.map(([x, z, r]) => 0.7 * (1 - mjuk(0, 16, Math.hypot(spelare.x - x, spelare.z - z) - r))));

function uppdateraMusik(dt, gar) {
  if (!ljudmotor || ljudmotor.state !== 'running') return;
  const k = Math.min(1, dt * 1.5), nu = ljudmotor.currentTime, iVatten = spelare.y < SJO_Y;
  musik.vild += (mjuk(40, 56, Math.hypot(spelare.x, spelare.z + 4)) - musik.vild) * k;
  musik.vatten += (naraVatten() * (iVatten ? 1 : 0.75) - musik.vatten) * k;
  musik.bas.gain.value = 2.2 * Math.cos(musik.vild * Math.PI / 2);
  musik.ute.gain.value = 1.5 * Math.sin(musik.vild * Math.PI / 2);
  musik.sjo.gain.value = 0.55 * musik.vatten * INSTALLNINGAR.vattenVolym;
  if (musik.nasta < nu) musik.nasta = nu + 0.05;
  while (musik.nasta < nu + 0.25) { spelaSteg(musik.steg++, musik.nasta); musik.nasta += TAKT; }
  if (musik.vatten > 0.3 && Math.random() < dt * 1.5) {       // bubblor
    spelaNot(slump(70, 84), nu + 0.02, 0.12, 0.05, 'sine', musik.sjo);
    spelaNot(slump(84, 92), nu + 0.09, 0.1, 0.04, 'sine', musik.sjo);
  }
  if (iVatten && gar && (musik.plask -= dt) <= 0) {           // plask när du vadar
    musik.plask = 0.38;
    spelaBrus(nu, 0.28, 0.5, 'bandpass', slump(900, 1400), 350, musik.sjo);
  }
}
