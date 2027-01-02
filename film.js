// =====================================================
//  FILMEN: visas när du startar en ny värld
//  Roboten 6-78 och MR. Anton berättar vad du ska göra på Titan
// =====================================================
// Lägg till en rad för att göra filmen längre! bild = vad kameran visar
// anton och robot = [sekund, min, rörelse]. Minerna och rörelserna finns längre ner
const FILM = [
  { vem: '6-78', bild: 'landning', text: 'Pip pop! Vi landar på Titan, Saturnus största måne.' },
  { vem: 'MR. Anton', bild: 'bada', text: 'Hej! Jag heter MR. Anton, och det här är min robot 6-78.',
    anton: [[0, 'cool', 'kors'], [0.3, 'cool', 'avglas'], [1.4, 'glad', 'vinka'], [2.5, 'blinkar', 'visa'], [4.2, 'cool', 'kors']],
    robot: [[0, 'glad', 'titta'], [2.5, 'forvanad', 'hander'], [3.3, 'glad', 'jubla']] },
  { vem: '6-78', bild: 'robot', text: 'Hej, utforskare! Det bor många konstiga varelser här på Titan.',
    anton: [[0, 'glad', 'kors']],
    robot: [[0, 'glad', 'vinka'], [1.5, 'forvanad', 'hander'], [3, 'fundersam', 'kli']] },
  { vem: 'MR. Anton', bild: 'aliens', text: 'Vi vet inte så mycket om dem. Vad äter de? Var sover de? Varför hoppar de runt?',
    anton: [[0, 'fundersam', 'haka'], [1.7, 'undrar', 'axlar']],
    robot: [[0, 'fundersam', 'fundera']] },
  { vem: 'MR. Anton', bild: 'titan', text: 'Därför behöver vi dig! Du ska utforska Titan och forska på alla aliens.',
    anton: [[0, 'bestamd', 'vila'], [2.5, 'bestamd', 'peka'], [4.1, 'blinkar', 'tumme']],
    robot: [[0, 'bestamd', 'honnor']] },
  { vem: '6-78', bild: 'robot', text: 'Sug upp dem med dammsugaren och låt dem bo i magnetfälten, så kan vi lära oss mer om dem.',
    anton: [[0, 'glad', 'kors']],
    robot: [[0, 'bestamd', 'sug'], [2.5, 'glad', 'snurr'], [4, 'blinkar', 'vinka']] },
  { vem: 'MR. Anton', bild: 'bada', text: 'Lycka till! 6-78 följer med dig och visar hur allt funkar.',
    anton: [[0, 'glad', 'tumme'], [1.3, 'cool', 'paglas'], [2.7, 'cool', 'hatt'], [4.2, 'cool', 'kors'], [8, 'cool', 'tumme'], [10, 'cool', 'kors']],
    robot: [[0, 'glad', 'jubla'], [1.4, 'glad', 'snurr'], [2.8, 'bestamd', 'honnor'], [4.2, 'glad', 'vila'], [6.5, 'blinkar', 'vinka'], [9, 'cool', 'titta'], [11, 'forvanad', 'hander']] },
];
const LANDAT = 6.5;                                           // sekunder tills skeppet står på marken
const filmFigurer = {};

