// =====================================================
//  FIGURERNA i filmen: MR. Anton och roboten 6-78
// =====================================================
const fargton = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const namnskyltar = [];                                       // ritas om när man byter språk
function textskylt(text, bredd, bakgrund, farg) {             // en liten skylt med ett namn på
  const duk = document.createElement('canvas'), c = duk.getContext('2d');
  duk.width = 256; duk.height = 96;
  const yta = new THREE.CanvasTexture(duk), stil = px => `bold ${px}px "Trebuchet MS", sans-serif`;
  const rita = () => {
    c.fillStyle = bakgrund; c.fillRect(0, 0, 256, 96);
    c.fillStyle = farg; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = stil(74);
    c.font = stil(Math.min(74, Math.floor(74 * 226 / c.measureText(T(text)).width)));   // långa namn blir mindre så de får plats
    c.fillText(T(text), 128, 52);
    yta.needsUpdate = true;
  };
  rita();
  namnskyltar.push(rita);
  yta.encoding = THREE.sRGBEncoding;
  return new THREE.Mesh(new THREE.PlaneGeometry(bredd, bredd * 0.375), new THREE.MeshBasicMaterial({ map: yta }));
}
// Det som speglas i metallen: Titans himmel, solen och marken
function byggSpegling() {
  const yta = ritaYta(128, (x, y) => {
    const sol = Math.hypot((x - 0.62) * 2, y - 0.25) < 0.07, sken = 60 * Math.max(0, 1 - Math.hypot((x - 0.62) * 2, y - 0.25) * 2.5);
    if (sol) return [255, 250, 235];
    return y < 0.5 ? [150 + 90 * y * 2 + sken, 140 + 50 * y * 2 + sken, 130 - 20 * y * 2 + sken] : [105 - 50 * (y - 0.5), 80 - 40 * (y - 0.5), 70 - 30 * (y - 0.5)];
  });
  yta.mapping = THREE.EquirectangularReflectionMapping;
  yta.encoding = THREE.sRGBEncoding;
  const g = new THREE.PMREMGenerator(ritare), ut = g.fromEquirectangular(yta).texture;
  g.dispose();
  yta.dispose();
  return ut;
}
const korv = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 24);
const cyl = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n);
const ring = (r, tjock) => new THREE.TorusGeometry(r, tjock, 10, 32);
const slang = (punkter, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkter.map(p => new THREE.Vector3(...p))), 24, r, 10);
function lim(till, mat, delar, x = 0, y = 0, z = 0) {         // delar: [geometri, färg, x, y, z]
  const m = new THREE.Mesh(slaIhop(delar.map(([geo, farg, a = 0, b = 0, c = 0]) => ({ geo: geo.translate(a, b, c), farg }))), mat);
  m.position.set(x, y, z);
  till.add(m);
  return m;
}
function led(till, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); till.add(g); return g; }   // något som kan vridas

