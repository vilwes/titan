// =====================================================
//  FÖRRÅDET och roboten 6-79
//  6-79 köper man till ett magnetfält. Den samlar allt som aliens tappar där och flyger med det till förrådet
// =====================================================
const ROBOTFART = 7;                                          // hur snabbt 6-79 flyger
const ROBOTLAST = 8;                                          // så många saker bär den på en gång
const FORRADRADIE = 3.9, LUCKA_Y = 6.3;
const HAL = { y: 1.8, r: 0.95 };                              // hålet på baksidan
const forrad = { saker: {} };                                 // det som ligger i förrådet: { slem: 4, har: 2 }
const SAKTYPER = Object.keys(MATSORTER).filter(typ => MATSORTER[typ].sak);
const SAKFARG = { slem: 0x45c8ff, skuggbit: 0x3a2466, vatten: 0x8fdcff, har: 0xff4fa8 };
const forradsplats = () => falten.find(f => f.forrad);
const iForradet = () => SAKTYPER.reduce((n, typ) => n + (forrad.saker[typ] || 0), 0);

// ---------- Byggnaden ----------
const forradshus = new THREE.Group();
{
  const X = Math.PI / 2, spegling = byggSpegling(), mat = (rough, metal) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMap: spegling, envMapIntensity: 0.7 });
  const plat = mat(0.5, 0.3), metall = mat(0.3, 0.8), lyser = new THREE.MeshBasicMaterial({ color: 0x7ff5e6 });
  const svarv = punkter => new THREE.LatheGeometry(punkter.map(p => new THREE.Vector2(...p)), 48);
  lim(forradshus, plat, [[cyl(3.9, 4.1, 0.35, 48), 0x4a525c, 0, 0.17], [svarv([[3.3, 0.3], [3.35, 4.2], [3.1, 4.6]]), 0xe6ddcb], [svarv([[3.38, 1.05], [3.4, 1.5]]), 0xe8702a], [svarv([[3.5, 4.25], [3.5, 4.5], [2.9, 5.3], [1.7, 5.95], [1.15, 6.1]]), 0xc9502a],
    ...Array.from({ length: 10 }, (_, i) => [new THREE.BoxGeometry(0.16, 3.9, 0.14).translate(0, 2.3, 3.36).rotateY((i + 0.5) * VARV / 10), 0xb9ad98])]);
  lim(forradshus, metall, [[ring(1.15, 0.13).rotateX(X), 0x6b737b, 0, 6.12], [ring(3.5, 0.08).rotateX(X), 0x6b737b, 0, 4.25], [cyl(1.1, 1.1, 0.05, 32), 0x16191d, 0, 6.02],
    ...Array.from({ length: 20 }, (_, i) => [new THREE.SphereGeometry(0.05, 8, 6), 0x8a929a, Math.cos(i * VARV / 20) * 3.42, 1.28, Math.sin(i * VARV / 20) * 3.42])]);
  const ljusring = new THREE.Mesh(ring(0.98, 0.05).rotateX(X), lyser);
  ljusring.position.y = 6.16;
  forradshus.add(ljusring);
  // Fyra glasrör framtill visar hur mycket som finns av varje sak
  const glas = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.25, roughness: 0.05, envMap: spegling, envMapIntensity: 1.2, depthWrite: false });
  forradshus.userData.ror = {};
  SAKTYPER.forEach((typ, i) => {
    const v = (i - 1.5) * 0.36, x = Math.sin(v) * 3.5, z = Math.cos(v) * 3.5, innehall = new THREE.Mesh(cyl(0.29, 0.29, 1, 24).translate(0, 0.5, 0), new THREE.MeshPhongMaterial({ color: SAKFARG[typ], emissive: new THREE.Color(SAKFARG[typ]).multiplyScalar(0.3), shininess: 90 })), g = new THREE.Mesh(cyl(0.36, 0.36, 1.9, 28, true), glas);
    innehall.position.set(x, 0.72, z);
    g.position.set(x, 1.66, z);
    forradshus.add(innehall, g);
    lim(forradshus, metall, [[cyl(0.42, 0.45, 0.34), 0x59616a, x, 0.55, z], [cyl(0.44, 0.4, 0.24), 0x59616a, x, 2.72, z]]);
    forradshus.userData.ror[typ] = innehall;
  });
  const skylt = textskylt('Förråd', 2.7, '#1f2a33', '#7ff5e6');
  skylt.position.set(0, 3.55, 3.52);
  forradshus.add(skylt);
  // På baksidan finns ett hål där man själv kan skjuta in saker
  const hal = new THREE.Mesh(cyl(HAL.r, HAL.r, 0.9, 36).rotateX(X), new THREE.MeshBasicMaterial({ color: 0x0c1013 })), halring = new THREE.Mesh(ring(HAL.r + 0.02, 0.05), lyser);
  hal.position.set(0, HAL.y, -3.15);
  halring.position.set(0, HAL.y, -3.72);
  forradshus.add(hal, halring);
  lim(forradshus, plat, [[ring(HAL.r + 0.13, 0.17), 0xffc22e, 0, HAL.y, -3.58], [ring(HAL.r + 0.34, 0.1), 0x4a525c, 0, HAL.y, -3.5]]);
  const bakskylt = textskylt('Lägg in saker', 2.7, '#1f2a33', '#ffcf6b');
  bakskylt.position.set(0, 3.75, -3.6);
  bakskylt.rotation.y = Math.PI;
  forradshus.add(bakskylt);
  scen.add(forradshus);
  forradshus.visible = false;
}
function visaForrad() {                                       // flyttar huset och fyller glasrören
  const f = forradsplats();
  forradshus.visible = !!f;
  if (f) forradshus.position.set(f.x, 0, f.z);
  for (const typ of SAKTYPER) {
    const n = forrad.saker[typ] || 0, m = forradshus.userData.ror[typ];
    m.visible = n > 0;
    m.scale.y = 1.86 * Math.min(1, 0.08 + n / 40);            // fullt rör = ungefär 40 saker
  }
}
function sattForrad(f, pa) {
  f.forrad = !!pa;
  sattNiva(f, f.niva);                                        // knappen, skylten och lampan
  visaForrad();
}
function byggForrad(f) {
  if (forradsplats()) return;
  sattForrad(f, true);
  jordsprut(f.x, 0.5, f.z, 50, 0x7ff5e6, 1.6);
  melodi([330, 440, 554, 659]);
  prata('Ett förråd! Köp roboten 6-79 till ett magnetfält, så fyller den förrådet åt dig.', 7);
}
function rivForrad(f) {
  if (iForradet()) return;
  sattForrad(f, false);
  jordsprut(f.x, 0.5, f.z, 40, 0x8a5c40, 1.5);
  melodi([554, 440, 330]);
  prata('Borttaget!', 4);
}
function taUrForrad(typ) {                                    // så många som får plats i hotbaren
  let n = 0;
  while (forrad.saker[typ] > 0 && laggIHotbar(typ)) { forrad.saker[typ]--; n++; }
  if (n) ljud(300, 0.15, 'triangle', 800); else prata('Hotbaren är full!', 3);
  visaForrad();
  spara();
}
function oppnaForrad(f) {
  const val = borjaMeny(f, 'Förråd', true);
  if (!iForradet()) val.rad(T('Förrådet är tomt.'));
  for (const typ of SAKTYPER) {
    if (!forrad.saker[typ]) continue;
    val(MATSORTER[typ].namn, 'Ta ut så många som får plats i hotbaren', '#' + typ, () => { taUrForrad(typ); oppnaForrad(f); }, '', false, true);
    const antal = document.createElement('em');
    antal.textContent = '× ' + forrad.saker[typ];
    antal.dir = 'ltr';
    $('faltmeny').lastElementChild.append(antal);
  }
  val('Ta bort förrådet', iForradet() ? 'Töm förrådet först' : 'Du kan bygga ett nytt när du vill', 'forrad', () => rivForrad(f), iForradet() ? 'last' : 'bort', false, false, KOSTAR.bort);
  val.klar();
}
function krockaForrad(s) {                                    // man går runt huset
  const f = forradsplats();
  if (!f) return;
  const a = s.x - f.x, b = s.z - f.z, d = Math.hypot(a, b) || 0.01, r = FORRADRADIE + 0.8;
  if (d < r) { s.x = f.x + a / d * r; s.z = f.z + b / d * r; }
}