function byggFilm() {
  const f = filmFigurer, spegling = byggSpegling(), vid = (fig, a, b, vrid) => { const [x, z] = franSkepp(a, b); fig.g.position.set(x, mark(x, z), z); fig.g.rotation.y = SKEPP.dorr + vrid; scen.add(fig.g); return fig; };
  f.anton = vid(byggAnton(spegling), -0.75, 11, 0.16);
  f.robot = vid(byggRobot(spegling), 0.8, 11.2, -0.16);
  let bast = -99;                                             // letar upp en plan plats utan svampar framför kameran
  for (let i = 0; i < 300; i++) {
    const x = slump(-20, 20), z = slump(-152, -118), h = mark(x, z + 3);
    const poang = Math.min(6, ...svampar.map(s => Math.hypot(s.x - x, s.z - z - 3))) - 2 * Math.max(...[[0, 0], [-2.3, 0], [2.3, 0], [0, 6.5]].map(([a, b]) => Math.abs(mark(x + a, z + b) - h)));
    if (poang > bast) { bast = poang; f.x = x; f.z = z; }
  }
  f.aliens = ['slime', 'rosa', 'bla'].map((sort, i) => {      // tre aliens som väntar på Stenkullarna
    const { liv, delar } = livModell(sort), g = new THREE.Group(), sida = (i - 1) * 2.3, x = f.x + sida, z = f.z - (i === 1 ? 0.8 : 0);
    g.add(...delar);
    Object.assign(g.userData, { liv, sort: ALIENSORTER[sort] });
    g.position.set(x, mark(x, z), z);
    g.rotation.y = -sida * 0.12;
    scen.add(g);
    return g;
  });
  f.eld = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 24, 1, true).rotateX(Math.PI).translate(0, -4.3, 0), new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  SKEPP.grupp.add(f.eld);
}

// ---------- Kameran ----------
const filmSikte = new THREE.Vector3();
function filma(a, b, hojd, motA, motB, motHojd) {             // platser räknade från rymdskeppets dörr
  const [x, z] = franSkepp(a, b), [mx, mz] = franSkepp(motA, motB);
  kamera.position.set(x, mark(x, z) + hojd, z);
  kamera.lookAt(filmSikte.set(mx, mark(mx, mz) + motHojd, mz));
}
const BILDER = {
  landning(t) {                                               // först Saturnus, sedan skeppet som landar
    const kvar = 1 - begransa(t / LANDAT, 0, 1), hojd = 150 * kvar * kvar, k = mjuk(1.6, 3.4, t), [x, z] = franSkepp(8, 27);
    SKEPP.grupp.position.y = hojd;
    filmFigurer.eld.visible = kvar > 0;
    filmFigurer.eld.scale.set(1, 0.8 + 0.3 * Math.random(), 1);
    kamera.position.set(x, 2.2, z);
    const saturnus = filmSikte.set(-190, 175, -480).normalize(), skepp = new THREE.Vector3(SKEPP.x - x, hojd + 4.5, SKEPP.z - z).normalize();
    kamera.lookAt(saturnus.lerp(skepp, k).add(kamera.position));
    if (t > LANDAT - 1.2 && t < LANDAT + 0.2) for (let i = 0; i < 2; i++) { const v = slump(0, VARV); jordsprut(SKEPP.x + Math.cos(v) * 5, 0.3, SKEPP.z + Math.sin(v) * 5, 4, 0xc2a08a, 1.5); }
  },
  bada(t) {                                                   // börjar nära MR. Anton och glider ut så att man ser båda
    const k = mjuk(0.6, 3.2, t), fran = (a, b) => a + (b - a) * k;
    filma(fran(-0.55, 0.3), fran(12.95, 14.5), fran(1.7, 1.55), fran(-0.72, 0), 11, fran(1.36, 1.1));
  },
  robot: t => filma(0.15, 13.9 - t * 0.03, 1.45, 0.62, 11.2, 1.42),
  anton: t => filma(-0.35 - t * 0.03, 13.2, 1.55, -0.72, 11, 1.3),
  aliens(t) {                                                 // först MR. Anton som funderar, sedan varelserna
    if (t < 2.9) return BILDER.anton(t);
    t -= 2.9;
    const { x, z } = filmFigurer;
    kamera.position.set(x - 1.6 + t * 0.3, mark(x, z + 6.5) + 1.9, z + 6.5);
    kamera.lookAt(filmSikte.set(x, mark(x, z) + 1, z));
  },
  titan(t) {                                                  // flyger över kanjonen och slutar hos MR. Anton
    if (t > 2.4) return BILDER.anton(t - 2.4);
    kamera.position.set(-35 + t * 3, 34 + t * 0.8, 62 - t * 6);
    kamera.lookAt(filmSikte.set(20, 2, -70));
  },
};