// ---------- MR. Anton: en tecknad rymdbonde med stort huvud, hatt och halsduk ----------
function byggAnton(spegling) {
  const g = new THREE.Group(), t = new THREE.Color();
  const matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMap: spegling, envMapIntensity: 0.45 });
  const hud = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap: spegling, envMapIntensity: 0.45 });
  const blank = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, envMap: spegling });
  const metall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.8, envMap: spegling });
  const HUD = fargton(0xe3a276), ROD = fargton(0xd9694a), SKJORTA = fargton(0xf3e2bd), VAST = fargton(0x1f9c94), VASTMORK = fargton(0x12686b), BYXA = fargton(0x3d4a7d), LADER = fargton(0x7a4526), SULA = fargton(0x3a2318), HANDSKE = fargton(0xf0a02c), HAR = fargton(0x7c351a), HARLJUS = fargton(0xb85a2a), HATT = fargton(0xb9793f), HATTLJUS = fargton(0xd69a58);
  const X = Math.PI / 2, toppljus = (y, a, b) => 0.84 + 0.2 * mjuk(a, b, y);      // lite ljusare högst upp, som målat

  // Kroppen: runda byxor, stora stövlar och skjorta
  const mage = agg([0, 0.92, 0], [0.198, 0.25, 0.155]), hoft = agg([0, 0.67, 0], [0.18, 0.12, 0.148]);
  const bal = (x, y, z) => ihop(mage(x, y, z), hoft(x, y, z), 0.08);
  const ben = [-1, 1].map(s => kapsel([s * 0.092, 0.62, 0], [s * 0.112, 0.28, 0], 0.092, 0.084));
  const stovlar = [-1, 1].map(s => [kapsel([s * 0.114, 0.29, 0], [s * 0.116, 0.1, 0], 0.1, 0.088), agg([s * 0.122, 0.07, 0.06], [0.09, 0.085, 0.15])]);
  g.add(new THREE.Mesh(gjut((x, y, z) => {
    let d = ihop(bal(x, y, z), Math.min(ben[0](x, y, z), ben[1](x, y, z)), 0.04);
    if (y < 0.5) for (let i = 0; i < 2; i++) d = Math.min(d, Math.max(ihop(stovlar[i][0](x, y, z), stovlar[i][1](x, y, z), 0.05), 0.012 - y, y - 0.33));
    return d;
  }, [-0.25, -0.01, -0.2], [0.25, 1.2, 0.24], 0.0135, (x, y) => t.copy(y < 0.045 ? SULA : y < 0.332 ? LADER : y < 0.67 ? BYXA : SKJORTA).multiplyScalar(toppljus(y, 0, 1))), matt));
  // Västen är öppen framtill
  g.add(new THREE.Mesh(gjut((x, y, z) => {
    const oppen = z > 0 ? 0.035 + 0.24 * Math.max(0, y - 0.8) - Math.abs(x) : -1;
    return -ihop(-(bal(x, y, z) - 0.02), -Math.max(oppen, 0.7 - y, y - 1.13), 0.014);
  }, [-0.25, 0.66, -0.2], [0.25, 1.17, 0.2], 0.0115, (x, y, z) => t.copy(VAST).lerp(VASTMORK, 0.7 * (1 - mjuk(0.7, 0.8, y))).multiplyScalar(toppljus(y, 0.6, 1.1))), matt));
  lim(g, matt, [[ring(1, 0.14).scale(0.188, 0.155, 0.16).rotateX(X), 0x5a3018, 0, 0.675], ...[-1, 1].map(s => [ring(0.096, 0.016).rotateX(X), 0x9a5c34, s * 0.114, 0.33]),
    ...[-1, 1].map(s => [new THREE.BoxGeometry(0.075, 0.07, 0.03), 0x178078, s * 0.115, 0.79, 0.142]),
    ...[0, 1, 2].map(i => [new THREE.SphereGeometry(0.011, 12, 8), 0xa86a3a, 0, 0.78 + i * 0.08, 0.139 + [0.004, 0.018, 0.02][i]]),
    [new THREE.BoxGeometry(0.28, 0.36, 0.13), 0xe9e2d2, 0, 0.95, -0.21], [new THREE.BoxGeometry(0.24, 0.07, 0.14), 0xe8622c, 0, 1.06, -0.215]]);
  lim(g, blank, [-1, 1].map(s => [korv(0.055, 0.22), 0x35c9c0, s * 0.085, 0.95, -0.3]));                 // tankarna på ryggen
  lim(g, metall, [[new THREE.BoxGeometry(0.085, 0.062, 0.02), 0xf2c14a, 0, 0.675, 0.176], [new THREE.BoxGeometry(0.045, 0.028, 0.02), 0x7a4a1c, 0, 0.675, 0.181]]);
  const namn = textskylt('MR. Anton', 0.125, '#fff3d6', '#5a3018');
  namn.position.set(0.118, 0.925, 0.158);
  namn.rotation.y = 0.5;
  g.add(namn);
  // Halsduken med en flik framtill
  const duk = [agg([0, 1.175, 0.005], [0.155, 0.055, 0.14]), agg([0, 1.14, 0.075], [0.115, 0.055, 0.09]), kapsel([0, 1.13, 0.13], [0.01, 1.0, 0.178], 0.055, 0.008)];
  g.add(new THREE.Mesh(gjut((x, y, z) => ihop(ihop(duk[0](x, y, z), duk[1](x, y, z), 0.03), duk[2](x, y, z), 0.03) + 0.0025 * Math.sin(y * 85 + x * 22 + z * 10), [-0.18, 0.97, -0.16], [0.18, 1.25, 0.25], 0.0105, (x, y) => t.setHex(0xee5a2c).multiplyScalar(toppljus(y, 1, 1.2))), matt));

  // En arm med uppkavlad ärm och stor handske. Den andra armen är en spegelbild
  const arm = kapsel([0, -0.01, 0], [0.012, -0.2, 0], 0.074, 0.066), under = kapsel([0.012, -0.2, 0], [0.005, -0.38, 0.01], 0.046, 0.042);
  const handske = [agg([0, -0.47, 0.015], [0.066, 0.07, 0.045]), ...[-0.042, 0, 0.042].map(x => kapsel([x * 0.9, -0.5, 0.018], [x * 1.25, -0.575 + Math.abs(x) * 0.3, 0.032], 0.025, 0.022)), kapsel([0.045, -0.45, 0.025], [0.092, -0.5, 0.045], 0.024, 0.02)];
  const armgeo = gjut((x, y, z) => {
    const d = Math.min(Math.max(arm(x, y, z), -0.215 - y), under(x, y, z));
    if (y > -0.36) return d;
    let h = handske[0](x, y, z);
    for (let i = 1; i < 5; i++) h = ihop(h, handske[i](x, y, z), 0.014);
    return Math.min(d, h);
  }, [-0.1, -0.63, -0.1], [0.14, 0.09, 0.1], 0.0088, (x, y) => t.copy(y > -0.218 ? SKJORTA : y > -0.4 ? HUD : HANDSKE).multiplyScalar(0.98));
  const armar = [-1, 1].map(s => {
    const a = led(g, s * 0.205, 1.05, 0), m = new THREE.Mesh(armgeo, matt);
    m.scale.x = s;
    a.add(m);
    lim(a, matt, [[ring(0.058, 0.02).rotateX(X), 0xe2cb9c, s * 0.012, -0.205], [cyl(0.056, 0.066, 0.06), 0xc97a1c, s * 0.004, -0.405, 0.01]]);
    return a;
  });

  // Huvudet: stort och runt med potatisnäsa
  const huvud = led(g, 0, 1.42, 0.01), skalle = agg([0, 0.01, 0], [0.2, 0.2, 0.185]), kak = agg([0, -0.1, 0.022], [0.165, 0.115, 0.145]), nasa = agg([0, -0.035, 0.2], [0.042, 0.036, 0.042]);
  const oron = [-1, 1].map(s => agg([s * 0.205, -0.02, -0.005], [0.03, 0.052, 0.036]));
  huvud.add(new THREE.Mesh(gjut((x, y, z) => ihop(ihop(ihop(skalle(x, y, z), kak(x, y, z), 0.07), nasa(x, y, z), 0.014), Math.min(oron[0](x, y, z), oron[1](x, y, z)), 0.015), [-0.25, -0.24, -0.2], [0.25, 0.22, 0.26], 0.0095, (x, y, z) => {
    const kind = Math.exp(-(((Math.abs(x) - 0.125) / 0.035) ** 2) - (((y + 0.06) / 0.03) ** 2)) * (z > 0 ? 1 : 0), nos = Math.exp(-((x / 0.04) ** 2) - (((y + 0.035) / 0.035) ** 2)) * mjuk(0.19, 0.22, z);
    return t.copy(HUD).lerp(ROD, 0.5 * Math.max(kind, nos, 0.6 * mjuk(0.2, 0.22, Math.abs(x))));
  }, 0.03), hud));
  // Håret i tjocka toffsar, den stora mustaschen och ögonbrynen
  const har = agg([0, 0.01, -0.012], [0.217, 0.215, 0.2]), tofs = (x, y, z) => 0.5 + 0.5 * Math.sin(Math.atan2(x, z + 0.02) * 17);
  huvud.add(new THREE.Mesh(gjut((x, y, z) => -ihop(-(har(x, y, z) + 0.016 * tofs(x, y, z)), -Math.max(z - 0.055 + 0.5 * Math.max(0, -y), -0.15 - y - 0.03 * tofs(x, y, z)), 0.02), [-0.24, -0.21, -0.24], [0.24, 0.24, 0.09], 0.0105, (x, y, z) => t.copy(HARLJUS).lerp(HAR, 0.25 + 0.7 * tofs(x, y, z))), matt));
  const mustasch = [-1, 1].map(s => [kapsel([s * 0.014, -0.082, 0.19], [s * 0.078, -0.104, 0.172], 0.027, 0.027), kapsel([s * 0.078, -0.104, 0.172], [s * 0.142, -0.072, 0.135], 0.025, 0.007)]);
  const bryn = [-1, 1].map(s => kapsel([s * 0.042, 0.1, 0.18], [s * 0.12, 0.084, 0.151], 0.0165, 0.0095));
  const strimma = (x, y) => 0.5 + 0.5 * Math.sin(Math.abs(x) * 60 + y * 230);
  huvud.add(new THREE.Mesh(gjut((x, y, z) => Math.min(ihop(mustasch[0][0](x, y, z), mustasch[0][1](x, y, z), 0.015), ihop(mustasch[1][0](x, y, z), mustasch[1][1](x, y, z), 0.015), bryn[0](x, y, z), bryn[1](x, y, z)) + 0.003 * strimma(x, y), [-0.16, -0.15, 0.1], [0.16, 0.12, 0.235], 0.0062, (x, y) => t.copy(HARLJUS).lerp(HAR, 0.2 + 0.6 * strimma(x, y))), matt));
  // Stora tecknade ögon
  const blund = [];
  for (const s of [-1, 1]) {
    const oga = led(huvud, s * 0.073, 0.016, 0.157), klot = (r, b, h, d) => new THREE.SphereGeometry(r, 28, 20).scale(b, h, d);
    oga.rotation.y = s * 0.3;
    lim(oga, blank, [[klot(0.046, 0.92, 1.15, 0.55), 0xfffaf0], [klot(0.031, 0.95, 1.15, 0.3), 0x1d7f86, -s * 0.006, -0.002, 0.018], [klot(0.0205, 0.95, 1.15, 0.3), 0x0b1216, -s * 0.007, -0.002, 0.0226], [klot(0.0075, 1, 1, 0.4), 0xffffff, 0.006, 0.015, 0.0275]]);
    const lock = new THREE.Mesh(klot(0.05, 0.94, 1.15, 0.64), new THREE.MeshStandardMaterial({ color: 0xd8976c, roughness: 0.7 }));
    oga.add(lock);
    blund.push(lock);
  }
  const mun = new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 14).scale(1.25, 0.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x5c1616, roughness: 0.5 }));
  mun.position.set(0, -0.152, 0.152);
  huvud.add(mun);

  // Hatten med uppvikta kanter, band och en liten blå blob som märke
  const hatt = led(huvud, 0, 0.125, -0.012), kulle = [agg([0, 0.04, 0], [0.195, 0.19, 0.185]), agg([0, 0.255, 0.02], [0.045, 0.06, 0.16])];
  hatt.rotation.x = -0.1;
  hatt.add(new THREE.Mesh(gjut((x, y, z) => {
    const r = Math.hypot(x, z * 0.96), bratte = -ihop(0.013 - Math.abs(y - 1.05 * x * x + 0.35 * z * z * (z > 0 ? 1 : 0.3)), 0.355 - r, 0.02);
    return ihop(bratte, Math.max(ator(kulle[0](x, y, z), kulle[1](x, y, z), 0.05), -0.005 - y), 0.025);
  }, [-0.39, -0.08, -0.4], [0.39, 0.25, 0.4], 0.0115, (x, y, z) => t.copy(HATT).lerp(HATTLJUS, mjuk(0.3, 0.33, Math.hypot(x, z * 0.96)) * 0.8 + 0.5 * mjuk(0.08, 0.2, y)), 0.04), matt));
  lim(hatt, matt, [[cyl(0.19, 0.2, 0.045, 40).scale(1, 1, 0.955), 0x1b8a86, 0, 0.062]]);
  lim(hatt, blank, [[new THREE.SphereGeometry(0.032, 20, 14).scale(1, 0.85, 0.7), 0x3f8dff, 0.075, 0.064, 0.178]]);
  g.scale.setScalar(1.06);
  return { g, huvud, mun, armar, blund, munvila: 0.14 };
}

