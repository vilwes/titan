// =====================================================
//  HUNGER: glad och mätt → lite ledsen och hungrig → sur och jättehungrig
//  a.hunger = sekunder sedan den var mätt. Den som inte äter något (Blob) blir aldrig hungrig
// =====================================================
const LEDSEN_EFTER = 5 * 60, SUR_EFTER = 12 * 60;              // ändra om det går för fort eller för sakta
const HUMOR = ['😊 Glad och mätt', '😟 Lite ledsen och hungrig', '😠 Sur och jättehungrig'];
const humor = a => !a.sort.mat || a.hunger < LEDSEN_EFTER ? 0 : a.hunger < SUR_EFTER ? 1 : 2;   // 0 = glad, 1 = lite ledsen, 2 = sur

// En måltid: sur blir lite ledsen och lite ledsen blir glad. Ger det nya humöret
function mata(a) {
  a.hunger = humor(a) === 2 ? LEDSEN_EFTER : 0;
  return humor(a);
}
let hungerPrat = 0;                                           // så att 6-78 inte tjatar
function uppdateraHunger(dt) {
  hungerPrat -= dt;
  for (const a of aliens) {
    if (a.lage !== 'fri' && a.lage !== 'hemma') continue;     // i dammsugaren står hungern still
    if (!a.sort.mat) {                                        // Blob blir aldrig hungrig, men tappar slime ibland
      if ((a.hunger += dt) >= SLIMETID) { a.hunger = 0; tappa(a); }
      continue;
    }
    const fore = humor(a);
    a.hunger += dt;
    if (a.lage === 'fri') {                                   // vilda aliens hittar mat själva till slut
      if (a.hunger > a.hittarMat) { a.hunger = 0; a.hittarMat = slump(600, 1000); }
    } else if (humor(a) > fore && hungerPrat <= 0) {
      hungerPrat = 40;
      prata(humor(a) === 1 ? '{n} är hungrig! Mata den så blir den glad igen.' : '{n} är sur och jättehungrig! Mata den två gånger så blir den glad.', 6, T(a.sort.namn));
    }
  }
}
// Vilda aliens som är hungriga letar upp mat som växer ute. Dykare dyker efter sitt sjögräs i stället (effekter.js)
function vildMat(a, dt) {
  if (!humor(a) || a.sort.groda || tranar) return a.vaxtMal = null;
  a.sokTid -= dt;
  let hoppa = null;
  if (a.vaxtMal && (a.vaxtMal.vaxt < 1 || a.sokTid <= 0)) {   // någon annan hann först, eller så gick det inte att komma fram
    if (a.vaxtMal.vaxt >= 1) hoppa = a.vaxtMal;
    a.vaxtMal = null;
    a.sokTid = 0;
  }
  if (!a.vaxtMal && a.sokTid <= 0) {
    const p = a.g.position;
    let bd = 40;
    for (const s of vaxande) {
      if (s.typ !== a.sort.mat || s.vaxt < 1 || s.tid || s === hoppa || Math.hypot(s.x, s.z + 4) < 77) continue;   // inte i trädgårdar eller nära basen
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < bd) { bd = d; a.vaxtMal = s; }
    }
    a.sokTid = a.vaxtMal ? 20 : 2;
    a.tugg = 0;
  }
  return a.vaxtMal;
}
// Går till maten och tuggar i sig den. Ger farten den ska gå med
function atVaxande(a, s, dt) {
  const p = a.g.position, dx = s.x - p.x, dz = s.z - p.z;
  a.riktning = Math.atan2(dx, dz);
  if (Math.hypot(dx, dz) > (s.typ === 'malm' ? 2.8 : 1.4)) return a.sort.fart * 0.6;
  a.ater = true;
  if ((a.tugg += dt) > 1.8) {
    uppaten(s);
    tappa(a);
    a.vaxtMal = null;
    a.sokTid = a.tugg = 0;
    if (!mata(a)) a.glad = 2;
    if (Math.hypot(p.x - spelare.x, p.z - spelare.z) < 40) { visaHjartan(p, 4); ljud(260, 0.12, 'triangle', 140); }
  }
  return 0;
}
// Maten landade hos någon som är mätt
function matTillMatt(m) {
  const nara = aliens.filter(a => a.sort.mat === m.typ && (a.lage === 'hemma' ? a.falt === m.falt && a.vaning === m.vaning : a.lage === 'fri' && !m.falt && a.g.position.distanceTo(m.g.position) < 6));
  if (nara.length && !nara.some(humor)) prata('Den är glad och mätt. Den äter bara när den är hungrig.', 4);
}

// ---------- Ansiktet som svävar ovanför en hungrig alien ----------
const humorMat = [];
function humorBild(nr) {
  if (humorMat[nr]) return humorMat[nr];
  const duk = document.createElement('canvas'), c = duk.getContext('2d'), sur = nr === 2;
  duk.width = duk.height = 128;
  c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = '#fff3df';
  c.fillStyle = sur ? '#e0321c' : '#ffc23d';
  c.beginPath(); c.arc(64, 64, 56, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = c.fillStyle = '#2a1208';
  for (const s of [-1, 1]) {
    c.beginPath(); c.arc(64 + s * 20, 58, 7.5, 0, Math.PI * 2); c.fill();
    c.beginPath();                                            // ögonbrynen: inåt när den är sur, utåt när den är ledsen
    c.moveTo(64 + s * 9, sur ? 46 : 34); c.lineTo(64 + s * 33, sur ? 33 : 42); c.stroke();
  }
  c.beginPath(); c.arc(64, 101, 20, Math.PI * 1.17, Math.PI * 1.83); c.stroke();
  const bild = new THREE.CanvasTexture(duk);
  bild.encoding = THREE.sRGBEncoding;
  return humorMat[nr] = new THREE.SpriteMaterial({ map: bild, transparent: true, depthWrite: false, toneMapped: false });
}
function visaHumor(a, dolj) {                                 // döljs när namnskylten syns, för där står det också
  const h = humor(a), syns = h > 0 && !dolj && (a.lage === 'fri' || a.lage === 'hemma') && a.tp <= 0 && a.dyk <= 0 && !langtBort(a.g.position);
  if (!a.skylt) {
    if (!syns) return;
    a.skylt = new THREE.Sprite(humorBild(h));
    a.skylt.scale.setScalar(0.75);
    a.g.add(a.skylt);
  }
  a.skylt.visible = syns;
  if (!syns) return;
  a.skylt.material = humorBild(h);
  a.skylt.position.y = (a.sort.groda ? 1.85 : a.sort.gar ? 3.1 : 2.7) + 0.06 * Math.sin(klocka * 3 + a.fas);
}
