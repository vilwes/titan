// =====================================================
//  SÄLJMASKINEN: står i basen. Skjut in saker som aliens har tappat i hålet, så får du ystron (spelets pengar)
// =====================================================
const PRISER = { skuggbit: 30, vatten: 15, har: 15, slem: 10 };   // pengar för varje sak. Ändra gärna!
const STARTPENGAR = 500;                                      // det man börjar med
const KOSTAR = { falt: 250, odling: 250, natt: 300, vaning: 200, uppgradering: 210, maskin: 100, robot: 200, forrad: 310, bort: 15 };   // det som byggen kostar. Ändra gärna!
let pengar = STARTPENGAR, sagtSalj = -1e9;
const BUTIK = { x: -15, z: 24, vrid: Math.atan2(15, -20), b: 3.8, d: 1.2, hog: 4.8, halX: -2.1, halY: 1.95, halR: 1.15 };   // b och d = halva bredden och djupet
const tillButik = (x, z) => { const a = x - BUTIK.x, b = z - BUTIK.z, c = Math.cos(BUTIK.vrid), s = Math.sin(BUTIK.vrid); return [a * c - b * s, a * s + b * c]; };
const franButik = (a, b) => { const c = Math.cos(BUTIK.vrid), s = Math.sin(BUTIK.vrid); return [BUTIK.x + a * c + b * s, BUTIK.z - a * s + b * c]; };
BUTIK.y = mark(BUTIK.x, BUTIK.z);