// ---------- Roboten 6-78 ----------
function byggRobot(spegling) {
  const g = new THREE.Group(), MORK = 0x23282e, STAL = 0xa9b1b8, GUL = 0xe8a520;
  // Gul färg med plåtskarvar, skruvar, repor och smuts
  const lack = ritaYta(512, (x, y) => {
    const skarv = Math.min(Math.abs((x * 4 + 0.5) % 1 - 0.5) / 4, Math.abs((y * 3 + 0.5) % 1 - 0.5) / 3), sx = (x * 8 + 0.5) % 1 - 0.5, sy = (y * 6 + 0.5) % 1 - 0.5;
    if (skarv < 0.0022) return [60, 42, 16];
    if (Math.hypot((sx - 0.34) / 8, (sy - 0.3) / 6) < 0.005) return [120, 112, 100];
    const smuts = lagerbrus(x, y, 6, 6, 3), kant = skarv < 0.012 && lagerbrus(y, x, 40, 40, 2) > 0.62;
    if (kant) return [158, 150, 140];
    const k = 0.68 + 0.42 * smuts;
    return [236 * k, 164 * k, 30 * k];
  });
  const pensel = lack.image.getContext('2d');
  pensel.strokeStyle = '#9e968c';
  for (let i = 0; i < 60; i++) { const x = slump(0, 512), y = slump(0, 512), v = slump(-0.6, 0.6), l = slump(8, 45); pensel.beginPath(); pensel.moveTo(x, y); pensel.lineTo(x + Math.cos(v) * l, y + Math.sin(v) * l); pensel.stroke(); }   // repor
  lack.encoding = THREE.sRGBEncoding;
  lack.anisotropy = 4;
  const gul = new THREE.MeshStandardMaterial({ map: lack, roughness: 0.38, metalness: 0.3, envMap: spegling });
  const stal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.88, envMap: spegling });
  const gummi = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMap: spegling, envMapIntensity: 0.4 });
  const lyser = new THREE.MeshBasicMaterial({ color: 0x8ffcf0 });
  const plat = (geo, till, x, y, z) => { const m = new THREE.Mesh(geo, gul); m.position.set(x, y, z); till.add(m); return m; };
  const X = Math.PI / 2, skruv = (x, y, z) => [cyl(0.009, 0.009, 0.01, 6).rotateX(X), 0x8b9299, x, y, z];

  // Hjulet med däckmönster, gaffel och fjädrar
  const hjul = led(g, 0, 0.22, 0);
  lim(hjul, gummi, [[new THREE.TorusGeometry(0.16, 0.058, 14, 40).rotateY(X).scale(1.5, 1, 1), 0x1b1d20], ...Array.from({ length: 24 }, (_, i) => [new THREE.BoxGeometry(0.15, 0.016, 0.022).translate(0, 0.214, 0).rotateX(i * VARV / 24), 0x141517])]);
  lim(hjul, stal, [[cyl(0.105, 0.105, 0.06).rotateZ(X), 0x6b737b], [cyl(0.035, 0.035, 0.34).rotateZ(X), STAL], ...Array.from({ length: 6 }, (_, i) => [cyl(0.012, 0.012, 0.08, 8).rotateZ(X).translate(0, 0.07, 0).rotateX(i * VARV / 6), 0xd0d5d9])]);
  const fjader = s => { const p = []; for (let i = 0; i <= 90; i++) p.push(new THREE.Vector3(s * 0.155 + Math.cos(i * 0.5) * 0.026, 0.3 + i * 0.0019, Math.sin(i * 0.5) * 0.026)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 180, 0.005, 6); };
  lim(g, stal, [...[-1, 1].flatMap(s => [[new THREE.BoxGeometry(0.025, 0.2, 0.06), 0x59616a, s * 0.155, 0.25], [cyl(0.015, 0.015, 0.24), 0xd5dadd, s * 0.155, 0.4], [fjader(s), 0x8d959c], skruv(s * 0.155, 0.22, 0.034)]), [cyl(0.2, 0.15, 0.06), 0x59616a, 0, 0.5]]);

  // Kroppen
  plat(korv(0.265, 0.2), g, 0, 0.78, 0);
  lim(g, stal, [[ring(0.267, 0.016).rotateX(X), 0x59616a, 0, 0.66], [ring(0.267, 0.012).rotateX(X), 0x59616a, 0, 0.9], [cyl(0.12, 0.15, 0.05), 0x59616a, 0, 1.14], [cyl(0.055, 0.055, 0.2), STAL, 0, 1.22], ...[0, 1, 2].map(i => [ring(0.06, 0.009).rotateX(X), 0x6b737b, 0, 1.18 + i * 0.035]),
    [new THREE.BoxGeometry(0.25, 0.1, 0.02), 0x59616a, 0, 0.83, 0.262], skruv(-0.113, 0.868, 0.274), skruv(0.113, 0.868, 0.274), skruv(-0.113, 0.792, 0.274), skruv(0.113, 0.792, 0.274)]);
  lim(g, gummi, [...[0, 1, 2, 3].map(i => [new THREE.BoxGeometry(0.13 - i * 0.008, 0.007, 0.02), 0x0d0f11, 0, 0.72 - i * 0.017, 0.262 - i * 0.002]), ...[-1, 1].map(s => [slang([[s * 0.07, 1.36, -0.08], [s * 0.19, 1.27, -0.12], [s * 0.17, 1.12, -0.11], [s * 0.1, 1.03, -0.17]], 0.013), s < 0 ? 0x1a1c1f : 0x8c2319])]);
  for (const [x, f] of [[-0.085, 0xff5a3a], [-0.062, 0xffc12e], [-0.039, 0x58e07a]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: f })); l.position.set(x, 0.925, 0.256); g.add(l); }
  const namn = textskylt('6-78', 0.19, '#20262c', '#8ffcf0');
  namn.position.set(0, 0.83, 0.2735);
  g.add(namn);

  // Armarna: leder, kolvar och en gripklo
  const armar = [-1, 1].map(s => {
    const a = led(g, s * 0.3, 0.98, 0);
    lim(a, stal, [[cyl(0.062, 0.062, 0.085).rotateZ(X), 0x59616a], [cyl(0.03, 0.03, 0.1).rotateZ(X), 0xd0d5d9], [cyl(0.024, 0.024, 0.2), STAL, 0, -0.13], [cyl(0.011, 0.011, 0.2), 0xe2e6e8, 0.026, -0.13, 0.012], [cyl(0.018, 0.018, 0.1), 0x59616a, 0.026, -0.09, 0.012],
      [cyl(0.042, 0.042, 0.075).rotateZ(X), 0x59616a, 0, -0.245], [cyl(0.02, 0.02, 0.085).rotateZ(X), 0xd0d5d9, 0, -0.245], [cyl(0.036, 0.03, 0.04), 0x59616a, 0, -0.455],
      ...[[0, 0.03], [-0.028, -0.016], [0.028, -0.016]].flatMap(([x, z]) => [[slang([[x * 0.8, -0.465, z * 0.8], [x * 1.9, -0.505, z * 1.9], [x * 1.3, -0.56, z * 1.3]], 0.0095), STAL], [new THREE.SphereGeometry(0.014, 10, 8), 0x59616a, x * 1.85, -0.508, z * 1.85]])]);
    const rulle = plat(korv(0.046, 0.1), a, 0, -0.35, 0);
    rulle.scale.set(1, 1, 1.05);
    return a;
  });

  // Huvudet: plåtskal, visir av mörkt glas och ögon som kameror
  const huvud = led(g, 0, 1.5, 0), visir = new THREE.MeshPhysicalMaterial({ color: 0x05090c, roughness: 0.07, envMap: spegling, envMapIntensity: 1.2, clearcoat: 1 });
  plat(korv(0.215, 0.2).rotateZ(X).scale(1, 0.95, 0.9), huvud, 0, 0, 0);
  const ruta = new THREE.Mesh(korv(0.14, 0.22).rotateZ(X).scale(1, 1, 0.5), visir);
  ruta.position.z = 0.14;
  huvud.add(ruta);
  lim(huvud, stal, [[ring(0.07, 0.014).rotateY(X), 0x59616a, -0.318], [ring(0.07, 0.014).rotateY(X), 0x59616a, 0.318], [cyl(0.05, 0.05, 0.03).rotateZ(X), STAL, -0.318], [cyl(0.05, 0.05, 0.03).rotateZ(X), STAL, 0.318], [cyl(0.02, 0.028, 0.03), 0x59616a, 0.1, 0.212], [cyl(0.004, 0.005, 0.24, 8), 0xd0d5d9, 0.1, 0.33],
    ...[-1, 1].flatMap(s => [[ring(0.052, 0.008), 0x7a828a, s * 0.105, 0.025, 0.203], [cyl(0.045, 0.052, 0.02).rotateX(X), 0x2a3036, s * 0.105, 0.025, 0.2], skruv(s * 0.25, 0.1, 0.155), skruv(s * 0.25, -0.1, 0.155)])]);
  const lampa = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff4a32 }));
  lampa.position.set(0.1, 0.455, 0);
  huvud.add(lampa);
  const ogon = [-1, 1].map(s => {                             // lysande ringar runt en svart lins
    const o = led(huvud, s * 0.105, 0.025, 0.212);
    o.add(new THREE.Mesh(ring(0.03, 0.0065), lyser), new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), lyser), new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16).scale(1, 1, 0.35), new THREE.MeshPhysicalMaterial({ color: 0x0b2a33, roughness: 0.03, envMap: spegling, transparent: true, opacity: 0.55 })));
    return o;
  });
  const mun = led(huvud, 0, -0.072, 0.207);                   // en rad små lampor som hoppar när den pratar
  for (let i = -3; i <= 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.02 - Math.abs(i) * 0.003, 0.006), lyser); l.position.set(i * 0.0165, 0, -Math.abs(i) * 0.0012); mun.add(l); }
  return { g, huvud, mun, armar, ogon, hjul, munvila: 0.35 };
}
