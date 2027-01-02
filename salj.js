// =====================================================
//  SÄLJMASKINEN: står i basen. Skjut in saker som aliens har tappat i hålet, så får du ystron (spelets pengar)
// =====================================================
const PRISER = { skuggbit: 30, vatten: 15, har: 15, slem: 10 };   // pengar för varje sak. Ändra gärna!
const STARTPENGAR = 500;                                      // det man börjar med
const KOSTAR = { falt: 250, odling: 250, natt: 300, vaning: 200, uppgradering: 210, maskin: 100, robot: 200, forrad: 310, bort: 15 };   // det som byggen kostar. Ändra gärna!
let pengar = STARTPENGAR, sagtSalj = -1e9;
const BUTIK = { x: -15, z: 24, vrid: Math.atan2(15, -20), b: 2.5, d: 1, hog: 4.2, halX: -0.95, halY: 1.75, halR: 0.95 };   // b och d = halva bredden och djupet
const tillButik = (x, z) => { const a = x - BUTIK.x, b = z - BUTIK.z, c = Math.cos(BUTIK.vrid), s = Math.sin(BUTIK.vrid); return [a * c - b * s, a * s + b * c]; };
const franButik = (a, b) => { const c = Math.cos(BUTIK.vrid), s = Math.sin(BUTIK.vrid); return [BUTIK.x + a * c + b * s, BUTIK.z - a * s + b * c]; };
BUTIK.y = mark(BUTIK.x, BUTIK.z);

// ---------- Maskinen ----------
const butik = new THREE.Group(), saljtexter = [];
{
  const delar = [], METALL = 0x4a5563, GUL = 0xffc22e, ROSA = 0xd8467f, lada = (b, h, d, x, y, z, farg) => delar.push({ geo: new THREE.BoxGeometry(b, h, d).translate(x, y, z), farg });
  lada(5, 4.6, 1.8, 0, 1.3, 0, ROSA);                         // går ner en bit i marken
  lada(5.3, 0.9, 2.1, 0, -0.1, 0, METALL);
  lada(5.3, 0.25, 2.1, 0, 3.65, 0, GUL);
  for (const s of [-1, 1]) { lada(0.22, 3.4, 2, s * 2.5, 1.9, 0, METALL); lada(0.16, 1.1, 0.16, s * 1.5, 4.2, 0, METALL); }
  delar.push({ geo: new THREE.TorusGeometry(1.02, 0.17, 12, 40).translate(BUTIK.halX, BUTIK.halY, 0.95), farg: GUL });
  delar.push({ geo: new THREE.TorusGeometry(1.24, 0.1, 10, 40).translate(BUTIK.halX, BUTIK.halY, 0.92), farg: METALL });
  const skylt = (px, hojdPx, b, h, rita) => {                 // en skylt som ritas om när man byter språk
    const duk = document.createElement('canvas'), c = duk.getContext('2d'), yta = new THREE.CanvasTexture(duk);
    duk.width = px; duk.height = hojdPx;
    yta.encoding = THREE.sRGBEncoding;
    const mala = () => { c.shadowBlur = 0; rita(c, px, hojdPx); yta.needsUpdate = true; };
    mala();
    saljtexter.push(mala);
    return new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: yta }));
  };
  const skriv = (c, text, x, y, px, bredd) => {               // långa ord blir mindre så att de får plats
    c.font = `bold ${px}px "Trebuchet MS", sans-serif`;
    c.font = `bold ${Math.min(px, Math.floor(px * bredd / c.measureText(text).width))}px "Trebuchet MS", sans-serif`;
    c.fillText(text, x, y);
  };
  const namn = skylt(512, 150, 4, 1.17, (c, b, h) => {
    c.fillStyle = '#3a1626'; c.fillRect(0, 0, b, h);
    c.strokeStyle = '#ffc22e'; c.lineWidth = 12; c.strokeRect(10, 10, b - 20, h - 20);
    c.fillStyle = '#fff3c9'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ffc22e'; c.shadowBlur = 20;
    skriv(c, T('SÄLJ'), b / 2, h / 2 + 5, 104, b - 70);
  });
  namn.position.set(0, 5, 0.14);
  lada(4.2, 1.35, 0.24, 0, 5, 0, METALL);
  const lista = skylt(320, 420, 1.9, 2.5, (c, b, h) => {      // prislistan
    c.fillStyle = '#10302c'; c.fillRect(0, 0, b, h);
    c.strokeStyle = '#7ff5e6'; c.lineWidth = 8; c.strokeRect(6, 6, b - 12, h - 12);
    c.textBaseline = 'middle';
    Object.entries(PRISER).forEach(([typ, pris], i) => {
      const y = 62 + i * 99;
      c.fillStyle = '#eafffb'; c.textAlign = 'left'; skriv(c, T(MATSORTER[typ].namn), 24, y, 42, 186);
      c.fillStyle = '#ffd24a'; c.textAlign = 'right'; skriv(c, '' + pris, b - 24, y, 50, 80);
      if (i) { c.fillStyle = '#2b6a62'; c.fillRect(20, y - 51, b - 40, 3); }
    });
  });
  lista.position.set(1.42, 1.9, 0.93);
  const hal = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40), new THREE.MeshBasicMaterial({ color: 0x0b0610 }));
  hal.position.set(BUTIK.halX, BUTIK.halY, 0.93);
  butik.virvel = new THREE.Group();                           // snurrar inne i hålet
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
    const v = i * VARV / 3 + j * 0.33, r = 0.85 - j * 0.11, prick = new THREE.Mesh(new THREE.CircleGeometry(0.1 - j * 0.01, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa65cff).lerp(new THREE.Color(0x2a1240), j / 7) }));
    prick.position.set(Math.cos(v) * r, Math.sin(v) * r, 0);
    butik.virvel.add(prick);
  }
  butik.virvel.position.set(BUTIK.halX, BUTIK.halY, 0.95);
  butik.add(new THREE.Mesh(slaIhop(delar), kantljus(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60 }), 0.4)), namn, lista, hal, butik.virvel);
  butik.position.set(BUTIK.x, BUTIK.y, BUTIK.z);
  butik.rotation.y = BUTIK.vrid;
  scen.add(butik);
}

