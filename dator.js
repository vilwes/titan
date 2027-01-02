// =====================================================
//  RYMDSKEPPET INUTI: sängen och datorn. Med datorn kan du ringa MR. Anton
//  Du kan fråga hur man gör, fråga om Titan och fråga om han behöver något
// =====================================================
const CHANS_BEHOVER = 0.52;                                   // så ofta behöver han något. 0.28 = 28 %
const LON = { mat: 12, alien: 45, sak: 2 };                   // ystron för varje mat och alien. Saker ger så här många gånger mer än i säljmaskinen

// Det han kan svara på: [fråga, svar]. Lägg till en rad för att göra fler!
const HUR = [
  ['Alienboken', 'Tryck B så öppnas alienboken. Titta på en ny alien, mat eller sak så får du en ny sida. Bläddra med pilarna och byt flik högst upp.'],
  ['Dammsugaren', 'Håll in vänsterklick för att suga upp en alien. Högerklicka för att skjuta in den i ett magnetfält. Där bor den tryggt!'],
  ['Mat', 'Teleportare äter svamp, Dykare äter sjögräs och Nattol äter malm. Skjut maten till dem när de är hungriga, så tappar de en sak.'],
  ['Sälj saker', 'Skjut in saker i hålet på säljmaskinen i basen, så får du ystron. Skugga är värd mest.'],
  ['Magnetfält', 'Tryck F vid en tom plats. Där kan du bygga ett magnetfält eller en trädgård. Det kostar ystron.'],
  ['Experiment', 'Bygg en experimentmaskin i labbet och undersök 6 olika saker. Då får du en nyckel!'],
  ['Stora magnetfält', 'Hjälp mig 3 gånger, så får du två stora magnetfält! De finns utanför labbet. Gå till höger när du kommer ut och följ skyltarna.'],
];
const OM_TITAN = [
  ['Hur stor är Titan?', 'Titan är Saturnus största måne. Den är till och med större än planeten Merkurius!'],
  ['Är det kallt på Titan?', 'Ja, ungefär 180 minusgrader! Här är isen hård som sten.'],
  ['Varför är himlen orange?', 'Luften är full av tjock, orange dimma. Därför ser man nästan aldrig solen.'],
  ['Regnar det på Titan?', 'Ja, men inte vatten! Det regnar flytande metan, och det finns hela sjöar av det.'],
  ['Väger man mindre här?', 'Ja, ungefär sju gånger mindre än på jorden. Därför hoppar du så högt!'],
  ['Har någon varit på Titan?', 'Inga människor på riktigt, men rymdsonden Huygens landade här år 2005 och tog bilder.'],
];
const HEJ = ['Hej, utforskare! Vad kul att du ringer! Vad vill du veta?', 'MR. Anton här! Hur går det på Titan?'];
const NEJ = ['Nej tack, jag har allt jag behöver just nu.', 'Inte just nu, men tack för att du frågar!', 'Nej, det är lugnt. Fråga gärna igen en annan gång!'];

