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

// ---------- MR. Anton ----------
function byggAnton(spegling) {
  const g = new THREE.Group();
  const tyg = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMap: spegling, envMapIntensity: 0.5 });
  const hud = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, envMap: spegling, envMapIntensity: 0.45 });
  const metall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85, envMap: spegling });
  const plast = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, envMap: spegling, envMapIntensity: 0.6 });
  const VIT = fargton(0xe9e5dc), ORANGE = fargton(0xe8701c), MORK = fargton(0x343b44), SMUTS = fargton(0x8a664f), t = new THREE.Color();
  const flack = (x, y, z) => brus((x + z * 0.6) * 4 + 3, (y + z * 0.5) * 4 + 3, 64, 64);
  const veck = (x, y, z, hur) => hur * 0.006 * Math.sin(y * 105 + 3 * Math.sin(x * 14 + z * 9) + 4 * flack(x, y, z));

  // Rymddräkten: kropp, ben och stövlar
  const bal = [agg([0, 1.3, 0], [0.205, 0.2, 0.145]), agg([0, 1.1, 0.008], [0.172, 0.2, 0.135]), agg([0, 0.94, -0.005], [0.175, 0.13, 0.14]), kapsel([-0.15, 1.395, -0.01], [0.15, 1.395, -0.01], 0.075)];
  const ben = [-1, 1].map(s => [kapsel([s * 0.095, 0.9, 0], [s * 0.115, 0.5, 0.015], 0.103, 0.078), kapsel([s * 0.115, 0.5, 0.015], [s * 0.125, 0.16, -0.01], 0.08, 0.072)]);
  const stovlar = [-1, 1].map(s => [kapsel([s * 0.125, 0.25, -0.012], [s * 0.126, 0.09, -0.01], 0.082, 0.076), agg([s * 0.132, 0.065, 0.055], [0.068, 0.062, 0.135])]);
  const kropp = (x, y, z) => {
    let d = 9, b = 9;
    for (let i = 0; i < bal.length; i++) d = ihop(d, bal[i](x, y, z), 0.07);
    for (let i = 0; i < 2; i++) b = Math.min(b, ihop(ben[i][0](x, y, z), ben[i][1](x, y, z), 0.03));
    d = ihop(d, b, 0.035) + veck(x, y, z, 0.35 + Math.exp(-(((y - 0.5) / 0.09) ** 2)) + 0.9 * Math.exp(-(((y - 0.86) / 0.07) ** 2)) + 0.5 * Math.exp(-(((y - 1.08) / 0.07) ** 2)));
    if (y < 0.4) for (let i = 0; i < 2; i++) d = ihop(d, Math.max(ihop(stovlar[i][0](x, y, z), stovlar[i][1](x, y, z), 0.05), 0.012 - y), 0.012);
    return d;
  };
  g.add(new THREE.Mesh(gjut(kropp, [-0.3, -0.01, -0.22], [0.3, 1.52, 0.24], 0.0145, (x, y, z) => {
    if (y < 0.03) return t.copy(MORK).multiplyScalar(0.6);
    if (y < 0.235) t.copy(MORK);
    else if (y < 0.262 || (Math.abs(x) > 0.168 && y < 0.95) || (y > 1.335 && y < 1.365)) t.copy(ORANGE);
    else t.copy(VIT);
    return t.multiplyScalar(0.86 + 0.2 * flack(x, y, z)).lerp(SMUTS, 0.55 * (1 - mjuk(0, 0.75, y)) * flack(y, x, z));   // dammig längst ner
  }), tyg));
  lim(g, plast, [[new THREE.BoxGeometry(0.34, 0.5, 0.17), 0xd8d5cc, 0, 1.2, -0.2], [new THREE.BoxGeometry(0.3, 0.1, 0.19), 0x343b44, 0, 1.38, -0.2], [cyl(0.05, 0.05, 0.42), 0xe8701c, -0.1, 1.2, -0.3], [cyl(0.05, 0.05, 0.42), 0xe8701c, 0.1, 1.2, -0.3],
    [new THREE.BoxGeometry(0.2, 0.105, 0.045), 0x4a525c, 0, 1.13, 0.143], [new THREE.BoxGeometry(0.075, 0.05, 0.01), 0x0d2b33, -0.045, 1.14, 0.168],
    ...[[0.02, 1.155, 0xd83a2a], [0.05, 1.155, 0xf2b52c], [0.08, 1.155, 0x3fbf6a], [0.02, 1.115, 0xdddddd], [0.05, 1.115, 0xdddddd], [0.08, 1.115, 0xdddddd]].map(([x, y, f]) => [cyl(0.009, 0.009, 0.014, 12).rotateX(Math.PI / 2), f, x, y, 0.168]),
    ...[-1, 1].map(s => [slang([[s * 0.06, 1.44, -0.16], [s * 0.15, 1.475, -0.02], [s * 0.125, 1.3, 0.13], [s * 0.075, 1.17, 0.142]], 0.015), 0x343b44])]);
  lim(g, metall, [[ring(0.128, 0.02).rotateX(Math.PI / 2), 0xc9ced3, 0, 1.482], [ring(0.135, 0.012).rotateX(Math.PI / 2), 0xe8701c, 0, 1.508], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [new THREE.SphereGeometry(0.008, 8, 6), 0x8a9097, Math.cos(i * 0.785) * 0.147, 1.484, Math.sin(i * 0.785) * 0.147])]);
  const namn = textskylt('MR. Anton', 0.17, '#39424c', '#ffffff');
  namn.position.set(0, 1.255, 0.157);
  namn.rotation.x = -0.1;
  g.add(namn);

  // En arm med handske. Den andra armen är en spegelbild
  const arm = [kapsel([0, 0, 0], [0.008, -0.27, -0.01], 0.077, 0.06), kapsel([0.008, -0.27, -0.01], [0, -0.5, 0.02], 0.062, 0.05)];
  const hand = [block([0, -0.622, 0.022], [0.043, 0.05, 0.019], 0.018), kapsel([0, -0.53, 0.02], [0, -0.6, 0.022], 0.034, 0.03)];
  const fingrar = [[-0.033, 0.06, 0.0105], [-0.0115, 0.076, 0.0118], [0.0115, 0.08, 0.012], [0.033, 0.07, 0.0115]].map(([x, l, r]) => { const m = [x * 1.2, -0.668 - l * 0.55, 0.03]; return [kapsel([x, -0.655, 0.022], m, r * 1.1, r), kapsel(m, [x * 1.28, -0.668 - l, 0.045], r, r * 0.85)]; });
  const tumme = [kapsel([0.025, -0.585, 0.028], [0.066, -0.625, 0.045], 0.019, 0.015), kapsel([0.066, -0.625, 0.045], [0.078, -0.67, 0.05], 0.014, 0.011)];
  const armform = (x, y, z) => {
    let d = ihop(arm[0](x, y, z), arm[1](x, y, z), 0.02) + veck(x, y, z, 0.3 + Math.exp(-(((y + 0.27) / 0.07) ** 2)));
    if (y > -0.44) return d;
    let f = 9;
    for (let i = 0; i < 4; i++) f = Math.min(f, ihop(fingrar[i][0](x, y, z), fingrar[i][1](x, y, z), 0.006));
    const h = ihop(ihop(ihop(hand[0](x, y, z), hand[1](x, y, z), 0.03), f, 0.012), ihop(tumme[0](x, y, z), tumme[1](x, y, z), 0.008), 0.022);
    return Math.min(ihop(d, h, 0.01), Math.max(Math.hypot(x, z - 0.02) - 0.06, Math.abs(y + 0.515) - 0.022));
  };
  const armgeo = gjut(armform, [-0.1, -0.78, -0.1], [0.11, 0.09, 0.1], 0.0076, (x, y, z) => {
    t.copy(y < -0.685 ? ORANGE : y < -0.54 ? MORK : y < -0.49 || (y < -0.13 && y > -0.155) ? ORANGE : VIT);
    if (y < -0.54) t.multiplyScalar(1.15);
    return t.multiplyScalar(0.86 + 0.2 * flack(x, y, z));
  });
  const armar = [-1, 1].map(s => { const a = led(g, s * 0.215, 1.4, -0.005), m = new THREE.Mesh(armgeo, tyg); m.scale.x = s; a.add(m); return a; });

  // Huvudet: ansikte, öron och hals i ett stycke
  const huvud = led(g, 0, 1.655, 0), HUD = fargton(0xd89b76), ROD = fargton(0xc9694f), LAPP = fargton(0xa9564a), STUBB = fargton(0x8f6a58);
  const skalle = agg([0, 0.035, -0.015], [0.083, 0.103, 0.1]), kak = agg([0, -0.045, 0.013], [0.066, 0.073, 0.073]);
  const mjuka = [[agg([0, -0.1, 0.055], [0.027, 0.02, 0.022]), 0.035], ...[-1, 1].flatMap(s => [[agg([s * 0.044, -0.02, 0.055], [0.027, 0.024, 0.024]), 0.03], [kapsel([s * 0.014, 0.041, 0.083], [s * 0.05, 0.043, 0.067], 0.0095, 0.008), 0.018]]), [kapsel([0, -0.08, -0.015], [0, -0.2, -0.02], 0.052, 0.056), 0.035]];
  const nasa = [kapsel([0, 0.032, 0.083], [0, -0.014, 0.108], 0.0085, 0.0135), agg([-0.0115, -0.02, 0.099], [0.0085, 0.008, 0.011]), agg([0.0115, -0.02, 0.099], [0.0085, 0.008, 0.011])];
  const lappar = [kapsel([-0.021, -0.061, 0.08], [0.021, -0.061, 0.08], 0.0065), kapsel([-0.017, -0.073, 0.079], [0.017, -0.073, 0.079], 0.0078)];
  const ogonlock = (x, y, z) => { const a = Math.abs(x) - 0.033, b = y - 0.02, c = z - 0.079, d = Math.sqrt(a * a + b * b + c * c) - 0.0172; return Math.max(d, 0.0062 - (b > 0 ? b : -b * 0.85)); };
  const ansikte = (x, y, z) => {
    let d = ihop(skalle(x, y, z), kak(x, y, z), 0.05);
    for (let i = 0; i < mjuka.length; i++) d = ihop(d, mjuka[i][0](x, y, z), mjuka[i][1]);
    if (d > 0.05) return d;
    d = ihop(d, Math.min(nasa[0](x, y, z), ihop(nasa[1](x, y, z), nasa[2](x, y, z), 0.004)), 0.014);
    const sida = Math.abs(x) - 0.033, grop = Math.sqrt(sida * sida + (y - 0.02) ** 2 + (z - 0.1) ** 2) - 0.0215;
    d = ator(d, grop, 0.014);
    d = ihop(d, ogonlock(x, y, z), 0.005);
    d = ihop(d, Math.min(lappar[0](x, y, z), lappar[1](x, y, z)), 0.008);
    const ox = Math.abs(x) - 0.085, ora = Math.sqrt((ox / 0.012) ** 2 + ((y - 0.002) / 0.031) ** 2 + ((z + 0.012) / 0.02) ** 2);   // öron med en grop i
    return ihop(d, ator((ora - 1) * 0.012, Math.sqrt((ox - 0.011) ** 2 + (y - 0.002) ** 2 + (z + 0.007) ** 2) - 0.0105, 0.006), 0.009);
  };
  huvud.add(new THREE.Mesh(gjut(ansikte, [-0.105, -0.2, -0.125], [0.105, 0.15, 0.13], 0.0042, (x, y, z) => {
    const kinder = Math.exp(-(((Math.abs(x) - 0.05) / 0.02) ** 2) - (((y + 0.022) / 0.02) ** 2)), nos = Math.exp(-((x / 0.016) ** 2) - (((y + 0.016) / 0.016) ** 2)), ora = mjuk(0.083, 0.092, Math.abs(x)) * (y > -0.05 ? 1 : 0);
    t.copy(HUD).lerp(ROD, 0.38 * Math.max(kinder, nos, ora));
    if (z > 0) t.lerp(STUBB, 0.35 * (1 - mjuk(-0.06, -0.025, y)) * mjuk(-0.13, -0.1, y));                   // lite skäggstubb
    if (z > 0.07) t.lerp(LAPP, 0.75 * (1 - mjuk(0.007, 0.012, Math.abs(y + 0.067))) * (1 - mjuk(0.018, 0.026, Math.abs(x))));
    return t.multiplyScalar(0.93 + 0.14 * brus((x + z) * 60 + 20, y * 60 + 20, 64, 64));
  }, 0.018), hud));
  const MORKHAR = fargton(0x3b2415), LJUSHAR = fargton(0x80573a), stra = v => 0.5 + 0.5 * Math.sin(v);
  const hjassa = agg([0, 0.04, -0.018], [0.0925, 0.113, 0.11]), strimma = (x, y, z) => stra(Math.atan2(x + 0.03, z + 0.16) * 62 + 5 * brus(y * 12 + 9, z * 12 + 9, 64, 64));
  huvud.add(new THREE.Mesh(gjut((x, y, z) => Math.max(hjassa(x, y, z) + 0.003 * strimma(x, y, z), -(y - 0.9 * z - 0.006 + 0.008 * Math.sin(x * 60)) * 0.7, -(y + 0.075) ), [-0.1, -0.09, -0.135], [0.1, 0.16, 0.1], 0.0046, (x, y, z) => t.copy(MORKHAR).lerp(LJUSHAR, 0.7 * strimma(x, y, z)), 0.01), hud));
  const mustasch = [-1, 1].map(s => [kapsel([s * 0.005, -0.041, 0.0985], [s * 0.026, -0.049, 0.09], 0.0095, 0.0085), kapsel([s * 0.026, -0.049, 0.09], [s * 0.045, -0.056, 0.071], 0.0085, 0.0035)]);
  const bryn = [-1, 1].map(s => kapsel([s * 0.017, 0.051, 0.0925], [s * 0.051, 0.054, 0.0735], 0.0055, 0.0035));
  const harstra = (x, y) => stra(Math.abs(x) * 800 + y * 380);
  huvud.add(new THREE.Mesh(gjut((x, y, z) => Math.min(ihop(mustasch[0][0](x, y, z), mustasch[0][1](x, y, z), 0.006), ihop(mustasch[1][0](x, y, z), mustasch[1][1](x, y, z), 0.006), bryn[0](x, y, z), bryn[1](x, y, z)) + 0.0014 * harstra(x, y), [-0.058, -0.07, 0.055], [0.058, 0.066, 0.118], 0.0026, (x, y) => t.copy(MORKHAR).lerp(LJUSHAR, 0.75 * harstra(x, y)), 0.008), hud));
  const blank = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, envMap: spegling }), blund = [];
  for (const s of [-1, 1]) {
    const oga = led(huvud, s * 0.033, 0.02, 0.079);
    lim(oga, blank, [[new THREE.SphereGeometry(0.0152, 24, 18), 0xf3efe8], [new THREE.SphereGeometry(0.0079, 20, 12).scale(1, 1, 0.3), 0x3f7391, 0, 0, 0.0136], [new THREE.SphereGeometry(0.0038, 14, 10).scale(1, 1, 0.3), 0x08090b, 0, 0, 0.0154]]);
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.0172, 20, 14), new THREE.MeshStandardMaterial({ color: 0xcc8f6c, roughness: 0.6 }));
    oga.add(lock);
    blund.push(lock);
  }
  const mun = new THREE.Mesh(new THREE.SphereGeometry(0.015, 20, 12).scale(1.15, 0.62, 0.55), new THREE.MeshStandardMaterial({ color: 0x3a0d0d, roughness: 0.4 }));
  mun.position.set(0, -0.067, 0.0815);
  huvud.add(mun);
  lim(huvud, metall, [...[-1, 1].flatMap(s => [[ring(0.0245, 0.0019), 0x4a4038, s * 0.034, 0.018, 0.108], [slang([[s * 0.058, 0.022, 0.106], [s * 0.088, 0.022, 0.07], [s * 0.096, 0.018, -0.005]], 0.0018), 0x4a4038]]), [slang([[-0.0105, 0.022, 0.108], [0, 0.027, 0.111], [0.0105, 0.022, 0.108]], 0.0018), 0x4a4038]]);
  const glas = new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.1, roughness: 0.03, envMap: spegling, envMapIntensity: 1.3, depthWrite: false });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.0235, 24), glas); l.position.set(s * 0.034, 0.018, 0.108); huvud.add(l); }
  const hjalm = new THREE.Mesh(new THREE.SphereGeometry(0.195, 40, 28, 0, VARV, 0, 2.3), glas);
  hjalm.position.y = 1.65;
  g.add(hjalm);
  g.scale.setScalar(1.06);
  return { g, huvud, mun, armar, blund, munvila: 0.12 };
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