// ---------- Minerna ----------
// bryn = höjd, arg = brynen pekar neråt mot näsan, ett = höjer ett bryn, lock = hur stängda ögonen är, kisa = undre ögonlocken, blick = [åt sidan, upp]
const MINER = {
  cool: { bryn: -0.2, arg: 0.25, ett: 0.8, lock: 0.3, kisa: 0.1, smil: 0.55, sned: 0.9, blick: [0, 0] },
  glad: { bryn: 0.7, arg: -0.15, ett: 0, lock: 0.06, kisa: 0.26, smil: 1.25, sned: 0, oppen: 0.45, blick: [0, 0] },
  fundersam: { bryn: 0.1, arg: 0.3, ett: 1.3, lock: 0.2, kisa: 0.15, smil: -0.35, sned: 0.5, bred: 0.7, blick: [0.7, 0.8] },
  undrar: { bryn: 1.1, arg: -0.7, ett: 0, lock: 0, kisa: 0, smil: -0.5, sned: 0, bred: 0.75, blick: [0, 0.1] },
  bestamd: { bryn: -0.5, arg: 0.9, ett: 0, lock: 0.2, kisa: 0.2, smil: 0.5, sned: 0.3, blick: [0, 0] },
  blinkar: { bryn: 0.4, arg: 0, ett: 0.8, lock: 0.08, kisa: 0.2, smil: 1.2, sned: 0.7, blund: 1, blick: [0, 0] },
  forvanad: { bryn: 1.4, arg: -0.3, ett: 0, lock: 0, kisa: 0, smil: -0.2, sned: 0, oppen: 0.9, bred: 0.5, blick: [0, 0] },
};
const ROBOTOGON = { cool: ['streck', 'streck'], glad: ['bage', 'bage'], fundersam: ['ring', 'streck'], undrar: ['ring', 'ring'], bestamd: ['ring', 'ring'], blinkar: ['bage', 'streck'], forvanad: ['stor', 'stor'] };