// ---------- Möblerna ----------
const dator = { knappX: 0, knappZ: 0, grupp: null, skarm: null, duk: null, samtal: null, bestallning: null, vanta: 0, figur: null };
[dator.knappX, dator.knappZ] = franSkepp(2.2, -2);
{
  const standard = (rough, metal = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
  const tyg = standard(0.95), tra = standard(0.55), blank = standard(0.25, 0.3), X = Math.PI / 2, t = new THREE.Color();
  const mobel = (a, b, vrid) => { const g = new THREE.Group(); g.position.set(a, SKEPP.golv, b); g.rotation.y = vrid; SKEPP.grupp.add(g); return g; };
  const runt = (b, h, d, r) => {                              // en låda med rundade kanter
    const f = new THREE.Shape(), x = b / 2 - r, y = d / 2 - r;
    f.absarc(x, y, r, 0, X).absarc(-x, y, r, X, 2 * X).absarc(-x, -y, r, 2 * X, 3 * X).absarc(x, -y, r, 3 * X, 4 * X);
    const k = Math.min(0.02, h / 4);
    return new THREE.ExtrudeGeometry(f, { depth: h - 2 * k, bevelSize: k, bevelThickness: k, bevelOffset: -k, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, k - h / 2).rotateX(-X);
  };

  // Sängen: träram, madrass, kudde, täcke med veck och en filt
  const sang = mobel(-1.9, -1.9, Math.PI / 4);
  lim(sang, tra, [[runt(2.5, 0.16, 1.36, 0.05), 0x6b4327, 0, 0.28], [runt(0.1, 1.05, 1.42, 0.04), 0x7a4e2e, -1.27, 0.56], [runt(0.1, 0.56, 1.42, 0.04), 0x7a4e2e, 1.27, 0.32],
    ...[-1, 1].flatMap(s => [[runt(0.1, 0.24, 0.1, 0.03), 0x54331c, -1.1, 0.12, s * 0.58], [runt(0.1, 0.24, 0.1, 0.03), 0x54331c, 1.1, 0.12, s * 0.58]]),
    [runt(0.95, 0.17, 0.03, 0.01), 0x8a5a36, -0.55, 0.28, 0.69], [runt(0.95, 0.17, 0.03, 0.01), 0x8a5a36, 0.55, 0.28, 0.69]]);
  lim(sang, blank, [-0.55, 0.55].map(x => [new THREE.CapsuleGeometry(0.014, 0.14, 4, 10).rotateZ(X), 0xd9c08a, x, 0.28, 0.72]));
  lim(sang, tyg, [0, 1, 2].map(i => [runt(0.09, 0.44, 0.41, 0.04), 0x39506e, -1.2, 0.84, (i - 1) * 0.43]));          // mjuk sänggavel
  const madrass = block([0, 0.45, 0], [1.2, 0.12, 0.64], 0.06);
  sang.add(new THREE.Mesh(gjut((x, y, z) => madrass(x, y, z) + 0.004 * Math.max(0, Math.sin(y * 180)), [-1.24, 0.3, -0.68], [1.24, 0.6, 0.68], 0.025, () => t.setHex(0xe9e4d8)), tyg));
  const kudde = (x, y, z) => { const a = (x + 0.88) / 0.25, c = z / 0.47, h = 0.105 * Math.pow(Math.max(0, 1 - a * a * a * a), 0.5) * Math.pow(Math.max(0, 1 - c * c * c * c), 0.5); return Math.max(Math.abs(y - 0.65 + 0.035 * Math.exp(-(a * a + c * c * 5)) * (y > 0.65 ? 1 : 0)) - h, Math.abs(a) * 0.25 - 0.25, Math.abs(c) * 0.47 - 0.47) * 0.7 + 0.004 * Math.sin(x * 40 + z * 17); };
  sang.add(new THREE.Mesh(gjut(kudde, [-1.16, 0.5, -0.5], [-0.6, 0.8, 0.5], 0.015, () => t.setHex(0xf7f3ea)), tyg));
  const vack = (x, y, z) => 0.022 * brus(x * 3 + 5, z * 3 + y * 4 + 9, 64, 64) + 0.011 * Math.sin(x * 11 + 5 * brus(x * 2 + 3, z * 2 + 7, 64, 64)) * (Math.abs(z) > 0.58 ? 1.6 : 0.6);
  const tacke = block([0.33, 0.47, 0], [0.9, 0.2, 0.71], 0.11), vikt = kapsel([-0.55, 0.655, -0.66], [-0.55, 0.655, 0.66], 0.055);
  sang.add(new THREE.Mesh(gjut((x, y, z) => ihop(tacke(x, y, z) + vack(x, y, z), vikt(x, y, z) + 0.5 * vack(x, y, z), 0.03), [-0.66, 0.25, -0.76], [1.26, 0.76, 0.76], 0.022, (x, y, z) => x < -0.47 ? t.setHex(0xf0ece0) : t.setHex(Math.abs((x * 3.2 + 50) % 1 - 0.5) < 0.06 ? 0x7fa6d6 : 0x2b4f88)), tyg));
  const filt = block([0.95, 0.5, 0], [0.25, 0.205, 0.74], 0.1);
  sang.add(new THREE.Mesh(gjut((x, y, z) => filt(x, y, z) + vack(x + 3, y, z) * 0.8, [0.66, 0.26, -0.78], [1.24, 0.76, 0.78], 0.02, (x, y, z) => t.setHex(Math.abs((x * 9 + 50) % 1 - 0.5) < 0.16 ? 0xf3d9a4 : 0xc4502a)), tyg));
  // Läslampa på sänggaveln
  lim(sang, blank, [[slang([[-1.27, 1.05, -0.52], [-1.27, 1.3, -0.52], [-1.1, 1.42, -0.48]], 0.013), 0x30353c], [new THREE.CylinderGeometry(0.03, 0.085, 0.12, 20).rotateZ(0.5), 0xd8502c, -1.07, 1.38, -0.47]]);
  const sken = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }));
  sken.position.set(-1.05, 1.335, -0.46);
  sang.add(sken);

  // Skrivbordet
  const bord = dator.grupp = mobel(2.2, -2, -Math.PI / 4);
  lim(bord, tra, [[runt(2.1, 0.06, 0.9, 0.07), 0x80502f, 0, 0.83], [runt(0.5, 0.66, 0.74, 0.03), 0x3c434c, 0.74, 0.47], ...[0, 1, 2].map(i => [runt(0.44, 0.185, 0.03, 0.01), 0x515a65, 0.74, 0.26 + i * 0.21, 0.375])]);
  lim(bord, blank, [...[0, 1, 2].map(i => [new THREE.CapsuleGeometry(0.01, 0.14, 4, 10).rotateZ(X), 0xd5dade, 0.74, 0.26 + i * 0.21, 0.4]), ...[-1, 1].map(s => [new THREE.CylinderGeometry(0.028, 0.02, 0.8, 14), 0x2b3037, -0.95, 0.4, s * 0.35]),
    // skärmens fot, tangentbordets ram, musen och datorlådan under bordet
    [runt(0.5, 0.025, 0.26, 0.05), 0x2a2e35, 0, 0.873, -0.2], [new THREE.CylinderGeometry(0.028, 0.035, 0.3, 16), 0x3a4049, 0, 1, -0.27], [runt(0.66, 0.03, 0.23, 0.02), 0x1d2026, -0.05, 0.875, 0.2],
    [new THREE.SphereGeometry(0.05, 20, 14).scale(0.72, 0.5, 1.15), 0x23272e, 0.43, 0.88, 0.21], [new THREE.CylinderGeometry(0.008, 0.008, 0.02, 10).rotateX(X), 0x5ff5e4, 0.43, 0.907, 0.19], [runt(0.26, 0.58, 0.6, 0.02), 0x1b1e24, -0.62, 0.32, 0]]);
  lim(bord, tyg, [[runt(0.28, 0.008, 0.28, 0.02), 0x14202c, 0.43, 0.864, 0.2]]);
  const tangenter = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) tangenter.push([runt(0.036, 0.018, 0.038, 0.006), r === 0 && k === 0 ? 0xe2602a : (k + r) % 13 ? 0x434b57 : 0x2fa79c, -0.05 + (k - 6.5) * 0.0445, 0.896, 0.137 + r * 0.045]);
  tangenter.push([runt(0.24, 0.018, 0.03, 0.006), 0x434b57, -0.05, 0.896, 0.303]);
  lim(bord, blank, tangenter);
  const lyser = new THREE.MeshBasicMaterial({ color: 0x5ff5e4 });
  for (const y of [0.22, 0.44]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 8, 28), lyser); r.position.set(-0.62, y, 0.303); bord.add(r); }   // fläktarna i datorlådan
  lim(bord, blank, [0.22, 0.44].flatMap(y => [0, 1, 2, 3, 4].map(i => [new THREE.BoxGeometry(0.03, 0.13, 0.006).translate(0, 0, 0).rotateZ(i * X / 2.5 * 1), 0x39414c, -0.62, y, 0.298])));
  // En mugg, ett foto på Saturnus och en skrivbordslampa
  lim(bord, blank, [[new THREE.CylinderGeometry(0.045, 0.04, 0.1, 24, 1, true), 0xe8622c, 0.72, 0.91, 0.16], [new THREE.CylinderGeometry(0.04, 0.04, 0.085, 24), 0x3a2116, 0.72, 0.905, 0.16], [new THREE.TorusGeometry(0.028, 0.008, 8, 18), 0xe8622c, 0.772, 0.91, 0.16],
    [new THREE.CylinderGeometry(0.085, 0.095, 0.02, 26), 0x2a2e35, 0.9, 0.872, -0.22], [slang([[0.9, 0.87, -0.22], [0.97, 1.15, -0.26], [0.9, 1.4, -0.2], [0.8, 1.42, -0.1]], 0.013), 0x2a2e35], [new THREE.CylinderGeometry(0.035, 0.1, 0.12, 24), 0xd8502c, 0.78, 1.38, -0.09]]);
  const lampa = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffedbb }));
  lampa.position.set(0.78, 1.325, -0.09);
  bord.add(lampa);

  // Den böjda skärmen: först en mörk ram och sedan bilden
  const bojd = (b, h, z) => { const g = new THREE.PlaneGeometry(b, h, 32, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z + 0.16 * p.getX(i) ** 2); g.computeVertexNormals(); return g; };
  const ram = new THREE.Mesh(gjut((x, y, z) => Math.max(Math.abs(x) - 0.79, Math.abs(y) - 0.46, Math.abs(z - 0.16 * x * x) - 0.022), [-0.83, -0.5, -0.05], [0.83, 0.5, 0.16], 0.016, () => t.setHex(0x16181d)), blank);
  dator.bild = new THREE.MeshBasicMaterial({ toneMapped: false });
  dator.skarm = new THREE.Group();
  dator.skarm.position.set(0, 1.42, -0.27);
  dator.skarm.add(ram, new THREE.Mesh(bojd(1.5, 0.84, 0.027), dator.bild));
  lim(dator.skarm, blank, [[runt(0.1, 0.03, 0.03, 0.01), 0x16181d, 0, 0.478, 0.005], [new THREE.SphereGeometry(0.009, 12, 8), 0x3a6f8f, 0, 0.478, 0.022]]);   // kameran
  bord.add(dator.skarm);

  // Bilden på skärmen när ingen pratar
  const duk = document.createElement('canvas'), c = duk.getContext('2d');
  duk.width = 1024; duk.height = 574;
  const vila = new THREE.CanvasTexture(duk);
  vila.encoding = THREE.sRGBEncoding;
  dator.vila = vila;
  dator.bild.map = vila;
  dator.ritaSkarm = ringer => {
    const g = c.createLinearGradient(0, 0, 0, 574);
    g.addColorStop(0, '#20104a'); g.addColorStop(0.6, '#a34a2c'); g.addColorStop(1, '#f0a04b');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 574);
    c.fillStyle = '#ffffffb0';
    for (let i = 0; i < 60; i++) c.fillRect((i * 397) % 1024, (i * 211) % 300, 2 + i % 2, 2 + i % 2);
    c.save(); c.translate(790, 150); c.rotate(-0.35);         // Saturnus
    c.strokeStyle = '#f3d9a4b0'; c.lineWidth = 15; c.beginPath(); c.ellipse(0, 0, 150, 36, 0, Math.PI, VARV); c.stroke();
    c.fillStyle = '#e8c07c'; c.beginPath(); c.arc(0, 0, 78, 0, VARV); c.fill();
    c.fillStyle = '#c9945a80'; c.fillRect(-76, -18, 152, 12); c.fillRect(-72, 18, 144, 9);
    c.beginPath(); c.ellipse(0, 0, 150, 36, 0, 0, Math.PI); c.stroke(); c.restore();
    c.fillStyle = '#6b2f1e'; c.beginPath(); c.moveTo(0, 574); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, 440 - 45 * Math.sin(x * 0.011) - 24 * Math.sin(x * 0.031)); c.lineTo(1024, 574); c.fill();
    c.fillStyle = '#10302ce6'; c.beginPath(); c.arc(330, 262, 96, 0, VARV); c.fill();       // telefonen
    c.strokeStyle = '#7ff5e6'; c.lineWidth = 7; c.stroke();
    if (ringer) for (const r of [124, 152]) { c.globalAlpha = 0.55; c.beginPath(); c.arc(330, 262, r, 0, VARV); c.stroke(); c.globalAlpha = 1; }
    c.save(); c.translate(330, 262); c.rotate(-0.75); c.fillStyle = '#7ff5e6';
    c.beginPath(); c.roundRect(-58, -18, 116, 24, 12); c.roundRect(-60, -14, 36, 42, 9); c.roundRect(24, -14, 36, 42, 9); c.fill(); c.restore();
    c.fillStyle = '#fff3df'; c.textAlign = 'center'; c.font = 'bold 54px "Trebuchet MS", sans-serif';
    c.fillText(T('MR. Anton'), 330, 424, 560);
    if (ringer) { c.font = '38px "Trebuchet MS", sans-serif'; c.fillText(T('Ringer...'), 330, 476, 560); }
    vila.needsUpdate = true;
  };
  dator.ritaSkarm();
  namnskyltar.push(() => dator.ritaSkarm());                  // ritas om när man byter språk
}
// Man går runt möblerna
function krockaMobler(s) {
  if (!iSkeppet) return;
  const [a, b] = tillSkepp(s.x, s.z);
  for (const [x, z, v, bredd, djup] of [[-1.9, -1.9, Math.PI / 4, 1.6, 1.05], [2.2, -2, -Math.PI / 4, 1.4, 0.82]]) {
    const c = Math.cos(v), d = Math.sin(v), langs = (a - x) * c - (b - z) * d, ut = (a - x) * d + (b - z) * c;
    if (Math.abs(langs) < bredd && ut < djup && ut > -1.5) { [s.x, s.z] = franSkepp(x + langs * c + djup * d, z - langs * d + djup * c); return; }
  }
}
const vidDatorn = () => iSkeppet && !tranar && Math.hypot(spelare.x - dator.knappX, spelare.z - dator.knappZ) < Math.min(2.2, Math.hypot(spelare.x - SANG[0], spelare.z - SANG[1]));

