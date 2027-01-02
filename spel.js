// =====================================================
//  TITAN: ALIENFÅNGAREN
//  Ett spel av Atlas
// =====================================================

// ---------- ÄNDRA HÄR! Testa att byta siffrorna ----------
const INSTALLNINGAR = {
  gangfart: 9,          // hur snabbt du går
  springfart: 20,       // hur snabbt du springer
  dagLangd: 600,        // sekunder dag (600 = 10 minuter)
  nattLangd: 600,       // sekunder natt
  ljusTid: 60,          // så många sekunder en Nattol klarar sig i ljus
  maxNattaliens: 6,     // så många nattaliens kan vara ute samtidigt
  hoppkraft: 9,         // hur högt du hoppar
  gravitation: 9,       // lägre = du svävar mer
  sugRackvidd: 30,      // hur långt dammsugaren når
  sugStyrka: 1,         // 2 = suger upp dubbelt så snabbt
  rutor: 5,             // antal rutor i hotbaren
  maxIRuta: 30,         // så många saker får plats i en ruta
  skottfart: 34,        // hur långt du skjuter
  maxVilda: 8,          // så många kan vara ute samtidigt på varje plats
  dykTid: 7,            // så många sekunder en Dykare är nere i sjön
  spawnTid: 4,          // sekunder mellan att nya aliens kryper upp ur marken
  musfart: 0.0022,
  musikVolym: 1,        // 0 = ingen musik, 2 = dubbelt så hög
  vattenVolym: 1,       // hur högt metansjön låter
};

// fangtid = sekunder med dammsugaren, storlek = hur stor den är
const ALIENSORTER = {
  slime: { namn: 'Blob', farg: 0x45c8ff, fart: 5,  storlek: 0.75, fangtid: 1.2, ogon: 0, slime: true },
  natt:  { namn: 'Nattol', farg: 0x0c0914, fart: 10, storlek: 1.1, fangtid: 1.8, ogon: 2, nattdjur: true, mat: 'malm' },   // kommer bara i mörkret
  bla:   { namn: 'Dykare', farg: 0x2f6bff, fart: 9,  storlek: 1, fangtid: 2,   ogon: 2, groda: true, mat: 'sjogras' },
  rosa:  { namn: 'Teleportare', farg: 0xff4fa8, fart: 6,  storlek: 1.25, fangtid: 2.4, ogon: 3, teleporterar: true, gar: true, mat: 'svamp' },
};

// Platserna i världen och vilka aliens som bor där
const PLATSER = [
  { namn: 'Stenkullarna', sort: 'slime', x: 0, z: -135 },
  { namn: 'Metansjön', sort: 'bla', x: 140, z: 60 },
  { namn: 'Isberget', sort: 'rosa', x: -140, z: 60 },
  { namn: 'Svampdalen', sort: 'slime', x: -112, z: -92 },
  { namn: 'Östra kanjonen', sort: 'bla', x: 112, z: -82 },
  { namn: 'Södra kanjonen', sort: 'rosa', x: 0, z: 140 },
];

// ---------- Hjälpfunktioner ----------
const $ = id => document.getElementById(id);
const slump = (a, b) => a + Math.random() * (b - a);
const begransa = (v, a, b) => Math.max(a, Math.min(b, v));
const mjuk = (a, b, v) => { const t = begransa((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- 3D-världen ----------
const SJO_Y = -4, VARLD = 230, KUPOL = 8;
THREE.ColorManagement.legacyMode = false;                     // räknar med riktigt ljus
const scen = new THREE.Scene();
const DIS = 0xf7b05e;                                       // Titans tjocka, guldorange dis
scen.background = new THREE.Color(DIS);
scen.fog = new THREE.Fog(DIS, 35, 245);
const kamera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 1200);
kamera.rotation.order = 'YXZ';
scen.add(kamera);
const ritare = new THREE.WebGLRenderer({ antialias: true });
ritare.setPixelRatio(Math.min(devicePixelRatio, 2));
ritare.outputEncoding = THREE.sRGBEncoding;
ritare.toneMapping = THREE.NoToneMapping;                      // rena, starka färger som i en tecknad film
ritare.setSize(innerWidth, innerHeight);
document.body.prepend(ritare.domElement);
addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  ritare.setSize(innerWidth, innerHeight);
});
// Ritar en bild med kod, pixel för pixel, som används som yta på saker
function ritaYta(storlek, farg) {
  const duk = document.createElement('canvas');
  duk.width = duk.height = storlek;
  const c = duk.getContext('2d'), bild = c.createImageData(storlek, storlek);
  for (let y = 0; y < storlek; y++) for (let x = 0; x < storlek; x++) {
    const f = farg(x / storlek, y / storlek), n = (y * storlek + x) * 4, d = bild.data;
    d[n] = f[0]; d[n + 1] = f[1]; d[n + 2] = f[2]; d[n + 3] = f.length > 3 ? f[3] : 255;
  }
  c.putImageData(bild, 0, 0);
  const yta = new THREE.CanvasTexture(duk);
  yta.wrapS = yta.wrapT = THREE.RepeatWrapping;
  yta.anisotropy = 2;
  return yta;
}
const VARV = Math.PI * 2;
// Brus som ser ut som natur: flera lager prickar i olika storlek. Upprepar sig utan skarvar
const slumptal = Float32Array.from({ length: 65536 }, Math.random);
function brus(x, y, pX, pY) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx *= fx * (3 - 2 * fx);
  fy *= fy * (3 - 2 * fy);
  const i0 = ((x0 % pX) + pX) % pX, j0 = ((y0 % pY) + pY) % pY, i1 = (i0 + 1) % pX, j1 = (j0 + 1) % pY;
  const a = slumptal[(j0 * 251 + i0 * 17 + pX * 31) & 65535], b = slumptal[(j0 * 251 + i1 * 17 + pX * 31) & 65535];
  const c = slumptal[(j1 * 251 + i0 * 17 + pX * 31) & 65535], d = slumptal[(j1 * 251 + i1 * 17 + pX * 31) & 65535];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
function lagerbrus(x, y, pX, pY, lager) {
  let s = 0, k = 0.5, tot = 0;
  for (let i = 0; i < lager; i++) { s += k * brus(x * pX, y * pY, pX, pY); tot += k; pX *= 2; pY *= 2; k *= 0.55; }
  return s / tot;
}
const natt01 = { value: 0 };                                  // 0 = dag, 1 = natt
const himmelsljus = new THREE.HemisphereLight(0xffe6c4, 0xd98a68, 0.7);
scen.add(himmelsljus);
const sol = new THREE.DirectionalLight(0xfff0cf, 1.08);
const SOLRIKTNING = new THREE.Vector3(0.58, 0.6, -0.55).normalize();
sol.position.copy(SOLRIKTNING).multiplyScalar(100);
scen.add(sol);
// Ger ett material ett mjukt sken runt kanterna, så att allt ser runt och gosigt ut
function kantljus(mat, styrka = 0.35) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { natt01, kantstyrka: { value: styrka } });
    s.fragmentShader = 'uniform float natt01; uniform float kantstyrka;\n' + s.fragmentShader.replace('#include <output_fragment>', `
      float kant = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.5);
      outgoingLight += (diffuseColor.rgb * 0.6 + vec3(0.4, 0.36, 0.42)) * kant * kantstyrka * (1.0 - 0.65 * natt01);
      #include <output_fragment>`);
  };
  return mat;
}

// ---------- Kanjonen ----------
// Allt är berg, utom rummen och gångarna som vi gräver ut. Därför sitter bergväggarna ihop!
const RUM = [                                                 // [x, z, storlek]
  [0, -4, 42], [0, -135, 44], [140, 60, 64], [-140, 60, 64], [-112, -92, 34], [112, -82, 34], [0, 140, 38],
];
const GANGAR = [                                              // [från x, från z, till x, till z, bredd]
  [0, -50, 6, -100, 9], [45, 5, 85, 45, 9], [-45, 5, -85, 40, 9], [0, 40, -8, 110, 8],
  [-35, -130, -90, -100, 7.5], [-118, -65, -135, 5, 7.5], [35, -130, 90, -90, 7.5], [118, -55, 138, 5, 7.5],
  [30, 135, 95, 100, 7.5], [-30, 135, -95, 100, 7.5],
];
// De två stora magnetfälten utanför labbet, som man får när man har hjälpt MR. Anton 3 gånger [x, z, hur stora]
const STORA = [[68, -14, 1.5], [95, -17, 1.5]];
for (const [x, z] of STORA) RUM.push([x, z, 18]);
GANGAR.push([50, 6, 68, -4, 8]);
const vidStora = (x, z, r = 20) => x > 40 && x < 120 && z > -45 && z < 15 && STORA.some(([a, b]) => Math.hypot(x - a, z - b) < r);
const KLIPPOR = [[-17, -126, 5], [19, -150, 6], [104, 40, 4.5], [-108, 92, 5], [-104, -103, 4], [121, -92, 5], [11, 148, 6]];   // [x, z, storlek]

// Hur långt det är till närmaste bergvägg. Minus = öppen mark, plus = inne i berget
// (Skriven för att vara snabb: den räknas ut tusentals gånger per bild)
const gangData = GANGAR.map(([ax, az, bx, bz, w]) => { const ux = bx - ax, uz = bz - az; return { ax, az, ux, uz, w, l2: ux * ux + uz * uz }; });
const rumData = RUM.map(([x, z, r]) => ({ x, z, r })), klippData = KLIPPOR.map(([x, z, r]) => ({ x, z, r }));
function bergAvst(x, z) {
  let d = 1e9;
  for (let i = 0; i < rumData.length + gangData.length; i++) {
    let e;
    if (i < rumData.length) { const r = rumData[i], a = x - r.x, c = z - r.z; e = Math.sqrt(a * a + c * c) - r.r; }
    else {
      const g = gangData[i - rumData.length], a = x - g.ax, c = z - g.az;
      let k = (a * g.ux + c * g.uz) / g.l2;
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      const p = a - g.ux * k, q = c - g.uz * k;
      e = Math.sqrt(p * p + q * q) - g.w;
    }
    const skillnad = d > e ? d - e : e - d;
    if (e < d) d = e;
    if (skillnad < 6) { const h = (6 - skillnad) / 6; d -= h * h * 1.5; }          // mjuk övergång
  }
  for (let i = 0; i < klippData.length; i++) { const r = klippData[i], a = x - r.x, c = z - r.z, e = r.r - Math.sqrt(a * a + c * c); if (e > d) d = e; }
  return d + 1.7 * Math.sin(x * 0.13 + z * 0.05) * Math.cos(z * 0.11 - x * 0.03) + 0.8 * Math.sin(x * 0.37 - z * 0.29);
}
// Som på riktiga Titan: långa mörka kullar, och flodfåror som metanregnet har grävt ner till sjön
const FLODER = [[50, 10, 76, 36], [76, 36, 104, 48], [113, -66, 124, -34], [124, -34, 139, 20], [44, 131, 88, 106], [88, 106, 116, 84]]
  .map(([ax, az, bx, bz]) => ({ ax, az, ux: bx - ax, uz: bz - az, l2: (bx - ax) ** 2 + (bz - az) ** 2 }));
function flodAvst(x, z) {                                     // hur långt det är till mitten av närmaste flodfåra
  if (x < 36 || z < -76) return 99;
  const sx = x + 2.2 * Math.sin(z * 0.17), sz = z + 2.2 * Math.sin(x * 0.15);      // den slingrar sig
  let d = 1e9;
  for (let i = 0; i < FLODER.length; i++) {
    const f = FLODER[i], a = sx - f.ax, c = sz - f.az;
    let k = (a * f.ux + c * f.uz) / f.l2;
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    const p = a - f.ux * k, q = c - f.uz * k, e = p * p + q * q;
    if (e < d) d = e;
  }
  return Math.sqrt(d);
}
const dynomrade = (x, z) => z > -84 ? 0 : 1 - mjuk(34, 54, Math.hypot(x, z + 135));
const dynform = (x, z) => (0.5 + 0.5 * Math.sin(x * 0.42 + 1.3 * Math.sin(z * 0.045) + 0.5 * Math.sin(z * 0.11))) ** 1.6;
// De små sjöarna i Östra kanjonen [x, z, storlek]
const SMASJOAR = [[98, -72, 9], [126, -72, 8], [104, -101, 8]];
const iSmasjo = (x, z, kant = 0) => x > 70 && z < -45 && SMASJOAR.find(([a, b, r]) => Math.hypot(x - a, z - b) < r + kant);
// Hur hög marken är på en viss plats
function mark(x, z) {
  let h = 3 * Math.sin(x * 0.05) * Math.cos(z * 0.06) + 1.3 * Math.sin(x * 0.11 + z * 0.08) + 0.5 * Math.sin(z * 0.23 - x * 0.1);
  h *= mjuk(37, 56, Math.hypot(x, z + 4));                              // platt vid basen
  if (x > 40 && x < 120 && z > -45 && z < 15) for (const [a, b] of STORA) h *= mjuk(15.5, 24, Math.hypot(x - a, z - b));   // och vid de stora magnetfälten
  const dyn = dynomrade(x, z);
  if (dyn > 0) h = h * (1 - 0.6 * dyn) + 3.2 * dyn * dynform(x, z);     // långa stenkullar
  const sjoAvst = Math.hypot(x - 140, z - 60), sjo = 1 - mjuk(25, 60, sjoAvst);
  h = h * (1 - sjo) - 11 * sjo;                                         // sjön
  const flod = flodAvst(x, z);
  if (flod < 5) h -= 1.5 * (1 - mjuk(1, 5, flod)) * mjuk(38, 52, sjoAvst);   // flodfåror
  h = Math.max(h, -12 + 8.5 * mjuk(50, 62, sjoAvst));                   // på land är marken alltid högre än sjöns yta
  if (x > 70 && z < -45) for (const [a, b, r] of SMASJOAR) {  // de små sjöarna
    const s = Math.hypot(x - a, z - b), k = 1 - mjuk(r, r + 11, s);
    if (k > 0) h = h * (1 - k) - 3.4 * k - 6 * (1 - mjuk(0.3 * r, r, s));
  }
  h += 32 * (1 - mjuk(8, 62, Math.hypot(x + 140, z - 60)));             // isberget
  const d = bergAvst(x, z);
  if (d > 0) {                                                          // bergväggen, med en avsats halvvägs upp
    h += (mjuk(0, 3.5, d) * 0.52 + mjuk(5.5, 9, d) * 0.48) * (23 + 6 * Math.sin(x * 0.05 + 1) * Math.cos(z * 0.043));
    h += mjuk(1, 4, d) * (1.3 * Math.sin(x * 0.5 + z * 0.3) + 1.1 * Math.sin(z * 0.62 - x * 0.21));
  }
  return h;
}