// ---------- Rörelserna ----------
// Varje rörelse säger var händerna ska vara [höger, upp, fram] och kan också luta kroppen och huvudet. h = handen till höger i bild, v = till vänster
const sv = Math.sin;
const RORELSER = {
  anton: {
    vila: t => ({ h: [0.3, 0.7, 0.06 + sv(t * 1.6) * 0.01], v: [-0.3, 0.7, 0.06] }),
    kors: t => ({ h: [-0.11, 0.985 + sv(t * 1.8) * 0.006, 0.215], v: [0.11, 0.95 + sv(t * 1.8) * 0.006, 0.2], luta: 0.03, huvud: [-0.04, 0.1, 0.06] }),
    vinka: t => ({ h: [0.44 + sv(t * 9) * 0.07, 1.4, 0.14], v: [-0.27, 0.75, 0.1], luta: -0.05, huvud: [0, 0, 0.1] }),
    visa: t => ({ h: [0.62, 1.12 + sv(t * 3) * 0.02, 0.16], v: [-0.27, 0.75, 0.1], luta: -0.08, huvud: [0, 0.5, -0.05], blick: [0.8, 0] }),
    haka: t => ({ h: [0.07 + sv(t * 7) * 0.012, 1.19, 0.235], v: [0.06, 0.97, 0.2], luta: 0.04, huvud: [-0.1, 0.25, 0.12] }),
    axlar: t => ({ h: [0.46, 1.08 + sv(t * 3) * 0.02, 0.2], v: [-0.46, 1.08 + sv(t * 3) * 0.02, 0.2], upp: 0.03, huvud: [0, 0, sv(t * 2.6) * 0.16] }),
    peka: t => ({ h: [0.16, 1.17, 0.42 + Math.max(0, sv(t * 7)) * 0.05], v: [-0.27, 0.75, 0.1], hand: 'peka', framat: 0.07, huvud: [0.06, 0, 0] }),
    tumme: t => ({ h: [0.25, 1.1 + Math.abs(sv(t * 5)) * 0.025, 0.37], v: [-0.27, 0.75, 0.1], hand: 'tumme', luta: -0.04, huvud: [0.03, 0, 0.12] }),
    avglas: t => ({ h: t < 0.6 ? [0.13, 1.4, 0.24] : [0.07, 0.98, 0.2], v: [-0.27, 0.75, 0.1], huvud: [t < 0.6 ? 0.12 : 0, 0, 0] }),
    paglas: t => ({ h: t < 0.45 ? [0.07, 0.98, 0.2] : [0.13, 1.4, 0.24], v: [-0.27, 0.75, 0.1], huvud: [t < 0.45 ? 0.15 : 0.02, 0, 0] }),
    hatt: t => ({ h: [0.27, 1.53, 0.16], v: [-0.27, 0.75, 0.1], huvud: [0.2 + sv(t * 4) * 0.05, 0, 0.1], framat: 0.05 }),
  },
  robot: {
    vila: t => ({ h: [0.4, 0.52, 0.08 + sv(t * 2) * 0.02], v: [-0.4, 0.52, 0.08] }),
    vinka: t => ({ h: [0.56 + sv(t * 10) * 0.09, 1.34, 0.12], v: [-0.4, 0.52, 0.08], luta: sv(t * 5) * 0.05, huvud: [0, 0, sv(t * 5) * 0.12] }),
    jubla: t => ({ h: [0.52, 1.3 + sv(t * 11) * 0.07, 0.12], v: [-0.52, 1.3 - sv(t * 11) * 0.07, 0.12], upp: Math.abs(sv(t * 5.5)) * 0.09, huvud: [-0.1, 0, sv(t * 5.5) * 0.12] }),
    kli: t => ({ h: [0.37 + sv(t * 13) * 0.02, 1.38, 0.1], v: [-0.34, 0.72, 0.28], huvud: [0, -0.2, -0.24] }),
    hander: t => ({ h: [0.52, 0.95 + sv(t * 4) * 0.05, 0.3], v: [-0.52, 0.95 - sv(t * 4) * 0.05, 0.3], hals: 0.07, huvud: [0, sv(t * 2) * 0.3, 0] }),
    sug: t => ({ h: [0.13, 0.94, 0.38 + sv(t * 8) * 0.06], v: [-0.1, 0.88, 0.36 + sv(t * 8) * 0.06], framat: 0.1, vrid: sv(t * 2.2) * 0.3, huvud: [0.08, 0, 0] }),
    honnor: () => ({ h: [0.38, 1.44, 0.2], v: [-0.36, 0.5, 0.02], framat: -0.04, hals: 0.03 }),
    snurr: t => ({ h: [0.66, 1.0, 0.05], v: [-0.66, 1.0, 0.05], vrid: mjuk(0, 1.3, t) * VARV, hals: 0.03 }),
    titta: t => ({ h: [0.4, 0.52, 0.08], v: [-0.4, 0.52, 0.08], rulla: sv(t * 2.4) * 0.06, huvud: [0, -0.55, 0.08] }),
    fundera: t => ({ h: [0.13, 1.16, 0.33 + sv(t * 6) * 0.012], v: [-0.06, 0.95, 0.34], huvud: [-0.12, 0.25, 0.14] }),
  },
};
const nuvarande = (lista, t) => { let r = lista[0]; for (const rad of lista) if (rad[0] <= t) r = rad; return r; };
const NYMIN = { bryn: 0, arg: 0, ett: 0, lock: 0, kisa: 0, smil: 0, sned: 0, oppen: 0, bred: 1, bx: 0, by: 0, luta: 0, framat: 0, upp: 0, vrid: 0, rulla: 0, hals: 0, h0: 0, h1: 0, h2: 0 };