// Träffade skottet förrådet? { lagg } = rakt i hålet på baksidan, { berg } = någon annanstans på huset
function forradTraff(p, fart, dt) {
  const f = forradsplats(), R = 3.55;
  if (!f) return null;
  const a = p.x - f.x, b = p.z - f.z;
  if (p.y > 5.9 || Math.hypot(a, b) > R + 1.5) return null;
  const a0 = a - fart.x * dt, b0 = b - fart.z * dt, y0 = p.y - fart.y * dt, iHalet = (x, y) => Math.hypot(x, y - HAL.y) < HAL.r;
  if (b0 <= -R && b > -R) { const k = (-R - b0) / (b - b0); if (iHalet(a0 + (a - a0) * k, y0 + (p.y - y0) * k)) return { lagg: true }; }
  if (Math.hypot(a, b) > R) return null;
  return b < 0 && iHalet(a, p.y) ? { lagg: true } : { berg: true };
}
function studsaForrad(p, fart, dt) {
  const f = forradsplats(), a = p.x - f.x, b = p.z - f.z, d = Math.hypot(a, b) || 1, ut = Math.max(d, 3.7);
  p.x = f.x + a / d * ut; p.z = f.z + b / d * ut;
  fart.set(a / d * 5, 3, b / d * 5);
  ljud(180, 0.2, 'square', 90);
}
function laggIForrad(m, dt) {                                 // ger true om saken hamnade i förrådet
  const p = m.g.position, traff = forradTraff(p, m.fart, dt);
  if (!traff) return false;
  if (!traff.lagg || !MATSORTER[m.typ].sak) {
    studsaForrad(p, m.fart, dt);
    rakFaller(m);                                             // rulla.js
    if (traff.lagg) prata('Bara saker som aliens har tappat får plats i förrådet.', 5);
    return false;
  }
  forrad.saker[m.typ] = (forrad.saker[m.typ] || 0) + 1;
  jordsprut(p.x, p.y, p.z, 8, 0x7ff5e6, 0.5);
  taBortMat(m);
  visaForrad();
  melodi([659, 880]);
  return true;
}