// ---------- Skotten ----------
// Träffade skottet maskinen? { salj } = rakt i hålet, { berg } = någon annanstans på maskinen
function saljTraff(p, fart, dt) {
  if (Math.hypot(p.x - BUTIK.x, p.z - BUTIK.z) > 6) return null;
  const [x, z] = tillButik(p.x, p.z), y = p.y - BUTIK.y, [x0, z0] = tillButik(p.x - fart.x * dt, p.z - fart.z * dt), y0 = y - fart.y * dt;
  const iHalet = (a, b) => Math.hypot(a - BUTIK.halX, b - BUTIK.halY) < BUTIK.halR;
  if (z0 >= BUTIK.d && z < BUTIK.d) { const k = (z0 - BUTIK.d) / (z0 - z); if (iHalet(x0 + (x - x0) * k, y0 + (y - y0) * k)) return { salj: true }; }
  if (Math.abs(x) > BUTIK.b || Math.abs(z) > BUTIK.d || y > BUTIK.hog) return null;
  return z > 0 && iHalet(x, y) ? { salj: true } : { berg: true };
}
function studsaButik(p, fart, dt) {                           // tillbaka ut från maskinen
  p.addScaledVector(fart, -dt);
  const [x, z] = tillButik(p.x, p.z), sida = Math.abs(x) > BUTIK.b && Math.abs(z) < BUTIK.d, [a, b] = franButik(...(sida ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]));
  fart.set((a - BUTIK.x) * 6, 3, (b - BUTIK.z) * 6);
  ljud(180, 0.2, 'square', 90);
}
function saljMat(m, dt) {                                     // ger true om saken blev såld
  const p = m.g.position, traff = saljTraff(p, m.fart, dt);
  if (!traff) return false;
  const pris = PRISER[m.typ];
  if (!traff.salj || !pris) {
    studsaButik(p, m.fart, dt);
    if (traff.salj) prata('Bara saker som aliens har tappat går att sälja.', 5);
    return false;
  }
  pengar += pris;
  taBortMat(m);
  melodi([988, 1319]);
  visaPris(pris);
  if (performance.now() - sagtSalj > 120000) prata('Såld! Skjut in fler saker så får du mer ystron.', 5);
  sagtSalj = performance.now();
  visaUppdrag();
  return true;
}
const prisbilder = {};
function visaPris(pris) {                                     // +30 som flyger upp ur hålet
  if (!prisbilder[pris]) {
    const duk = document.createElement('canvas'), c = duk.getContext('2d');
    duk.width = 192; duk.height = 96;
    c.font = 'bold 72px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 12; c.strokeStyle = '#4a2412'; c.strokeText('+' + pris, 96, 50);
    c.fillStyle = '#ffd24a'; c.fillText('+' + pris, 96, 50);
    prisbilder[pris] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(duk), transparent: true, depthWrite: false, toneMapped: false });
  }
  const s = new THREE.Sprite(prisbilder[pris]), [x, z] = franButik(BUTIK.halX + slump(-0.3, 0.3), 1.5);
  s.position.set(x, BUTIK.y + BUTIK.halY + 0.6, z);
  s.scale.set(1.5, 0.75, 1);
  scen.add(s);
  hjartan.push({ s, fart: 1.3, liv: 1.4 });
  jordsprut(x, BUTIK.y + BUTIK.halY, z, 10, 0xffc22e, 0.6);
}

function betala(pris) {                                       // ger false om man inte har råd
  if (pengar < pris) return false;
  pengar -= pris;
  visaUppdrag();
  return true;
}

// ---------- Runt maskinen ----------
function krockaButik(s) {                                     // man går runt den
  if (Math.hypot(s.x - BUTIK.x, s.z - BUTIK.z) > 6) return;
  let [x, z] = tillButik(s.x, s.z);
  const b = BUTIK.b + 1.1 - Math.abs(x), d = BUTIK.d + 1.1 - Math.abs(z);
  if (b <= 0 || d <= 0) return;
  if (b < d) x += b * (x < 0 ? -1 : 1); else z += d * (z < 0 ? -1 : 1);
  [s.x, s.z] = franButik(x, z);
}
const vidButiken = () => !tranar && Math.hypot(spelare.x - BUTIK.x, spelare.z - BUTIK.z) < 8 && hotbar.some(r => PRISER[r.typ]);
