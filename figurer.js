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

// ---------- Armar med armbågar ----------
const armV = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), armM = new THREE.Matrix4(), armQ = new THREE.Quaternion();
function riktaArm(q, dir) {                                   // vrider en arm som hänger rakt ner så att den pekar åt dir
  const y = armV[3].copy(dir).negate(), x = armV[4].crossVectors(y, armV[5].set(0, dir.z, 1 - Math.abs(dir.z))).normalize();
  return q.setFromRotationMatrix(armM.makeBasis(x, y, armV[5].crossVectors(x, y)));
}
function stallArm(a, mal) {                                   // böjer armbågen så att handen når fram till mal
  const d = armV[0].subVectors(mal, a.position), l = begransa(d.length(), 0.1, a.over + a.nedre - 0.003);
  d.normalize();
  const k = (a.over * a.over - a.nedre * a.nedre + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a.over * a.over - k * k));
  const ut = armV[1].set(a.sida * 0.7, -0.75, -0.45);
  ut.addScaledVector(d, -ut.dot(d)).normalize();
  const boj = armV[2].copy(d).multiplyScalar(k).addScaledVector(ut, h);
  d.multiplyScalar(l).sub(boj).normalize();
  riktaArm(a.quaternion, boj.normalize());
  a.under.quaternion.copy(a.quaternion).invert().multiply(riktaArm(armQ, d));
}