// ---------- Roboten 6-79 ----------
const robotmall = new THREE.Group();                          // alla 6-79 är kopior av den här
{
  const X = Math.PI / 2, spegling = byggSpegling(), mat = (rough, metal) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMap: spegling });
  const lack = mat(0.35, 0.25), stal = mat(0.32, 0.85), gummi = mat(0.85, 0), lyser = new THREE.MeshBasicMaterial({ color: 0x8ffcf0 });
  lim(robotmall, lack, [[new THREE.SphereGeometry(0.42, 36, 26).scale(1, 0.86, 0.95), 0x24b8ac], [ring(0.41, 0.035).rotateX(X), 0xf3eee2, 0, -0.04], ...[-1, 1].map(s => [new THREE.SphereGeometry(0.13, 20, 14).scale(0.6, 1, 1), 0xf3eee2, s * 0.42, 0.02])]);
  lim(robotmall, stal, [[cyl(0.02, 0.03, 0.12), 0x59616a, 0, 0.4], [cyl(0.006, 0.006, 0.16, 8), 0xd0d5d9, 0, 0.52], [cyl(0.15, 0.2, 0.1), 0x59616a, 0, -0.36], ...[-1, 1].flatMap(s => [[cyl(0.022, 0.022, 0.28).rotateZ(X), 0xa9b1b8, s * 0.56, 0.05], [ring(0.19, 0.028).rotateX(X), 0x59616a, s * 0.84, 0.05], [new THREE.BoxGeometry(0.36, 0.012, 0.03), 0xa9b1b8, s * 0.84, 0.05], [new THREE.SphereGeometry(0.04, 12, 8), 0xe8a520, s * 0.84, 0.05]])]);
  lim(robotmall, gummi, [...[0, 1, 2, 3].map(i => [ring(0.085, 0.024).rotateX(X), i % 2 ? 0xe8a520 : 0x23282e, 0, -0.43 - i * 0.04]), [cyl(0.08, 0.2, 0.16, 24, true), 0xffc22e, 0, -0.64]]);   // slangen och tratten
  const visir = new THREE.Mesh(new THREE.SphereGeometry(0.33, 30, 20).scale(1, 0.62, 0.6), new THREE.MeshPhysicalMaterial({ color: 0x05090c, roughness: 0.08, envMap: spegling, clearcoat: 1 }));
  visir.position.set(0, 0.07, 0.245);
  robotmall.add(visir);
  for (const s of [-1, 1]) {
    const oga = new THREE.Group(), glad = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 20, Math.PI), lyser), rund = new THREE.Mesh(ring(0.045, 0.012), lyser);
    rund.name = 'rund'; glad.name = 'glad';
    glad.visible = false;
    glad.position.y = -0.02;
    oga.add(rund, glad);
    oga.position.set(s * 0.115, 0.095, 0.437);
    oga.rotation.y = s * 0.25;
    robotmall.add(oga);
  }
  const mun = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 20, Math.PI).rotateZ(Math.PI), lyser), lampa = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a32 })), namn = textskylt('6-79', 0.27, '#f3eee2', '#14504c');
  mun.position.set(0, 0.03, 0.443);
  lampa.position.y = 0.61;
  namn.position.set(0, -0.185, 0.365);
  namn.rotation.x = 0.42;
  robotmall.add(mun, lampa, namn);
}
const hemma79 = f => new THREE.Vector3(f.x - 4.4 * f.s, 1.7, f.z + 3.2 * f.s);   // där den väntar
function sattRobot(f, pa, last = []) {
  if (f.robot) scen.remove(f.robot.g);
  f.robot = null;
  if (!pa) return;
  const g = robotmall.clone(), ogon = { rund: [], glad: [] };
  g.traverse(o => { if (ogon[o.name]) ogon[o.name].push(o); });
  g.scale.setScalar(1.15);
  g.position.copy(hemma79(f));
  scen.add(g);
  f.robot = { g, ogon, pos: g.position.clone(), last: [...last], vag: [], lage: 'letar', vaning: 0, mal: null, t: 0, vila: 0, glad: 0 };
}
function bytRobot(f) {
  if (f.robot) {
    for (const typ of f.robot.last) skapaMat(f.robot.pos.clone(), 'skjuten', typ);   // tappar det den bar på
    sattRobot(f, false);
    melodi([554, 440, 330]);
    return prata('Borttaget!', 4);
  }
  sattRobot(f, true);
  f.robot.glad = 4;
  jordsprut(f.robot.pos.x, 1.5, f.robot.pos.z, 24, 0x7ff5e6, 0.9);
  melodi([440, 554, 659, 880]);
  prata(forradsplats() ? 'Det här är min kompis 6-79! Den samlar allt som dina aliens tappar och lägger det i förrådet.' : 'Det här är min kompis 6-79! Bygg ett förråd på en tom plats, så att den kan lägga sakerna där.', 8);
}
// Vägen till en våning i samma magnetfält: 6-79 måste flyga genom ljushissen, precis som du
function tillVaning(f, r, vaning) {
  if (r.vaning === vaning) return [];
  const y = [1.5, VANING_Y + 1.5], fran = r.vaning;
  r.vaning = vaning;
  return [y[fran], y[vaning]].map(h => new THREE.Vector3(f.x + 5.2 * f.s, h, f.z));
}
function narmasteSak(f, r) {
  let bast = null, bd = Infinity;
  for (const m of losMat) {
    if (m.lage !== 'ligger' || m.falt !== f || m.t < 2 || m.rull || !MATSORTER[m.typ].sak) continue;
    const d = m.g.position.distanceTo(r.pos) + (m.vaning === r.vaning ? 0 : 20);
    if (d < bd) { bd = d; bast = m; }
  }
  return bast;
}
const hors79 = r => Math.hypot(r.pos.x - spelare.x, r.pos.z - spelare.z) < 22;
function robotTanker(f, r, dt) {                              // vad ska den göra nu?
  const mal = forradsplats(), ute = new THREE.Vector3(f.x + 3.4, 1.7, f.z + f.r + 2), FLYGHOJD = f.s > 1 ? 36 : 13;   // från de stora magnetfälten flyger den över bergen
  if (r.lage === 'tar') {                                     // suger upp saken
    const m = r.mal;
    if (!m || !losMat.includes(m) || m.lage !== 'ligger' || m.falt !== f) { r.lage = 'letar'; return; }
    r.t += dt;
    const k = Math.min(1, r.t / 0.45);
    if (r.t === dt && hors79(r)) ljud(260, 0.35, 'triangle', 760);
    m.g.position.y = m.vaning * VANING_Y + k * 0.75;
    m.g.scale.setScalar(MATSORTER[m.typ].los * (1 - 0.85 * k));
    if (k < 1) return;
    taBortMat(m);
    r.last.push(m.typ);
    r.lage = 'letar';
    r.vila = 0.2;
    return;
  }
  if (r.lage === 'lamnar') {                                  // framme vid förrådet
    if (mal) {
      for (const typ of r.last) forrad.saker[typ] = (forrad.saker[typ] || 0) + 1;
      r.last = [];
      r.glad = 2.5;
      visaForrad();
      if (hors79(r)) melodi([659, 880]);
      jordsprut(r.pos.x, LUCKA_Y, r.pos.z, 10, 0x7ff5e6, 0.5);
    }
    r.vag = [new THREE.Vector3(r.pos.x, FLYGHOJD, r.pos.z), new THREE.Vector3(ute.x, FLYGHOJD, ute.z), ute, hemma79(f)];
    r.lage = 'letar';
    r.vila = 0.6;
    return;
  }
  if ((r.vila -= dt) > 0) return;
  if (!mal) {                                                 // utan förråd väntar den bara
    if (r.pos.distanceTo(hemma79(f)) > 0.5) r.vag = [...tillVaning(f, r, 0), hemma79(f)];
    return;
  }
  const m = r.last.length < ROBOTLAST ? narmasteSak(f, r) : null;
  if (m) {
    const p = m.g.position;
    r.vag = [...tillVaning(f, r, m.vaning), new THREE.Vector3(p.x, m.vaning * VANING_Y + 1.25, p.z)];
    r.mal = m;
    r.t = 0;
    r.lage = 'tar';
  } else if (r.last.length) {
    r.vag = [...tillVaning(f, r, 0), ute, new THREE.Vector3(ute.x, FLYGHOJD, ute.z), new THREE.Vector3(mal.x, FLYGHOJD, mal.z), new THREE.Vector3(mal.x, LUCKA_Y + 1, mal.z)];
    r.lage = 'lamnar';
  } else if (r.vaning || r.pos.distanceTo(hemma79(f)) > 0.5) r.vag = [...tillVaning(f, r, 0), hemma79(f)];
  else r.vila = 0.5;
}
const robotRikt = new THREE.Vector3();
function uppdateraRobotar(dt, tid) {
  falten.forEach((f, i) => {
    const r = f.robot;
    if (!r) return;
    if (r.vaning && f.niva < 2) { r.vaning = 0; r.vag = []; r.lage = 'letar'; }   // övervåningen är borttagen
    let fart = 0;
    if (r.vag.length) {
      const d = robotRikt.subVectors(r.vag[0], r.pos), l = d.length(), steg = ROBOTFART * (r.pos.y > 14 ? 2.5 : 1) * dt;
      if (l <= steg) { r.pos.copy(r.vag[0]); r.vag.shift(); }
      else r.pos.addScaledVector(d, steg / l);
      if (Math.hypot(d.x, d.z) > 0.3) {
        const v = Math.atan2(d.x, d.z) - r.g.rotation.y;
        r.g.rotation.y += Math.atan2(Math.sin(v), Math.cos(v)) * Math.min(1, dt * 7);
        fart = 1;
      }
    } else robotTanker(f, r, dt);
    r.glad = Math.max(0, r.glad - dt);
    r.g.position.copy(r.pos);
    r.g.position.y += Math.sin(tid * 2.6 + i) * 0.07;
    r.g.rotation.x += (fart * 0.22 - r.g.rotation.x) * Math.min(1, dt * 6);       // lutar sig framåt när den flyger
    r.g.rotation.z = Math.sin(tid * 1.9 + i) * 0.05 + (r.glad > 0 ? Math.sin(tid * 9) * 0.14 : 0);
    const blink = (tid + i) % 3.6 < 0.12;
    for (const o of r.ogon.rund) { o.visible = !(r.glad > 0); o.scale.y = blink ? 0.15 : 1; }
    for (const o of r.ogon.glad) o.visible = r.glad > 0;
  });
}

// ---------- Spara ----------
const sparaForrad = () => ({ platser: falten.map(f => +!!f.forrad), saker: { ...forrad.saker }, robotar: falten.map(f => f.robot ? f.robot.last : 0) });
function aterstallForrad(d) {
  forrad.saker = {};
  for (const typ of SAKTYPER) if (d && d.saker[typ] > 0) forrad.saker[typ] = d.saker[typ];
  falten.forEach((f, i) => {
    sattForrad(f, d && d.platser[i]);
    sattRobot(f, d && d.robotar[i] && f.niva > 0, d && d.robotar[i] || []);
    f.vaxer = 1;
  });
}