// Mjuka fläckar, som målade med en bred pensel
const pensel = (v, steg) => { const q = v * steg, h = Math.floor(q); return (h + mjuk(0.2, 0.8, q - h)) / steg; };
const flackyta = ritaYta(256, (x, y) => { const v = 255 * pensel(lagerbrus(x, y, 4, 4, 3), 7); return [v, v, v]; });
// Stenplattor med sprickor emellan: röd = plattans färg, grön = spricka, blå = korn i stenen
const plattor = Array.from({ length: 49 }, () => [Math.random(), Math.random(), Math.random()]);
const stenyta = ritaYta(512, (x, y) => {
  const X = x * 7 + 0.5 * (brus(x * 8, y * 8, 8, 8) - 0.5), Y = y * 7 + 0.5 * (brus(x * 8 + 3, y * 8 + 5, 8, 8) - 0.5), i = Math.floor(X), j = Math.floor(Y);
  let d1 = 9, d2 = 9, ton = 0;
  for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
    const c = plattor[((j + b + 7) % 7) * 7 + (i + a + 7) % 7], d = Math.hypot(i + a + 0.15 + 0.7 * c[0] - X, j + b + 0.15 + 0.7 * c[1] - Y);
    if (d < d1) { d2 = d1; d1 = d; ton = c[2]; } else if (d < d2) d2 = d;
  }
  return [255 * ton, 255 * (1 - mjuk(0.01, 0.17, d2 - d1)), 255 * lagerbrus(x, y, 16, 16, 3)];
});
const bergyta = ritaYta(512, (x, y) => {
  const skev = 0.05 * brus(x * 5, y * 5, 5, 5), v = 255 * (0.75 * pensel(lagerbrus(x + skev, y + skev, 4, 7, 3), 8) + 0.25 * lagerbrus(x, y, 9, 14, 3));
  return [v, v, v];
});
const markMat = new THREE.MeshLambertMaterial({ vertexColors: true });
markMat.onBeforeCompile = s => {                              // egen kod till grafikkortet: stenplattor på platt mark, berg på branter
  Object.assign(s.uniforms, { flackT: { value: flackyta }, bergT: { value: bergyta }, stenT: { value: stenyta }, natt01, grottgolv: { value: GROTTA.golv }, grotta: { value: new THREE.Vector4(GROTTA.x, GROTTA.z, Math.sin(GROTTA.vrid), Math.cos(GROTTA.vrid)) } });
  s.vertexShader = 'attribute vec2 ljus; varying vec2 vLjus; varying vec3 vPlats; varying vec3 vRikt;\n' + s.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n vPlats = position; vRikt = normal; vLjus = ljus;');
  s.fragmentShader = 'uniform vec4 grotta; uniform float grottgolv; uniform sampler2D flackT; uniform sampler2D bergT; uniform sampler2D stenT; uniform float natt01; varying vec2 vLjus; varying vec3 vPlats; varying vec3 vRikt; float gropar;\n#define BILD(T, P, S) texture2DGradEXT(T, vPlats.P * S, dx.P * S, dy.P * S)\n' + s.fragmentShader
    .replace('#include <color_fragment>', `
      vec3 rikt = normalize(vRikt);
      float brant = 1.0 - smoothstep(0.66, 0.84, rikt.y);
      vec3 dx = dFdx(vPlats), dy = dFdy(vPlats), sten = vColor, berg = vColor;      // sten räknas bara ut där det är platt och berg bara där det är brant
      float grov = texture2D(flackT, vPlats.zx * 0.017).r, bergdjup = 0.0;
      if (brant < 0.999) {
      float fin = BILD(flackT, xz, 0.07).r;
      vec3 platta = BILD(stenT, xz, 0.055).rgb, smasten = vec3(0.5, 0.0, 0.0);
      float nara = 1.0 - smoothstep(25.0, 90.0, vViewPosition.z);
      if (nara > 0.0) smasten = BILD(stenT, zx, 0.21).rgb;
      float sprickor = max(platta.g, smasten.g * 0.45 * nara);
      float kantsken = (texture2DGradEXT(stenT, (vPlats.xz + vec2(0.22, -0.22)) * 0.055, dx.xz * 0.055, dy.xz * 0.055).g - platta.g) * 0.16;   // ljus på plattornas kanter
      sten = vColor * mix(vec3(0.84, 0.80, 0.82), vec3(1.08, 1.04, 0.98), smoothstep(0.25, 0.75, grov));
      sten *= (0.80 + 0.32 * platta.r) * (0.92 + 0.14 * smasten.r * nara) * (0.84 + 0.30 * platta.b) * (1.0 - 0.5 * sprickor + kantsken);
      float isfalt = smoothstep(0.50, 0.57, texture2DGradEXT(flackT, vPlats.xz * 0.0115 + 0.37, dx.xz * 0.0115, dy.xz * 0.0115).r * 0.72 + fin * 0.28) * smoothstep(0.10, 0.24, vColor.r);   // isfläckar, men inte på de mörka kullarna
      vec3 isfarg = mix(vec3(0.50, 0.76, 0.90), vec3(0.90, 0.97, 1.0), smoothstep(0.3, 0.75, fin));
      sten = mix(sten, isfarg * (1.0 - 0.16 * platta.g), isfalt * 0.9);
      sten = mix(sten, vec3(0.84, 0.93, 0.98), smoothstep(13.0, 19.0, vPlats.y) * 0.85);
      }
      if (brant > 0.001) {
      vec2 sida = abs(rikt.xz) + 0.001; sida /= sida.x + sida.y;
      float b1 = BILD(bergT, zy, 0.045).r * sida.x + BILD(bergT, xy, 0.045).r * sida.y;
      float b2 = BILD(bergT, zy, 0.014).r * sida.x + BILD(bergT, xy, 0.014).r * sida.y;
      float lager = smoothstep(-0.35, 0.35, sin(vPlats.y * 0.85 + b2 * 7.0));        // breda, mjuka ränder
      float upp = clamp(vPlats.y / 26.0, 0.0, 1.0);
      berg = mix(vec3(0.40, 0.11, 0.09), vec3(0.93, 0.40, 0.14), smoothstep(0.0, 0.7, upp + (b2 - 0.5) * 0.5));   // mörkt rostbrun nere, orange uppe
      berg *= mix(0.80, 1.14, lager) * (0.78 + 0.44 * b1);
      berg = mix(berg, vec3(0.90, 0.74, 0.58), smoothstep(0.80, 0.97, sin(vPlats.y * 0.62 + b2 * 5.0)) * 0.55);   // ljusa band av is i berget
      berg = mix(berg, vec3(1.0, 0.66, 0.36), smoothstep(0.34, 0.66, rikt.y) * 0.6);  // ljusa kanter
      berg = mix(berg, vec3(0.84, 0.93, 0.98), smoothstep(0.42, 0.68, rikt.y + (b1 - 0.5) * 0.35) * smoothstep(0.30, 0.55, upp) * 0.9);   // is uppe på bergen
      bergdjup = b2 * 0.8;
      if (vViewPosition.z < 55.0) bergdjup += 0.7 * (texture2DGradEXT(bergT, vPlats.zy * 0.045, dx.zy * 0.18, dy.zy * 0.18).r * sida.x + texture2DGradEXT(bergT, vPlats.xy * 0.045, dx.xy * 0.18, dy.xy * 0.18).r * sida.y);
      }
      diffuseColor.rgb = mix(sten, berg, brant);
      gropar = mix(grov * 0.2, bergdjup, brant);
      vec2 g1 = vPlats.xz - grotta.xy, g2 = vec2(g1.x * grotta.w - g1.y * grotta.z, g1.x * grotta.z + g1.y * grotta.w);      // hålet in till labbet
      if (abs(g2.x) < 2.0 && g2.y > -4.5 && g2.y < 2.6 && vPlats.y > grottgolv - 0.6 && vPlats.y < grottgolv + 4.2) discard;`)
    .replace('#include <normal_fragment_maps>', `
      vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition), r1 = cross(gy, normal), r2 = cross(normal, gx);
      float det = dot(gx, r1);
      normal = normalize(abs(det) * normal - sign(det) * (dFdx(gropar) * r1 + dFdy(gropar) * r2) * (1.0 - smoothstep(12.0, 55.0, vViewPosition.z)));`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse *= mix(vLjus.x, 1.0, natt01);
      reflectedLight.indirectDiffuse *= vLjus.y;`);
};
{
  const N = 280, SIDA = 500, STEG = SIDA / N;
  const geo = new THREE.PlaneGeometry(SIDA, SIDA, N, N).rotateX(-Math.PI / 2), p = geo.attributes.position;
  const farger = [], ljus = [], sten = new THREE.Color(0x96725f), ljusSten = new THREE.Color(0xcfae94), kullsten = new THREE.Color(0x58443f), kulltopp = new THREE.Color(0x94725f), blot = new THREE.Color(0x604a43), is = new THREE.Color(0xdff3ff), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, mark(p.getX(i), p.getZ(i)));
  const hojd = (i, j) => p.getY(begransa(Math.round(j), 0, N) * (N + 1) + begransa(Math.round(i), 0, N));
  const platt = Math.hypot(SOLRIKTNING.x, SOLRIKTNING.z), sx = SOLRIKTNING.x / platt, sz = SOLRIKTNING.z / platt, lut = SOLRIKTNING.y / platt * STEG;
  for (let j = 0, n = 0; j <= N; j++) for (let i = 0; i <= N; i++, n++) {
    const h = p.getY(n);
    let solsken = 1, skymt = 0;
    for (let k = 1.5; k < 26; k += 1) solsken = Math.min(solsken, 0.5 + (h + 0.4 + k * lut - hojd(i + sx * k, j + sz * k)) / (0.5 + k * 0.28));   // skuggor från bergen
    for (let v = 0; v < 8; v++) for (const r of [2, 5]) skymt += begransa((hojd(i + Math.cos(v * 0.785) * r, j + Math.sin(v * 0.785) * r) - h) / (r * STEG * 1.3), 0, 1);
    ljus.push(begransa(solsken, 0, 1), 1 - 0.62 * skymt / 16);
    c.copy(sten).lerp(ljusSten, begransa((h + 4) / 8, 0, 1)).lerp(is, mjuk(7, 16, h) * (bergAvst(p.getX(n), p.getZ(n)) < 1 ? 1 : 0));
    const mx = p.getX(n), mz = p.getZ(n), dyn = dynomrade(mx, mz), flod = flodAvst(mx, mz);
    if (dyn > 0) c.lerp(new THREE.Color().copy(kullsten).lerp(kulltopp, dynform(mx, mz)), 0.9 * dyn);      // mörk sten
    if (flod < 5) c.lerp(blot, 0.75 * (1 - mjuk(1.5, 5, flod)));                                          // fuktig botten i flodfårorna
    c.lerp(blot, 0.8 * (1 - mjuk(40, 54, Math.hypot(mx - 140, mz - 60))));                                // och runt sjön
    for (const [a, b, r] of SMASJOAR) c.lerp(blot, 0.8 * (1 - mjuk(r - 1, r + 5, Math.hypot(mx - a, mz - b))));
    farger.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farger, 3));
  geo.setAttribute('ljus', new THREE.Float32BufferAttribute(ljus, 2));
  geo.computeVertexNormals();
  // Marken delas i 7 x 7 bitar, så att datorn bara ritar de bitar du ser
  const BIT = N / 7, alla = geo.index.array;
  for (let bj = 0; bj < 7; bj++) for (let bi = 0; bi < 7; bi++) {
    const index = [], lada = new THREE.Box3(), v = new THREE.Vector3(), bit = new THREE.BufferGeometry();
    for (let j = bj * BIT; j < (bj + 1) * BIT; j++) for (let i = bi * BIT; i < (bi + 1) * BIT; i++) for (let k = 0; k < 6; k++) {
      const n = alla[(j * N + i) * 6 + k];
      index.push(n);
      lada.expandByPoint(v.fromBufferAttribute(p, n));
    }
    for (const namn in geo.attributes) bit.setAttribute(namn, geo.attributes[namn]);
    bit.setIndex(index);
    bit.boundingSphere = lada.getBoundingSphere(new THREE.Sphere());
    scen.add(new THREE.Mesh(bit, markMat));
  }
}

// Himlen: tjock orange dis som på Titan, med ett tunt blått dislager högt upp. Lite blått och några vita moln påminner om jorden
const molnyta = ritaYta(256, (x, y) => { const v = 255 * mjuk(0.5, 0.62, lagerbrus(x, y, 4, 4, 4)), s = 255 * lagerbrus(x, y, 8, 8, 2); return [v, s, v]; });
const himmel = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, toneMapped: false,
  uniforms: { natt01, moln: { value: molnyta }, tid: { value: 0 }, regn: { value: 0 } },
  vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D moln; uniform float natt01; uniform float tid; uniform float regn; varying vec3 v;
    void main() {
      vec3 r = normalize(v); float h = max(r.y, 0.0);
      vec3 dag = mix(mix(vec3(0.969, 0.690, 0.369), vec3(0.93, 0.62, 0.30), smoothstep(0.02, 0.30, h)), vec3(0.80, 0.52, 0.29), smoothstep(0.25, 0.9, h));
      float dis = texture2D(moln, r.xz / (h + 0.7) * 0.21 + tid * 0.0004).g;       // disen ligger i breda, mjuka lager
      dag *= 0.95 + 0.10 * smoothstep(0.35, 0.65, dis);
      float lager = smoothstep(0.40, 0.52, h) * (1.0 - smoothstep(0.52, 0.72, h));
      dag = mix(dag, vec3(0.66, 0.60, 0.72), 0.30 * lager);                                     // det tunna, blålila lagret
      dag = mix(dag, vec3(0.50, 0.70, 0.86), 0.42 * smoothstep(0.45, 0.95, h));                 // pyttelite blå himmel som på jorden
      dag *= 1.0 - 0.14 * regn;
      vec3 natt = mix(mix(vec3(0.27, 0.19, 0.47), vec3(0.16, 0.13, 0.42), smoothstep(0.03, 0.30, h)), vec3(0.06, 0.06, 0.24), smoothstep(0.25, 0.85, h));
      vec3 f = mix(dag, natt, natt01);
      vec2 m = texture2D(moln, r.xz / (h + 0.35) * 0.33 + tid * 0.0012).rg;
      vec3 molnfarg = mix(mix(mix(vec3(0.99, 0.74, 0.46), vec3(1.0, 0.92, 0.80), m.g), vec3(0.72, 0.47, 0.28), regn * 0.8), vec3(0.36, 0.28, 0.60), natt01);
      gl_FragColor = vec4(mix(f, molnfarg, m.r * smoothstep(0.08, 0.30, h) * mix(0.55 + 0.35 * regn, 0.35, natt01)), 1.0);
    }`,
}));
himmel.renderOrder = 1;                                       // ritas efter bergen, så att inget ritas i onödan
scen.add(himmel);

const sjoGeo = new THREE.RingGeometry(0.1, 62, 44, 14).rotateX(-Math.PI / 2);
const sjo = new THREE.Mesh(sjoGeo,
  new THREE.MeshPhongMaterial({ color: 0x12424e, emissive: 0x07222a, shininess: 190, specular: 0xffc68a, transparent: true, opacity: 0.76, side: THREE.DoubleSide }));
sjo.position.set(140, SJO_Y, 60);
scen.add(sjo);
const smasjoar = SMASJOAR.map(([x, z, r]) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r + 0.5, 36).rotateX(-Math.PI / 2), sjo.material);
  m.position.set(x, SJO_Y, z);
  scen.add(m);
  return m;
});

// Saturnus på himlen
const saturnus = new THREE.Group();
{
  const band = ritaYta(256, (x, y) => {
    const q = y + 0.012 * (lagerbrus(x, y, 6, 12, 4) - 0.5), k = 0.74 + 0.13 * Math.sin(q * 34) + 0.08 * Math.sin(q * 83 + 1) + 0.05 * Math.sin(q * 171);
    return [246 * k, 214 * k, 164 * k];
  });
  const ring = ritaYta(512, (x, y) => {                       // ringarna har hundratals tunna ränder
    const r = Math.hypot(x - 0.5, y - 0.5) * 2, q = Math.round(r * 420);
    const tathet = r < 0.58 || r > 0.995 ? 0 : r > 0.84 && r < 0.87 ? 0.06 : (0.5 + 0.35 * slumptal[q] + 0.15 * Math.sin(r * 60)) * mjuk(0.58, 0.68, r);
    return [226, 200, 160, 235 * begransa(tathet, 0, 1)];
  });
  for (const y of [band, ring]) y.encoding = THREE.sRGBEncoding;
  saturnus.add(new THREE.Mesh(new THREE.SphereGeometry(75, 48, 32), new THREE.MeshLambertMaterial({ fog: false, emissive: 0x1a110a, map: band, transparent: true, opacity: 0.8 })));
  saturnus.add(new THREE.Mesh(new THREE.PlaneGeometry(330, 330).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ring, side: THREE.DoubleSide, transparent: true, fog: false, depthWrite: false })));
}
saturnus.rotation.set(0.35, 0, 0.35);
scen.add(saturnus);

// ---------- Krockar med berg ----------
// Stoppar den som går in i berget. Ger true om det tog emot
function krockaVagg(p, y, radie) {
  let krock = false;
  for (let varv = 0; varv < 4; varv++) {
    const d = bergAvst(p.x, p.z) + radie;
    if (d <= 0) break;
    const gx = bergAvst(p.x + 0.2, p.z) - bergAvst(p.x - 0.2, p.z), gz = bergAvst(p.x, p.z + 0.2) - bergAvst(p.x, p.z - 0.2), g = Math.hypot(gx, gz) || 1;
    p.x -= gx / g * d;
    p.z -= gz / g * d;
    krock = true;
  }
  return krock;
}
// Golvet under dig: marken, en övervåning eller rymdskeppet
function golvHojd(x, z, y) {
  let g = mark(x, z);
  for (const f of falten) if (f.niva > 1 && y >= VANING_Y - 0.5 && Math.hypot(x - f.x, z - f.z) < GOLV2 * f.s) g = Math.max(g, VANING_Y);
  if (y < GROTTA.golv + 7 && iGrottan({ x, z })) return GROTTA.golv;
  return Math.max(g, skeppsgolv(x, z));
}
const iVagg = p => p.y < mark(p.x, p.z) && bergAvst(p.x, p.z) > 0;
// Övervåningens golv är på riktigt: man kan inte suga, skjuta eller hoppa igenom det
function golvEmellan(p, q) {
  if ((p.y - VANING_Y) * (q.y - VANING_Y) >= 0) return false;
  const k = (VANING_Y - p.y) / (q.y - p.y), x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k;
  return falten.some(f => f.niva > 1 && Math.hypot(x - f.x, z - f.z) < GOLV2 * f.s);
}
const forePos = new THREE.Vector3();
function studsaGolv(p, fart, dt) {                            // något som flyger studsar mot taket, eller landar på golvet
  forePos.copy(p).addScaledVector(fart, -dt);
  if (!golvEmellan(forePos, p)) return;
  const under = forePos.y < VANING_Y;
  p.y = VANING_Y + (under ? -0.35 : 0.01);
  fart.y *= -0.3;
  if (under) ljud(150, 0.1, 'sine', 90);
}
// Är det berg mellan två punkter? Man kan inte suga genom väggar
function vaggEmellan(p, q) {
  if (golvEmellan(p, q)) return true;
  const steg = Math.ceil(p.distanceTo(q) / 1.5);
  for (let i = 1; i < steg; i++) {
    const k = i / steg, x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k;
    if (bergAvst(x, z) > 0.3 && p.y + (q.y - p.y) * k < mark(x, z)) return true;
  }
  return false;
}

// ---------- Grottan med labbet (rummet byggs i grotta.js) ----------
// Ingången sitter i basens bergvägg, bredvid och bakom raketen. rum = hur långt in mitten av rummet är
const GROTTA = { x: 0.72 * 42, z: 0.694 * 42 - 4, vrid: Math.atan2(-0.72, -0.694), rum: -12.5, radie: 7, golv: 0 };
const tillGrotta = (x, z) => { const a = x - GROTTA.x, b = z - GROTTA.z, c = Math.cos(GROTTA.vrid), s = Math.sin(GROTTA.vrid); return [a * c - b * s, a * s + b * c]; };
const franGrotta = (a, b) => { const c = Math.cos(GROTTA.vrid), s = Math.sin(GROTTA.vrid); return [GROTTA.x + a * c + b * s, GROTTA.z - a * s + b * c]; };
GROTTA.golv = mark(...franGrotta(0, 3.2));
function iGrottan(p, ut = 2.6) {
  const [x, z] = tillGrotta(p.x, p.z);
  return (z < ut && z > -9 && Math.abs(x) < (z > 0.5 ? 1.7 : 2.4)) || Math.hypot(x, z - GROTTA.rum) < GROTTA.radie + 0.2;
}
// Håller dig inne i gången och rummet, och utanför klippan runt ingången. Ger true när du är i grottan
function krockaGrotta(p) {
  let [x, z] = tillGrotta(p.x, p.z);
  if (Math.abs(x) > 9 || z > 5 || z < -21) return false;
  const inne = iGrottan(p, 3.3);
  if (inne) {
    const r = Math.hypot(x, z - GROTTA.rum), R = 4.85;
    if (r > R) {
      if (z > -8.9 && Math.abs(x) < 2.4) x = begransa(x, -1.25, 1.25);
      else { x *= R / r; z = GROTTA.rum + (z - GROTTA.rum) * R / r; }
    } else if (r > 0 && r < 1.7) { x *= 1.7 / r; z = GROTTA.rum + (z - GROTTA.rum) * 1.7 / r; }   // bordet i mitten
  } else {
    const k = Math.hypot(x / 6, (z + 0.6) / 3.9);
    if (k >= 1 || z < -0.6) return false;
    x /= k;
    z = (z + 0.6) / k - 0.6;
  }
  if (inne) [x, z] = krockaMaskin(x, z);                      // experimentmaskinerna (experiment.js)
  [p.x, p.z] = franGrotta(x, z);
  return inne;
}

// ---------- Energidörrarna ----------
// Under träningen är vägarna ut från basen stängda
const PORTRADIE = 42;
function hallInne(p, r) {                                     // håller kvar i basen. Ger true om det tog emot
  const d = Math.hypot(p.x, p.z + 4);
  if (d <= r) return false;
  p.x *= r / d;
  p.z = (p.z + 4) * r / d - 4;
  return true;
}
const portMat = new THREE.MeshBasicMaterial({ color: 0x7ff5e6, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false,
  map: ritaYta(64, (x, y) => [255, 255, 255, 90 + 165 * Math.sin(y * Math.PI) ** 12]) });
portMat.map.repeat.set(1, 8);
const portar = new THREE.Group();
for (const v of [0, Math.PI, Math.atan2(45, 9), Math.atan2(-45, 9)])
  portar.add(new THREE.Mesh(new THREE.CylinderGeometry(PORTRADIE, PORTRADIE, 16, 20, 1, true, v - 0.42, 0.84).translate(0, 8, 0), portMat));
portar.position.set(0, -2, -4);
scen.add(portar);
function uppdateraPortar(dt) {
  const mot = startat && tranar ? 1 : 0;
  portar.scale.y = Math.max(0.001, mot ? 1 : portar.scale.y - dt * 0.5);   // sjunker ner när träningen är klar
  portar.visible = portar.scale.y > 0.01;
  portMat.map.offset.y -= dt * 0.15;
}

// ---------- Lampor ----------
const lampor = [];
const lampMat = new THREE.MeshBasicMaterial({ color: 0x8a7a60 });
const glansMat = new THREE.SpriteMaterial({ blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false,
  map: ritaYta(64, (x, y) => { const k = Math.max(0, 1 - Math.hypot(x - 0.5, y - 0.5) * 2) ** 2; return [255 * k, 215 * k, 140 * k]; }) });
{
  const stolpMat = new THREE.MeshPhongMaterial({ color: 0x39434f, shininess: 60 });
  const satt = (x, z) => {
    const p = { x, z };
    krockaVagg(p, 0, 1.6);
    const y = mark(p.x, p.z);
    if (y < SJO_Y) return;
    const stolpe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 4.4, 10), stolpMat);
    stolpe.position.set(p.x, y + 2.2, p.z);
    const glob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), lampMat);
    glob.position.set(p.x, y + 4.5, p.z);
    const glans = new THREE.Sprite(glansMat);
    glans.position.copy(glob.position);
    glans.scale.setScalar(6);
    scen.add(stolpe, glob, glans);
    lampor.push(glob.position);
  };
  GANGAR.slice(0, 10).forEach(([ax, az, bx, bz, w], i) => {                // längs gångarna
    const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, antal = Math.round(l / 28);
    for (let k = 0; k <= antal; k++) { const s = (k + i) % 2 ? 1 : -1, q = k / antal; satt(ax + (bx - ax) * q + nx * s * w, az + (bz - az) * q + nz * s * w); }
  });
}
// Nattaliens tål inte ljus: de håller sig borta från basen och lamporna
const arMorkt = (x, z) => Math.hypot(x, z + 4) > 44 && !lampor.some(l => Math.hypot(l.x - x, l.z - z) < 9);