// ---------- Maskinen ----------
const butik = new THREE.Group(), saljtexter = [];
{
  const delar = [], METALL = 0x4a5563, GUL = 0xffc22e, ROSA = 0xd8467f, lada = (b, h, d, x, y, z, farg) => delar.push({ geo: new THREE.BoxGeometry(b, h, d).translate(x, y, z), farg });
  lada(7.6, 5.4, 2.2, 0, 1.5, 0, ROSA);                       // går ner en bit i marken
  lada(7.9, 0.9, 2.5, 0, -0.1, 0, METALL);
  lada(7.9, 0.28, 2.5, 0, 4.3, 0, GUL);
  for (const s of [-1, 1]) { lada(0.24, 4, 2.4, s * 3.8, 2.2, 0, METALL); lada(0.18, 1.2, 0.18, s * 1.7, 4.9, 0, METALL); }
  delar.push({ geo: new THREE.TorusGeometry(1.22, 0.19, 12, 44).translate(BUTIK.halX, BUTIK.halY, 1.15), farg: GUL });
  delar.push({ geo: new THREE.TorusGeometry(1.46, 0.11, 10, 44).translate(BUTIK.halX, BUTIK.halY, 1.12), farg: METALL });
  const skylt = (px, hojdPx, b, h, rita) => {                 // en skylt med bilder. Den ritas om när bilderna har laddats
    const duk = document.createElement('canvas'), c = duk.getContext('2d'), yta = new THREE.CanvasTexture(duk);
    duk.width = px; duk.height = hojdPx;
    yta.encoding = THREE.sRGBEncoding;
    const mala = () => { rita(c, px, hojdPx); yta.needsUpdate = true; };
    mala();
    saljtexter.push(mala);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: yta }));
    m.userData.mala = mala;
    return m;
  };
  const bilder = {}, mynt = (c, x, y, r) => {                 // ett ystron-mynt
    c.fillStyle = '#b9771a'; c.beginPath(); c.arc(x, y + r * 0.1, r, 0, VARV); c.fill();
    c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x, y, r, 0, VARV); c.fill();
    c.strokeStyle = '#e09a1e'; c.lineWidth = r * 0.13; c.beginPath(); c.arc(x, y, r * 0.74, 0, VARV); c.stroke();
    c.fillStyle = '#e09a1e'; c.beginPath(); c.arc(x, y, r * 0.3, 0, VARV); c.fill();      // Saturnus i mitten
    c.lineWidth = r * 0.1; c.beginPath(); c.ellipse(x, y, r * 0.55, r * 0.16, -0.4, 0, VARV); c.stroke();
  };
  const visaFoto = (c, typ, x, y, sida, klar) => {            // samma foton som i alienboken
    if (typeof foto !== 'function') return;                   // bok.js har inte laddats än
    const b = bilder[typ] || (bilder[typ] = Object.assign(new Image(), { src: foto(typ) }));
    if (!b.complete || !b.naturalWidth) return b.addEventListener('load', klar, { once: true });
    c.save(); c.beginPath(); c.roundRect(x, y, sida, sida, sida * 0.12); c.clip(); c.drawImage(b, x, y, sida, sida); c.restore();
  };
  const namn = skylt(700, 200, 4.9, 1.4, (c, b, h) => {       // sak -> mynt
    c.fillStyle = '#3a1626'; c.fillRect(0, 0, b, h);
    c.strokeStyle = '#ffc22e'; c.lineWidth = 12; c.strokeRect(10, 10, b - 20, h - 20);
    visaFoto(c, Object.keys(PRISER)[0], 62, 28, 144, () => namn.userData.mala());
    c.fillStyle = '#fff3c9'; c.beginPath();                   // pilen
    for (const [x, y] of [[264, 82], [366, 82], [366, 48], [444, 100], [366, 152], [366, 118], [264, 118]]) c.lineTo(x, y);
    c.fill();
    mynt(c, 600, 112, 48); mynt(c, 530, 118, 48); mynt(c, 566, 74, 48);
  });
  namn.position.set(0, 5.75, 0.14);
  lada(5.1, 1.6, 0.24, 0, 5.75, 0, METALL);
  const lista = skylt(800, 656, 3.9, 3.2, (c, b, h) => {      // prislistan: en bild av varje sak och vad den är värd. Nya sorter får plats själva
    c.fillStyle = '#10302c'; c.fillRect(0, 0, b, h);
    c.strokeStyle = '#7ff5e6'; c.lineWidth = 8; c.strokeRect(6, 6, b - 12, h - 12);
    const saker = Object.entries(PRISER), n = saker.length, kolumner = n <= 4 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 5, rader = Math.max(2, Math.ceil(n / kolumner)), bredd = (b - 40) / kolumner, hojd = (h - 40) / rader;
    saker.forEach(([typ, pris], i) => {
      const x = 20 + (i % kolumner) * bredd, y = 20 + Math.floor(i / kolumner) * hojd, sida = Math.min(bredd - 24, hojd * 0.68), px = Math.round(hojd * 0.23), yp = y + 10 + sida + (hojd - sida - 10) / 2;
      c.fillStyle = '#1b4a44'; c.beginPath(); c.roundRect(x + 6, y + 6, bredd - 12, hojd - 12, 18); c.fill();
      visaFoto(c, typ, x + (bredd - sida) / 2, y + 12, sida, () => lista.userData.mala());
      c.font = `bold ${px}px "Trebuchet MS", sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle';
      const w = c.measureText('' + pris).width, x0 = x + (bredd - w - px * 1.1) / 2;
      mynt(c, x0 + px * 0.42, yp, px * 0.42);
      c.fillStyle = '#ffd24a'; c.fillText('' + pris, x0 + px * 1.1, yp + 2);
    });
  });
  lista.position.set(1.6, 2.2, 1.13);
  const hal = new THREE.Mesh(new THREE.CircleGeometry(1.18, 40), new THREE.MeshBasicMaterial({ color: 0x0b0610 }));
  hal.position.set(BUTIK.halX, BUTIK.halY, 1.13);
  butik.virvel = new THREE.Group();                           // snurrar inne i hålet
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
    const v = i * VARV / 3 + j * 0.33, r = 0.85 - j * 0.11, prick = new THREE.Mesh(new THREE.CircleGeometry(0.1 - j * 0.01, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa65cff).lerp(new THREE.Color(0x2a1240), j / 7) }));
    prick.position.set(Math.cos(v) * r, Math.sin(v) * r, 0);
    butik.virvel.add(prick);
  }
  butik.virvel.position.set(BUTIK.halX, BUTIK.halY, 1.15);
  butik.virvel.scale.setScalar(1.2);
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
    rakFaller(m);                                             // rulla.js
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
