// =====================================================
//  EXPERIMENTEN: två platser i labbet där man bygger maskiner som undersöker aliens, mat och saker som aliens har tappat
//  När man har undersökt 6 olika saker får man en nyckel
// =====================================================
const EXPERIMENTTID = 20, FOR_NYCKEL = 6;                     // sekunder för ett experiment, och hur många olika man måste göra
const RESULTAT = {                                            // det man får veta. Ändra gärna!
  slime: 'Klart! Blob är gjord av gelé. Den studsar till och med när den sover.',
  rosa: 'Klart! Teleportare har tre ögon så att den ser vart den ska teleportera.',
  bla: 'Klart! Dykare håller andan när den dyker, precis som du.',
  natt: 'Klart! Nattol är gjord av ren skugga. Därför tål den inte ljus.',
  slem: 'Klart! Slimet är kallt, kletigt och helt ofarligt.',
  skuggbit: 'Klart! Skuggan väger ingenting alls.',
  vatten: 'Klart! Det är bara vanligt vatten.',
  har: 'Klart! Telos är elektriskt. Det hjälper Teleportare att teleportera.',
  svamp: 'Klart! Svampen lyser i mörkret, precis som en nattlampa.',
  sjogras: 'Klart! Sjögräset har luftbubblor i bladen. Därför står det rakt upp.',
  malm: 'Klart! Malmen har kristaller som lyser alldeles av sig själva.',
};
const forskning = { gjorda: [], nyckel: false, visaNyckel: 0, vanta: 0 };     // gjorda = det du har undersökt
const sakNamn = typ => T((ALIENSORTER[typ] || MATSORTER[typ]).namn);

// ---------- Maskinerna ----------
const nyckelModell = new THREE.Group();
const maskiner = [-1, 1].map(sida => {
  const x = sida * 3.3, z = GROTTA.rum + 0.2, [wx, wz] = franGrotta(x, z), plats = new THREE.Group(), tom = new THREE.Group(), maskin = new THREE.Group();
  plats.position.set(x, 0, z);
  for (let i = 0; i < 10; i++) {                              // streckad kant, som på de tomma platserna ute
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 6, 6, VARV / 18).rotateX(Math.PI / 2), kantMat);
    s.rotation.y = i * VARV / 10;
    s.position.y = 0.06;
    tom.add(s);
  }
  for (const [b, d] of [[0.7, 0.14], [0.14, 0.7]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(b, 0.03, d), kantMat); s.position.y = 0.06; tom.add(s); }
  const delar = [], METALL = 0x4a5563, GUL = 0xffc22e;
  const ror = (r1, r2, h, y, farg) => delar.push({ geo: new THREE.CylinderGeometry(r1, r2, h, 28).translate(0, y, 0), farg });
  ror(0.82, 0.95, 0.5, 0.25, METALL);
  ror(0.86, 0.86, 0.08, 0.52, GUL);
  ror(0.86, 0.86, 0.08, 2.62, GUL);
  ror(0.6, 0.82, 0.3, 2.8, METALL);
  for (let i = 0; i < 3; i++) { const v = i * VARV / 3 + Math.PI / 2; delar.push({ geo: new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8).translate(Math.cos(v) * 0.78, 1.57, Math.sin(v) * 0.78), farg: METALL }); }
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.06, 28, 1, true), new THREE.MeshPhongMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.2, shininess: 200, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide }));
  glas.position.y = 1.57;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7ff5e6 }));
  const lampa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshBasicMaterial({ color: 0x5dff8a }));
  lampa.position.y = 3.02;
  maskin.add(new THREE.Mesh(slaIhop(delar), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, emissive: 0x1c2026 })), glas, ring, lampa);
  plats.add(tom, maskin);
  labb.inne.add(plats);
  return { x, z, knappX: wx, knappZ: wz, tom, maskin, ring, lampa, byggd: false, typ: null, hunger: 0, kvar: 0, visas: null };
});
{                                                             // nyckeln
  const guld = new THREE.MeshPhongMaterial({ color: 0xffc83a, emissive: 0x6a4300, shininess: 160, specular: 0xffffff });
  nyckelModell.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 28), guld));
  for (const [b, h, x, y] of [[0.09, 0.75, 0, -0.55], [0.22, 0.08, 0.13, -0.7], [0.16, 0.08, 0.1, -0.86]]) { const d = new THREE.Mesh(new THREE.BoxGeometry(b, h, 0.08), guld); d.position.set(x, y, 0); nyckelModell.add(d); }
  nyckelModell.position.set(0, 2.25, GROTTA.rum);
  nyckelModell.visible = false;
  labb.inne.add(nyckelModell);
}
function visaMaskin(m) {                                      // rätt modell på platsen och rätt sak i glasröret
  m.tom.visible = !m.byggd;
  m.maskin.visible = m.byggd;
  if (m.visas) { scen.remove(m.visas.g); m.visas = null; }
  if (!m.typ) return;
  const sort = ALIENSORTER[m.typ], g = new THREE.Group(), modell = sort ? livModell(m.typ) : { delar: MATSORTER[m.typ].delar.map(d => new THREE.Mesh(...d)) };
  g.add(...modell.delar);
  g.scale.setScalar(sort ? 0.6 : { svamp: 1, sjogras: 0.6, malm: 1.1 }[m.typ] || 1.5);
  g.position.set(m.knappX, GROTTA.golv + 0.58, m.knappZ);
  scen.add(g);
  m.visas = { g, sort, liv: modell.liv };
}