// ---------- Dag och natt ----------
let klocka = 0, morker = 0, nattTimer = 0, sagtNatt = false;
const DAGFARG = new THREE.Color(DIS), NATTFARG = new THREE.Color(0x453078), DAGLJUS = new THREE.Color(0xffe6c4), NATTLJUS = new THREE.Color(0x8f86ff);
const lampljus = [0, 1].map(() => {                  // flyttas till de närmaste lamporna
  const l = new THREE.PointLight(0xffd890, 0, 20, 1.5);
  scen.add(l);
  return l;
});
const ficklampa = new THREE.SpotLight(0xfff2d0, 0, 65, 0.5, 0.6, 1);
ficklampa.position.set(0.3, -0.2, 0);
ficklampa.target.position.set(0, 0, -10);
kamera.add(ficklampa, ficklampa.target);
const stjarnGeo = new THREE.BufferGeometry();
{
  const pos = [], v = new THREE.Vector3();
  for (let i = 0; i < 900; i++) {
    v.set(slump(-1, 1), slump(0.03, 1), slump(-1, 1)).normalize().multiplyScalar(950);
    pos.push(v.x, v.y, v.z);
  }
  stjarnGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
const stjarnor = new THREE.Points(stjarnGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
scen.add(stjarnor);

function uppdateraDygn(dt) {
  const { dagLangd, nattLangd } = INSTALLNINGAR, helt = dagLangd + nattLangd;
  klocka += dt;
  const c = klocka % helt;
  morker = mjuk(dagLangd - 40, dagLangd, c) * (1 - mjuk(helt - 40, helt, c));
  scen.background.copy(DAGFARG).lerp(NATTFARG, morker);
  scen.fog.color.copy(scen.background);
  scen.fog.far = 245 - 75 * morker;
  glansMat.opacity = morker * 0.55;
  for (const l of [ficklampa, ...lampljus]) l.visible = morker > 0.01;   // snabbare på dagen
  natt01.value = morker;
  himmelsljus.intensity = 0.7 - 0.36 * morker;
  himmelsljus.color.copy(DAGLJUS).lerp(NATTLJUS, morker);
  sol.intensity = 1.08 - 1.02 * morker;
  ficklampa.intensity = 1.5 * morker;
  stjarnor.material.opacity = morker;
  lampMat.color.set(0x8a7a60).lerp(new THREE.Color(0xfff0b8), morker);
  const nara = [...lampor].sort((a, b) => a.distanceToSquared(kamera.position) - b.distanceToSquared(kamera.position));
  lampljus.forEach((l, i) => { l.intensity = 1.8 * morker; if (nara[i]) l.position.copy(nara[i]); });
  const kvar = Math.ceil((c < dagLangd ? dagLangd - c : helt - c) / 60);
  $('klocka').textContent = T(c < dagLangd ? '☀️ Dag, natt om {n} min' : '🌙 Natt, dag om {n} min', kvar);

  if (!startat) return;                                       // bakom startskärmen händer inget mer
  if (morker > 0.6) {
    if (!sagtNatt) { sagtNatt = true; prata('Det är natt! Nattaliens smyger i mörkret och knuffas. Vid lamporna och basen är du säker. Du kan sova i rymdskeppet!', 8); }
    nattTimer -= dt;
    if (nattTimer <= 0 && aliens.filter(a => a.sort.nattdjur && (a.lage === 'fri' || a.lage === 'grav')).length < INSTALLNINGAR.maxNattaliens) {
      const v = slump(0, 6.28), r = slump(25, 40), x = spelare.x + Math.cos(v) * r, z = spelare.z + Math.sin(v) * r;
      if (arMorkt(x, z) && Math.hypot(x, z) < VARLD - 15) { const p = { x, z }; krockaVagg(p, -99, 2); if (arMorkt(p.x, p.z)) skapaAlien('natt', p.x, p.z); nattTimer = 3; }
    }
  } else if (morker < 0.3) sagtNatt = false;
}

// Stenar av is, rundslipade av metanfloder, precis som där rymdsonden Huygens landade
function stenGeo() {
  const g = new THREE.SphereGeometry(1, 8, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.94 + 0.07 * Math.sin(x * 2.3 + y * 2) + 0.05 * Math.sin(z * 2.9 - y * 2);
    p.setXYZ(i, x * k, y * k * 0.72, z * k);
  }
  g.computeVertexNormals();
  return g;
}
{
  const ANTAL = 1000, stenar = new THREE.InstancedMesh(stenGeo(), kantljus(new THREE.MeshLambertMaterial({ color: 0xffffff, map: bergyta })), ANTAL);
  const d = new THREE.Object3D(), farg = new THREE.Color();
  for (let i = 0; i < ANTAL; i++) {
    let x, z;
    const vidFlod = i % 3 === 0;                              // en tredjedel ligger i och runt flodfårorna
    do { x = slump(-VARLD, VARLD); z = slump(-VARLD, VARLD); if (vidFlod) { const f = FLODER[i % FLODER.length], k = Math.random(); x = f.ax + f.ux * k + slump(-6, 6); z = f.az + f.uz * k + slump(-6, 6); } }
    while (vidStora(x, z, 15) || Math.hypot(x, z + 4) < 38 || Math.hypot(x, z) > VARLD || krockaVagg({ x, z }, -99, 1.5));
    const s = vidFlod ? slump(0.12, 0.55) : slump(0.15, 1) ** 1.5 * 1.3;
    d.position.set(x, mark(x, z) + s * 0.1, z);
    d.rotation.set(slump(-0.3, 0.3), slump(0, 6), slump(-0.3, 0.3));
    d.scale.set(s * slump(0.8, 1.3), s, s * slump(0.8, 1.3));
    d.updateMatrix();
    stenar.setMatrixAt(i, d.matrix);
    stenar.setColorAt(i, farg.set(...[[0xd8f0ff], [0xffe9d0], [0xa27460], [0x77574e], [0xc98f6a]][i % 5]).multiplyScalar(slump(0.8, 1.05)));   // is och sten i olika färger
  }
  scen.add(stenar);
}

// Damm som svävar i luften
const dammGeo = new THREE.BufferGeometry();
dammGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, () => slump(-30, 30)), 3));
const damm = new THREE.Points(dammGeo, new THREE.PointsMaterial({ color: 0xffe2b0, size: 0.09, transparent: true, opacity: 0.6 }));
scen.add(damm);