// ---------- Ansiktsdelar som kan ändra form ----------
function formYta(kol, rad, mat, farger) {                     // ett rutnät där punkterna flyttas när minen ändras
  const geo = new THREE.BufferGeometry(), index = [], far = [], c = new THREE.Color(), antal = (kol + 1) * (rad + 1);
  for (let r = 0; r <= rad; r++) for (let k = 0; k <= kol; k++) {
    c.setHex(farger[r]);
    far.push(c.r, c.g, c.b);
    if (r < rad && k < kol) { const i = r * (kol + 1) + k; index.push(i, i + kol + 1, i + 1, i + 1, i + kol + 1, i + kol + 2); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(antal * 3), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(antal * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
  geo.setIndex(index);
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}
const LOCKRADER = [0, 0.3, 0.6, 0.86, 0.87, 1], LOCKX = 0.0455, LOCKY = 0.0535, LOCKZ = 0.031;
function stallLock(m, tackt, lutar, hall) {                   // hall 1 = övre ögonlocket, -1 = undre. tackt: 0 = öppet, 1 = stängt
  const p = m.geometry.attributes.position, n = m.geometry.attributes.normal;
  m.visible = tackt > 0.02;
  if (!m.visible) return;
  for (let k = 0; k <= 14; k++) {
    const x = LOCKX * Math.sin((k / 7 - 1) * Math.PI / 2), topp = LOCKY * Math.sqrt(Math.max(0, 1 - (x / LOCKX) ** 2)), kant = begransa(hall * LOCKY * (1 - 2 * tackt) + lutar * x, -topp, topp);
    for (let r = 0; r < 6; r++) {
      const y = hall * topp + (kant - hall * topp) * LOCKRADER[r], z = LOCKZ * Math.sqrt(Math.max(0, 1 - (x / LOCKX) ** 2 - (y / LOCKY) ** 2));
      const a = x / LOCKX ** 2, b = y / LOCKY ** 2, c = z / LOCKZ ** 2, l = Math.hypot(a, b, c) || 1;
      p.setXYZ(r * 15 + k, x, y, z);
      n.setXYZ(r * 15 + k, a / l, b / l, c / l);
    }
  }
  p.needsUpdate = n.needsUpdate = true;
}
function stallMun(m, yta, { smil, sned, oppen, bred }, tander) {   // yta = ansiktets form, så att munnen följer hakan
  const p = m.geometry.attributes.position, w = 0.056 * bred * (tander ? 0.8 : 1);
  m.visible = !tander || oppen > 0.12;
  if (!m.visible) return;
  for (let k = 0; k <= 16; k++) {
    const u = k / 8 - 1, x = u * w, v = tander ? u * 0.8 : u, mitt = -0.112 + smil * (0.03 * v * v - 0.011) + sned * 0.016 * v, rund = Math.sqrt(Math.max(0, 1 - v * v));
    const over = mitt + (0.0038 + oppen * 0.008) * rund, under = tander ? over - oppen * 0.013 * rund : mitt - (0.0038 + oppen * 0.036) * rund;
    for (let r = 0; r <= 4; r++) {
      const y = over + (under - over) * r / 4;
      let a = 0.05, b = 0.27;
      for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (yta(x, y, c) < 0) a = c; else b = c; }
      p.setXYZ(r * 17 + k, x, y, a + (tander ? 0.0045 : 0.0028));
    }
  }
  p.needsUpdate = true;
}

// ---------- MR. Anton: en cool rymdbonde med hatt, lång rock och solglasögon ----------
function byggAnton(spegling) {
  const g = new THREE.Group(), t = new THREE.Color();
  const matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMap: spegling, envMapIntensity: 0.55 });
  const hud = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap: spegling, envMapIntensity: 0.45 });
  const blank = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, envMap: spegling });
  const metall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85, envMap: spegling });
  const lyser = new THREE.MeshBasicMaterial({ color: 0x5ff5e4 });
  const HUD = fargton(0xdc9f78), ROD = fargton(0xd0664a), SKJORTA = fargton(0xe9dfcc), ROCK = fargton(0x2c3358), ROCKLJUS = fargton(0x46508a), FODER = fargton(0xe2602a), BYXA = fargton(0x4a4d57), STOVEL = fargton(0x332220), SULA = fargton(0x17110f), HANDSKE = fargton(0x8c4d24), HAR = fargton(0x20151a), HARLJUS = fargton(0x574047), HATT = fargton(0x2a2530), HATTLJUS = fargton(0x4b4354);
  const X = Math.PI / 2;

  // Kroppen: breda axlar, smal midja, långa ben och stövlar
  const delar = [agg([0, 1.03, 0], [0.205, 0.15, 0.135]), agg([0, 0.85, 0], [0.15, 0.19, 0.118]), agg([0, 0.7, 0], [0.155, 0.09, 0.125])];
  const bal = (x, y, z) => ihop(ihop(delar[0](x, y, z), delar[1](x, y, z), 0.09), delar[2](x, y, z), 0.06);
  const ben = [-1, 1].map(s => kapsel([s * 0.08, 0.66, 0], [s * 0.118, 0.28, 0], 0.08, 0.066));
  const stovlar = [-1, 1].map(s => [kapsel([s * 0.118, 0.33, 0], [s * 0.124, 0.1, 0], 0.08, 0.07), agg([s * 0.132, 0.06, 0.055], [0.07, 0.07, 0.14])]);
  g.add(new THREE.Mesh(gjut((x, y, z) => {
    let d = ihop(bal(x, y, z), Math.min(ben[0](x, y, z), ben[1](x, y, z)), 0.04);
    if (y < 0.55) for (let i = 0; i < 2; i++) d = Math.min(d, Math.max(ihop(stovlar[i][0](x, y, z), stovlar[i][1](x, y, z), 0.05), 0.012 - y, y - 0.37));
    return d;
  }, [-0.24, -0.01, -0.16], [0.24, 1.21, 0.22], 0.0125, (x, y) => t.copy(y < 0.04 ? SULA : y < 0.372 ? STOVEL : y < 0.7 ? BYXA : SKJORTA)), matt));
  // Rocken är öppen framtill, fladdrar ut nertill och har orange foder
  const oppning = (x, y, z) => z > 0 ? (y > 0.76 ? 0.05 + 0.2 * (y - 0.76) : 0.05 + 0.32 * (0.76 - y)) - Math.abs(x) : -1;
  const kjol = (x, y, z) => { const n = Math.max(0, 0.78 - y), rx = 0.172 + n * 0.26, rz = 0.143 + n * 0.3; return (Math.hypot(x / rx, z / rz) - 1) * rz - 0.007 * Math.sin(Math.atan2(x, z) * 9) * Math.min(1, n * 5); };
  g.add(new THREE.Mesh(gjut((x, y, z) => {
    const ovan = Math.abs(bal(x, y, z) - 0.014) - 0.012, nere = Math.abs(kjol(x, y, z)) - 0.0125;
    return -ihop(-ihop(Math.max(ovan, 0.74 - y, y - 1.16), Math.max(nere, y - 0.78, 0.3 - y), 0.02), -oppning(x, y, z), 0.01);
  }, [-0.34, 0.27, -0.33], [0.34, 1.21, 0.33], 0.0112, (x, y, z, nx, ny, nz) => {
    const inne = y < 0.8 && nx * x + nz * z < 0;
    return t.copy(inne ? FODER : ROCK).lerp(ROCKLJUS, inne ? 0 : 0.5 * mjuk(0.9, 1.15, y));
  }, 0.035), matt));
  const krage = agg([0, 1.19, -0.015], [0.14, 0.13, 0.135]);   // uppfälld krage
  g.add(new THREE.Mesh(gjut((x, y, z) => -ihop(-Math.max(Math.abs(krage(x, y, z) - 0.02 * mjuk(1.17, 1.28, y)) - 0.011, 1.12 - y, y - 1.262 + 0.5 * Math.max(0, z)), z - 0.085, 0.01), [-0.2, 1.1, -0.2], [0.2, 1.29, 0.12], 0.0095, (x, y, z, nx, ny, nz) => t.copy(nx * x + nz * (z + 0.015) < 0 ? FODER : ROCKLJUS), 0.03), matt));
  lim(g, matt, [[ring(1, 0.13).scale(0.158, 0.13, 0.15).rotateX(X), 0x1c1413, 0, 0.705], ...[-1, 1].map(s => [ring(0.078, 0.012).rotateX(X), 0x1c1413, s * 0.118, 0.37])]);
  lim(g, metall, [[ring(0.03, 0.009), 0xf2c14a, 0, 0.705, 0.148], [new THREE.SphereGeometry(0.018, 16, 12).scale(1.2, 1, 0.5), 0xf2c14a, 0, 0.705, 0.148], ...[-1, 1].flatMap(s => [0, 1].map(i => [cyl(0.011, 0.011, 0.012, 16).rotateX(X), 0xd8dde2, s * (0.095 - i * 0.02), 0.95 - i * 0.1, 0.152 - i * 0.012])), ...[-1, 1].map(s => [new THREE.BoxGeometry(0.03, 0.035, 0.012), 0xd8dde2, s * 0.13, 0.15, 0.072])]);
  const namn = textskylt('MR. Anton', 0.115, '#f3c14d', '#2a1c12');
  namn.position.set(0.128, 1.03, 0.142);
  namn.rotation.set(-0.1, 0.55, 0);
  g.add(namn);
  const duk = [agg([0, 1.18, 0.005], [0.115, 0.045, 0.108]), agg([0, 1.155, 0.07], [0.09, 0.045, 0.07]), kapsel([0, 1.14, 0.11], [0.008, 1.045, 0.142], 0.045, 0.008)];
  g.add(new THREE.Mesh(gjut((x, y, z) => ihop(ihop(duk[0](x, y, z), duk[1](x, y, z), 0.03), duk[2](x, y, z), 0.03) + 0.002 * Math.sin(y * 85 + x * 22), [-0.14, 1.02, -0.12], [0.14, 1.24, 0.19], 0.0095, () => t.setHex(0xee5a2c)), matt));

  // Armarna har tre olika händer: öppen, tummen upp och pekande
  const overarm = kapsel([0, 0, 0], [0, -0.21, 0], 0.07, 0.058), underarm = kapsel([0, 0, 0], [0, -0.13, 0], 0.058, 0.06);
  const armfarg = (x, y) => t.copy(ROCK).lerp(ROCKLJUS, 0.35);
  const overgeo = gjut(overarm, [-0.09, -0.29, -0.09], [0.09, 0.09, 0.09], 0.0095, armfarg);
  const undergeo = gjut((x, y, z) => Math.min(Math.max(underarm(x, y, z), -0.15 - y), Math.max(Math.hypot(x, z) - 0.04, -0.2 - y, y)), [-0.08, -0.21, -0.08], [0.08, 0.08, 0.08], 0.0095, (x, y) => y < -0.152 ? t.copy(HANDSKE) : armfarg(x, y));
  const knytnave = [agg([0, -0.225, 0.008], [0.052, 0.054, 0.045]), ...[-0.03, 0, 0.03].map(x => kapsel([x, -0.255, 0.01], [x, -0.235, 0.05], 0.019, 0.017))];
  const handformer = {
    oppen: [agg([0, -0.235, 0.005], [0.056, 0.06, 0.034]), ...[-0.039, -0.013, 0.013, 0.039].map(x => kapsel([x * 0.9, -0.265, 0.006], [x * 1.45, -0.34 + Math.abs(x) * 0.35, 0.018], 0.0175, 0.0145)), kapsel([0.038, -0.215, 0.012], [0.083, -0.262, 0.032], 0.02, 0.016)],
    tumme: [...knytnave, kapsel([0.022, -0.215, 0.035], [0.02, -0.205, 0.115], 0.0215, 0.019)],
    peka: [...knytnave, kapsel([-0.03, -0.255, 0.01], [-0.032, -0.355, 0.012], 0.0195, 0.016), kapsel([0.03, -0.2, 0.03], [-0.005, -0.215, 0.062], 0.019, 0.016)],
  };
  const handgeo = {};
  for (const [namnet, f] of Object.entries(handformer)) handgeo[namnet] = gjut((x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = ihop(d, f[i](x, y, z), 0.009); return d; }, [-0.1, -0.39, -0.06], [0.12, -0.14, 0.15], 0.0075, () => t.copy(HANDSKE));
  const armar = [-1, 1].map(s => {
    const a = led(g, s * 0.218, 1.085, 0), under = led(a, 0, -0.21, 0), lagg = (till, geo) => { const m = new THREE.Mesh(geo, matt); m.scale.x = s; till.add(m); return m; };
    lagg(a, overgeo);
    lagg(under, undergeo);
    lim(under, matt, [[ring(0.053, 0.014).rotateX(X), 0xe2602a, 0, -0.15]]);
    under.add(new THREE.Mesh(ring(0.0605, 0.006).rotateX(X).translate(0, -0.1, 0), lyser));
    const hander = Object.fromEntries(Object.entries(handgeo).map(([n, geo]) => [n, lagg(under, geo)]));
    return Object.assign(a, { under, hander, over: 0.21, nedre: 0.235, sida: s });
  });

  // Huvudet: markerad käke, skäggstubb och liten näsa
  const huvud = led(g, 0, 1.4, 0.01), skalle = agg([0, 0.02, 0], [0.188, 0.2, 0.183]), kak = agg([0, -0.095, 0.026], [0.15, 0.112, 0.138]), haka = agg([0, -0.178, 0.085], [0.07, 0.036, 0.052]), nasa = kapsel([0, 0.005, 0.18], [0, -0.04, 0.203], 0.013, 0.0235);
  huvud.scale.setScalar(0.9);
  const oron = [-1, 1].map(s => agg([s * 0.19, -0.02, -0.01], [0.024, 0.045, 0.032]));
  const slat = (x, y, z) => ihop(ihop(skalle(x, y, z), kak(x, y, z), 0.06), haka(x, y, z), 0.05);
  huvud.add(new THREE.Mesh(gjut((x, y, z) => ihop(ihop(slat(x, y, z), nasa(x, y, z), 0.016), Math.min(oron[0](x, y, z), oron[1](x, y, z)), 0.015), [-0.23, -0.24, -0.2], [0.23, 0.235, 0.25], 0.0085, (x, y, z) => {
    const b = Math.abs(x), kind = Math.exp(-(((b - 0.115) / 0.03) ** 2) - (((y + 0.045) / 0.025) ** 2)) * (z > 0 ? 1 : 0);
    const mitt = Math.hypot(x / 0.078, (y + 0.112) / 0.034), stubb = (1 - mjuk(-0.012, 0.012, y + 0.075 - 1.5 * Math.max(0, b - 0.105))) * mjuk(0.85, 1.15, mitt) * mjuk(-0.06, 0, z);
    return t.copy(HUD).lerp(ROD, 0.35 * kind).lerp(HAR, 0.62 * stubb);
  }, 0.03), hud));
  // Mörkt hår med en lugg som sticker fram, polisonger och ett litet hakskägg
  const har = agg([0, 0.02, -0.014], [0.203, 0.213, 0.197]), tofs = (x, y, z) => 0.5 + 0.5 * Math.sin(Math.atan2(x, z + 0.02) * 19);
  const lugg = [kapsel([0.06, 0.13, 0.155], [-0.03, 0.128, 0.187], 0.024, 0.026), kapsel([-0.03, 0.128, 0.187], [-0.115, 0.108, 0.165], 0.026, 0.02), kapsel([-0.115, 0.108, 0.165], [-0.168, 0.055, 0.118], 0.02, 0.006)], skagg = agg([0, -0.193, 0.118], [0.034, 0.03, 0.022]);
  huvud.add(new THREE.Mesh(gjut((x, y, z) => {
    const bak = -ihop(-(har(x, y, z) + 0.013 * tofs(x, y, z)), -Math.max(z - 0.045 + 0.55 * Math.max(0, -y), -0.15 - y - 0.03 * tofs(x, y, z)), 0.02);
    return Math.min(bak, ihop(ihop(lugg[0](x, y, z), lugg[1](x, y, z), 0.02), lugg[2](x, y, z), 0.02) + 0.003 * Math.sin(y * 260 + x * 90), skagg(x, y, z) + 0.002 * Math.sin(x * 420));
  }, [-0.23, -0.24, -0.23], [0.23, 0.25, 0.23], 0.0095, (x, y, z) => t.copy(HAR).lerp(HARLJUS, 0.6 * (z > 0.07 ? 0.5 + 0.5 * Math.sin(y * 260 + x * 90) : 1 - tofs(x, y, z)))), matt));
  // Ögon med ögonlock och pupiller som kan titta åt alla håll
  const klot = (r, b, h, d) => new THREE.SphereGeometry(r, 28, 20).scale(b, h, d), ogon = [], bryngeo = gjut(kapsel([-0.038, -0.004, -0.006], [0.036, 0.003, 0.004], 0.0095, 0.0145), [-0.055, -0.025, -0.025], [0.06, 0.025, 0.025], 0.005, () => t.copy(HAR));
  const lockmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const oga = led(huvud, s * 0.07, 0.014, 0.153), iris = led(oga, 0, 0, 0);
    oga.rotation.y = s * 0.3;
    lim(oga, blank, [[klot(0.05, 0.84, 1, 0.5), 0xfffaf0]]);
    lim(iris, blank, [[klot(0.026, 0.95, 1.1, 0.22), 0x1fa39b], [klot(0.0165, 0.95, 1.1, 0.25), 0x081014, 0, 0, 0.0026], [klot(0.006, 1, 1, 0.4), 0xffffff, 0.008, 0.011, 0.005]]);
    const ovre = formYta(14, 5, lockmat, [0xcf9069, 0xcf9069, 0xcf9069, 0xcf9069, 0x1c1214, 0x1c1214]), undre = formYta(14, 5, lockmat, Array(6).fill(0xcf9069));
    const bryn = led(huvud, s * 0.077, 0.09, 0.171), b = new THREE.Mesh(bryngeo, matt);
    b.scale.x = -s;                                           // tjockast inåt näsan
    bryn.add(b);
    bryn.rotation.y = s * 0.35;
    oga.add(ovre, undre);
    ogon.push({ iris, ovre, undre, bryn, sida: s });
  }
  const munmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const mun = formYta(16, 4, munmat, [0x35100f, 0x35100f, 0x35100f, 0x9c3a36, 0xc25a50]), tander = formYta(16, 4, munmat, Array(5).fill(0xfff8ea));
  huvud.add(mun, tander);

  // Solglasögon som han kan ta av sig
  const glasogon = led(huvud, 0, 0.014, 0.2), linsform = s => { const f = new THREE.Shape(); f.moveTo(s * 0.012, 0.03); f.lineTo(s * 0.128, 0.036); f.quadraticCurveTo(s * 0.13, -0.035, s * 0.085, -0.045); f.quadraticCurveTo(s * 0.03, -0.045, s * 0.012, 0.03); return f; };
  const lins = s => { const geo = new THREE.ExtrudeGeometry(linsform(s), { depth: 0.008, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 10 }), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 2.6 * p.getX(i) ** 2); geo.computeVertexNormals(); return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x0c1420, roughness: 0.05, metalness: 0.5, envMap: spegling, envMapIntensity: 1.4 })); };
  glasogon.add(lins(-1), lins(1));
  lim(glasogon, blank, [[new THREE.BoxGeometry(0.05, 0.011, 0.012), 0x14141a, 0, 0.026, 0.006], ...[-1, 1].map(s => [slang([[s * 0.126, 0.028, -0.036], [s * 0.168, 0.026, -0.075], [s * 0.196, 0.02, -0.2]], 0.006), 0x14141a])]);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(slang([[s * 0.022, 0.0365, 0.008], [s * 0.07, 0.039, -0.003], [s * 0.124, 0.0415, -0.03]], 0.0028), lyser); glasogon.add(m); }

  // Mörk hatt på sned med lysande band
  const hatt = led(huvud, 0, 0.138, -0.012), kulle = [agg([0, 0.035, 0], [0.184, 0.175, 0.178]), agg([0, 0.235, 0.02], [0.04, 0.065, 0.16])];
  hatt.rotation.set(-0.1, 0, -0.07);
  hatt.add(new THREE.Mesh(gjut((x, y, z) => {
    const r = Math.hypot(x, z * 0.96), bratte = -ihop(0.012 - Math.abs(y - 1.15 * x * x + 0.4 * z * z * (z > 0 ? 1 : 0.3)), 0.335 - r, 0.018);
    return ihop(bratte, Math.max(ator(kulle[0](x, y, z), kulle[1](x, y, z), 0.05), -0.005 - y), 0.02);
  }, [-0.37, -0.08, -0.38], [0.37, 0.24, 0.38], 0.011, (x, y, z) => t.copy(HATT).lerp(HATTLJUS, mjuk(0.3, 0.32, Math.hypot(x, z * 0.96)) + 0.6 * mjuk(0.06, 0.18, y)), 0.04), matt));
  lim(hatt, matt, [[cyl(0.178, 0.189, 0.046, 40).scale(1, 1, 0.965), 0x12101a, 0, 0.058]]);
  hatt.add(new THREE.Mesh(cyl(0.1845, 0.1865, 0.01, 40).scale(1, 1, 0.968).translate(0, 0.06, 0), lyser));
  lim(hatt, metall, [[new THREE.SphereGeometry(0.026, 20, 14).scale(1, 0.9, 0.4), 0xf2c14a, 0.07, 0.06, 0.168]]);
  g.scale.setScalar(1.1);
  return { g, huvud, armar, ogon, mun, tander, yta: slat, glasogon, hander: armar.map(() => new THREE.Vector3()), min: null };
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
  lim(g, stal, [[ring(0.267, 0.016).rotateX(X), 0x59616a, 0, 0.66], [ring(0.267, 0.012).rotateX(X), 0x59616a, 0, 0.9], [cyl(0.12, 0.15, 0.05), 0x59616a, 0, 1.14], [cyl(0.055, 0.055, 0.34), STAL, 0, 1.27], ...[0, 1, 2].map(i => [ring(0.06, 0.009).rotateX(X), 0x6b737b, 0, 1.18 + i * 0.035]),
    [new THREE.BoxGeometry(0.25, 0.1, 0.02), 0x59616a, 0, 0.83, 0.262], skruv(-0.113, 0.868, 0.274), skruv(0.113, 0.868, 0.274), skruv(-0.113, 0.792, 0.274), skruv(0.113, 0.792, 0.274)]);
  lim(g, gummi, [...[0, 1, 2, 3].map(i => [new THREE.BoxGeometry(0.13 - i * 0.008, 0.007, 0.02), 0x0d0f11, 0, 0.72 - i * 0.017, 0.262 - i * 0.002]), ...[-1, 1].map(s => [slang([[s * 0.07, 1.36, -0.08], [s * 0.19, 1.27, -0.12], [s * 0.17, 1.12, -0.11], [s * 0.1, 1.03, -0.17]], 0.013), s < 0 ? 0x1a1c1f : 0x8c2319])]);
  for (const [x, f] of [[-0.085, 0xff5a3a], [-0.062, 0xffc12e], [-0.039, 0x58e07a]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: f })); l.position.set(x, 0.925, 0.256); g.add(l); }
  const namn = textskylt('6-78', 0.19, '#20262c', '#8ffcf0');
  namn.position.set(0, 0.83, 0.2735);
  g.add(namn);

  // Armarna: leder, kolvar, armbågar och en gripklo
  const armar = [-1, 1].map(s => {
    const a = led(g, s * 0.3, 0.98, 0), under = led(a, 0, -0.245, 0);
    lim(a, stal, [[new THREE.SphereGeometry(0.064, 20, 14), 0x59616a], [cyl(0.03, 0.03, 0.14).rotateZ(X), 0xd0d5d9], [cyl(0.024, 0.024, 0.2), STAL, 0, -0.13], [cyl(0.011, 0.011, 0.2), 0xe2e6e8, 0.026, -0.13, 0.012], [cyl(0.018, 0.018, 0.1), 0x59616a, 0.026, -0.09, 0.012],
      [new THREE.SphereGeometry(0.043, 18, 12), 0x59616a, 0, -0.245], [cyl(0.02, 0.02, 0.1).rotateZ(X), 0xd0d5d9, 0, -0.245]]);
    lim(under, stal, [[cyl(0.036, 0.03, 0.04), 0x59616a, 0, -0.21], ...[[0, 0.03], [-0.028, -0.016], [0.028, -0.016]].flatMap(([x, z]) => [[slang([[x * 0.8, -0.22, z * 0.8], [x * 1.9, -0.26, z * 1.9], [x * 1.3, -0.315, z * 1.3]], 0.0095), STAL], [new THREE.SphereGeometry(0.014, 10, 8), 0x59616a, x * 1.85, -0.263, z * 1.85]])]);
    plat(korv(0.046, 0.1), under, 0, -0.105, 0).scale.set(1, 1, 1.05);
    return Object.assign(a, { under, over: 0.245, nedre: 0.27, sida: s });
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
  const ogon = [-1, 1].map(s => {                             // lysande ögon som byter form: ring, glad båge, streck och stora
    const o = led(huvud, s * 0.105, 0.025, 0.212), former = { ring: new THREE.Group(), bage: new THREE.Group(), streck: new THREE.Group(), stor: new THREE.Group() }, lagg = (n, geo) => former[n].add(new THREE.Mesh(geo, lyser));
    lagg('ring', ring(0.029, 0.0065));
    lagg('ring', new THREE.SphereGeometry(0.01, 12, 8));
    lagg('bage', new THREE.TorusGeometry(0.03, 0.008, 10, 24, Math.PI).translate(0, -0.014, 0));
    lagg('streck', korv(0.0075, 0.052).rotateZ(X));
    lagg('stor', ring(0.039, 0.0065));
    lagg('stor', new THREE.SphereGeometry(0.0065, 12, 8));
    for (const n in former) { former[n].position.z = 0.008; o.add(former[n]); }
    const glas = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16).scale(1, 1, 0.35), new THREE.MeshPhysicalMaterial({ color: 0x0b2a33, roughness: 0.03, envMap: spegling, transparent: true, opacity: 0.45 })), bryn = led(huvud, s * 0.105, 0.094, 0.203);
    glas.position.z = -0.004;
    o.add(glas);
    bryn.add(new THREE.Mesh(korv(0.0055, 0.055).rotateZ(X), lyser));
    return Object.assign(o, { former, bryn });
  });
  const mun = led(huvud, 0, -0.07, 0.209);                    // en rad små lampor som hoppar när den pratar och böjer sig när den ler
  for (let i = -4; i <= 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.0115, 0.016, 0.006), lyser); l.position.set(i * 0.0165, 0, -Math.abs(i) * 0.0012); mun.add(l); }
  return { g, huvud, mun, armar, ogon, hjul, hander: armar.map(() => new THREE.Vector3()), min: null };
}