function spelaFigur(f, vilken, lista, dt, tid, talar, t = filmen.t) {   // flyttar figuren mjukt mot rätt min och rätt rörelse
  if (filmen && filmen.nr === FILM.length - 1 && t > 5) t = 5 + (t - 5) % 8;   // sista repliken väntar på dig, så då börjar de om
  const [start, minnamn, namn] = nuvarande(lista, t), r = RORELSER[vilken][namn](t - start), m = MINER[minnamn], forsta = !f.min, k = forsta ? 1 : 1 - Math.exp(-dt * 10);
  const s = f.min || (f.min = { ...NYMIN }), blick = r.blick || m.blick, hu = r.huvud || [0, 0, 0];
  const mal = { ...NYMIN, bryn: m.bryn, arg: m.arg, ett: m.ett, lock: m.lock, kisa: m.kisa, smil: m.smil, sned: m.sned, oppen: m.oppen || 0, bred: m.bred || 1, bx: blick[0], by: blick[1], luta: r.luta || 0, framat: r.framat || 0, upp: r.upp || 0, rulla: r.rulla || 0, hals: r.hals || 0, h0: hu[0] + sv(tid * 1.3) * 0.02, h1: hu[1] + sv(tid * 0.8) * 0.05, h2: hu[2] };
  for (const n in s) if (n !== 'vrid') s[n] += (mal[n] - s[n]) * k;
  s.vrid = r.vrid || 0;                                       // snurren går ett helt varv, så den ska inte snurra tillbaka
  const prat = talar ? Math.abs(sv(tid * 11)) * (0.65 + 0.35 * sv(tid * 4.7)) : 0;
  f.vila = f.vila || { x: f.g.position.x, y: f.g.position.y, z: f.g.position.z, v: f.g.rotation.y };
  f.g.rotation.set(s.framat, f.vila.v + s.vrid, s.luta + sv(tid * 1.1 + f.vila.v) * 0.012);
  f.g.position.set(f.vila.x + s.rulla, f.vila.y + (vilken === 'robot' ? s.upp : 0), f.vila.z);
  f.huvud.rotation.set(s.h0 + (talar ? sv(tid * 6) * 0.045 : 0), s.h1, s.h2 + (talar ? sv(tid * 4) * 0.03 : 0));
  [r.v, r.h].forEach((p, i) => {
    f.hander[i].lerp(armV[0].set(...p), k);
    if (vilken === 'anton') f.armar[i].position.y = 1.085 + s.upp;
    stallArm(f.armar[i], f.hander[i]);
  });
  const blinkar = (tid + (vilken === 'robot' ? 1.7 : 0)) % 3.7 < 0.13;
  if (vilken === 'anton') antonsAnsikte(f, s, m, r, prat, blinkar);
  else robotensAnsikte(f, s, minnamn, prat, blinkar, tid);
}
function antonsAnsikte(f, s, m, r, prat, blinkar) {
  f.ogon.forEach(o => {
    const ett = o.sida > 0 ? Math.max(0, s.ett) : 0, blund = blinkar || (m.blund && o.sida > 0);
    o.blund = (o.blund || 0) + ((blund ? 1 : 0) - (o.blund || 0)) * 0.45;
    stallLock(o.ovre, s.lock * (1 - ett * 0.5) * (1 - o.blund) + o.blund * 0.8, -o.sida * s.arg * -0.45, 1);
    stallLock(o.undre, Math.max(s.kisa, o.blund * 0.25), 0, -1);
    const x = s.bx * 0.013 - o.sida * 0.005, y = s.by * 0.014;
    o.iris.position.set(x, y, 0.025 * Math.sqrt(Math.max(0, 1 - (x / 0.042) ** 2 - (y / 0.05) ** 2)) - 0.0015);
    o.bryn.position.y = 0.09 + s.bryn * 0.01 + ett * 0.014;
    o.bryn.rotation.z = o.sida * (s.arg * 0.38 + 0.03 - ett * 0.06);
  });
  const mun = { smil: s.smil, sned: s.sned, oppen: Math.max(s.oppen * (prat ? 0.4 : 1), prat), bred: s.bred };
  stallMun(f.mun, f.yta, mun, false);
  stallMun(f.tander, f.yta, mun, true);
  for (const n in f.armar[1].hander) { f.armar[1].hander[n].visible = n === (r.hand || 'oppen'); f.armar[0].hander[n].visible = n === 'oppen'; }
  // Solglasögonen: på i början, av när han hälsar och på igen i slutet
  const sist = FILM.length - 1, { nr, t } = filmen || { nr: 2, t: 0 }, lage = nr < 1 || (nr === 1 && t < 0.75) || (nr === sist && t > 2.35) ? 'pa' : (nr === 1 && t < 1.25) || (nr === sist && t > 1.75) ? 'handen' : 'fickan';
  const till = lage === 'handen' ? f.g : f.huvud;
  f.glasogon.visible = lage !== 'fickan';
  if (f.glasogon.parent !== till) till.add(f.glasogon);
  if (lage === 'handen') f.glasogon.position.copy(f.hander[1]).add(armV[0].set(-0.13, 0.012, -0.045)); else f.glasogon.position.set(0, 0.014, 0.2);
  f.glasogon.scale.setScalar(lage === 'handen' ? 0.9 : 1);
}
function robotensAnsikte(f, s, minnamn, prat, blinkar, tid) {
  f.ogon.forEach((o, i) => {
    const typ = blinkar ? 'streck' : ROBOTOGON[minnamn][i], sida = i ? 1 : -1, ett = sida > 0 ? s.ett : 0;
    for (const n in o.former) o.former[n].visible = n === typ;
    o.position.set(sida * 0.105 + s.bx * 0.008, 0.025 + s.by * 0.008, 0.212);
    o.bryn.position.y = 0.094 + s.bryn * 0.008 + ett * 0.008;
    o.bryn.rotation.z = sida * s.arg * 0.5;
  });
  f.mun.children.forEach((l, i) => {                          // lamporna i munnen böjer sig till ett leende
    const u = (i - 4) / 4;
    l.position.y = (u * u - 0.4) * 0.028 * s.smil + u * 0.008 * s.sned;
    l.position.x = u * 0.066 * s.bred;
    l.scale.y = 0.5 + 0.5 * s.oppen + prat * (1.9 - Math.abs(u)) * (0.6 + 0.4 * sv(tid * 23 + i * 2));
  });
  f.huvud.position.y = 1.5 + sv(tid * 2.4) * 0.012 + s.hals;
}

