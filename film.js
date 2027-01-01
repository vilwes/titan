// =====================================================
//  FILMEN: visas när du startar en ny värld
//  Roboten 6-78 och MR. Anton berättar vad du ska göra på Titan
// =====================================================
// Lägg till en rad för att göra filmen längre! bild = vad kameran visar
const FILM = [
  { vem: '6-78', bild: 'landning', text: 'Pip pop! Vi landar på Titan, Saturnus största måne.' },
  { vem: 'MR. Anton', bild: 'bada', text: 'Hej! Jag heter MR. Anton, och det här är min robot 6-78.' },
  { vem: '6-78', bild: 'robot', text: 'Hej, utforskare! Det bor många konstiga varelser här på Titan.' },
  { vem: 'MR. Anton', bild: 'aliens', text: 'Vi vet inte så mycket om dem. Vad äter de? Var sover de? Varför hoppar de runt?' },
  { vem: 'MR. Anton', bild: 'titan', text: 'Därför behöver vi dig! Du ska utforska Titan och forska på alla aliens.' },
  { vem: '6-78', bild: 'robot', text: 'Sug upp dem med dammsugaren och låt dem bo i magnetfälten, så kan vi lära oss mer om dem.' },
  { vem: 'MR. Anton', bild: 'bada', text: 'Lycka till! 6-78 följer med dig och visar hur allt funkar.' },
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
    filma(fran(-0.55, 0.3), fran(12.4, 14.3), fran(1.75, 1.55), fran(-0.72, 0), 11, fran(1.5, 1.22));
  },
  robot: t => filma(0.15, 13.9 - t * 0.03, 1.45, 0.62, 11.2, 1.42),
  aliens(t) {
    const { x, z } = filmFigurer;
    kamera.position.set(x - 1.6 + t * 0.3, mark(x, z + 6.5) + 1.9, z + 6.5);
    kamera.lookAt(filmSikte.set(x, mark(x, z) + 1, z));
  },
  titan(t) {                                                  // flyger över kanjonen
    kamera.position.set(-35 + t * 3, 34 + t * 0.8, 62 - t * 6);
    kamera.lookAt(filmSikte.set(20, 2, -70));
  },
};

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
  for (const [f, namn] of [[anton, 'MR. Anton'], [robot, '6-78']]) {
    const talar = pratar && r.vem === namn, vinkar = talar || sista;
    f.mun.scale.y = talar ? 0.5 + 1.3 * Math.abs(Math.sin(tid * 13)) : f.munvila;
    f.huvud.rotation.set(talar ? Math.sin(tid * 6) * 0.05 : 0, Math.sin(tid * 0.9 + (f === anton ? 0 : 2)) * 0.12, talar ? Math.sin(tid * 4) * 0.05 : 0);
    f.armar[0].rotation.set(0, 0, -0.18 - Math.sin(tid * 1.6) * 0.03);
    f.armar[1].rotation.set(0, 0, vinkar ? 2.45 + Math.sin(tid * 7) * 0.3 : 0.18 + Math.sin(tid * 1.6) * 0.03);
  }
  robot.ogon.forEach(o => { o.scale.y = tid % 3.4 < 0.13 ? 0.1 : 1; });   // blinkar
  anton.blund.forEach(l => { l.visible = tid % 4.1 < 0.12; });
  robot.huvud.position.y = 1.5 + Math.sin(tid * 2.4) * 0.02;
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
