// =====================================================
//  EFFEKTER: ringar, ljuspelare, stenkullar och animationerna
//  när aliens dyker, kryper upp ur marken och teleporterar
// =====================================================
const effekter = [];
const ringGeo = new THREE.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), pelarGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
const STENFARG = 0xc2a08a, VATTENFARG = 0x9ff4ff, TELEFARG = 0xff8ae2;
const ytaVid = p => Math.max(mark(p.x, p.z), SJO_Y);
const golvVid = a => a.lage === 'hemma' ? a.vaning * VANING_Y : ytaVid(a.g.position);      // golvet den står på, också på övervåningen
const langtBort = p => !startat || Math.hypot(p.x - spelare.x, p.z - spelare.z) > 75;      // så långt bort syns det ändå inte

function nyEffekt(geo, farg, p, liv, rita) {
  const g = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: farg, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  g.position.set(p.x, p.y, p.z);
  scen.add(g);
  effekter.push({ g, liv, t: 0, rita });
  rita(g, 0);
}
// En ring som växer längs marken
function visaRing(p, farg, storlek, liv = 0.7, yta = ytaVid(p)) {
  const y = yta + 0.15;
  nyEffekt(ringGeo, farg, { x: p.x, y, z: p.z }, liv, (g, t) => {
    g.scale.setScalar(0.2 + storlek * (1 - (1 - t) ** 3));
    g.material.opacity = 0.85 * (1 - t);
  });
  const lutX = mark(p.x - 1, p.z) - mark(p.x + 1, p.z), lutZ = mark(p.x, p.z - 1) - mark(p.x, p.z + 1), g = effekter[effekter.length - 1].g;
  if (mark(p.x, p.z) > SJO_Y) g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(lutX, 2, lutZ).normalize());   // följer backen
}
// En pelare av ljus som smalnar av
function visaPelare(p, farg, liv = 0.55, yta = ytaVid(p)) {
  nyEffekt(pelarGeo, farg, { x: p.x, y: yta - 0.2, z: p.z }, liv, (g, t) => {
    const r = 1.1 * (1 - t) ** 1.5 + 0.02;
    g.scale.set(r, 3 + 6 * t, r);
    g.material.opacity = 0.6 * (1 - t);
  });
}
function uppdateraEffekter(dt) {
  for (const e of [...effekter]) {
    e.t += dt / e.liv;
    if (e.t < 1) { e.rita(e.g, e.t); continue; }
    scen.remove(e.g);
    e.g.material.dispose();
    effekter.splice(effekter.indexOf(e), 1);
  }
}
// Stenkullen ovanför någon som är nere i marken. storlek 0 = ingen kulle
const kullGeo = new THREE.SphereGeometry(1, 16, 7, 0, VARV, 0, Math.PI / 2).scale(1, 0.55, 1), kullMat = kantljus(new THREE.MeshLambertMaterial({ color: 0x8d6c5b, flatShading: true }));
function visaKulle(a, storlek, tid) {
  const p = a.g.position;
  if (storlek <= 0.01 || mark(p.x, p.z) < SJO_Y) { if (a.kulle) { scen.remove(a.kulle); a.kulle = null; } return; }
  if (!a.kulle) scen.add(a.kulle = new THREE.Mesh(kullGeo, kullMat));
  const skak = 1 + 0.1 * Math.sin(tid * 34 + a.fas);
  a.kulle.position.set(p.x + Math.sin(tid * 41) * 0.05 * storlek, (a.lage === 'hemma' ? golvVid(a) : mark(p.x, p.z)) - 0.08, p.z);
  a.kulle.scale.set(storlek * skak, storlek * (2 - skak), storlek * skak);
}
// Ett stort plask i sten eller metan
function plumsa(p, storlek, yta = ytaVid(p)) {
  if (langtBort(p)) return;
  const vatten = mark(p.x, p.z) < SJO_Y, farg = vatten ? VATTENFARG : STENFARG;
  jordsprut(p.x, yta, p.z, Math.round(26 * storlek), farg, 1.3);
  visaRing(p, farg, 3 * storlek, 0.7, yta);
  visaRing(p, 0xffffff, 1.7 * storlek, 0.45, yta);
}

// ---------- Upp ur marken: en kulle skakar och växer, sedan skjuter alien upp ----------
const KRYPTID = 1.6, UTBROTT = 0.6;                            // sekunder, och när på vägen den bryter igenom
function kryperUpp(a, dt, tid) {
  const p = a.g.position, s = a.sort, yta = ytaVid(p), fore = a.t;
  a.t += dt / KRYPTID;
  if (a.t < UTBROTT) {
    p.y = yta - (s.gar ? 2.8 : 2.4) * s.storlek;
    visaKulle(a, s.storlek * 1.15 * mjuk(0, UTBROTT, a.t), tid);
    if (Math.random() < dt * 16) jordsprut(p.x, yta, p.z, 2, mark(p.x, p.z) < SJO_Y ? VATTENFARG : STENFARG, 0.6);
    return;
  }
  if (fore < UTBROTT) { plumsa(p, s.storlek); if (!langtBort(p)) ljud(130, 0.3, 'triangle', 520); }
  const u = mjuk(UTBROTT, 1, a.t), lang = 1 + 0.4 * Math.sin(u * Math.PI);      // sträcks ut på vägen upp
  p.y = yta - (s.gar ? 2.8 : 2.4) * s.storlek * (1 - u);
  a.g.scale.set(s.storlek / Math.sqrt(lang), s.storlek * lang, s.storlek / Math.sqrt(lang));
  a.g.rotation.y += dt * 14;
  visaKulle(a, s.storlek * 1.15 * (1 - u), tid);
  if (a.t >= 1) {
    a.lage = 'fri';
    if (!s.gar && !s.nattdjur) { a.vy = 6; a.hojd = 0.01; a.snurr = 0.9; }   // hoppar och snurrar ett varv i luften
    a.g.scale.setScalar(s.storlek);
    visaKulle(a, 0, tid);
  }
}