// ---------- Mer fint att titta på ----------
// Berg långt borta vid horisonten
const fjarran = [[620, 120, 0.86, 1], [500, 75, 0.74, 7]].map(([radie, hojd, morkt, fro]) => {
  const pos = [], farg = [], ind = [], N = 160;
  for (let i = 0; i <= N; i++) {
    const v = i / N * VARV, x = Math.cos(v) * radie, z = Math.sin(v) * radie;
    const h = hojd * (0.45 + 0.25 * Math.sin(v * 5 + fro) + 0.18 * Math.sin(v * 13 + fro * 2) + 0.1 * Math.sin(v * 37) + 0.06 * Math.sin(v * 71 + fro));
    pos.push(x, -60, z, x, h, z);
    farg.push(1, 1, 1, morkt, morkt * 0.84, morkt * 1.05);
    if (i < N) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(farg, 3));
  g.setIndex(ind);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: DIS, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false;
  scen.add(m);
  return m;
});
// Solen med sitt sken
const solsken = [[420, 0.6], [80, 0.6]].map(([storlek, styrka]) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glansMat.map, blending: THREE.AdditiveBlending, transparent: true, opacity: styrka, fog: false, depthWrite: false }));
  s.scale.setScalar(storlek);
  s.userData.styrka = styrka;
  scen.add(s);
  return s;
});
// Strör ut många likadana saker på marken
function stro(antal, delar, plats, storlek) {
  const nat = delar.map(([geo, mat]) => new THREE.InstancedMesh(geo, mat, antal)), d = new THREE.Object3D(), platser = [];
  for (let i = 0; i < antal; i++) {
    let x, z, forsok = 0;
    do { [x, z] = plats(i); } while (++forsok < 60 && (Math.hypot(x, z + 4) < 38 || vidStora(x, z) || Math.hypot(x - GROTTA.x, z - GROTTA.z) < 9 || mark(x, z) < SJO_Y + 0.5 || Math.hypot(x, z) > VARLD || krockaVagg({ x, z }, -99, 1.5)));
    d.position.set(x, mark(x, z) - 0.1, z);
    d.rotation.set(slump(-0.15, 0.15), slump(0, 6), slump(-0.15, 0.15));
    d.scale.setScalar(slump(...storlek));
    d.updateMatrix();
    nat.forEach(n => n.setMatrixAt(i, d.matrix));
    platser.push({ x, z, r: d.scale.x });
  }
  nat.forEach(n => { n.frustumCulled = false; scen.add(n); });
  return platser;
}
// ---------- Stora isblock: på Titan är isen hård som sten ----------
const isblock = [];                                           // dem kan man inte gå igenom
{
  const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.92 + 0.12 * Math.sin(x * 2.1 + y * 3) + 0.08 * Math.sin(z * 3.3 - y);
    p.setXYZ(i, x * k, 0.35 + y * k * 0.8, z * k);
  }
  g.computeVertexNormals();
  const plats = () => { for (;;) { const x = slump(-200, 200), z = slump(-200, 200), d = -bergAvst(x, z); if (d > 2.4 && d < 5.5 && flodAvst(x, z) > 5) return [x, z]; } };
  for (const [farg, antal] of [[0xb98468, 36], [0xcdeaf8, 44]])   // sten och is
    isblock.push(...stro(antal, [[g, kantljus(new THREE.MeshPhongMaterial({ color: farg, map: bergyta, shininess: 60, specular: 0x554433 }), 0.55)]], plats, [0.7, 2]));
}
function krockaIsblock(p) {
  for (const b of isblock) {
    const dx = p.x - b.x, dz = p.z - b.z, r = b.r + 0.5, d = Math.hypot(dx, dz);
    if (d < r && d > 0) { p.x = b.x + dx / d * r; p.z = b.z + dz / d * r; }
  }
}
// ---------- Svampar: lyser på natten och går att äta ----------
const hattMat = kantljus(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x19e0c8, emissiveIntensity: 0.1 }));
const fotGeo = new THREE.CylinderGeometry(0.1, 0.17, 1, 10).translate(0, 0.5, 0), fotMat = kantljus(new THREE.MeshLambertMaterial({ color: 0xffe6d4 }));
const hattGeo = slaIhop([                                     // en rund hatt med ljusa prickar
  { geo: new THREE.SphereGeometry(0.5, 14, 6, 0, VARV, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 0.92, 0), farg: 0x22c7bd },
  { geo: new THREE.CircleGeometry(0.5, 14).rotateX(Math.PI / 2).translate(0, 0.921, 0), farg: 0xbff5e6 },
  ...[[0, 0.2], [1.3, 0.75], [2.6, 0.9], [3.9, 0.7], [5.2, 0.95]].map(([v, lut]) => ({
    geo: new THREE.SphereGeometry(0.095, 6, 4, 0, VARV, 0, Math.PI / 2).scale(1, 0.35, 1).rotateX(lut).rotateY(v).translate(Math.sin(v) * Math.sin(lut) * 0.5, 0.92 + Math.cos(lut) * 0.4, Math.cos(v) * Math.sin(lut) * 0.5), farg: 0xe9fff6 })),
]);
// ---------- Maten som växer: svampar i kanjonerna, sjögräs i sjön och malm i väggarna ----------
// Sjögräset vajar. Grafikkortet böjer bladen
const vajTid = { value: 0 };
const grasMat = kantljus(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x0c3a1c })), grasKant = grasMat.onBeforeCompile;
grasMat.onBeforeCompile = s => {
  grasKant(s);
  s.uniforms.vajTid = vajTid;
  s.vertexShader = 'uniform float vajTid;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float vajFas = 0.0;
    #ifdef USE_INSTANCING
      vajFas = instanceMatrix[3].x + instanceMatrix[3].z;
    #endif
    transformed.x += sin(vajTid * 1.3 + position.y * 1.4 + vajFas) * 0.13 * position.y;
    transformed.z += cos(vajTid * 0.9 + position.y * 1.1 + vajFas) * 0.08 * position.y;`);
};
const grasGeo = slaIhop([[0, 0, 3, 0], [0.22, 0.1, 2.3, 1.1], [-0.2, 0.14, 2.6, 2.3], [0.05, -0.24, 2, 3.6], [-0.14, -0.16, 1.6, 5]].map(([x, z, h, v], nr) => {
  const g = new THREE.PlaneGeometry(0.3, h, 2, 9).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * (1 - 0.9 * k ** 3) + 0.1 * Math.sin(k * 9 + v)); p.setZ(i, 0.25 * k * k); }   // smalnar av och krusar sig
  g.computeVertexNormals();
  return { geo: g.rotateY(v).translate(x, 0, z), farg: [0x3fc46a, 0x2f9e55, 0x6fdc7a, 0x2a8a5c, 0x55c98a][nr] };
}));
const malmMat = kantljus(new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 130, specular: 0xffffff, emissive: 0x2c1050 }), 0.6);
const malmGeo = slaIhop([                                     // en mörk sten med lila kristaller. Uppåt (y) pekar ut från väggen
  { geo: new THREE.IcosahedronGeometry(0.55, 1).scale(1.15, 0.6, 1), farg: 0x3a3048 },
  ...[[0, 0, 1.15, 0.2, 0, 0], [0.32, 0.1, 0.85, 0.16, -0.5, 0.1], [-0.32, 0.05, 0.8, 0.16, 0.55, 0], [0.05, 0.32, 0.75, 0.14, 0, 0.6], [-0.05, -0.3, 0.7, 0.14, 0.1, -0.6]].map(([x, z, h, r, lz, lx], nr) =>
    ({ geo: new THREE.ConeGeometry(r, h, 5).translate(0, h * 0.5, 0).rotateZ(lz).rotateX(lx).translate(x, 0.1, z), farg: nr % 2 ? 0xd7a2ff : 0xa55cff })),
]);
// los = storleken när den ligger i hotbaren eller på marken, mitt = hur högt upp mitten är
const MATSORTER = {
  svamp:   { namn: 'Svamp',   antal: 50, los: 1,    mitt: 0.8, delar: [[fotGeo, fotMat], [hattGeo, hattMat]], tips: 'En svamp! Skjut den till en Teleportare så äter den upp den. Bara Teleportare äter svamp!' },
  sjogras: { namn: 'Sjögräs', antal: 38 + 5 * SMASJOAR.length, los: 0.38, mitt: 1.5, delar: [[grasGeo, grasMat]], tips: 'Sjögräs! Skjut det till en Dykare så äter den upp det.' },
  malm:    { namn: 'Malm',    antal: 50, los: 0.8,  mitt: 0.5, delar: [[malmGeo, malmMat]], tips: 'Malm! Skjut den till en Nattol så äter den upp den.' },
};
const ODLADE = 8;                                             // så många plantor får plats i en trädgård, och dubbelt så många om den är uppgraderad (odling.js)
const SJO = { x: 140, z: 60 }, vaxande = [], vaxtObj = new THREE.Object3D(), UPPAT = new THREE.Vector3(0, 1, 0);
function visaVaxt(s) {                                        // vaxt: 0 = uppäten, 1 = fullvuxen
  vaxtObj.position.set(s.x, s.y, s.z);
  vaxtObj.quaternion.setFromUnitVectors(UPPAT, s.upp).multiply(new THREE.Quaternion().setFromAxisAngle(UPPAT, s.vrid));
  vaxtObj.scale.setScalar(Math.max(0.0001, s.storlek * s.vaxt));
  vaxtObj.updateMatrix();
  for (const d of MATSORTER[s.typ].bilder) { d.setMatrixAt(s.nr, vaxtObj.matrix); d.instanceMatrix.needsUpdate = true; }
}
function odla(typ, plats) {                                   // plats(nr) ger { x, y, z, storlek, upp }
  const M = MATSORTER[typ];
  M.bilder = M.delar.map(([g, m]) => new THREE.InstancedMesh(g, m, M.antal + 6 * 2 * ODLADE));   // plats för trädgårdar också
  M.bilder.forEach(d => d.instanceMatrix.array.fill(0));
  for (let nr = 0; nr < M.antal; nr++) {
    const s = { typ, nr, vrid: slump(0, 6), vaxt: 1, vanta: 0, sug: 0, upp: UPPAT, ...plats(nr) };
    vaxande.push(s);
    visaVaxt(s);
  }
  M.bilder.forEach(d => { d.frustumCulled = false; scen.add(d); });
}
{
  let cx = 0, cz = 0;
  odla('svamp', nr => {
    if (nr % 5 === 0) do { cx = slump(-205, 205); cz = slump(-205, 205); } while (bergAvst(cx, cz) > -4 || vidStora(cx, cz, 24) || Math.hypot(cx, cz + 4) < 50 || mark(cx, cz) < SJO_Y + 0.5);
    const p = { x: cx + slump(-4, 4), z: cz + slump(-4, 4) };
    krockaVagg(p, 0, 1);
    return { ...p, y: mark(p.x, p.z) - 0.08, storlek: slump(0.7, 1.7) };
  });
  const langtIfran = (typ, x, z, r) => vaxande.every(s => s.typ !== typ || Math.hypot(s.x - x, s.z - z) > r);
  odla('sjogras', nr => {                                     // 38 på sjöns botten och 5 i varje liten sjö
    for (;;) {
      if (nr >= 38) {
        const [a, b, r] = SMASJOAR[Math.floor((nr - 38) / 5)], v = slump(0, VARV), l = Math.sqrt(Math.random()) * r * 0.6, x = a + Math.cos(v) * l, z = b + Math.sin(v) * l, y = mark(x, z);
        if (y < SJO_Y - 2.6 && langtIfran('sjogras', x, z, 1.8)) return { x, y: y - 0.1, z, storlek: Math.min(slump(0.9, 1.5), (SJO_Y - y - 0.5) / 3) };
        continue;
      }
      const v = slump(0, VARV), r = Math.sqrt(Math.random()) * 38, x = SJO.x + Math.cos(v) * r, z = SJO.z + Math.sin(v) * r, y = mark(x, z);
      if (y < SJO_Y - 3.5 && bergAvst(x, z) < -1 && langtIfran('sjogras', x, z, 3)) return { x, y: y - 0.1, z, storlek: Math.min(slump(0.9, 1.6), (SJO_Y - y - 0.5) / 3) };
    }
  });
  odla('malm', () => {                                        // sticker ut från bergväggarna
    for (;;) {
      const p = { x: slump(-205, 205), z: slump(-205, 205) }, e = 0.4;
      if (Math.abs(bergAvst(p.x, p.z)) > 3) continue;
      const lut = () => { const gx = bergAvst(p.x + e, p.z) - bergAvst(p.x - e, p.z), gz = bergAvst(p.x, p.z + e) - bergAvst(p.x, p.z - e), g = Math.hypot(gx, gz) || 1; return [gx / g, gz / g]; };
      for (let i = 0; i < 4; i++) { const [gx, gz] = lut(), d = 1.1 - bergAvst(p.x, p.z); p.x += gx * d; p.z += gz * d; }
      const [gx, gz] = lut(), y = mark(p.x, p.z), hojd = y - mark(p.x - gx * 3, p.z - gz * 3);
      if (Math.abs(bergAvst(p.x, p.z) - 1.1) > 0.2 || hojd < 1 || hojd > 4.5 || y < SJO_Y + 1 || Math.hypot(p.x, p.z + 4) < 50 || Math.hypot(p.x, p.z) > VARLD - 15 || !langtIfran('malm', p.x, p.z, 9)) continue;
      const upp = new THREE.Vector3(mark(p.x - e, p.z) - mark(p.x + e, p.z), 2 * e, mark(p.x, p.z - e) - mark(p.x, p.z + e)).normalize();
      return { ...p, y, storlek: slump(1, 1.6), upp };
    }
  });
}
const svampar = vaxande.filter(s => s.typ === 'svamp'), sjogras = vaxande.filter(s => s.typ === 'sjogras');
// Iskristaller i små grupper överallt
stro(150, [[slaIhop([[0, 0, 2.2, 0.36, 0], [0.42, 0.1, 1.4, 0.26, -0.35], [-0.36, 0.2, 1.2, 0.24, 0.4], [0.05, -0.38, 1, 0.22, 0.1]].map(([x, z, h, r, lut]) =>
  ({ geo: new THREE.ConeGeometry(r, h, 5).translate(0, h * 0.42, 0).rotateZ(lut).translate(x, 0, z), farg: 0xbfe8ff }))),
  new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x1d4a66, shininess: 120, flatShading: true })]],
  () => { for (;;) { const x = slump(-200, 200), z = slump(-200, 200), d = -bergAvst(x, z); if (d > 1.8 && d < 8) return [x, z]; } }, [0.4, 1.3]);
// Iskristaller vid isberget
stro(90, [[new THREE.ConeGeometry(0.6, 3.4, 5).translate(0, 1.4, 0), new THREE.MeshPhongMaterial({ color: 0xbfe8ff, emissive: 0x1d4a66, shininess: 120, flatShading: true })]],
  () => { const v = slump(0, VARV), r = slump(14, 68); return [-140 + Math.cos(v) * r, 60 + Math.sin(v) * r]; }, [0.5, 1.9]);
// ---------- Rymdskeppet som du kan gå in i ----------
const SKEPP = { x: 15, z: 25, radie: 4.5, golv: 0.6, dorr: Math.atan2(-15, -5) };   // dorr = åt vilket håll dörren pekar
// Räknar om till skeppets egna koordinater, där dörren är framåt (z)
const tillSkepp = (x, z) => { const dx = x - SKEPP.x, dz = z - SKEPP.z, c = Math.cos(SKEPP.dorr), s = Math.sin(SKEPP.dorr); return [dx * c - dz * s, dx * s + dz * c]; };
const franSkepp = (a, b) => { const c = Math.cos(SKEPP.dorr), s = Math.sin(SKEPP.dorr); return [SKEPP.x + a * c + b * s, SKEPP.z - a * s + b * c]; };
const SANG = franSkepp(-1.9, -1.9);
function skeppsgolv(x, z) {
  const [a, b] = tillSkepp(x, z);
  if (Math.hypot(a, b) < SKEPP.radie) return SKEPP.golv;
  return Math.abs(a) < 1.3 && b > 0 && b < 7.4 ? SKEPP.golv * (7.4 - b) / 3 : -99;   // rampen
}
let iSkeppet = false;
function krockaSkepp(s) {
  const [a, b] = tillSkepp(s.x, s.z), r = Math.hypot(a, b) || 1;
  if (r > 7) { iSkeppet = false; return; }
  if (Math.abs(a) < 1 && b > 0) { iSkeppet = r < SKEPP.radie; }                       // i dörren
  else {
    const ny = iSkeppet ? Math.min(r, 3.9) : Math.max(r, 5.1);
    [s.x, s.z] = franSkepp(a / r * ny, b / r * ny);
  }
  if (iSkeppet && s.y > 1.6) { s.y = 1.6; s.vy = Math.min(0, s.vy); }                 // taket
}
{
  const skepp = new THREE.Group(), DORR = 0.29;
  const yta = ritaYta(256, (x, y) => {                        // plåtar med skarvar och repor
    const skarv = (x * 12) % 1 < 0.03 || (y * 6) % 1 < 0.025 ? 0.55 : 1, k = skarv * (0.82 + 0.25 * lagerbrus(x, y, 6, 6, 5));
    return [238 * k, 232 * k, 222 * k];
  });
  yta.encoding = THREE.sRGBEncoding;
  const plat = new THREE.MeshPhongMaterial({ map: yta, shininess: 70, specular: 0x555555, side: THREE.DoubleSide });
  const rod = new THREE.MeshPhongMaterial({ color: 0xb8301c, shininess: 90, specular: 0x666666, side: THREE.DoubleSide });
  const metall = new THREE.MeshPhongMaterial({ color: 0x3b4148, shininess: 90, specular: 0x888888, side: THREE.DoubleSide });
  const matta = new THREE.MeshLambertMaterial({ color: 0x5a6068, side: THREE.DoubleSide });
  const lyser = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
  const del = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); skepp.add(m); return m; };
  const svarv = (punkter, mat, a = 0, l = VARV) => del(new THREE.LatheGeometry(punkter.map(p => new THREE.Vector2(...p)), 48, a, l), mat);
  svarv([[3.9, 0.35], [4.3, 0.6], [4.5, 1.6], [4.55, 3.4]], plat, DORR, VARV - 2 * DORR);                // väggen med ett hål för dörren
  svarv([[4.55, 3.4], [4.5, 5], [4.1, 7.2], [3.3, 9.4], [2.3, 11.2]], plat);
  svarv([[2.32, 11.2], [1.3, 12.7], [0.35, 13.9], [0, 14.1]], rod);
  svarv([[4.58, 3.4], [4.62, 3.65], [4.56, 3.9]], rod);
  svarv([[3.2, -0.3], [3.6, 0.2], [3.95, 0.45]], metall);
  del(new THREE.CylinderGeometry(4.35, 4.35, 0.15, 48), matta, 0, SKEPP.golv - 0.075);                   // golv och tak
  del(new THREE.CylinderGeometry(4.5, 4.5, 0.1, 48), plat, 0, 3.55);
  del(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 32), lyser, 0, 3.47);
  const ramp = del(new THREE.BoxGeometry(2.5, 0.12, 3.1), metall, 0, SKEPP.golv / 2 - 0.06, 5.9);
  ramp.rotation.x = Math.atan2(SKEPP.golv, 3);
  for (const s of [-1, 1]) { del(new THREE.BoxGeometry(0.16, 2.9, 0.4), rod, s * 1.36, 2, 4.3); del(new THREE.BoxGeometry(0.05, 2.5, 0.06), lyser, s * 1.26, 1.9, 4.5); }
  del(new THREE.BoxGeometry(2.9, 0.18, 0.4), rod, 0, 3.4, 4.3);
  for (const v of [1.5, 3.14, 4.78]) {                        // fenor
    const fena = new THREE.Shape([[0, 0], [2.6, -2.8], [2.6, -1.1], [0, 3.6]].map(p => new THREE.Vector2(...p)));
    const m = del(new THREE.ExtrudeGeometry(fena, { depth: 0.25, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), rod, Math.sin(v) * 4.4, 2.8, Math.cos(v) * 4.4);
    m.rotation.y = v - Math.PI / 2;
  }
  for (const v of [0, 2.1, 4.2]) {                            // runda fönster
    const m = del(new THREE.SphereGeometry(0.62, 24, 14), new THREE.MeshPhongMaterial({ color: 0x0f2c3c, emissive: 0x0a2a3a, shininess: 200, specular: 0xffffff }), Math.sin(v) * 4.3, 5.9, Math.cos(v) * 4.3);
    m.scale.set(1, 1, 0.3);
    m.rotation.y = v;
    const k = del(new THREE.TorusGeometry(0.66, 0.1, 10, 32), metall, Math.sin(v) * 4.38, 5.9, Math.cos(v) * 4.38);
    k.rotation.y = v;
  }
  // Sängen och datorn byggs i dator.js
  skepp.position.set(SKEPP.x, 0, SKEPP.z);
  skepp.rotation.y = SKEPP.dorr;
  SKEPP.grupp = skepp;
  scen.add(skepp);
  lampor.push(new THREE.Vector3(SKEPP.x, 3, SKEPP.z));
}
// Sova: skärmen blir svart och tiden hoppar fram
let sover = 0;
const vidSangen = () => iSkeppet && Math.hypot(spelare.x - SANG[0], spelare.z - SANG[1]) < 2.3;
const arDag = () => klocka % (INSTALLNINGAR.dagLangd + INSTALLNINGAR.nattLangd) < INSTALLNINGAR.dagLangd;
function sov() {
  if (sover > 0 || tranar) return;
  sover = 3;
  $('somn').style.opacity = 1;
  melodi([523, 440, 349, 262]);
}
function uppdateraSomn(dt) {
  if (sover <= 0) return;
  const fore = sover;
  sover -= dt;
  if (fore > 1.5 && sover <= 1.5) {
    const { dagLangd, nattLangd } = INSTALLNINGAR, helt = dagLangd + nattLangd, dygn = Math.floor(klocka / helt) * helt;
    klocka = arDag() ? dygn + dagLangd : dygn + helt;
    $('somn').style.opacity = 0;
    prata(arDag() ? 'God morgon! Nu är det en ny dag.' : 'Du vaknade mitt i natten. Akta dig för nattaliens!', 5);
  }
}
// Jord som sprutar när något kryper upp eller landar
const rundPrick = ritaYta(32, (x, y) => [255, 255, 255, Math.hypot(x - 0.5, y - 0.5) < 0.46 ? 255 : 0]);
const KORN = 360, kornFart = Array.from({ length: KORN }, () => new THREE.Vector3()), kornLiv = new Float32Array(KORN);
const kornGeo = new THREE.BufferGeometry();
kornGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(KORN * 3).fill(-999), 3));
kornGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(KORN * 3), 3));
const korn = new THREE.Points(kornGeo, new THREE.PointsMaterial({ vertexColors: true, size: 0.38, map: rundPrick, transparent: true, alphaTest: 0.4 }));
korn.frustumCulled = false;
scen.add(korn);
let nastaKorn = 0;
const kornFarg = new THREE.Color();
function jordsprut(x, y, z, antal = 16, farg = 0xc2a08a, kraft = 1) {
  if (Math.hypot(x - kamera.position.x, z - kamera.position.z) > 75) return;   // för långt bort för att synas
  kornFarg.set(farg);
  for (let i = 0; i < antal; i++) {
    const n = nastaKorn = (nastaKorn + 1) % KORN, v = slump(0, VARV);
    kornGeo.attributes.position.setXYZ(n, x + Math.cos(v) * 0.5, y + 0.1, z + Math.sin(v) * 0.5);
    kornGeo.attributes.color.setXYZ(n, kornFarg.r, kornFarg.g, kornFarg.b);
    kornFart[n].set(Math.cos(v) * slump(1, 3) * kraft, slump(3, 6) * kraft, Math.sin(v) * slump(1, 3) * kraft);
    kornLiv[n] = slump(0.6, 1.1);
  }
  kornGeo.attributes.color.needsUpdate = true;
}
function uppdateraOmgivning(dt, tid) {
  const p = kornGeo.attributes.position, k = kamera.position;
  for (let n = 0; n < KORN; n++) {
    if (kornLiv[n] <= 0) continue;
    kornLiv[n] -= dt;
    kornFart[n].y -= 9 * dt;
    if (kornLiv[n] <= 0) p.setY(n, -999);
    else p.setXYZ(n, p.getX(n) + kornFart[n].x * dt, p.getY(n) + kornFart[n].y * dt, p.getZ(n) + kornFart[n].z * dt);
  }
  p.needsUpdate = true;
  fjarran.forEach(m => { m.position.set(k.x, 0, k.z); m.material.color.copy(scen.background); });
  solsken.forEach(s => { s.position.copy(k).addScaledVector(SOLRIKTNING, 720); s.material.opacity = s.userData.styrka * (1 - morker); s.visible = morker < 0.99; });
  hattMat.emissiveIntensity = 0.1 + morker * (0.6 + 0.15 * Math.sin(tid * 2));
  smasjoar.forEach((m, i) => { m.position.y = SJO_Y + 0.05 * Math.sin(tid * 1.1 + i); });
  if (Math.hypot(k.x - 140, k.z - 60) < 190) {               // vågor på metansjön
    const v = sjoGeo.attributes.position;
    const n = sjoGeo.attributes.normal;
    for (let i = 0; i < v.count; i++) {
      const a = v.getX(i) * 0.35 + tid * 1.3, b = v.getZ(i) * 0.5 - tid * 1.1;
      v.setY(i, 0.14 * Math.sin(a) + 0.1 * Math.sin(b));
      n.setXYZ(i, -0.05 * Math.cos(a), 1, -0.05 * Math.cos(b));
    }
    v.needsUpdate = n.needsUpdate = true;
  }
}

// ---------- Basen: de magiska magnetfälten ----------
// Platserna där man kan bygga [x, z]. Den första är byggd från början.
const TOMTER = [[0, 0], [-20, 0], [20, 0], [-20, -23], [0, -23], [20, -23], ...STORA];
let antonHjalpt = 0;                                          // så många gånger du har hjälpt MR. Anton (dator.js)
const lastFalt = f => f.s > 1 && antonHjalpt < 3;
const VANING_Y = 5.5, GOLV2 = 6.78;                           // övervåningens höjd och storlek
const faltMat = new THREE.ShaderMaterial({                    // lyser starkare i kanterna, som en såpbubbla
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { puls: { value: 0 } },
  vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 n; varying vec3 v; uniform float puls; void main() { float k = 1.0 - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(0.45, 0.96, 0.9, 0.07 + puls + 0.6 * k * k * k); }',
});
const turkos = new THREE.MeshBasicMaterial({ color: 0x7ff5e6 });
const kantMat = new THREE.MeshBasicMaterial({ color: 0x7ff5e6, transparent: true, opacity: 0.8 });
const golvMat = new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x16323c, shininess: 50, map: (() => {   // plattor av metall med lysande fogar
  const y = ritaYta(256, (x, y) => {
    const a = (x * 2) % 1, b = (y * 2) % 1, k = Math.min(a, 1 - a, b, 1 - b), ton = ((x * 2 | 0) + (y * 2 | 0)) % 2 ? 1 : 0.88;
    if (k < 0.018) return [110, 235, 225];
    if (k < 0.05) return [38, 62, 78];
    const skruv = Math.hypot(Math.min(a, 1 - a) - 0.11, Math.min(b, 1 - b) - 0.11) < 0.022, n = (0.94 + 0.1 * Math.random()) * ton * (k < 0.065 ? 1.25 : 1);
    return skruv ? [170, 190, 200] : [84 * n, 122 * n, 142 * n];
  });
  y.encoding = THREE.sRGBEncoding;
  y.wrapS = y.wrapT = THREE.RepeatWrapping;
  y.repeat.set(0.25, 0.25);
  y.anisotropy = 4;
  return y;
})() });
const golvForm = (() => {                                     // ett tjockt runt golv med hål för ljushissen
  const f = new THREE.Shape().absarc(0, 0, GOLV2, 0, VARV), hal = new THREE.Path().absarc(5.2, 0, 1.25, 0, VARV, true);
  f.holes.push(hal);
  return new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2).translate(0, -0.2, 0);
})();
const hissMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });

const morkMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: (() => {   // en liten natthimmel
  const stjarna = Array.from({ length: 70 }, () => [Math.random(), Math.random() * 0.9, slump(0.003, 0.007)]);
  const y = ritaYta(256, (x, y) => { const s = stjarna.some(([a, b, r]) => Math.hypot((x - a) * 2, y - b) < r); return s ? [255, 244, 190, 255] : [22, 12, 52, 145]; });
  y.encoding = THREE.sRGBEncoding;
  return y;
})() });
const falten = TOMTER.map(([x, z, s = 1]) => {                // s = hur stort det är
  const r = KUPOL * s, fram = r + 2.2;
  const plats = new THREE.Group(), hus = new THREE.Group(), kant = new THREE.Group(), ovan = new THREE.Group();
  plats.position.set(x, 0, z);
  const skal = new THREE.Group();                             // kupolen och dess ringar
  skal.add(new THREE.Mesh(new THREE.SphereGeometry(KUPOL, 40, 20, 0, VARV, 0, Math.PI / 2), faltMat));
  const morker = new THREE.Mesh(new THREE.SphereGeometry(KUPOL * 0.985, 32, 14, 0, VARV, 0, Math.PI / 2), morkMat);
  morker.visible = false;
  skal.add(morker);
  const ringar = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(KUPOL + 0.1, 0.08, 8, 48, Math.PI), turkos);
    skal.add(r);
    return r;
  });
  const fot = new THREE.Mesh(new THREE.TorusGeometry(KUPOL + 0.1, 0.14, 8, 64).rotateX(Math.PI / 2), turkos);
  // Övervåningen: ett golv och en ljushiss
  const golv = new THREE.Mesh(golvForm, golvMat);
  const golvkant = new THREE.Mesh(new THREE.TorusGeometry(GOLV2, 0.09, 8, 56).rotateX(Math.PI / 2), turkos);
  golv.position.y = golvkant.position.y = VANING_Y;
  const hiss = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, VANING_Y, 20, 1, true), hissMat);
  hiss.position.set(5.2, VANING_Y / 2, 0);
  const lucka = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28).rotateX(-Math.PI / 2), hissMat), luckring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.07, 8, 32).rotateX(Math.PI / 2), turkos);
  lucka.position.set(5.2, VANING_Y, 0);
  luckring.position.set(5.2, VANING_Y, 0);
  ovan.add(golv, golvkant, hiss, lucka, luckring);
  hus.add(skal, fot, ovan);
  skal.scale.setScalar(s);
  fot.scale.set(s, 1, s);
  ovan.scale.set(s, 1, s);
  kant.scale.set(s, 1, s);
  // Streckad kant som visar en tom plats
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(KUPOL, 0.13, 6, 6, VARV / 30).rotateX(Math.PI / 2), kantMat);
    s.rotation.y = i * VARV / 16;
    s.position.y = 0.1;
    kant.add(s);
  }
  for (const [b, d] of [[3, 0.6], [0.6, 3]]) {                // ett plus i mitten
    const s = new THREE.Mesh(new THREE.BoxGeometry(b, 0.05, d), kantMat);
    s.position.y = 0.08;
    kant.add(s);
  }
  // Knappen man trycker på
  const pelarfot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.1, 12), new THREE.MeshPhongMaterial({ color: 0x4a5563 }));
  const knapp = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.18, 20), new THREE.MeshPhongMaterial({ color: 0x22cc66, emissive: 0x117733 }));
  pelarfot.position.set(0, 0.55, fram);
  knapp.position.set(0, 1.18, fram);
  const duk = document.createElement('canvas');
  duk.width = 512; duk.height = 128;
  const skylt = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(duk), transparent: true, depthWrite: false }));
  skylt.position.set(0, 2.3, fram);
  skylt.scale.set(3.6, 0.9, 1);
  plats.add(hus, kant, pelarfot, knapp, skylt);
  scen.add(plats);
  return { x, z, s, r, knappX: x, knappZ: z + fram, niva: 0, vaxer: 1, hojd: 1, mork: false, morker, hus, kant, ovan, skal, ringar, knapp, skylt, duk };
});
const knapptext = f => lastFalt(f) ? T('MR. Anton: {n}/3', antonHjalpt) : T(f.niva ? 'Ändra magnetfältet' : f.odling ? 'Ändra trädgården' : f.forrad ? 'Öppna förrådet' : 'Bygg');
function sattNiva(f, niva) {                                  // 0 = tom plats, 1 = magnetfält, 2 = med övervåning
  f.niva = niva;
  f.vaxer = 0;
  f.hus.visible = niva > 0;
  const byggd = niva > 0 || !!f.odling || !!f.forrad;         // magnetfält, trädgård eller förråd
  f.kant.visible = !byggd;
  f.ovan.visible = niva > 1;
  f.knapp.material.color.set(byggd ? 0xffb13d : lastFalt(f) ? 0x8a8f96 : 0x22cc66);
  f.knapp.material.emissive.set(byggd ? 0x885010 : lastFalt(f) ? 0x222222 : 0x117733);
  if (niva < 2) f.skal.scale.y = f.s;
  if (byggd && !f.lampa) lampor.push(f.lampa = new THREE.Vector3(f.x, 6, f.z));
  if (!byggd && f.lampa) { lampor.splice(lampor.indexOf(f.lampa), 1); f.lampa = null; }
  ritaSkylt(f);
}
function ritaSkylt(f) {
  const c = f.duk.getContext('2d');
  c.clearRect(0, 0, 512, 128);
  c.fillStyle = '#1c0d06d0';
  c.fillRect(0, 14, 512, 100);
  c.fillStyle = f.niva || f.odling || f.forrad ? '#ffcf6b' : '#7dffb0';
  const text = knapptext(f), stil = px => `bold ${px}px Trebuchet MS, sans-serif`;
  c.font = stil(52);
  c.font = stil(Math.min(52, Math.floor(52 * 480 / c.measureText(text).width)));   // långa ord blir mindre så de får plats
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 256, 66);
  f.skylt.material.map.needsUpdate = true;
}
falten.forEach((f, i) => { sattNiva(f, i === 0 ? 1 : 0); f.vaxer = 1; });

// Vilken sorts alien bor på våningen? Bara en sort får plats på varje våning
function sortPa(f, vaning) {
  const a = aliens.find(a => a.falt === f && a.vaning === vaning && (a.lage === 'flyger' || a.lage === 'hemma'));
  return a ? a.sortnamn : null;
}
const knappNara = () => falten.find(f => f.vaxer >= 1 && Math.hypot(f.knappX - spelare.x, f.knappZ - spelare.z) < 3.5);
let faltmeny = null;                                          // magnetfältet du ändrar just nu (menyn finns i meny.js)
function tryckKnapp() {                                       // öppnar menyn där du bygger, uppgraderar och tar bort
  const maskin = maskinNara();                                // maskinerna i labbet (experiment.js)
  if (maskin) { anvandMaskin(maskin); return true; }
  const f = knappNara();
  if (!f) return false;
  oppnaFaltmeny(f);
  return true;
}
function byggUt(f) {
  sattNiva(f, f.niva + 1);
  melodi([330, 440, 554, 659]);
  prata(f.niva === 1 ? 'Ett nytt magnetfält! Här kan en ny sorts aliens bo.' : 'En övervåning! De som bor där uppe kan inte åka ner. Ställ dig i ljushissen för att åka upp.', 6);
}
// Uppgraderingen som gör ett magnetfält mörkt inuti, så att Nattol kan bo där på dagen
function sattMorkt(f, mork) { f.mork = mork; f.morker.visible = mork; }
// Tar bort övervåningen (niva = 1) eller hela magnetfältet (niva = 0). De som bodde där hamnar i hotbaren
function rivNer(f, niva) {
  let inne = 0, ute = 0;
  for (const a of aliens) {
    if (a.falt !== f || a.vaning < niva || (a.lage !== 'hemma' && a.lage !== 'flyger')) continue;
    a.falt = null;
    Object.assign(a, { tp: 0, dyk: 0, dykHopp: 0, volt: 0, stotX: 0, stotZ: 0 });
    visaKulle(a, 0, 0);
    a.ljus = 0;
    a.bubbla.visible = false;
    a.g.rotation.set(0, 0, 0);
    if (laggIHotbar(a.sortnamn)) { a.lage = 'hotbar'; a.g.visible = false; inne++; continue; }
    const p = a.g.position;                                   // fullt: den hoppar ut och blir fri
    p.x = f.x + slump(-4, 4);
    p.z = f.z + f.r + slump(3, 6);
    p.y = mark(p.x, p.z);
    a.g.scale.setScalar(a.sort.storlek);
    Object.assign(a, { lage: 'fri', hojd: 0, vy: 0, paus: 1, hemX: p.x, hemZ: p.z });
    ute++;
  }
  if (niva === 0) sattMorkt(f, false);
  if (niva === 0 && f.robot) bytRobot(f);                     // 6-79 följer med (forrad.js)
  sattNiva(f, niva);
  jordsprut(f.x, 1, f.z, 40, 0x7ff5e6, 1.5);
  melodi([554, 440, 330]);
  visaUppdrag();
  prata(ute ? 'Borttaget! Hotbaren blev full, så några aliens hoppade ut.' : inne ? 'Borttaget! Dina aliens ligger i hotbaren.' : 'Borttaget!', 4);
}
function bytMorkt(f) {
  sattMorkt(f, !f.mork);
  melodi(f.mork ? [440, 330, 220] : [330, 440, 554]);
  if (f.mork) prata('Nu är det mörkt i magnetfältet! Här trivs Nattol.', 4);
}
function uppdateraFalt(dt, tid) {
  faltMat.uniforms.puls.value = 0.03 + Math.sin(tid * 2) * 0.02;
  kantMat.opacity = 0.6 + Math.sin(tid * 3) * 0.3;
  hissMat.opacity = 0.25 + Math.sin(tid * 5) * 0.1;
  for (const f of falten) {
    f.vaxer = Math.min(1, f.vaxer + dt * 1.2);
    if (f.niva === 1) f.hus.scale.setScalar(0.05 + 0.95 * mjuk(0, 1, f.vaxer));
    if (f.niva === 2) { f.hus.scale.setScalar(1); f.skal.scale.y = f.s * (1 + 0.3 * mjuk(0, 1, f.vaxer)); }
    f.knapp.position.y = 1.18 - 0.09 * (1 - f.vaxer);
    f.ringar.forEach((r, i) => { r.rotation.y = tid * 0.4 + i * Math.PI / 3; });
  }
}

// Dammsugaren: du har den på ryggen och håller i slangen
const munstycke = new THREE.Group();
{
  const mork = new THREE.MeshPhongMaterial({ color: 0x39434f, shininess: 50 });
  const gul = new THREE.MeshPhongMaterial({ color: 0xffc22e, shininess: 70 });
  const ljus = new THREE.MeshPhongMaterial({ color: 0x7ff5e6, emissive: 0x2a8a80 });
  const ror = (r1, r2, langd, z, mat, oppen = false) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, langd, 24, 1, oppen).rotateX(-Math.PI / 2), mat);
    m.position.z = z;
    munstycke.add(m);
  };
  const insida = new THREE.MeshBasicMaterial({ color: 0x14181d, side: THREE.BackSide });
  ror(0.15, 0.06, 0.2, -0.2, gul, true);           // tratten längst fram
  ror(0.148, 0.058, 0.2, -0.2, insida, true);
  ror(0.06, 0.06, 0.34, 0.06, mork);
  ror(0.068, 0.068, 0.05, -0.04, ljus);
  const kant = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.014, 10, 32), ljus);
  kant.position.z = -0.3;
  munstycke.add(kant);
  // Slangen går ner under handen och bak till ryggen
  const kurva = new THREE.CatmullRomCurve3([[0, 0, 0.2], [0, -0.04, 0.3], [0.01, -0.16, 0.37], [0.04, -0.32, 0.42], [0.1, -0.6, 0.5]].map(p => new THREE.Vector3(...p)));
  munstycke.add(new THREE.Mesh(new THREE.TubeGeometry(kurva, 40, 0.05, 12), mork));
  for (let i = 0; i < 26; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 18), gul);
    r.position.copy(kurva.getPointAt(i / 26));
    r.lookAt(r.position.clone().add(kurva.getTangentAt(i / 26)));
    munstycke.add(r);
  }
}
// Din hand: en rymdhandske som håller om röret, gjuten i ett stycke (former.js)
{
  const tyg = kantljus(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x2a2a2a }), 0.22);
  const metall = new THREE.MeshPhongMaterial({ color: 0xaab2ba, shininess: 110, specular: 0xffffff });
  // Fingrarna går från knogarna till höger, under röret och upp på vänster sida
  const punkt = (v, r, z) => [Math.cos(v) * r, Math.sin(v) * r, z];
  const fingrar = [[-0.03, 0.0262, -0.12, 0], [0.024, 0.0275, -0.16, 0.05], [0.078, 0.0262, -0.25, 0.02], [0.127, 0.0225, -0.4, -0.12]].map(([z, r, v, mer]) => {
    const a = punkt(v, 0.102, z), b = punkt(v - 1.2, 0.101, z - 0.008), c = punkt(v - 2.15, 0.09, z - 0.008), d = punkt(v - 2.95 - mer, 0.083, z - 0.004);
    return { z, r, leder: [a, b, c], delar: [kapsel(a, b, r * 1.12, r), kapsel(b, c, r, r * 0.94), kapsel(c, d, r * 0.95, r * 0.84)] };
  });
  const HANDLED = [0.155, -0.085, 0.27];
  const flata = [...fingrar.map(f => kapsel(f.leder[0], [0.135 - f.z * 0.05, -0.05 - f.z * 0.12, 0.215], f.r * 1.12, 0.036)), kapsel([0.13, -0.06, 0.2], HANDLED, 0.05, 0.05)];
  const tumme = [kapsel([0.118, -0.02, 0.19], [0.088, 0.066, 0.105], 0.04, 0.0315), kapsel([0.088, 0.066, 0.105], [0.036, 0.094, 0.038], 0.031, 0.0265), kapsel([0.036, 0.094, 0.038], [-0.012, 0.089, -0.012], 0.0265, 0.021)];
  const arm = kapsel(HANDLED, [0.4, -0.31, 0.62], 0.066, 0.092);
  const leder = [...fingrar.flatMap(f => f.leder.slice(1)), [0.036, 0.094, 0.038]], knogar = fingrar.map(f => f.leder[0]);
  const form = (x, y, z) => {
    let p = 9, f = 9;
    for (let i = 0; i < flata.length; i++) p = ihop(p, flata[i](x, y, z), 0.022);
    for (let i = 0, delar; i < 4; i++) f = ihop(f, (delar = fingrar[i].delar) && ihop(ihop(delar[0](x, y, z), delar[1](x, y, z), 0.008), delar[2](x, y, z), 0.008), 0.004);
    const t = ihop(ihop(tumme[0](x, y, z), tumme[1](x, y, z), 0.014), tumme[2](x, y, z), 0.01);
    let d = ihop(ihop(p, f, 0.018), t, 0.02);
    const vid = d < 0.02 ? narmast(x, y, z, leder) : 1;
    if (vid < 0.05) d -= 0.0022 * Math.exp(-((vid / 0.03) ** 4)) * Math.sin((z > 0.15 ? z : Math.atan2(y, x)) * 75);   // veck vid lederna
    return Math.max(d, 0.0575 - Math.sqrt(x * x + y * y));            // röret får plats inuti handen
  };
  const TYG = new THREE.Color(0xc9c8c4), GUMMI = new THREE.Color(0xe8701c), LJUS = new THREE.Color(0xe4dfd5), SMUTS = new THREE.Color(0x8a664f), c = new THREE.Color();
  const flack = (x, y, z) => brus((x + z * 0.7) * 14 + 8, (y + z * 0.5) * 14 + 8, 64, 64), vav = (x, y, z) => 0.95 + 0.05 * Math.sin((x + z) * 620) * Math.sin((y - z) * 620);
  const toppar = [...fingrar.map(f => f.delar[2]), tumme[2]], bortom = [...fingrar.map(f => f.leder[2]), [0.036, 0.094, 0.038]];
  const hand = gjut(form, [-0.14, -0.15, -0.075], [0.225, 0.13, 0.3], 0.0058, (x, y, z) => {
    const gummi = minst(toppar, x, y, z) < 0.003 && narmast(x, y, z, bortom) > 0.024, knoge = narmast(x, y, z, knogar) < 0.041 && Math.hypot(x, y) > 0.112;
    c.copy(gummi || knoge ? GUMMI : TYG);
    return c.multiplyScalar((0.82 + 0.3 * flack(x, y, z)) * vav(x, y, z)).lerp(SMUTS, 0.22 * flack(z, x, y));
  }, 0.024);
  munstycke.add(new THREE.Mesh(hand, tyg));
  const riktning = new THREE.Vector3(0.245, -0.225, 0.35).normalize();
  const arml = (x, y, z) => (x - HANDLED[0]) * riktning.x + (y - HANDLED[1]) * riktning.y + (z - HANDLED[2]) * riktning.z;   // hur långt ner på armen
  const arma = gjut((x, y, z) => { const l = arml(x, y, z); return Math.max(arm(x, y, z) + 0.0045 * Math.sin(l * 88 + 2.5 * Math.sin(x * 30 + y * 22) + 5 * flack(x, y, z)) * mjuk(0.05, 0.1, l), 0.035 - l); }, [0.06, -0.43, 0.2], [0.51, 0, 0.72], 0.01,
    (x, y, z) => { const l = arml(x, y, z); return c.copy(l > 0.16 && l < 0.185 ? GUMMI : LJUS).multiplyScalar((0.84 + 0.24 * flack(x, y, z)) * vav(x, y, z)); }, 0.04);
  munstycke.add(new THREE.Mesh(arma, tyg));
  for (const [l, r, tjock] of [[0.03, 0.066, 0.011], [0.05, 0.068, 0.008]]) {   // låsringen mellan handske och dräkt
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tjock, 12, 40), metall);
    m.position.set(...HANDLED).addScaledVector(riktning, l);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), riktning);
    munstycke.add(m);
  }
}
munstycke.position.set(0.34, -0.27, -0.75);
munstycke.rotation.set(0.06, 0.12, 0);
kamera.add(munstycke);

// Luftvirveln som sugs in i munstycket
const VIRVEL = 220;
const virvelGeo = new THREE.BufferGeometry();
virvelGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(VIRVEL * 3), 3));
const virvel = new THREE.Points(virvelGeo, new THREE.PointsMaterial({ color: 0xf2ffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
virvel.frustumCulled = false;
virvel.visible = false;
scen.add(virvel);
function ritaVirvel(start, slut, tid) {
  const fram = slut.clone().sub(start), langd = fram.length();
  fram.normalize();
  const sida = new THREE.Vector3().crossVectors(fram, new THREE.Vector3(0, 1, 0)).normalize();
  const upp = new THREE.Vector3().crossVectors(sida, fram);
  const p = virvelGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < VIRVEL; i++) {
    const t = 1 - (tid * 1.6 + i * 0.618) % 1;                 // 1 = långt bort, 0 = i munstycket
    const vinkel = i * 2.4 + t * 9 + tid * 8, r = 0.08 + t * 1.2;
    v.copy(start).addScaledVector(fram, t * langd).addScaledVector(sida, Math.cos(vinkel) * r).addScaledVector(upp, Math.sin(vinkel) * r);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true;
}

// ---------- Aliens ----------
const aliens = [];
const skuggGeo = new THREE.CircleGeometry(0.75, 20), skuggMat = new THREE.MeshBasicMaterial({ color: 0x2a0f05, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
function uppdateraSkugga(a) {
  const p = a.g.position, hemma = a.lage === 'hemma', golv = hemma ? a.vaning * VANING_Y : mark(p.x, p.z);
  a.skugga.visible = a.dyk <= 0 && a.tp <= 0 && (hemma || (a.lage === 'fri' && golv > SJO_Y));
  if (!a.skugga.visible) return;
  a.skugga.position.set(p.x, golv + 0.07, p.z);
  const plan = hemma || Math.hypot(p.x - spelare.x, p.z - spelare.z) > 45;   // långt bort syns det inte att skuggan lutar
  const lutX = plan ? 0 : mark(p.x - 0.5, p.z) - mark(p.x + 0.5, p.z), lutZ = plan ? 0 : mark(p.x, p.z - 0.5) - mark(p.x, p.z + 0.5);
  a.skugga.lookAt(p.x + lutX, golv + 1.07, p.z + lutZ);
  a.skugga.scale.setScalar(a.sort.storlek * (hemma ? 0.7 : 1) * Math.max(0.4, 1 - (p.y - golv) * 0.12));
}
// Slår ihop många delar till en enda modell, så att datorn orkar rita många aliens
function slaIhop(delar) {
  const pos = [], nor = [], far = [], ror = [], c = new THREE.Color();
  for (const { geo, farg, toning, ror: hur = [0, 0, 0, 0] } of delar) {
    hur.length = 4;
    const g = geo.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      c.set(farg);
      if (toning) c.multiplyScalar(0.72 + 0.3 * begransa(p.getY(i), 0, 1.3)).lerp(new THREE.Color(0xffffff), 0.32 * mjuk(0.3, 0.55, p.getZ(i)) * (1 - mjuk(0.6, 1, p.getY(i))));   // ljus mage
      far.push(c.r, c.g, c.b);
      ror.push(...hur);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
  if (ror.some(v => v)) g.setAttribute('rorlig', new THREE.Float32BufferAttribute(ror, 4));   // se liv.js
  return g;
}
// Päls: hårstrån som sitter tätt på en rund kropp och hänger neråt
function pals(lista, antal, mitt, [rx, ry, rz], langd, bredd, ror) {
  const FARGER = [0xff4fa8, 0xff6fb9, 0xf23f9b, 0xff88c8, 0xe63590], NER = new THREE.Vector3(0, -1, 0), c = new THREE.Vector3(...mitt), LEDER = 3;
  for (let i = 0; i < antal; i++) {
    const h = 0.99 - 1.7 * i / antal, b = Math.sqrt(1 - h * h), v = i * 2.39996, slag = ((i * 37) % 11) / 11;      // slag = lite olika för varje strå
    const p = new THREE.Vector3(Math.cos(v) * b * rx, h * ry, Math.sin(v) * b * rz), rot = p.clone().add(c), pos = [], nor = [], index = [];
    const steg = Math.max(0.1, Math.min(langd * (0.8 + 0.45 * slag), rot.y - 0.14)) / LEDER;
    for (let j = 0; j <= LEDER; j++) {
      const n = new THREE.Vector3(p.x / rx ** 2, p.y / ry ** 2, p.z / rz ** 2).normalize();
      const at = n.y > 0 ? NER.clone().addScaledVector(n, n.y).normalize() : NER.clone(), sida = new THREE.Vector3().crossVectors(n, at).normalize(), w = bredd * [0.8, 1, 0.75, 0.06][j];
      for (const s of [-1, 0, 1]) {
        const q = p.clone().add(c).addScaledVector(sida, s * w).addScaledVector(n, s ? 0 : w * 0.6), m = n.clone().addScaledVector(sida, s * 0.8).normalize();
        pos.push(q.x, q.y, q.z);
        nor.push(m.x, m.y, m.z);
      }
      if (j < LEDER) for (const k of [0, 1]) { const a = j * 3 + k; index.push(a, a + 3, a + 1, a + 3, a + 4, a + 1); }
      p.addScaledVector(at.addScaledVector(n, 0.16 + 0.14 * slag).normalize(), steg);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setIndex(index);
    lista.push({ geo, farg: FARGER[(i * 7) % 5], ror: ror || [RORLIG.har, rot.x, rot.y, rot.z] });
  }
}
const modeller = {};
function hamtaModell(sortnamn) {
  if (modeller[sortnamn]) return modeller[sortnamn];
  const sort = ALIENSORTER[sortnamn], hud = [], detaljer = [], VIT = 0xffffff, SVART = 0x101010;
  const kula = (lista, farg, r, x, y, z, sy = 1, ror = undefined) => lista.push({ ror, geo: new THREE.SphereGeometry(r, r > 0.3 ? 18 : 10, r > 0.3 ? 12 : 7).scale(1, sy, 1).translate(x, y, z), farg, toning: lista === hud });
  const R = RORLIG, oga = (r, x, y, z, pr, px, py, pz) => { kula(detaljer, VIT, r, x, y, z, 1, [R.lock, x, y, z]); kula(detaljer, SVART, pr, px, py, pz, 1, [R.pupill, x, y, z]); };
  if (sort.slime) {                                 // en genomskinlig geléklump
    hud.push({ geo: new THREE.SphereGeometry(0.8, 26, 18, 0, VARV, 0, Math.PI * 0.62).translate(0, 0.3, 0), farg: sort.farg, toning: true });
    hud.push({ geo: new THREE.CircleGeometry(0.745, 26).rotateX(Math.PI / 2).translate(0, 0.01, 0), farg: sort.farg });
    kula(detaljer, 0x1668d8, 0.28, 0, 0.4, 0, 1, [R.bubbla, 0.07, 0, 0]);
    for (const [x, y, z, r] of [[0.35, 0.6, 0.2, 0.07], [-0.3, 0.75, 0.15, 0.05], [0.1, 0.85, -0.3, 0.06], [-0.4, 0.4, -0.25, 0.08]]) kula(detaljer, 0xc8f2ff, r, x, y, z, 1, [R.bubbla, x, y, z]);   // små bubblor
  } else if (sort.nattdjur) {                       // en svart skugga med fladdrig svans
    const profil = [[0, 0], [0.05, 0.12], [0.13, 0.35], [0.26, 0.62], [0.4, 0.95], [0.47, 1.3], [0.42, 1.62], [0.26, 1.86], [0, 1.95]].map(([r, y]) => new THREE.Vector2(r, y));
    const kropp = new THREE.LatheGeometry(profil, 18), p = kropp.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, 1 - y); p.setX(i, p.getX(i) + 0.16 * k * Math.sin(y * 9)); p.setZ(i, p.getZ(i) - 0.55 * k * k); }   // svansen böjer sig bakåt
    kropp.computeVertexNormals();
    hud.push({ geo: kropp, farg: sort.farg, ror: [R.svans, 0, 0, 0] });
    detaljer.push(...munnen(0.15, 1.15, 0, 1.34, 0.455, 0.018, 0xfff3a8, 0xfff3a8));   // ett lysande leende
    for (const s of [-1, 1]) {
      hud.push({ geo: new THREE.ConeGeometry(0.12, 0.95, 8).rotateZ(-s * 2).translate(s * 0.72, 1.08, 0.08), farg: sort.farg, ror: [R.vinge, 0, 1.08, 0.08] });      // armar som rök
      hud.push({ geo: new THREE.ConeGeometry(0.1, 0.42, 7).rotateZ(-s * 0.35).translate(s * 0.25, 1.98, 0), farg: sort.farg });                     // spetsiga öron
      detaljer.push({ geo: new THREE.SphereGeometry(0.1, 12, 8).scale(1.25, 0.7, 0.5).rotateZ(s * 0.4).translate(s * 0.18, 1.48, 0.41), farg: 0xfff3a8, ror: [R.pupill, s * 0.18, 1.48, 0.1] });   // lysande ögon
    }
  } else if (sort.groda) {                          // en blå groda
    const klump = (lista, farg, r, [bx, by, bz], x, y, z, ror = undefined) => lista.push({ ror, geo: new THREE.SphereGeometry(r, r > 0.4 ? 18 : 10, r > 0.4 ? 12 : 7).scale(bx, by, bz).translate(x, y, z), farg, toning: lista === hud });
    klump(hud, sort.farg, 0.6, [1.05, 0.72, 1.1], 0, 0.5, -0.05);      // kropp
    klump(hud, sort.farg, 0.48, [1.15, 0.72, 0.9], 0, 0.72, 0.38);     // huvud
    detaljer.push(...munnen(0.5, 0.6, 0, 1.15, 0.79, 0.025, SVART, 0x7a1f35, 0.822));   // bred mun
    for (const s of [-1, 1]) {
      kula(hud, sort.farg, 0.21, s * 0.3, 1.06, 0.4);                  // ögonen sitter högst upp
      oga(0.185, s * 0.32, 1.11, 0.49, 0.09, s * 0.34, 1.13, 0.61);
      const ben = [R.simben, s * 0.48, 0.36, -0.35], arm = [R.simarm, s * 0.4, 0.45, 0.4];
      klump(hud, sort.farg, 0.34, [0.65, 0.85, 1.15], s * 0.6, 0.36, -0.3, ben);   // bakben
      klump(hud, sort.farg, 0.24, [0.9, 0.3, 1.5], s * 0.72, 0.08, 0.02, ben);     // simfötter
      hud.push({ geo: new THREE.CylinderGeometry(0.09, 0.07, 0.5, 8).rotateZ(s * 0.25).translate(s * 0.43, 0.27, 0.45), farg: sort.farg, ror: arm });
      klump(hud, sort.farg, 0.16, [1, 0.35, 1.3], s * 0.5, 0.06, 0.58, arm);
    }
    for (const [x, y, z] of [[0.22, 0.89, -0.2], [-0.25, 0.87, -0.1], [0, 0.83, -0.42], [-0.38, 0.72, -0.35], [0.42, 0.7, -0.32]]) klump(detaljer, 0x1b3fc0, 0.11, [1, 0.5, 1], x, y, z);   // prickar
  } else {                                          // hårig, står på två ben och har ett öga på varje antenn
    const MORK = 0xb8286f;
    hud.push({ geo: new THREE.SphereGeometry(1, 18, 14).scale(0.45, 0.72, 0.41).translate(0, 1.02, 0), farg: MORK });
    pals(hud, 400, [0, 1.02, 0], [0.47, 0.74, 0.43], 0.44, 0.06);      // håret hänger över hela ansiktet
    for (const s of [-1, 1]) {
      const arm = [R.arm, s * 0.55, 1.2, 0], fot = [s < 0 ? R.vansterFot : R.hogerFot, s * 0.24, 0.15, 0.04];
      hud.push({ geo: new THREE.SphereGeometry(1, 10, 8).scale(0.11, 0.33, 0.11).translate(s * 0.56, 0.94, 0.06), farg: MORK, ror: arm });
      pals(hud, 60, [s * 0.56, 0.94, 0.06], [0.12, 0.34, 0.12], 0.22, 0.045, arm);
      kula(hud, sort.farg, 0.12, s * 0.57, 0.56, 0.08, 1, arm);        // händer
      hud.push({ geo: new THREE.CylinderGeometry(0.1, 0.1, 0.35, 9).translate(s * 0.24, 0.3, 0), farg: MORK, ror: fot });
      hud.push({ geo: new THREE.SphereGeometry(0.2, 12, 8).scale(0.9, 0.65, 1.25).translate(s * 0.24, 0.13, 0.1), farg: sort.farg, ror: fot });
    }
    for (const [x, y] of [[-0.46, 2.2], [0, 2.42], [0.46, 2.2]]) {
      const fran = new THREE.Vector3(x * 0.4, 1.66, 0), till = new THREE.Vector3(x, y, 0.06), langd = fran.distanceTo(till);
      hud.push({ geo: new THREE.CylinderGeometry(0.035, 0.05, langd, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), till.clone().sub(fran).normalize())).translate(...fran.add(till).multiplyScalar(0.5).toArray()), farg: sort.farg });
      kula(hud, sort.farg, 0.13, x, y, 0.06);                          // syns som ögonlock när den blundar
      oga(0.18, x, y, 0.06, 0.095, x, y, 0.185);
    }
  }
  const material = liv => [levande(kantljus(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: sort.slime ? 140 : 60, transparent: !!sort.slime || !!sort.nattdjur, opacity: sort.slime ? 0.78 : sort.nattdjur ? 0.88 : 1, emissive: sort.slime ? 0x0a3550 : 0x000000 }), sort.nattdjur ? 1.1 : sort.slime ? 0.7 : 0.45), liv), levande(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: sort.nattdjur ? 0xd8c860 : 0x2c2c2c, side: THREE.DoubleSide }), liv)];
  return modeller[sortnamn] = { hud: slaIhop(hud), detaljer: slaIhop(detaljer), material };
}
const bubbelGeo = new THREE.SphereGeometry(1.35, 20, 16), bubbelMat = new THREE.MeshBasicMaterial({ color: 0x7ff5e6, transparent: true, opacity: 0.3, depthWrite: false });
function skapaAlien(sortnamn, x, z) {
  const sort = ALIENSORTER[sortnamn], { liv, delar } = livModell(sortnamn), g = new THREE.Group();
  g.add(...delar);
  const bubbla = new THREE.Mesh(bubbelGeo, bubbelMat);
  bubbla.position.y = sort.gar ? 1.3 : 0.95;
  bubbla.visible = false;
  g.add(bubbla);
  g.scale.setScalar(sort.storlek);
  const yta = Math.max(mark(x, z), SJO_Y);
  g.position.set(x, yta - (sort.gar ? 2.8 : 2.2) * sort.storlek, z);
  scen.add(g);
  const skugga = new THREE.Mesh(skuggGeo, skuggMat);
  scen.add(skugga);
  const a = { g, liv, skugga, falt: null, vaning: 0, sort, sortnamn, bubbla, lage: 'grav', t: 0, fart: new THREE.Vector3(), ostoppbar: 0, lugn: false, glad: 0, matt: 0, fangst: 0, riktning: slump(0, 6.28), byt: 0, hojd: 0, vy: 0, tele: slump(2, 5), fas: slump(0, 6), hemX: x, hemZ: z, hunger: slump(0, sort.mat ? 500 : 300), hittarMat: slump(600, 1000), vaxtMal: null, sokTid: slump(0, 2), tugg: 0, paus: 0, dyk: 0, dykVanta: slump(1, 5), dykHopp: 0, volt: 0, snurr: 0, tp: 0, kulle: null, ljus: 0, mal: null, framme: 6, vila: 0, offer: null, stotX: 0, stotZ: 0 };
  g.rotation.order = 'YXZ';
  aliens.push(a);
  return a;
}
function alienLiv(a, dt, tid, dragen) {                        // ögon, mun och fötter (liv.js)
  if (!a.g.visible) return;
  visaHumor(a, startat && a === visaNamn.pa);
  const p = a.g.position, radd = a.lage === 'skjuten' || (a.lage === 'fri' && a.radd) || (a.lage === 'fri' && !a.lugn && a.matt <= 0 && !a.sort.nattdjur && Math.hypot(p.x - spelare.x, p.z - spelare.z) < 11);
  uppdateraLiv(a.liv, a.sort, a.g, dt, tid, { dragen: dragen || a.lage === 'sugs', glad: a.glad > 0 || a.ater, humor: a.ater ? 0 : humor(a), radd, pratar: a.sort.nattdjur && a.paus > 0, simmar: a.dyk > 0 || (a.lage === 'fri' && a.iVatten && a.hojd <= 0) });
}
function taBortAlien(a) {
  scen.remove(a.g, a.skugga);
  if (a.kulle) scen.remove(a.kulle);
  aliens.splice(aliens.indexOf(a), 1);
}
// Slime trycks ihop när den landar och sträcks ut i luften
function tryckIhop(a, storlek, v) {
  const y = begransa(v, 0.6, 1.35), xz = 1 / Math.sqrt(y);
  a.g.scale.set(storlek * xz, storlek * y, storlek * xz);
}
const mitt = a => a.g.position.clone().setY(a.g.position.y + (a.sort.groda ? 0.65 : 0.95) * a.sort.storlek);

// Nattol tål inte ljus: den krymper och är borta efter en minut. Ger true när den försvinner
let sistaVarning = -99;
function bleknar(a, dt, dragen) {
  const hemma = a.lage === 'hemma', ljust = hemma ? !a.falt.mork && morker < 0.5 : morker < 0.3;
  a.ljus = begransa(a.ljus + (ljust ? dt : -3 * dt), 0, INSTALLNINGAR.ljusTid);
  a.g.scale.setScalar(a.sort.storlek * (hemma ? 0.7 : 1) * (1 - 0.65 * mjuk(0.4, 1, a.ljus / INSTALLNINGAR.ljusTid)));
  if (hemma && ljust && a.ljus > 5 && Math.abs(klocka - sistaVarning) > 30) { sistaVarning = klocka; prata('En Nattol håller på att försvinna i ljuset! Tryck F vid magnetfältet och lägg på ett nattäcke.', 6); }
  if (a.ljus < INSTALLNINGAR.ljusTid || dragen) return false;
  const p = a.g.position;
  jordsprut(p.x, p.y + 0.5, p.z, 30, 0x1a1228, 1);
  if (hemma) prata('En Nattol försvann i ljuset.', 4);
  taBortAlien(a);
  return true;
}
const BASGRANS = 48;                                          // så nära mitten av basen vågar de gå
// Vilda aliens går bort från basen, ut genom närmaste gång. Ger true om den är för nära
function vagFranBasen(a) {
  const p = a.g.position, ut = Math.hypot(p.x, p.z + 4);
  if (ut > 75) return false;
  let bast = null, bd = 1e9;
  for (const [ax, az, bx, bz] of GANGAR.slice(0, 4)) {        // de fyra gångarna som börjar vid basen
    const d = Math.hypot(p.x - ax, p.z - az) + (ut > 46 ? 0 : 0.001 * Math.hypot(p.x - bx, p.z - bz));
    if (d < bd) { bd = d; bast = [ax, az, bx, bz]; }
  }
  const [ax, az, bx, bz] = bast, ute = ut > 44, mx = ute ? bx : ax * 1.12, mz = ute ? bz : az * 1.12;
  a.riktning = Math.atan2(mx - p.x, mz - p.z) + Math.sin(a.fas + klocka * 2) * 0.25;
  a.hemX = bx;
  a.hemZ = bz;
  return true;
}

function uppdateraAlien(a, dt, tid, dragen) {
  const p = a.g.position, s = a.sort;
  if (a.lage === 'hotbar') return;                 // ligger i hotbaren
  if (a.lage === 'sugs') {                         // krymper in i munstycket
    a.t += dt / 0.35;
    p.lerpVectors(a.fran, munstyckeOppning(), Math.min(a.t, 1));
    a.g.scale.setScalar(s.storlek * Math.max(0.05, 1 - a.t));
    a.g.rotation.z += dt * 20;
    if (a.t >= 1) { a.lage = 'hotbar'; a.g.visible = false; ljud(250, 0.15, 'square', 700); }
    return;
  }
  if (a.lage === 'grav') return kryperUpp(a, dt, tid);
  if (a.lage === 'skjuten') return flygSkott(a, dt);
  if (a.lage === 'flyger') {                       // på väg in i magnetfältet
    a.t += dt / 0.6;
    const t = Math.min(a.t, 1);
    p.lerpVectors(a.fran, a.till, mjuk(0, 1, t));
    p.y += Math.sin(t * Math.PI) * 1;
    a.g.rotation.y += dt * 4;
    if (t === 1) {
      a.lage = 'hemma';
      Object.assign(a, { hojd: 0, vy: 0, paus: 2, tp: 0, dyk: 0, dykHopp: 0, volt: 0, snurr: 0, mal: null });
      a.bubbla.visible = false;
      a.g.scale.multiplyScalar(0.7);
    }
    return;
  }
  if (s.nattdjur && startat && bleknar(a, dt, dragen)) return;
  if (a.lage === 'hemma') return uppdateraHemma(a, dt, tid, dragen);   // livet i magnetfältet (liv.js)
  const dx = p.x - spelare.x, dz = p.z - spelare.z, avst = Math.hypot(dx, dz);
  const sur = humor(a) === 2;                                  // jättehungrig: springer runt (hunger.js)
  let fart = s.fart * (sur ? 0.85 : 0.35);
  a.byt -= dt;
  a.paus -= dt;
  a.glad = Math.max(0, a.glad - dt);
  a.matt = Math.max(0, a.matt - dt);
  a.radd = !tranar && !dragen && vagFranBasen(a);             // alla vilda aliens är rädda för basen, också Nattol
  const mat = a.radd ? null : matFor(a);
  const vaxt = a.radd || mat || dragen || (avst < 16 && !a.lugn && a.matt <= 0) ? null : vildMat(a, dt);      // mat som växer (hunger.js)
  a.ater = false;
  if (a.radd) fart = s.fart * 1.15;                           // springer därifrån, även om det finns mat
  else if (mat) {                                             // mat! Den är viktigare än nästan allt annat
    a.riktning = Math.atan2(mat.g.position.x - p.x, mat.g.position.z - p.z);
    fart = s.fart * 0.8;
  } else if (vaxt) fart = atVaxande(a, vaxt, dt);
  else if (s.nattdjur && avst < 50 && a.matt <= 0) {                         // smyger fram och knuffas
    a.riktning = (a.paus > 0 ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz)) + Math.sin(tid * 1.5 + a.fas) * 0.6;
    fart = a.paus > 0 ? s.fart * 1.7 : s.fart * 0.75;         // smyger fram, knuffas och sticker iväg snabbt
    if (avst < 2.5 && a.paus <= 0 && Math.abs(spelare.y - p.y) < 2.5) {
      spelare.knuffX = -dx / (avst || 1) * 16;
      spelare.knuffZ = -dz / (avst || 1) * 16;
      spelare.vy = 4;
      spelare.paMarken = false;
      a.paus = 5;
      jordsprut(p.x, p.y + 1, p.z, 24, 0x120c1e, 1.1);
      ljud(700, 0.3, 'sawtooth', 150);
      prata('Hallå! Den knuffade dig!', 2.5);
    }
  } else if (avst < 16 && !a.lugn && a.matt <= 0) {                       // flyr från dig
    a.riktning = Math.atan2(dx, dz) + Math.sin(tid * 2 + a.fas) * 0.7;
    fart = s.fart;
  } else if (a.byt <= 0) {
    a.byt = sur ? slump(0.5, 1.4) : slump(1, 3);
    const hx = a.hemX - p.x, hz = a.hemZ - p.z;
    a.riktning = Math.hypot(hx, hz) > 22 ? Math.atan2(hx, hz) : slump(0, 6.28);
    if (s.groda && humor(a) && !a.iVatten) {                  // en hungrig Dykare letar upp en liten sjö
      const langt = q => Math.hypot(q[0] - p.x, q[1] - p.z), q = [...SMASJOAR].sort((q, r) => langt(q) - langt(r))[0];
      if (langt(q) < 50) a.riktning = Math.atan2(q[0] - p.x, q[1] - p.z);
    }
  }
  const iVatten = a.iVatten = !!s.groda && mark(p.x, p.z) < SJO_Y - 0.9 && (Math.hypot(p.x - SJO.x, p.z - SJO.z) < 60 || !!iSmasjo(p.x, p.z));    // i sjön simmar den i stället för att hoppa
  if (s.groda && !dragen) {
    ticDyk(a, dt, tid);
    if (a.dyk > 0) {                                          // simmar ner till sjögräset på botten och äter
      fart = s.fart * 0.5 * simfart(a);
      if (a.betar && a.dyk > 1.4) {
        const gx = a.betar.x - p.x, gz = a.betar.z - p.z, d = Math.hypot(gx, gz);
        a.riktning = Math.atan2(gx, gz);
        if (d < 1.1) { fart = 0; a.ater = a.betar.vaxt >= 1 && INSTALLNINGAR.dykTid - a.dyk > 1.4; }
        if (a.ater && a.dyk < 1.6) { uppaten(a.betar); mata(a); tappa(a); a.betar = null; }   // färdigäten
      }
    }
    else {
      fart *= iVatten ? simfart(a) * 1.2 : a.hojd > 0 ? 1.3 : 0.2;                         // tar sig fram med grodhopp
      a.dykVanta -= dt;
      if (iVatten && mark(p.x, p.z) < SJO_Y - 3 && a.dykVanta <= 0 && a.dykHopp <= 0 && a.hojd <= 0 && a.fangst <= 0 && !mat && a.glad <= 0 && !a.lugn && (avst < 16 || humor(a) || Math.random() < dt * 0.15)) borjaDyka(a);
    }
  }
  let tpSnurr = 0;
  if (a.tp > 0) { tpSnurr = ticTeleport(a, dt); fart = 0; }
  if (dragen) {
    a.dykHopp = a.volt = 0;
    fart *= 0.3;
    if (avst > 5) { p.x -= dx / avst * 4 * dt; p.z -= dz / avst * 4 * dt; }   // dras mot dig
  } else {
    a.fangst = Math.max(0, a.fangst - dt * 0.25 / s.fangtid);   // stora aliens tappar långsammare
    if (s.teleporterar && !mat && !vaxt && a.matt <= 0 && a.fangst < 0.3 && avst < 22 && (a.tele -= dt) < 0) { a.tele = slump(4, 7); borjaTeleportera(a); }
  }
  const nyX = p.x + Math.sin(a.riktning) * fart * dt, nyZ = p.z + Math.cos(a.riktning) * fart * dt;
  if (!s.nattdjur || arMorkt(nyX, nyZ) || !arMorkt(p.x, p.z)) { p.x = nyX; p.z = nyZ; }   // nattaliens går inte in i ljuset
  if (krockaVagg(p, mark(p.x, p.z) + a.hojd, 0.55 * s.storlek)) {
    if (a.byt > 0.3) a.byt = 0.3;
  }
  const ut = Math.hypot(p.x, p.z);
  if (ut > VARLD - 10) { p.x *= (VARLD - 10) / ut; p.z *= (VARLD - 10) / ut; }
  if (tranar) hallInne(p, PORTRADIE - 2);
  else {                                                      // den som är utanför basen vågar aldrig gå in
    const d = Math.hypot(p.x, p.z + 4);
    if (d > BASGRANS + 1) a.ute = true;
    else if (dragen) a.ute = false;                           // men du kan suga in den
    else if (a.ute && d < BASGRANS) { p.x *= BASGRANS / d; p.z = (p.z + 4) * BASGRANS / d - 4; }
  }
  {                                                           // och inte in i rymdskeppet
    const rx = p.x - SKEPP.x, rz = p.z - SKEPP.z, r = Math.hypot(rx, rz) || 1;
    if (r < 8) { p.x = SKEPP.x + rx / r * 8; p.z = SKEPP.z + rz / r * 8; }
  }
  if (!s.groda && !s.nattdjur) {                              // bara Dykare badar. De andra går runt de små sjöarna
    const q = iSmasjo(p.x, p.z);
    if (q) { const x = p.x - q[0], z = p.z - q[1], d = Math.hypot(x, z) || 1; p.x = q[0] + x / d * q[2]; p.z = q[1] + z / d * q[2]; }
  }
  for (const f of falten) {                                   // vilda aliens kommer inte in i magnetfälten
    const fx = p.x - f.x, fz = p.z - f.z, d = Math.hypot(fx, fz) || 1, r = f.r + 2;
    if (f.niva > 0 && d < r) { p.x = f.x + fx / d * r; p.z = f.z + fz / d * r; }
  }
  if (a.glad > 0 && a.hojd <= 0 && !dragen && !iVatten && !s.gar && !s.nattdjur) a.vy = 5;
  if (s.groda && !iVatten && a.hojd <= 0 && a.dyk <= 0 && a.dykHopp <= 0 && !dragen && Math.random() < dt * (avst < 16 && !a.lugn ? 8 : 1.5)) a.vy = slump(4.5, 6.5);
  if (s.slime && a.hojd <= 0 && !dragen) a.vy = slump(4, 6.5);      // slime studsar hela tiden
  a.vy -= 10 * dt;
  a.hojd = Math.max(0, a.hojd + a.vy * dt);
  if (a.hojd === 0) a.vy = Math.max(0, a.vy);
  p.y = Math.max(mark(p.x, p.z), SJO_Y - 0.3) + a.hojd + (dragen ? 0.5 : 0);
  if (a.dyk > 0) p.y -= simdjup(a);
  else if (iVatten && a.hojd <= 0 && !dragen) p.y -= 0.1 + 0.06 * Math.sin(a.liv.gang.x);   // guppar i vattnet
  a.snurr = Math.max(0, a.snurr - dt);
  a.g.rotation.y = dragen ? Math.atan2(-dx, -dz) : a.riktning + tpSnurr + VARV * 2 * mjuk(0, 0.9, a.snurr);
  const lut = s.groda ? dyklutning(a, dt) : 0;
  if (s.nattdjur) {                                           // flyger, och dyker ner mot dig när den är nära
    const mal = mat ? 0 : vaxt ? 0.8 : a.paus <= 0 && avst < 9 ? 0.3 : 1.9;
    a.flyg = (a.flyg || 0) + (mal - (a.flyg || 0)) * Math.min(1, dt * 2.5);
    p.y += a.flyg + Math.sin(tid * 2.1 + a.fas) * 0.35;
    if (!langtBort(p) && Math.random() < dt * 6) jordsprut(p.x - Math.sin(a.riktning) * 0.6, p.y + 0.2, p.z - Math.cos(a.riktning) * 0.6, 1, 0x1a1228, 0.35);   // ett spår av mörker
  }
  a.g.rotation.x = s.nattdjur && !dragen ? 0.3 + (a.paus > 0 ? 0.35 : 0) : lut;
  if (lut) p.y += 0.6 * (1 - Math.cos(lut)) * (a.dyk > 0 ? 0 : 1);   // snurrar runt magen, inte fötterna
  a.g.rotation.z = dragen ? Math.sin(tid * 30) * 0.18 : (s.gar ? Math.sin(a.liv.gang.x) * 0.07 * a.liv.gang.y : 0) + (a.radd && Math.hypot(p.x, p.z + 4) < 62 ? 0.09 * Math.sin(tid * 38) : sur ? 0.05 * Math.sin(tid * 30) : 0);   // vaggar när den går och darrar när den är rädd
  if (s.slime) tryckIhop(a, s.storlek, dragen ? 1.1 + Math.sin(tid * 25) * 0.15 : 0.65 + Math.min(a.hojd, 1) * 0.35 + Math.abs(a.vy) * 0.05);
}

// ---------- Skjuta ----------
const SKOTTFALL = 12;                                 // hur snabbt skotten faller
function skottStart() {                               // siktar mot punkten mitt på skärmen
  const pos = munstyckeOppning(), mot = kamera.localToWorld(new THREE.Vector3(0, 0, -40));
  return { pos, fart: mot.sub(pos).normalize().multiplyScalar(INSTALLNINGAR.skottfart) };
}
function flyttaSkott(pos, fart, dt) {
  fart.y -= SKOTTFALL * dt;
  pos.addScaledVector(fart, dt);
}
// Vad träffar skottet? Ett magnetfält (och vilken våning), berg eller mark
function skottTraff(p) {
  for (const f of falten) {
    const hog = f.r * (f.niva > 1 ? 1.3 : 1);
    if (f.niva > 0 && (Math.hypot(p.x - f.x, p.z - f.z) / f.r) ** 2 + (p.y / hog) ** 2 < 1) return { f, v: f.niva > 1 && p.y > VANING_Y - 0.3 ? 1 : 0 };
  }
  if (iVagg(p)) return { berg: true };
  if (p.y <= Math.max(mark(p.x, p.z), SJO_Y)) return { mark: true };
  return null;
}
const farBo = (traff, sortnamn) => { const s = sortPa(traff.f, traff.v); return !s || s === sortnamn; };
function flygSkott(a, dt) {
  const p = a.g.position;
  a.ostoppbar -= dt;
  flyttaSkott(p, a.fart, dt);
  studsaGolv(p, a.fart, dt);
  const maskin = saljTraff(p, a.fart, dt);
  if (maskin) { studsaButik(p, a.fart, dt); if (maskin.salj) prata('Aliens går inte att sälja!', 4); }
  const lager = forradTraff(p, a.fart, dt);
  if (lager) { studsaForrad(p, a.fart, dt); if (lager.lagg) prata('Bara saker som aliens har tappat får plats i förrådet.', 5); }
  a.g.rotation.x = a.rak ? 0 : a.g.rotation.x + dt * 9;
  const ut = Math.hypot(p.x, p.z);
  if (ut > VARLD - 10) { p.x *= (VARLD - 10) / ut; p.z *= (VARLD - 10) / ut; }
  if (tranar) hallInne(p, PORTRADIE - 2);
  if (a.rullT > 0) p.y = mark(p.x, p.z) - 0.01;       // den rullar på marken (rulla.js)
  const traff = skottTraff(p);
  if (!traff) return;
  if (traff.f) {
    if (a.ostoppbar > 0) return;
    if (!farBo(traff, a.sortnamn)) {                  // studsar ut igen
      const d = Math.hypot(p.x - traff.f.x, p.z - traff.f.z) || 1;
      a.fart.set((p.x - traff.f.x) / d * 13, 7, (p.z - traff.f.z) / d * 13);
      a.ostoppbar = 1.5;
      ljud(180, 0.25, 'square', 90);
      return prata('Där bor redan en annan sort! Sikta på en annan våning, eller tryck på en knapp och bygg nytt.', 5);
    }
    a.lage = 'flyger';
    a.rak = false;
    a.rullT = 0;
    a.g.rotation.order = 'XYZ';
    a.t = 0;
    a.falt = traff.f;
    a.vaning = traff.v;
    a.fran = p.clone();
    a.till = new THREE.Vector3(a.falt.x + slump(-3, 3), a.vaning * VANING_Y + 0.5, a.falt.z + slump(-3, 3));
    a.g.rotation.x = 0;
    melodi([660, 880]);
    return visaUppdrag();
  }
  if (traff.berg) {                                   // slår i berget och ramlar ner
    const k = a.sort.slime ? 0.45 : 0.02;             // Blob är rund och studsar, de andra faller rakt ner
    a.fart.set(-a.fart.x * k, Math.min(a.fart.y, 0), -a.fart.z * k);
    a.rak = !a.sort.slime;
    krockaVagg(p, 0, 0.6);
    flyttaSkott(p, a.fart, dt);
    if (!iVagg(p)) return;
  }
  if (rullaAlien(a, dt)) return;                      // rulla.js
  a.rak = false;
  a.lage = 'fri';                                     // landar på marken och blir fri
  a.g.rotation.x = 0;
  a.bubbla.visible = false;
  a.hojd = a.vy = 0;
  a.paus = 1;
  a.hemX = p.x;
  a.hemZ = p.z;
  jordsprut(p.x, Math.max(mark(p.x, p.z), SJO_Y), p.z);
  ljud(140, 0.2, 'sine', 60);
}
// ---------- Mat ----------
// Lös mat: på väg in i slangen, utskjutna eller liggande på marken
const losMat = [];
function skapaMat(pos, lage, typ) {
  const g = new THREE.Group();
  g.add(...MATSORTER[typ].delar.map(d => new THREE.Mesh(...d)));
  g.scale.setScalar(MATSORTER[typ].los);
  g.position.copy(pos);
  scen.add(g);
  const m = { g, typ, lage, t: 0, fran: pos.clone(), fart: new THREE.Vector3(), falt: null, vaning: 0, sug: 0 };
  rundKropp(m);                                               // rulla.js
  losMat.push(m);
  return m;
}
function taBortMat(m) { scen.remove(m.g); losMat.splice(losMat.indexOf(m), 1); }
const matMitt = m => m.g ? m.g.position.clone().setY(m.g.position.y + 0.5) : new THREE.Vector3(m.x, m.y, m.z).addScaledVector(m.upp, MATSORTER[m.typ].mitt * m.storlek);
function hittaMat(rackvidd = INSTALLNINGAR.sugRackvidd) {      // maten du siktar på
  const blick = kamera.getWorldDirection(new THREE.Vector3());
  let bast = null, bastPoang = 0;
  for (const m of [...vaxande, ...losMat]) {
    if (m.g ? m.lage !== 'ligger' : m.vaxt < 1) continue;
    const v = matMitt(m).sub(kamera.position), avst = v.length();
    if (avst > rackvidd) continue;
    const poang = v.normalize().dot(blick);
    if (poang > Math.cos(0.12 + Math.atan(0.8 / avst)) && poang > bastPoang && !vaggEmellan(kamera.position, matMitt(m))) { bast = m; bastPoang = poang; }
  }
  hittaMat.poang = bastPoang;
  return bast;
}
let sagtMat = {};                                             // maten som 6-78 har berättat om
function uppaten(s) { s.vaxt = s.sug = 0; s.vanta = s.tid ? 0 : slump(60, 100); visaVaxt(s); }   // växer ut igen efter en stund
function plockaMat(m) {
  m.sug = 0;
  if (!laggIHotbar(m.typ)) return prata('Hotbaren är full!', 3);
  const pos = m.g ? m.g.position : new THREE.Vector3(m.x, m.y, m.z);
  if (m.g) taBortMat(m);
  else uppaten(m);
  skapaMat(pos, 'sugs', m.typ);
  ljud(300, 0.15, 'triangle', 800);
  if (!sagtMat[m.typ]) { sagtMat[m.typ] = true; prata(MATSORTER[m.typ].tips, 7); }
}
function skjutMat() {
  const typ = taUrHotbar(), s = skottStart();
  skapaMat(s.pos, 'skjuten', typ).fart.copy(s.fart);
  ljud(500, 0.2, 'triangle', 200);
}
// Hjärtan när någon blir glad
const hjartMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: (() => {
  const y = ritaYta(64, (x, y) => { const a = (x - 0.5) * 2.5, b = (0.55 - y) * 2.5, i = (a * a + b * b - 1) ** 3 - a * a * b * b * b < 0; return [255, 70, 130, i ? 255 : 0]; });
  y.encoding = THREE.sRGBEncoding;
  return y;
})() });
const hjartan = [];
function visaHjartan(p, antal) {
  for (let i = 0; i < antal; i++) {
    const s = new THREE.Sprite(hjartMat);
    s.position.set(p.x + slump(-0.8, 0.8), p.y + slump(1.2, 2), p.z + slump(-0.8, 0.8));
    s.scale.setScalar(slump(0.35, 0.7));
    scen.add(s);
    hjartan.push({ s, liv: slump(1, 2), fart: slump(0.8, 1.8) });
  }
}
function at(a, m) {                                           // i ALIENSORTER står det vilken mat varje sort äter
  taBortMat(m);
  a.matt = 45;                                                // är inte rädd för dig en stund
  tappa(a);                                                   // den tappar en sak (tappat.js)
  if (mata(a)) {                                              // den var sur och behöver en gång till (hunger.js)
    visaHjartan(a.g.position, 3);
    melodi([523, 659]);
    return prata('Bättre! Nu är den bara lite ledsen. Mata den en gång till så blir den glad.', 4);
  }
  a.glad = 6;                                                 // hoppar av glädje
  visaHjartan(a.g.position, 12);
  melodi([659, 784, 988, 1319]);
}
function uppdateraMat(dt) {
  vajTid.value += dt;
  for (const s of vaxande) {
    if (s.vaxt >= 1) { s.sug = Math.max(0, s.sug - dt); continue; }
    if ((s.vanta -= dt) > 0) continue;
    s.vaxt = Math.min(1, s.vaxt + dt / (s.tid || 8));
    visaVaxt(s);
  }
  for (const m of [...losMat]) {
    const p = m.g.position;
    m.t += dt;
    if (m.lage === 'sugs') {
      p.lerpVectors(m.fran, munstyckeOppning(), Math.min(1, m.t / 0.3));
      m.g.scale.setScalar(MATSORTER[m.typ].los * Math.max(0.05, 1 - m.t / 0.3));
      if (m.t >= 0.3) taBortMat(m);
      continue;
    }
    if (m.lage === 'skjuten') {
      flyttaSkott(p, m.fart, dt);
      studsaGolv(p, m.fart, dt);
      if (laggIForrad(m, dt)) continue;                       // hålet på förrådets baksida (forrad.js)
      if (saljMat(m, dt)) continue;                           // rakt in i säljmaskinen
      m.g.rotation.x = m.rak ? 0 : m.g.rotation.x + dt * 8;
      if (iVagg(p)) { blockad(m); krockaVagg(p, 0, 0.5); }   // rulla.js
      const golv = Math.max(golvHojd(p.x, p.z, p.y - 0.49), SJO_Y);   // bara det som är ovanför övervåningens golv landar där
      if (p.y <= golv + 0.05) {
        p.y = golv;
        m.lage = 'ligger';
        m.t = 0;
        m.g.rotation.x = 0;
        m.falt = falten.find(f => f.niva > 0 && Math.hypot(p.x - f.x, p.z - f.z) < f.r) || null;
        m.vaning = m.falt && p.y > VANING_Y - 1 ? 1 : 0;
        borjaRulla(m, golv);
        matTillMatt(m);
      }
    }
    const atare = aliens.find(a => a.sort.mat === m.typ && humor(a) && a.tp <= 0 && a.dyk <= 0 && (a.lage === 'fri' || a.lage === 'hemma') && mitt(a).distanceTo(p) < 1.1 + a.sort.storlek * 0.7);
    if (atare) { at(atare, m); continue; }
    if (m.lage === 'ligger') {
      rullaSak(m, dt);
      if (p.y < 1) krockaForrad(p);                           // inget ska fastna inne i förrådet
      // ligger kvar tills någon tar den eller äter upp den
      m.falt = falten.find(f => f.niva > 0 && Math.hypot(p.x - f.x, p.z - f.z) < f.r) || null;
      if (m.vaning && !(m.falt && m.falt.niva > 1)) { m.lage = 'skjuten'; m.vaning = 0; m.fart.set(0, 0, 0); }   // övervåningen är borttagen, så den ramlar ner
      m.g.visible = Math.hypot(p.x - kamera.position.x, p.z - kamera.position.z) < 130;   // ritas bara när du är i närheten
    }
  }
  for (const h of [...hjartan]) {
    h.s.position.y += h.fart * dt;
    if ((h.liv -= dt) <= 0) { scen.remove(h.s); hjartan.splice(hjartan.indexOf(h), 1); }
  }
}
// Närmaste mat som en alien kan gå till
function matFor(a) {
  if (!humor(a)) return null;                                 // bara hungriga aliens äter
  let bast = null, bd = 30;
  for (const m of losMat) {
    if (m.lage !== 'ligger' || m.typ !== a.sort.mat) continue;
    if (a.lage === 'hemma' ? m.falt !== a.falt || m.vaning !== a.vaning : m.falt) continue;
    const d = a.lage === 'hemma' ? 0.1 * m.g.position.distanceTo(a.g.position) : m.g.position.distanceTo(a.g.position);
    if (d < bd) { bd = d; bast = m; }
  }
  return bast;
}

// Prickarna som visar vart skottet hamnar
const SIKTPRICKAR = 80;
const siktGeo = new THREE.BufferGeometry();
siktGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(SIKTPRICKAR * 3), 3));
const siktMat = new THREE.PointsMaterial({ color: 0xffffff, size: 7, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, fog: false });
const siktlinje = new THREE.Points(siktGeo, siktMat);
siktlinje.frustumCulled = false;
const siktring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, depthTest: false }));
siktlinje.renderOrder = siktring.renderOrder = 10;              // syns alltid, även framför skyltar
scen.add(siktlinje, siktring);
function ritaSikte(typ) {
  siktlinje.visible = siktring.visible = !!typ && !iGrottan(spelare);   // i labbet får man inte skjuta
  if (!siktlinje.visible) return;
  const { pos, fart } = skottStart(), p = siktGeo.attributes.position;
  let traff = null, n = 0;
  for (let i = 0; i < 240 && !traff; i++) {
    flyttaSkott(pos, fart, 1 / 40);
    if (i > 2 && i % 3 === 0 && n < SIKTPRICKAR) p.setXYZ(n++, pos.x, pos.y, pos.z);
    traff = saljTraff(pos, fart, 1 / 40) || forradTraff(pos, fart, 1 / 40) || skottTraff(pos);
  }
  siktGeo.setDrawRange(0, n);
  p.needsUpdate = true;
  const bor = MATSORTER[typ] && traff && traff.f && sortPa(traff.f, traff.v), ater = bor && ALIENSORTER[bor].mat === typ;      // bor det någon där som äter maten?
  const ihal = traff && (traff.salj || traff.lagg), farg = ihal ? (PRISER[typ] ? 0x5dffb0 : 0xff4d4d) : !traff || !traff.f || (MATSORTER[typ] && !ater) ? 0xffffff : ater || farBo(traff, typ) ? 0x5dffb0 : 0xff4d4d;   // grön = träff, röd = upptaget
  siktMat.color.set(farg);
  siktring.material.color.set(farg);
  siktring.visible = !!traff && pos.distanceTo(kamera.position) > 3;   // för nära blir ringen jättestor
  siktring.position.copy(pos);
  if (ihal) siktring.rotation.set(Math.PI / 2, traff.salj ? BUTIK.vrid : Math.PI, 0, 'YXZ'); else siktring.rotation.set(0, 0, 0);   // mot hålet
}

// ---------- Ljud ----------
let ljudmotor, surr;
function startaLjud() {
  if (ljudmotor) return ljudmotor.resume();
  ljudmotor = new AudioContext();
  // Dammsugarljud = brus genom ett filter
  const buffert = ljudmotor.createBuffer(1, ljudmotor.sampleRate * 2, ljudmotor.sampleRate);
  const data = buffert.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const brus = ljudmotor.createBufferSource(), filter = ljudmotor.createBiquadFilter();
  brus.buffer = buffert;
  brus.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 650;
  surr = ljudmotor.createGain();
  surr.gain.value = 0;
  brus.connect(filter).connect(surr).connect(ljudmotor.destination);
  brus.start();
  startaMusik(buffert);
}
function ljud(hz, langd, typ = 'sine', slutHz = hz, vanta = 0) {
  if (!ljudmotor) return;
  const t = ljudmotor.currentTime + vanta, o = ljudmotor.createOscillator(), v = ljudmotor.createGain();
  o.type = typ;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(slutHz, t + langd);
  v.gain.setValueAtTime(0.12, t);
  v.gain.exponentialRampToValueAtTime(0.001, t + langd);
  o.connect(v).connect(ljudmotor.destination);
  o.start(t);
  o.stop(t + langd);
}
const melodi = toner => toner.forEach((n, i) => ljud(n, 0.25, 'triangle', n, i * 0.11));

// ---------- Spelaren och äventyret ----------
const spelare = { x: 0, y: 0, z: 22, vy: 0, yaw: 0, pitch: 0, knuffX: 0, knuffZ: 0, paMarken: true };
let spelar = false, tranar = true, sugPa = false, blasPa = false, blasTimer = 0, pratTimer = 0;
const knappar = {};
let filmen = null;                                    // filmen som spelas i en ny värld (film.js)
let startat = false;                                  // är en sparplats igång?
let springLas = false, senasteW = -1e9;               // tryck W två gånger snabbt för att springa

function prata(text, sek = 9, n) {                             // n = ordet som ska stå på {n}
  $('prat').textContent = '🤖 \u2066' + T('6-78') + ':\u2069 ' + T(text, n);
  $('prat').style.opacity = 1;
  pratTimer = sek;
}

// ---------- Hotbaren ----------
const hotbar = Array.from({ length: INSTALLNINGAR.rutor }, () => ({ typ: null, antal: 0 }));
let vald = 0;
function laggIHotbar(typ) {                          // ger false om det är fullt
  let i = hotbar.findIndex(r => r.typ === typ && r.antal < INSTALLNINGAR.maxIRuta);
  if (i < 0) i = hotbar.findIndex(r => r.antal === 0);
  if (i < 0) return false;
  hotbar[i].typ = typ;
  hotbar[i].antal++;
  if (hotbar[vald].antal === 0) vald = i;
  ritaHotbar();
  return true;
}
function taUrHotbar() {
  const r = hotbar[vald], typ = r.typ;
  if (--r.antal === 0) {
    r.typ = null;
    const nasta = hotbar.findIndex(x => x.antal > 0);
    if (nasta >= 0) vald = nasta;
  }
  ritaHotbar();
  return typ;
}
function valjRuta(i) {
  vald = (i + hotbar.length) % hotbar.length;
  ritaHotbar();
}
function ritaHotbar() {
  $('hotbar').innerHTML = hotbar.map((r, i) => {
    let bild = '';
    if (MATSORTER[r.typ]) bild = `<i class="${r.typ}"></i>`;
    else if (r.typ) {
      const s = ALIENSORTER[r.typ];
      bild = `<i class="alien${s.slime ? ' slime' : s.groda ? ' groda' : s.nattdjur ? ' skugga' : s.gar ? ' harig' : ''}" style="background:#${s.farg.toString(16).padStart(6, '0')}">${'<u></u>'.repeat(s.ogon)}</i>`;
    }
    return `<div class="ruta${i === vald ? ' vald' : ''}"><small>${i + 1}</small>${bild}${r.antal ? `<b>${r.antal}</b>` : ''}</div>`;
  }).join('');
}
const munstyckeOppning = () => munstycke.localToWorld(new THREE.Vector3(0, 0, -0.3));

// Högerklick: skjut iväg en alien
function anvand() {
  if (iGrottan(spelare)) { blasPa = false; return prata('I labbet får man inte skjuta!', 3); }
  const typ = hotbar[vald].typ;
  blasTimer = 0.18;
  if (!typ) { blasPa = false; return; }
  if (MATSORTER[typ]) return skjutMat();
  const a = aliens.find(x => x.sortnamn === typ && x.lage === 'hotbar');
  if (!a) return;                                    // den är fortfarande i slangen
  taUrHotbar();
  a.g.visible = true;
  a.lugn = false;
  a.g.rotation.set(0, spelare.yaw, 0);
  a.g.scale.setScalar(a.sort.storlek);
  a.fangst = 0;
  a.rak = false;
  a.lage = 'skjuten';
  a.ostoppbar = 0;
  a.bubbla.visible = true;
  const s = skottStart();
  a.g.position.copy(s.pos);
  a.fart.copy(s.fart);
  ljud(500, 0.25, 'square', 120);
}
// Texten uppe till vänster: var du är och hur många du har samlat
function visaUppdrag() {
  if (tranar) return;
  const har = PLATSER.find(k => Math.hypot(k.x - spelare.x, k.z - spelare.z) < 42);
  const plats = iGrottan(spelare) ? 'Labbet' : Math.hypot(spelare.x, spelare.z + 4) < 42 ? 'Basen' : har ? har.namn : 'Kanjonen', hungriga = aliens.filter(a => a.lage === 'hemma' && humor(a)).length;
  const text = `<b>${T(plats)}</b><br>💰 <span dir="ltr">${pengar}</span><br>${T('Aliens i magnetfälten: {n}', aliens.filter(a => a.lage === 'flyger' || a.lage === 'hemma').length)}${hungriga ? `<br><small>${T('Hungriga aliens: {n}', hungriga)}</small>` : ''}${forskningstext()}${bestallningstext()}`;
  if (text !== visaUppdrag.sist) $('uppdrag').innerHTML = visaUppdrag.sist = text;
}
// Nya aliens kryper upp ur marken hela tiden
function spawna(k) {
  let p;
  do { const v = slump(0, VARV), r = slump(4, 30); p = { x: k.x + Math.cos(v) * r, z: k.z + Math.sin(v) * r }; } while (iSmasjo(p.x, p.z, 2));   // inte i de små sjöarna
  krockaVagg(p, -99, 2);
  skapaAlien(k.sort, p.x, p.z).plats = k;
}
let spawnTimer = 0;
function uppdateraSpawn(dt) {
  if (tranar || (spawnTimer -= dt) > 0) return;
  spawnTimer = INSTALLNINGAR.spawnTid;
  if (aliens.length > 260) return;
  for (const k of PLATSER)
    if (aliens.filter(a => a.plats === k && (a.lage === 'fri' || a.lage === 'grav')).length < INSTALLNINGAR.maxVilda) spawna(k);
}

// ---------- Träningen ----------
const tran = { steg: -1, snurr: 0, gang: 0, hopp: 0, sprang: 0, yaw: 0, x: 0, z: 0 };
const TRANING = [
  { namn: 'Titta', text: 'Hej igen! Det är jag, 6-78. Nu är jag din robot. Välkommen till Titan! Rör på musen för att titta runt.', hur: () => tran.snurr / 3 },
  { namn: 'Gå', text: 'Bra! Nu går vi. Använd W, A, S och D.', hur: () => tran.gang / 12 },
  { namn: 'Hoppa', text: 'Tryck på mellanslag för att hoppa. Hoppa 2 gånger! Man hoppar högt här på Titan.', hur: () => tran.hopp / 2 },
  { namn: 'Spring', text: 'Håll in Shift och W samtidigt för att springa. Du kan också trycka W två gånger snabbt.', hur: () => tran.sprang / 35 },
  { namn: 'Sug', text: 'Titta, en slime kryper upp ur marken! Sikta på den och håll in vänster musknapp för att suga upp den. Följ pilen om du inte ser den.', hur: () => aliens.some(a => a.lage === 'hotbar' || a.lage === 'hemma') ? 1 : Math.max(0, ...aliens.map(a => a.fangst)) * 0.9 },
  { namn: 'Skjut', text: 'Nu ligger den i din hotbar! Sikta på det stora magnetfältet och högerklicka för att skjuta. Prickarna visar vart skottet hamnar: grönt betyder träff. Missar du? Sug upp den och prova igen!', hur: () => aliens.some(a => a.lage === 'hemma') ? 1 : 0 },
];
function nastaTraning() {
  tran.steg++;
  if (tran.steg > 0) melodi([523, 659, 784]);
  if (tran.steg >= TRANING.length) return borja();
  prata(TRANING[tran.steg].text, 1e9);
}
function uppdateraTraning(springer) {
  const s = spelare, langd = Math.min(2, Math.hypot(s.x - tran.x, s.z - tran.z));
  if (tran.steg === 0) tran.snurr += Math.abs(s.yaw - tran.yaw);
  if (tran.steg === 1) tran.gang += langd;
  if (tran.steg === 3 && springer) tran.sprang += langd;
  tran.yaw = s.yaw; tran.x = s.x; tran.z = s.z;
  const steg = TRANING[tran.steg];
  if (pratTimer <= 0) prata(steg.text, 1e9);
  if (tran.steg >= 4 && !aliens.length) {                     // det ska alltid finnas en slime att öva på
    const p = { x: s.x - Math.sin(s.yaw) * 11, z: s.z - Math.cos(s.yaw) * 11 };
    for (const f of falten) { const d = Math.hypot(p.x - f.x, p.z - f.z) || 1; if (f.niva > 0 && d < KUPOL + 3) { p.x = f.x + (p.x - f.x) / d * (KUPOL + 3); p.z = f.z + (p.z - f.z) / d * (KUPOL + 3); } }
    hallInne(p, PORTRADIE - 4);
    krockaVagg(p, -99, 2);
    skapaAlien('slime', p.x, p.z).lugn = true;
  }
  const hur = begransa(steg.hur(), 0, 1);
  $('uppdrag').innerHTML = `${T('Träning {n} av {m}: ', tran.steg + 1, TRANING.length)}<b>${T(steg.namn)}</b><div class="framsteg"><div style="width:${hur * 100}%"></div></div><small>${T('Gör klart träningen så öppnas dörrarna')}</small>`;
  if (hur >= 1) nastaTraning();
}
function borja() {                                            // träningen är slut och äventyret börjar
  tranar = false;
  for (const k of PLATSER) for (let i = 0; i < 5; i++) spawna(k);
  visaUppdrag();
  prata('Nu är du fri att utforska Titan! Följ kanjonerna och leta efter aliens. Varje sort vill ha ett eget magnetfält, så bygg fler med knapparna. Sug upp svampar och mata Teleportare! I rymdskeppet kan du sova.', 14);
}
function sugUpp(a) {
  if (!laggIHotbar(a.sortnamn)) {
    a.fangst = 0.5;
    return prata('Hotbaren är full! Skjut in aliens i magnetfälten.', 3);
  }
  const franFaltet = a.lage === 'hemma';
  a.ljus = 0;                                                 // mörkt och skönt i dammsugaren
  a.lage = 'sugs';
  a.t = 0;
  a.fran = a.g.position.clone();
  melodi([440, 660]);
  visaUppdrag();
  if (franFaltet) prata('Du sög upp den ur magnetfältet! Nu är den i hotbaren igen.', 3);
  else prata(['Slurp! Snyggt!', 'Rakt in i dammsugaren!', 'Wow, vilken fångst!', 'Bra siktat!'][Math.floor(slump(0, 4))], 2.5);
}

// ---------- Kontroller ----------
function las() {
  try { const l = ritare.domElement.requestPointerLock(); if (l) l.catch(() => {}); } catch (e) { /* går att spela ändå */ }
}
function starta() {
  spelar = true;
  $('meny').style.display = 'none';
  $('hud').style.display = 'block';
  if (document.activeElement) document.activeElement.blur();
  startaLjud();
  las();
}
function pausa() {
  if (faltmeny) stangFaltmeny(false);
  spelar = sugPa = blasPa = springLas = false;
  for (const k in knappar) knappar[k] = false;
  if (surr) surr.gain.value = 0;
  if (ljudmotor) ljudmotor.suspend();                         // tyst när spelet är pausat
  spara();
  visaSkarm('paus');
  if (document.pointerLockElement) document.exitPointerLock();
}
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && spelar && !faltmeny) pausa(); });
addEventListener('blur', () => { if (spelar) pausa(); });
addEventListener('keydown', e => {
  if (!spelar) return;
  if (faltmeny) return tangentFaltmeny(e);
  if (e.code === 'Escape') return pausa();
  knappar[e.code] = true;
  if (e.code === 'KeyW' && !e.repeat) { springLas = e.timeStamp - senasteW < 300; senasteW = e.timeStamp; }
  const siffra = /^Digit([1-9])$/.exec(e.code);
  if (siffra && siffra[1] <= hotbar.length) valjRuta(siffra[1] - 1);
  if (e.code === 'KeyF' && !e.repeat) { if (vidDatorn()) ringa(); else if (vidSangen()) sov(); else tryckKnapp(); }
  if (e.code === 'KeyE' && !e.repeat) { blasPa = true; blasTimer = 0; }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { knappar[e.code] = false; if (e.code === 'KeyE') blasPa = false; if (e.code === 'KeyW') springLas = false; });
addEventListener('wheel', e => { if (spelar && e.deltaY) valjRuta(vald + Math.sign(e.deltaY)); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!spelar || faltmeny) return;
  spelare.yaw -= e.movementX * INSTALLNINGAR.musfart;
  spelare.pitch = begransa(spelare.pitch - e.movementY * INSTALLNINGAR.musfart, -1.5, 1.5);
});
ritare.domElement.addEventListener('mousedown', e => {
  if (!spelar) return;
  if (faltmeny) return stangFaltmeny();
  if (!document.pointerLockElement) las();
  if (e.button === 0) {
    const f = knappNara();                              // klicka på knappen om du tittar på den
    if (f && new THREE.Vector3(f.knappX, 1.3, f.knappZ).sub(kamera.position).normalize().dot(kamera.getWorldDirection(new THREE.Vector3())) > 0.93) return tryckKnapp();
    sugPa = true;
  }
  if (e.button === 2) { blasPa = true; blasTimer = 0; }
});
addEventListener('mouseup', e => { if (e.button === 0) sugPa = false; if (e.button === 2) blasPa = false; });
ritaHotbar();

// ---------- Spelets hjärta: körs varje bild ----------
function flyttaSpelare(dt) {
  const s = spelare, I = INSTALLNINGAR;
  if (knappar.ArrowLeft) s.yaw += 2 * dt;
  if (knappar.ArrowRight) s.yaw -= 2 * dt;
  let fram = (knappar.KeyW || knappar.ArrowUp ? 1 : 0) - (knappar.KeyS || knappar.ArrowDown ? 1 : 0);
  let sida = (knappar.KeyD ? 1 : 0) - (knappar.KeyA ? 1 : 0);
  const l = Math.hypot(fram, sida) || 1;
  const springer = knappar.ShiftLeft || knappar.ShiftRight || springLas;
  let fart = springer ? I.springfart : I.gangfart;
  const fov = springer && (fram || sida) ? 86 : 75;           // bilden blir bredare när du springer
  if (Math.abs(kamera.fov - fov) > 0.1) { kamera.fov += (fov - kamera.fov) * Math.min(1, dt * 8); kamera.updateProjectionMatrix(); }
  if (s.y < SJO_Y - 0.9) fart *= 0.5;                 // trögt att vada i metan
  fram *= fart / l; sida *= fart / l;
  const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
  s.x += (-sin * fram + cos * sida + s.knuffX) * dt;
  s.z += (-cos * fram - sin * sida + s.knuffZ) * dt;
  const broms = Math.exp(-3 * dt);
  s.knuffX *= broms; s.knuffZ *= broms;
  const d = Math.hypot(s.x, s.z) || 1;
  if (d > VARLD) { s.x *= VARLD / d; s.z *= VARLD / d; }
  if (knappar.Space && s.paMarken) { s.vy = I.hoppkraft; s.paMarken = false; if (tran.steg === 2) tran.hopp++; ljud(200, 0.2, 'sine', 400); }
  if (tranar && !iGrottan(s, 3.3) && hallInne(s, PORTRADIE - 1.5) && bergAvst(s.x * 1.15, (s.z + 4) * 1.15 - 4) < -2 && !(pratTimer < 4)) {   // en låst energidörr
    prata('Energidörrarna är låsta! Gör klart träningen så öppnas de.', 3.5);
    ljud(160, 0.3, 'square', 90);
  }
  if (s.y < mark(s.x, s.z) + 1.6) krockaIsblock(s);
  if (!krockaGrotta(s)) krockaVagg(s, s.y, 1.2);
  krockaSkepp(s);
  krockaMobler(s);                                            // sängen och skrivbordet (dator.js)
  krockaForrad(s);                                            // förrådet (forrad.js)
  krockaButik(s);                                             // säljmaskinen (salj.js)
  for (const f of falten) if (f.niva > 1 && s.y < VANING_Y - 0.1 && Math.hypot(s.x - f.x - 5.2 * f.s, s.z - f.z) < 1.3 * f.s) { s.vy = 7; s.paMarken = false; }   // ljushissen
  const iHissen = falten.some(f => f.niva > 1 && Math.hypot(s.x - f.x - 5.2 * f.s, s.z - f.z) < 1.3 * f.s), underGolv = s.y < VANING_Y - 0.5 && !iHissen && falten.some(f => f.niva > 1 && Math.hypot(s.x - f.x, s.z - f.z) < GOLV2 * f.s);
  const golv = Math.max(golvHojd(s.x, s.z, s.y), SJO_Y - 1.3);         // i djupt vatten flyter du med huvudet ovanför ytan
  s.vy -= I.gravitation * dt;
  s.y += s.vy * dt;
  if (underGolv && s.y > VANING_Y - 2.15) { s.y = VANING_Y - 2.15; s.vy = Math.min(0, s.vy); }   // du slår i taket när du hoppar
  if (s.y <= golv || (s.paMarken && s.y - golv < 0.8)) { s.y = golv; s.vy = 0; s.paMarken = true; }
  else s.paMarken = false;
  if (s.y > GROTTA.golv + 1.3 && iGrottan(s)) { s.y = GROTTA.golv + 1.3; s.vy = Math.min(0, s.vy); }   // taket i grottan
  return fram || sida;
}

function hittaMal(rackvidd = INSTALLNINGAR.sugRackvidd) {
  const blick = kamera.getWorldDirection(new THREE.Vector3());
  let bast = null, bastPoang = 0;
  for (const a of aliens) {
    if ((a.lage !== 'fri' && a.lage !== 'hemma') || a.dyk > 0 || a.tp > 0) continue;      // man kan suga i magnetfältet också
    const v = mitt(a).sub(kamera.position), avst = v.length();
    if (avst > rackvidd) continue;
    const poang = v.normalize().dot(blick);
    const grans = Math.cos(0.09 + Math.atan(a.sort.storlek / avst));
    if (poang > grans && poang > bastPoang && !vaggEmellan(kamera.position, mitt(a))) { bast = a; bastPoang = poang; }
  }
  hittaMal.poang = bastPoang;
  return bast;
}

// Visar vad en alien eller mat heter, ovanför huvudet på den du tittar på
function visaNamn(a, m) {
  if (!a && !m && !(a = hittaMal(70))) m = hittaMat(70);        // namnet syns längre bort än du kan suga
  if (a || m) hittaSort(a ? a.sortnamn : m.typ);               // en ny sida i alienboken
  visaNamn.pa = a;
  const e = $('namn'), p = new THREE.Vector3();
  if (a) p.copy(a.g.position).y += a.g.scale.y * (a.sort.slime ? 1.15 : a.sort.groda ? 1.4 : a.sort.gar ? 2.65 : 2.1) + 0.15;
  else if (m) p.copy(matMitt(m)).y += 1;
  if (a || m) p.project(kamera);
  const syns = (a || m) && p.z < 1;
  e.style.display = syns ? 'block' : 'none';
  if (!syns) return;
  const text = T(a ? a.sort.namn : MATSORTER[m.typ].namn) + (a && a.sort.mat ? `<small>${HUMOR[humor(a)].slice(0, 2)} ${T(HUMOR[humor(a)].slice(3))}</small>` : '');
  if (text !== visaNamn.sist) e.innerHTML = visaNamn.sist = text;
  e.style.left = (p.x + 1) / 2 * innerWidth + 'px';
  e.style.top = Math.max(50, (1 - p.y) / 2 * innerHeight) + 'px';
}

function uppdatera(dt, tid) {
  uppdateraSomn(dt);
  const gar = sover > 0 ? 0 : flyttaSpelare(dt), s = spelare;
  kamera.position.set(s.x, s.y + 1.75 + (gar && s.paMarken ? Math.sin(tid * 11) * 0.05 : 0), s.z);
  kamera.rotation.set(s.pitch, s.yaw, 0);
  kamera.updateMatrixWorld();
  uppdateraDygn(tranar ? 0 : dt);                       // ingen natt under träningen
  uppdateraSpawn(dt);
  uppdateraMusik(dt, gar);
  uppdateraEffekter(dt);

  // Dammsugaren
  blasTimer -= dt;
  if (blasPa && blasTimer <= 0) anvand();
  let mal = hittaMal(), svamp = hittaMat();
  if (mal && svamp) {                                         // ta det du siktar bäst på
    if (hittaMat.poang > hittaMal.poang && !(sugPa && mal.fangst > 0)) mal = null; else svamp = null;
  }
  const aktiv = sugPa && !sover;                              // du kan suga hur länge du vill
  const dragen = aktiv ? mal : null;
  if (surr) surr.gain.value = aktiv ? 0.3 : 0;
  munstycke.position.z = -0.75 + (aktiv ? Math.sin(tid * 50) * 0.008 : 0);
  munstycke.position.y = -0.27 + Math.sin(tid * 1.8) * 0.004 + (gar && s.paMarken ? Math.sin(tid * 11 + 1) * 0.012 : 0);   // handen gungar när du går
  virvel.visible = aktiv;
  if (aktiv && svamp && (svamp.sug += dt * 2) >= 0.35) plockaMat(svamp);
  uppdateraMat(dt);
  if (aktiv) ritaVirvel(munstyckeOppning(), dragen ? mitt(dragen) : svamp ? matMitt(svamp) : kamera.localToWorld(new THREE.Vector3(0, 0, -14)), tid);

  ritaSikte(!aktiv && hotbar[vald].typ);
  if (!tranar) uppdateraHunger(dt);
  uppdateraExperiment(dt, tid);
  uppdateraBestallning(dt);                                   // MR. Antons tid (dator.js)
  uppdateraRobotar(dt, tid);                                  // 6-79 samlar saker (forrad.js)
  butik.virvel.rotation.z = -tid * 2;
  for (const a of [...aliens]) { uppdateraAlien(a, dt, tid, a === dragen); uppdateraSkugga(a); alienLiv(a, dt, tid, a === dragen); }
  if (dragen) {
    dragen.fangst += dt * INSTALLNINGAR.sugStyrka / dragen.sort.fangtid;
    if (dragen.fangst >= 1) sugUpp(dragen);
  }

  // Skärmen: namn, mätare och kompass
  visaNamn(mal, svamp);
  const kn = knappNara();
  $('tips').style.display = kn ? 'block' : 'none';
  if (kn) $('tips').textContent = T('Tryck F: ') + knapptext(kn) + odlingstext(kn);
  const maskin = maskinNara();
  if (vidButiken()) { $('tips').style.display = 'block'; $('tips').textContent = T('Skjut in saker i hålet för att sälja dem'); }
  if (maskin) { $('tips').style.display = 'block'; $('tips').textContent = maskintext(maskin); }
  if (faltmeny) { $('tips').style.display = 'none'; if (Math.hypot(faltmeny.knappX - s.x, faltmeny.knappZ - s.z) > 4.5) stangFaltmeny(); }
  if (vidDatorn()) { $('tips').style.display = 'block'; $('tips').textContent = T('Tryck F: ') + T('Ring MR. Anton'); }
  else if (vidSangen() && !tranar) { $('tips').style.display = 'block'; $('tips').textContent = T('Tryck F: ') + T(arDag() ? 'Sov till natten' : 'Sov till morgonen'); }
  $('sikte').className = mal || svamp ? 'traff' : '';
  const visa = mal && mal.fangst > 0;
  $('fangst').style.display = visa ? 'block' : 'none';
  if (visa) $('fangst').firstElementChild.style.width = mal.fangst * 100 + '%';
  visaUppdrag();
  let narmast = null, nd = Infinity;
  for (const a of aliens) {
    const d = Math.hypot(a.g.position.x - s.x, a.g.position.z - s.z);
    if (tranar && tran.steg >= 4 && (a.lage === 'fri' || a.lage === 'grav') && d < nd) { nd = d; narmast = a; }
  }
  {
    const m = narmast ? narmast.g.position : falten[0].hus.parent.position;       // annars pekar pilen hem
    const v = s.yaw - Math.atan2(s.x - m.x, s.z - m.z);
    $('pil').style.transform = `rotate(${v}rad)`;
    $('avstand').textContent = narmast ? Math.round(nd) + ' m' : T('Hem {n} m', Math.round(Math.hypot(s.x, s.z)));
  }
  if (pratTimer > 0 && (pratTimer -= dt) <= 0) $('prat').style.opacity = 0;
  if (tranar) uppdateraTraning(gar && (knappar.ShiftLeft || knappar.ShiftRight || springLas));
}

// Flyter spelet dåligt? Då sänks skärpan lite i taget, så att det inte hackar
let skarpa = Math.min(devicePixelRatio, 2), matTid = 0, matBilder = 0;
function anpassaSkarpa(sek) {
  if (!spelar || sek > 0.25) { matTid = matBilder = 0; return; }
  matTid += sek;
  matBilder++;
  if (matTid < 1) return;
  if (matBilder / matTid < 50 && skarpa > 0.6) {
    skarpa = Math.max(0.6, skarpa * 0.85);
    ritare.setPixelRatio(skarpa);
  }
  matTid = matBilder = 0;
}

let forra = performance.now();
function loop(nu) {
  anpassaSkarpa((nu - forra) / 1000);
  const dt = begransa((nu - forra) / 1000, 0, 0.05), tid = nu / 1000;
  forra = nu;
  if (filmen) uppdateraFilm(dt, tid);
  else if (spelar) uppdatera(Math.max(dt, 0), tid);
  else if (!startat) {                          // snygg vy bakom menyn
    kamera.position.set(-7 + Math.sin(tid * 0.12) * 5, 11, 32);
    kamera.lookAt(0, 4, -12);
    uppdateraDygn(0);                                         // samma tid på dygnet som i ditt senaste spel
    for (const a of aliens) if (a.lage === 'hemma') { uppdateraAlien(a, dt, tid, false); uppdateraSkugga(a); alienLiv(a, dt, tid, false); }
  }
  munstycke.visible = startat && !filmen;                                // dammsugaren syns bara när du spelar
  if (!startat || filmen) siktlinje.visible = siktring.visible = virvel.visible = false;
  saturnus.position.set(kamera.position.x - 190, 240, kamera.position.z - 480);
  damm.position.copy(kamera.position);
  stjarnor.position.copy(kamera.position);
  himmel.position.copy(kamera.position);
  himmel.material.uniforms.tid.value = tid;
  damm.rotation.y = tid * 0.03;
  uppdateraFalt(dt, tid);
  uppdateraPortar(dt);
  if (typeof uppdateraLabb === 'function') uppdateraLabb(tid);      // finns först när grotta.js har laddats
  uppdateraOmgivning(dt, tid);
  if (typeof uppdateraVader === 'function') uppdateraVader(dt, tid);      // dis och metanregn (vader.js)
  if (typeof uppdateraSamtal === 'function') uppdateraSamtal(dt, tid);   // videosamtalet (dator.js)
  ritare.render(scen, kamera);
  requestAnimationFrame(loop);
}
for (const s in ALIENSORTER) hamtaModell(s);
ritare.compile(scen, kamera);                                // förbereder natten, så att det inte hackar när den kommer
requestAnimationFrame(loop);