// ---------- Videosamtalet: MR. Anton filmas i ett eget rum och visas på skärmen ----------
function byggSamtalsrum() {
  const scen2 = new THREE.Scene(), k = new THREE.PerspectiveCamera(33, 1.5 / 0.84, 0.1, 20), sol = new THREE.DirectionalLight(0xffe3c0, 1.5), kant = new THREE.DirectionalLight(0x5ff5e4, 0.9);
  k.position.set(0.12, 1.55, 2.25);
  k.lookAt(0, 1.4, 0);
  sol.position.set(1.5, 2.5, 3);
  kant.position.set(-2, 2, -1.5);
  const duk = document.createElement('canvas'), c = duk.getContext('2d');   // hyllor med burkar bakom honom
  duk.width = 1024; duk.height = 576;
  const g = c.createLinearGradient(0, 0, 1024, 576);
  g.addColorStop(0, '#17323c'); g.addColorStop(1, '#2a2048');
  c.filter = 'blur(3px)';
  c.fillStyle = g; c.fillRect(0, 0, 1024, 576);
  for (const y of [150, 300, 450]) {
    for (let i = 0; i < 11; i++) {
      const x = 30 + i * 92 + (y % 7) * 5, h = 46 + (i * 37 + y) % 40, farg = ['#45c8ff', '#ff4fa8', '#3fc46a', '#a55cff', '#ffb13d'][(i * 3 + y) % 5];
      c.fillStyle = '#cfe8ea40'; c.fillRect(x, y - h, 44, h);
      c.fillStyle = farg; c.globalAlpha = 0.75; c.fillRect(x + 4, y - h * 0.6, 36, h * 0.6); c.globalAlpha = 1;
      c.fillStyle = '#1b2026'; c.fillRect(x - 2, y - h - 7, 48, 9);
    }
    c.fillStyle = '#4d3526'; c.fillRect(0, y, 1024, 13);
  }
  const vagg = new THREE.CanvasTexture(duk);
  vagg.encoding = THREE.sRGBEncoding;
  const bak = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.81), new THREE.MeshBasicMaterial({ map: vagg }));
  bak.position.set(0, 1.5, -1.6);
  const anton = byggAnton(byggSpegling());
  scen2.add(new THREE.HemisphereLight(0xcfe6ff, 0x5a3c34, 0.9), sol, kant, bak, anton.g);
  const mal = new THREE.WebGLRenderTarget(960, 538, { samples: 4 });
  mal.texture.encoding = THREE.sRGBEncoding;
  dator.figur = { scen: scen2, kamera: k, anton, mal };
}
// Hur han rör sig när han säger olika saker: [sekund, min, rörelse] (minerna och rörelserna finns i film.js)
const SAMTALSLISTOR = {
  hej: [[0, 'glad', 'vinka'], [2.2, 'cool', 'kors']],
  forklarar: [[0, 'glad', 'axlar'], [2, 'bestamd', 'peka'], [4, 'glad', 'kors']],
  titan: [[0, 'fundersam', 'haka'], [1.2, 'glad', 'axlar'], [4, 'cool', 'kors']],
  nej: [[0, 'undrar', 'axlar'], [1.8, 'blinkar', 'tumme'], [3.6, 'glad', 'kors']],
  ja: [[0, 'fundersam', 'haka'], [1.4, 'glad', 'tumme'], [4, 'cool', 'kors']],
  tack: [[0, 'forvanad', 'axlar'], [0.8, 'glad', 'tumme'], [2.8, 'blinkar', 'hatt'], [4.8, 'cool', 'kors']],
};
function ringa() {
  if (sover > 0) return;
  faltmeny = dator;                                           // spelet vet då att en meny är öppen
  sugPa = blasPa = springLas = false;
  for (const k in knappar) knappar[k] = false;
  dator.samtal = { t: 0, ringer: 1.9, text: [], sagt: 0, lista: SAMTALSLISTOR.hej, fran: kamera.position.clone(), vrid: kamera.quaternion.clone(), zoom: 0, rost: 0 };
  dator.ritaSkarm(true);
  $('hud').style.display = 'none';
  $('faltmeny').style.display = 'none';
  for (const nar of [0, 0.9]) for (const i of [0, 1, 2, 3]) ljud(i % 2 ? 660 : 550, 0.1, 'sine', i % 2 ? 660 : 550, nar + i * 0.11);
  if (document.pointerLockElement) document.exitPointerLock();
}
function slutaSamtal() {                                      // kallas av stangFaltmeny
  if (!dator.samtal) return;
  dator.samtal = null;
  dator.bild.map = dator.vila;
  dator.ritaSkarm();
  $('samtal').style.display = 'none';
  $('faltmeny').classList.remove('ring');
  if (startat) $('hud').style.display = 'block';
  ljud(440, 0.18, 'sine', 300);
}
function antonSager(text, lista, n, m) {
  const s = dator.samtal;
  s.text = [...T(text, n, m)];
  s.t = s.sagt = 0;
  s.fart = Math.max(18, s.text.length / 4.5);                 // lika snabbt på alla språk
  s.lista = SAMTALSLISTOR[lista];
  $('samtalsnamn').textContent = T('MR. Anton');
}
function samtalsmeny(rader) {                                 // rader: [text, vad som händer, bild, liten text, avstängd]
  const ruta = $('faltmeny');
  ruta.innerHTML = '';
  ruta.classList.remove('bred');
  ruta.classList.add('ring');
  rader.forEach(([text, gor, bild, info, last], i) => {
    const b = document.createElement('button'), ord = document.createElement('span'), titel = document.createElement('strong');
    titel.textContent = `${i + 1}. ${T(text)}`;
    ord.append(titel);
    if (info) { const r = document.createElement('small'); r.textContent = info; ord.append(r); }
    if (bild) { const f = document.createElement('img'); f.src = foto(bild); f.alt = ''; b.append(f); }
    b.append(ord);
    b.disabled = !!last;
    b.className = bild ? '' : 'andra';
    b.onclick = gor;
    ruta.append(b);
  });
  ruta.style.display = 'grid';
}
function huvudval() {
  const b = dator.bestallning, rader = [['Hur gör man?', () => fragor(HUR, 'forklarar')]];
  if (b) {
    const har = b.delar.find(d => d.fatt < d.antal && antalIHotbar(d.typ)), visa = har || b.delar.find(d => d.fatt < d.antal);
    rader.push(['Skicka', skickaTillAnton, visa.typ, b.delar.map(d => `${sakNamn(d.typ)}: ${d.fatt}/${d.antal}`).join(', '), !har]);
  }
  else rader.push(['Behöver du något?', behoverNagot, null, dator.vanta > 0 ? T('Fråga igen om {n} min', Math.ceil(dator.vanta / 60)) : '', dator.vanta > 0]);
  rader.push(['Berätta om Titan', () => fragor(OM_TITAN, 'titan')], ['Lägg på', () => stangFaltmeny()]);
  samtalsmeny(rader);
}
function fragor(lista, rorelse) {
  samtalsmeny([...lista.map(([fraga, svar]) => [fraga, () => antonSager(svar, rorelse)]), ['Tillbaka', huvudval]]);
}