// ---------- Dykaren i sjön: hoppar upp, dyker med huvudet före och gör en volt när den kommer upp ----------
function borjaDyka(a) { a.dykHopp = 0.01; a.vy = 6.5; }
function ticDyk(a, dt, tid) {
  const p = a.g.position;
  if (a.dykHopp > 0) {
    a.dykHopp += dt;
    if (a.dykHopp > 0.2 && a.hojd <= 0) {                     // ner i marken!
      a.dykHopp = 0;
      a.dyk = INSTALLNINGAR.dykTid;
      const langt = g => Math.hypot(g.x - p.x, g.z - p.z), nara = sjogras.filter(g => g.vaxt >= 1 && langt(g) < 14).sort((g, h) => langt(g) - langt(h)).slice(0, 2);
      a.betar = nara.length && humor(a) ? nara[Math.floor(slump(0, nara.length))] : null;   // sjögräset den ska äta av, om den är hungrig
      plumsa(p, 1.2);
      if (!langtBort(p)) ljud(600, 0.35, 'sine', 90);
    }
  } else if (a.dyk > 0) {
    if (Math.random() < dt * 5 && !langtBort(p)) jordsprut(p.x, SJO_Y, p.z, 2, VATTENFARG, 0.4);   // bubblor
    if ((a.dyk -= dt) <= 0) {                                 // upp igen
      a.dyk = 0;
      a.dykVanta = slump(7, 12);
      a.vy = 8;
      a.volt = 1;
      plumsa(p, 1.3);
      if (!langtBort(p)) ljud(180, 0.35, 'sine', 750);
    }
  }
}
// Hur mycket den lutar framåt just nu, i radianer
function dyklutning(a, dt) {
  if (a.dykHopp > 0) return 2 * mjuk(4, -5, a.vy) - 0.4 * mjuk(3, 6.5, a.vy);
  if (a.dyk > 0) { const t = INSTALLNINGAR.dykTid - a.dyk; return 2 - 1.1 * mjuk(0, 0.5, t) - 0.9 * mjuk(1, 1.7, t) - 0.8 * mjuk(1.5, 1, a.dyk) * mjuk(0, 0.2, a.dyk); }   // ner med huvudet före, rakt fram på botten och sedan upp
  if (a.volt > 0) { a.volt = Math.max(0, a.volt - dt / 1.35); return -VARV * mjuk(0, 1, 1 - a.volt); }
  return 0;
}

// ---------- Teleportaren: dras ut till en ljusstråle och dyker upp en bit bort ----------
const TELETID = 0.9;
function teleportsken(p, yta = ytaVid(p)) {
  if (langtBort(p)) return;
  visaPelare(p, TELEFARG, 0.55, yta);
  visaPelare(p, 0xffffff, 0.35, yta);
  visaRing(p, TELEFARG, 2.6, 0.7, yta);
  jordsprut(p.x, yta + 0.8, p.z, 22, TELEFARG, 0.9);
}
function borjaTeleportera(a) {
  a.tp = TELETID;
  if (!langtBort(a.g.position)) { teleportsken(a.g.position, golvVid(a)); ljud(500, 0.35, 'sine', 1900); }
}
function ticTeleport(a, dt) {
  const p = a.g.position, hemma = a.lage === 'hemma', st = a.sort.storlek * (hemma ? 0.7 : 1), fore = a.tp, HALVA = TELETID / 2;
  a.tp = Math.max(0, a.tp - dt);
  if (fore > HALVA && a.tp <= HALVA) {                        // byter plats mitt i animationen
    const v = slump(0, VARV);
    let q = { x: p.x + Math.cos(v) * 9, z: p.z + Math.sin(v) * 9 };
    if (hemma) { for (let i = 0; i < 12; i++) { q = platsIFaltet(a); if (Math.hypot(q.x - p.x, q.z - p.z) > 4) break; } a.mal = null; }   // bara inne i magnetfältet
    else krockaVagg(q, -99, 1.5);
    p.x = q.x;
    p.z = q.z;
    teleportsken(p, golvVid(a));
    if (!langtBort(p)) ljud(1900, 0.3, 'sine', 400);
  }
  if (a.tp > HALVA) {                                         // smal och lång
    const u = mjuk(0, 1, (TELETID - a.tp) / HALVA);
    a.g.scale.set(st * (1 - 0.97 * u), st * (1 + 1.6 * u), st * (1 - 0.97 * u));
  } else {                                                    // plopp: växer lite för mycket och studsar tillbaka
    const u = 1 - a.tp / HALVA, b = 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2;
    a.g.scale.setScalar(st * Math.max(0.03, a.tp > 0 ? b : 1));
  }
  return VARV * 3 * (1 - a.tp / TELETID);                     // så mycket den har snurrat
}