// ---------- Filmen spelas ----------
function visaFilm() {
  if (!filmFigurer.anton) byggFilm();
  $('meny').style.display = $('hud').style.display = 'none';
  $('film').style.display = 'block';
  if (document.activeElement) document.activeElement.blur();
  startaLjud();
  filmen = { nr: -1, t: 0, rost: 0 };
  kamera.fov = 50;
  spelaBrus(ljudmotor.currentTime + 0.1, LANDAT, 0.22, 'lowpass', 300, 900, musik.ut);   // raketmotorn
  nastaReplik();
}
function nastaReplik() {
  filmen.nr++;
  filmen.t = 0;
  const r = FILM[filmen.nr];
  if (!r) return slutaFilm();
  SKEPP.grupp.position.y = 0;
  filmFigurer.eld.visible = false;
  for (const f of [filmFigurer.anton, filmFigurer.robot]) f.g.visible = r.bild !== 'landning';
  for (const a of filmFigurer.aliens) a.visible = r.bild === 'aliens';
  filmen.text = [...T(r.text)];
  filmen.fart = filmen.text.length / (1 + r.text.length / 30);   // lika lång tid på alla språk
  $('filmnamn').textContent = T(r.vem);
  $('filmnamn').className = r.vem === '6-78' ? 'robot' : '';
  $('filmnasta').textContent = T(filmen.nr === FILM.length - 1 ? 'Starta äventyret' : 'Nästa');
  $('filmhoppa').textContent = T('Hoppa över');
}
const pratarKlart = () => filmen.t * filmen.fart >= filmen.text.length;
function filmKlick() {                                        // första klicket visar hela texten, nästa går vidare
  if (!filmen) return;
  if (!pratarKlart()) filmen.t = Math.max(filmen.t, filmen.text.length / filmen.fart);
  else nastaReplik();
}
function slutaFilm() {
  if (!filmen) return;
  filmen = null;
  SKEPP.grupp.position.y = 0;
  for (const g of [filmFigurer.anton.g, filmFigurer.robot.g, filmFigurer.eld, ...filmFigurer.aliens]) g.visible = false;
  kamera.fov = 75;
  kamera.clearViewOffset();
  $('film').style.display = 'none';
  starta();
}
function uppdateraFilm(dt, tid) {
  filmen.t += dt;
  const r = FILM[filmen.nr], t = filmen.t, langd = filmen.text.length, visat = Math.min(langd, Math.floor(t * filmen.fart)), pratar = visat < langd, sista = filmen.nr === FILM.length - 1;
  if (!sista && t > Math.max(langd / filmen.fart + 2.6, r.bild === 'landning' ? LANDAT + 1 : 0)) return nastaReplik();   // sista repliken väntar på dig
  $('filmtext').firstElementChild.textContent = filmen.text.slice(0, visat).join('');
  $('filmtext').lastElementChild.textContent = filmen.text.slice(visat).join('');
  const { anton, robot, aliens } = filmFigurer;
  if (r.anton) {
    spelaFigur(anton, 'anton', r.anton, dt, tid, pratar && r.vem === 'MR. Anton');
    spelaFigur(robot, 'robot', r.robot, dt, tid, pratar && r.vem === '6-78');
  }
  aliens.forEach((a, i) => {                                  // hoppar och tittar sig omkring
    uppdateraLiv(a.userData.liv, a.userData.sort, a, dt, tid, { pratar: true });
    const h = a.userData.sort.gar ? 0.5 : Math.abs(Math.sin(tid * 3.2 + i * 1.3)), x = a.position.x;
    a.position.y = mark(x, a.position.z) + (a.userData.sort.gar ? 0 : h * 0.7);
    a.scale.set(1.12 - h * 0.14, 0.86 + h * 0.2, 1.12 - h * 0.14);
  });
  if (pratar && (filmen.rost -= dt) <= 0 && ljudmotor.state === 'running') {   // rösterna: pip för roboten, mummel för MR. Anton
    const nu = ljudmotor.currentTime + 0.02, arRobot = r.vem === '6-78';
    filmen.rost = arRobot ? slump(0.08, 0.13) : slump(0.11, 0.17);
    spelaNot(arRobot ? slump(80, 96) : slump(46, 54), nu, arRobot ? 0.07 : 0.12, arRobot ? 0.022 : 0.09, arRobot ? 'square' : 'triangle', musik.ut);
  }
  uppdateraMusik(dt, false);
  uppdateraDygn(0);
  BILDER[r.bild](t);
  kamera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.15, innerWidth, innerHeight);   // flyttar upp bilden ovanför texten
  kamera.updateMatrixWorld();
}

$('film').onclick = filmKlick;
$('filmhoppa').onclick = e => { e.stopPropagation(); slutaFilm(); };
addEventListener('keydown', e => {
  if (!filmen || e.repeat) return;
  if (e.code === 'Escape') return slutaFilm();
  if (!['Space', 'Enter', 'KeyF'].includes(e.code) || e.target.closest('button')) return;
  e.preventDefault();
  filmKlick();
});