// ---------- MR. Anton behöver något ----------
const antalIHotbar = typ => hotbar.reduce((n, r) => n + (r.typ === typ ? r.antal : 0), 0);
const ANTONTID = 600;                                         // så många sekunder har du på dig
const VANTA_NEJ = 480, VANTA_KLAR = 600;                      // så länge får du vänta innan du kan fråga igen
const saknas = b => b.delar.filter(d => d.fatt < d.antal).map(d => `${d.antal - d.fatt} × ${sakNamn(d.typ)}`).join(', ');   // "3 × Svamp, 2 × Telos"
function nyBestallning() {                                    // en till tre olika sorter: mat, aliens eller saker som du redan har hittat
  const hittat = typ => hittade.includes(typ), val = {
    mat: Object.keys(MATSORTER).filter(typ => !MATSORTER[typ].sak && hittat(typ)),
    alien: Object.keys(ALIENSORTER).filter(hittat),
    sak: Object.keys(MATSORTER).filter(typ => MATSORTER[typ].sak && hittat(typ)),
  };
  if (!Object.values(val).some(l => l.length)) val.alien = ['slime'];
  const delar = [], r = Math.random(), sorter = r < 0.25 ? 1 : r < 0.75 ? 2 : 3;
  const antal = sorter > 1 ? { mat: [3, 7], alien: [1, 3], sak: [2, 5] } : { mat: [4, 9], alien: [1, 4], sak: [2, 6] };
  while (delar.length < sorter) {
    let kvar = Object.keys(val).filter(k => val[k].length);
    if (!kvar.length) break;
    const nya = kvar.filter(k => !delar.some(d => d.sort === k));   // helst olika slags saker, till exempel svamp och skugga
    if (nya.length) kvar = nya;
    const sort = kvar[Math.floor(Math.random() * kvar.length)], typ = val[sort].splice(Math.floor(Math.random() * val[sort].length), 1)[0], n = Math.floor(slump(...antal[sort]));
    delar.push({ sort, typ, antal: n, fatt: 0, lon: n * (sort === 'sak' ? LON.sak * PRISER[typ] : LON[sort]) });
  }
  return { delar, kvar: ANTONTID };
}
function behoverNagot() {
  if (Math.random() >= CHANS_BEHOVER) {
    dator.vanta = VANTA_NEJ;
    antonSager(NEJ[Math.floor(Math.random() * NEJ.length)], 'nej');
    huvudval();
    return spara();
  }
  const b = dator.bestallning = nyBestallning();
  antonSager('Ja, tack! Jag behöver {m}. Du har 10 minuter på dig! Lägg allt i hotbaren och ring mig igen, så får du bra betalt!', 'ja', 0, saknas(b));
  melodi([523, 659, 784]);
  huvudval();
  spara();
}
// Tiden går medan du spelar, men inte när du pausar eller pratar med MR. Anton
function uppdateraBestallning(dt) {
  dator.vanta = Math.max(0, dator.vanta - dt);
  const b = dator.bestallning;
  if (!b || dator.samtal) return;
  const fore = b.kvar;
  b.kvar -= dt;
  if (fore > 60 && b.kvar <= 60) { prata('Bara en minut kvar att hjälpa MR. Anton!', 5); melodi([880, 880, 880]); }
  if (b.kvar > 0) return;
  const lon = b.delar.reduce((n, d) => n + Math.floor(d.lon * d.fatt / d.antal), 0);   // det du hann skicka får du betalt för
  dator.bestallning = null;
  dator.vanta = VANTA_KLAR;
  pengar += lon;
  prata(lon ? T('Tiden är slut! MR. Anton ger dig {n} ystron för det du hann skicka.', lon) : 'Tiden är slut! Du kan fråga MR. Anton igen om 10 minuter.', 7);
  melodi([440, 370, 294]);
  visaUppdrag();
  spara();
}
function oppnaStora() { for (const f of falten) if (f.s > 1) sattNiva(f, 1); }   // presenten: två stora magnetfält
{                                                             // skyltarna som visar vägen dit: [x, z, mot x, mot z]
  const [x, z] = franGrotta(-4.5, 6.5);
  for (const [a, b, mx, mz] of [[x, z, 50, 7], [57, 13, 68, -4]]) {
    const g = new THREE.Group(), v = Math.atan2(b - mz, mx - a), form = new THREE.Shape([[-1.25, -0.48], [1.15, -0.48], [1.75, 0], [1.15, 0.48], [-1.25, 0.48]].map(p => new THREE.Vector2(...p)));
    lim(g, kantljus(new THREE.MeshPhongMaterial({ vertexColors: true })), [[cyl(0.08, 0.11, 2.4), 0x59616a, 0, 1.1], [new THREE.ExtrudeGeometry(form, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 2 }), 0xe8702a, 0, 1.95, 0.08]]);
    for (const s of [0, 1]) {
      const t = textskylt('Stora magnetfält', 2.2, '#1f2a33', '#7ff5e6');
      t.position.set(-0.05, 1.95, s ? 0.035 : 0.225);
      t.rotation.y = s * Math.PI;
      g.add(t);
    }
    g.position.set(a, mark(a, b), b);
    g.rotation.y = v;
    scen.add(g);
  }
}
function skickaTillAnton() {
  const b = dator.bestallning, fore = vald;
  for (const d of b.delar) while (d.fatt < d.antal && antalIHotbar(d.typ)) {
    if (ALIENSORTER[d.typ]) {                                 // aliens finns också på riktigt, så de flyttar till honom
      const a = aliens.find(x => x.sortnamn === d.typ && (x.lage === 'hotbar' || x.lage === 'sugs'));
      if (a) taBortAlien(a);
    }
    vald = hotbar.findIndex(r => r.typ === d.typ);
    taUrHotbar();
    d.fatt++;
  }
  if (hotbar[fore].antal) vald = fore;
  ritaHotbar();
  const lon = b.delar.reduce((n, d) => n + d.lon, 0);
  if (saknas(b)) antonSager('Tack! Nu saknas bara {m}. Skynda dig!', 'ja', 0, saknas(b));
  else {
    pengar += lon;
    dator.bestallning = null;
    dator.vanta = VANTA_KLAR;
    const kvar = 3 - ++antonHjalpt;                           // tredje gången får man de stora magnetfälten
    if (kvar === 0) oppnaStora();
    else for (const f of falten) if (f.s > 1) ritaSkylt(f);
    antonSager(kvar > 1 ? 'Tack så mycket! Här får du {n} ystron. Hjälp mig två gånger till, så får du två stora magnetfält!'
      : kvar === 1 ? 'Tack så mycket! Här får du {n} ystron. Hjälp mig en gång till, så får du två stora magnetfält!'
      : kvar === 0 ? 'Nu har du hjälpt mig 3 gånger! Här får du {n} ystron och två stora magnetfält. De finns utanför labbet. Gå till höger när du kommer ut!'
      : 'Tack så mycket, det var precis vad jag behövde! Här får du {n} ystron.', 'tack', lon);
    melodi([523, 659, 784, 1047, 1319]);
  }
  huvudval();
  visaUppdrag();
  spara();
}
const klockslag = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
function bestallningstext() {                                 // listan och tiden uppe till vänster
  const b = dator.bestallning;
  if (!b) return '';
  return `<br><small>📞 ${T('MR. Anton')} <b class="${b.kvar <= 60 ? 'brattom' : ''}" dir="ltr">⏱ ${klockslag(b.kvar)}</b>${b.delar.map(d => `<br>${d.fatt < d.antal ? '▫️' : '✅'} ${sakNamn(d.typ)} <span dir="ltr">${d.fatt}/${d.antal}</span>`).join('')}</small>`;
}
function aterstallBestallning(b, vanta = 0) {
  dator.vanta = vanta;
  const delar = b ? (b.delar || [b]).filter(d => MATSORTER[d.typ] || ALIENSORTER[d.typ]).map(d => ({ ...d })) : [];   // förut var det bara en sort
  dator.bestallning = delar.some(d => d.fatt < d.antal) ? { delar, kvar: b.kvar || ANTONTID } : null;
}