// ---------- Det man gör vid maskinen ----------
const maskinNara = () => !tranar && iGrottan(spelare) ? maskiner.find(m => Math.hypot(m.knappX - spelare.x, m.knappZ - spelare.z) < 2.5) : undefined;
function maskintext(m) {
  if (m.kvar > 0) return T('Undersöker... {n} s', Math.ceil(m.kvar));
  return T('Tryck F: ') + (!m.byggd ? T('Bygg experimentmaskin') : m.typ ? T('Ta tillbaka: {n}', sakNamn(m.typ)) : T('Gör ett experiment'));
}
function krockaMaskin(x, z) {                                 // man går runt maskinerna
  for (const m of maskiner) {
    const a = x - m.x, b = z - m.z, d = Math.hypot(a, b) || 0.01;
    if (m.byggd && d < 1.15) return [m.x + a / d * 1.15, m.z + b / d * 1.15];
  }
  return [x, z];
}
function anvandMaskin(m) {
  if (m.kvar > 0) return;
  if (m.typ) return taTillbaka(m);
  oppnaLabbmeny(m);
}
function byggMaskin(m, byggd) {
  m.byggd = byggd;
  visaMaskin(m);
  jordsprut(m.knappX, GROTTA.golv + 0.4, m.knappZ, 24, 0x7ff5e6, 0.8);
  melodi(byggd ? [330, 440, 554, 659] : [554, 440, 330]);
  prata(byggd ? 'En experimentmaskin! Undersök 6 olika saker så får du en nyckel.' : 'Borttaget!', 6);
}
// Det i hotbaren som går att undersöka: aliens, mat och saker som aliens har tappat
const gladIHotbar = typ => aliens.find(a => a.lage === 'hotbar' && a.sortnamn === typ && humor(a) < 2);
function oppnaLabbmeny(m) {
  const val = borjaMeny(m, m.byggd ? 'Vad vill du undersöka?' : 'Vad vill du bygga?', m.byggd);
  if (!m.byggd) {
    val('Bygg experimentmaskin', 'Undersök aliens, mat och saker som aliens har tappat', 'maskin', () => byggMaskin(m, true), '', false, false, KOSTAR.maskin);
    return val.klar();
  }
  val.rad(T('Experiment: {n} av {m}', forskning.gjorda.length, forskning.nyckel ? Object.keys(RESULTAT).length : FOR_NYCKEL));
  const har = [...new Set(hotbar.map(r => r.typ))].filter(typ => RESULTAT[typ]);
  for (const typ of har) {
    const namn = (ALIENSORTER[typ] || MATSORTER[typ]).namn;
    if (forskning.gjorda.includes(typ)) val(namn, 'Redan undersökt', '#' + typ, null, 'last');
    else if (ALIENSORTER[typ] && !gladIHotbar(typ)) val(namn, 'För sur! Mata den först.', '#' + typ, null, 'last');
    else val(namn, 'Undersök den här', '#' + typ, () => startaExperiment(m, typ));
  }
  if (!har.length) val.rad(T('Ta med aliens, mat eller saker som aliens har tappat i hotbaren.'));
  val('Ta bort maskinen', 'Du kan bygga en ny när du vill', 'maskin', () => byggMaskin(m, false), 'bort', false, false, KOSTAR.bort);
  val.klar();
}
function startaExperiment(m, typ) {
  const a = ALIENSORTER[typ] && gladIHotbar(typ), ruta = hotbar.findIndex(r => r.typ === typ), fore = vald;
  if (ruta < 0 || (ALIENSORTER[typ] && !a)) return;
  vald = ruta;
  taUrHotbar();
  if (hotbar[fore].antal) vald = fore;
  ritaHotbar();
  m.hunger = a ? a.hunger : 0;
  if (a) taBortAlien(a);
  m.typ = typ;
  m.kvar = EXPERIMENTTID;
  visaMaskin(m);
  ljud(220, 0.5, 'sawtooth', 660);
}
function klartExperiment(m) {
  const typ = m.typ;
  m.kvar = 0;
  if (!forskning.gjorda.includes(typ)) forskning.gjorda.push(typ);
  if (!ALIENSORTER[typ]) { m.typ = null; visaMaskin(m); }     // saker används upp, men en alien får du tillbaka
  melodi([523, 659, 784, 1047]);
  prata(RESULTAT[typ], 7);
  if (!forskning.nyckel && forskning.gjorda.length >= FOR_NYCKEL) { forskning.nyckel = true; forskning.vanta = 6; }
  visaUppdrag();
}
function taTillbaka(m) {
  if (!laggIHotbar(m.typ)) return prata('Hotbaren är full!', 3);
  const a = skapaAlien(m.typ, 0, 0);
  a.lage = 'hotbar';
  a.g.visible = a.skugga.visible = false;
  a.hunger = m.hunger;
  m.typ = null;
  visaMaskin(m);
  melodi([440, 660]);
}
function uppdateraExperiment(dt, tid) {
  for (const m of maskiner) {
    if (!m.byggd) continue;
    const jobbar = m.kvar > 0;
    m.ring.position.y = jobbar ? 1.57 + 0.9 * Math.sin(tid * 2.6) : 0.62;
    m.lampa.material.color.set(jobbar ? (tid * 3 % 1 < 0.5 ? 0xffb13d : 0x6a4300) : m.typ ? 0x5fd8ff : 0x5dff8a);
    if (m.visas) {
      const { g, sort, liv } = m.visas;
      g.visible = labb.inne.visible;
      g.rotation.y += dt * (jobbar ? 1.6 : 0.3);
      if (liv && g.visible) uppdateraLiv(liv, sort, g, dt, tid, { pratar: jobbar });
    }
    if (jobbar && (m.kvar -= dt) <= 0) klartExperiment(m);
  }
  if (forskning.vanta > 0 && (forskning.vanta -= dt) <= 0) {  // nyckeln kommer när 6-78 har berättat om experimentet
    forskning.visaNyckel = 15;
    melodi([523, 659, 784, 1047, 1319, 1568]);
    prata('Du har undersökt 6 olika saker! Här är en nyckel. Undrar vad den öppnar?', 10);
  }
  forskning.visaNyckel = Math.max(0, forskning.visaNyckel - dt);
  nyckelModell.visible = forskning.visaNyckel > 0;
  nyckelModell.rotation.y = tid * 2;
  nyckelModell.position.y = 2.25 + 0.1 * Math.sin(tid * 2.4);
  if (labb.holo) labb.holo.visible = !nyckelModell.visible;
}
function forskningstext() {                                   // raderna uppe till vänster
  const antal = iGrottan(spelare) ? `<br><small>${T('Experiment: {n} av {m}', forskning.gjorda.length, forskning.nyckel ? Object.keys(RESULTAT).length : FOR_NYCKEL)}</small>` : '';
  return antal + (forskning.nyckel && forskning.vanta <= 0 ? `<br>🔑 ${T('Nyckel')}` : '');
}

// ---------- Spara och ladda ----------
const sparaForskning = () => ({ gjorda: forskning.gjorda, nyckel: forskning.nyckel, maskiner: maskiner.map(m => [+m.byggd, m.typ, Math.round(m.hunger), +m.kvar.toFixed(1)]) });
function aterstallForskning(d) {
  Object.assign(forskning, { gjorda: d ? d.gjorda.filter(t => RESULTAT[t]) : [], nyckel: !!(d && d.nyckel), visaNyckel: 0, vanta: 0 });
  nyckelModell.visible = false;
  maskiner.forEach((m, i) => {
    const [byggd, typ, hunger, kvar] = d && d.maskiner[i] || [0, null, 0, 0];
    Object.assign(m, { byggd: !!byggd, typ: RESULTAT[typ] ? typ : null, hunger, kvar });
    visaMaskin(m);
  });
}