// Körs varje bild medan man pratar
const samtalP = new THREE.Vector3(), samtalM = new THREE.Vector3(), samtalK = new THREE.Object3D();
function uppdateraSamtal(dt, tid) {
  const s = dator.samtal;
  if (!s) return;
  if (!spelar) return;
  s.zoom = Math.min(1, s.zoom + dt * 1.6);
  const k = mjuk(0, 1, s.zoom);                               // kameran glider fram till skärmen
  dator.grupp.updateWorldMatrix(true, false);
  samtalK.position.copy(dator.grupp.localToWorld(samtalP.set(0.42, 1.36, 0.72)));
  samtalK.up.set(0, 1, 0);
  kamera.position.lerpVectors(s.fran, samtalK.position, k);
  samtalK.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(samtalK.position, dator.grupp.localToWorld(samtalM.set(0.42, 1.27, -0.27)), samtalK.up));
  kamera.quaternion.slerpQuaternions(s.vrid, samtalK.quaternion, k);
  kamera.updateMatrixWorld();
  munstycke.visible = siktlinje.visible = siktring.visible = virvel.visible = false;
  if (s.ringer > 0) {
    s.ringer -= dt;
    if (s.ringer < 1.1 && !dator.figur) byggSamtalsrum();
    if (s.ringer > 0) return;
    $('samtal').style.display = 'block';
    dator.bild.map = dator.figur.mal.texture;
    if (dator.bestallning) antonSager('Jag väntar fortfarande på {m}. Tid kvar: {n} min.', 'hej', Math.ceil(dator.bestallning.kvar / 60), saknas(dator.bestallning));
    else antonSager(HEJ[Math.floor(Math.random() * HEJ.length)], 'hej');
    huvudval();
    melodi([784, 988]);
  }
  s.t += dt;
  const visat = Math.min(s.text.length, Math.floor(s.t * s.fart)), pratar = visat < s.text.length;
  $('samtalstext').firstElementChild.textContent = s.text.slice(0, visat).join('');
  $('samtalstext').lastElementChild.textContent = s.text.slice(visat).join('');
  if (pratar && (s.rost -= dt) <= 0) { s.rost = slump(0.11, 0.17); spelaNot(slump(46, 54), ljudmotor.currentTime + 0.02, 0.12, 0.09, 'triangle', musik.ut); }
  const f = dator.figur;
  spelaFigur(f.anton, 'anton', s.lista, dt, tid, pratar, s.t);
  ritare.setRenderTarget(f.mal);
  ritare.render(f.scen, f.kamera);
  ritare.setRenderTarget(null);
}
