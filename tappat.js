// =====================================================
//  SAKER SOM ALIENS TAPPAR: en varje gång de äter. Blob äter inget och tappar lite slime var femte minut
//  De ligger på marken och kan sugas upp precis som mat, men ingen äter dem
// =====================================================
const SLIMETID = 5 * 60;                                      // sekunder mellan varje gång en Blob tappar slime
const TAPPAR = { slime: 'slem', natt: 'skuggbit', bla: 'vatten', rosa: 'har' };
{
  const klump = new THREE.SphereGeometry(0.34, 16, 10, 0, VARV, 0, Math.PI * 0.6).scale(1.15, 0.75, 1).translate(0, 0.08, 0);
  const liten = new THREE.SphereGeometry(0.13, 10, 7).translate(0.42, 0.08, 0.12);
  const droppe = new THREE.LatheGeometry([[0, 0], [0.17, 0.04], [0.26, 0.17], [0.27, 0.3], [0.19, 0.46], [0.08, 0.62], [0, 0.76]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const rok = new THREE.LatheGeometry([[0, 0], [0.24, 0.07], [0.31, 0.22], [0.24, 0.4], [0.1, 0.58], [0, 0.82]].map(([r, y]) => new THREE.Vector2(r, y)), 12), p = rok.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.16 * y * Math.sin(y * 8)); }   // fladdrar som Nattols svans
  rok.computeVertexNormals();
  const stra = Array.from({ length: 11 }, (_, i) => ({
    geo: new THREE.ConeGeometry(0.055, 0.62, 5).translate(0, 0.31, 0).rotateZ((i - 5) * 0.17).rotateY(i * 2.4).translate(0, 0.02, 0),
    farg: [0xff4fa8, 0xff88c8, 0xe63590][i % 3],
  }));
  const blankt = (farg, sken, opacity) => kantljus(new THREE.MeshPhongMaterial({ color: farg, emissive: sken, transparent: true, opacity, shininess: 150, specular: 0xffffff }), 0.7);
  const slem = blankt(0x45c8ff, 0x0a3550, 0.85);
  // sak = ingen mat: den går inte att odla och ingen äter den
  Object.assign(MATSORTER, {
    slem: { namn: 'Slime', sak: true, los: 1, mitt: 0.3, delar: [[klump, slem], [liten, slem]], tips: 'Lite slime! Blob tappar lite var femte minut.' },
    skuggbit: { namn: 'Skugga', sak: true, los: 1, mitt: 0.3, delar: [[rok, blankt(0x0c0914, 0x1a0f38, 0.9)]], tips: 'En bit av Nattols skugga! Nattol tappar en bit när den äter.' },
    vatten: { namn: 'Vatten', sak: true, los: 0.9, mitt: 0.3, delar: [[droppe, blankt(0x8fdcff, 0x15506a, 0.65)]], tips: 'Lite vatten från en Dykares skinn! Det är bara vanligt vatten.' },
    har: { namn: 'Telos', sak: true, los: 1, mitt: 0.3, delar: [[slaIhop(stra), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40 })]], tips: 'Telos! Det är hår från en Teleportare. Den tappar det när den äter.' },
  });
}
function tappa(a) {
  const hemma = a.lage === 'hemma', typ = TAPPAR[a.sortnamn], p = a.g.position;
  const ligger = losMat.filter(m => MATSORTER[m.typ].sak);
  if (hemma ? ligger.filter(m => m.falt === a.falt).length >= 24 : ligger.length >= 120) return;   // inte hur många som helst
  const m = skapaMat(p.clone().setY(p.y + 0.9 * a.sort.storlek), 'skjuten', typ);
  m.fart.set(slump(-1.6, 1.6), 4, slump(-1.6, 1.6));
  if (hemma) { m.fart.x += (a.falt.x - p.x) * 0.4; m.fart.z += (a.falt.z - p.z) * 0.4; }   // in mot mitten, så att den stannar i magnetfältet
  if (!langtBort(p) && Math.hypot(p.x - spelare.x, p.z - spelare.z) < 30) ljud(420, 0.12, 'sine', 210);
}
// Saker som ligger i magnetfälten sparas: [sort, plats, våning]
const sparaSaker = () => losMat.filter(m => m.falt && m.falt.niva > 0 && MATSORTER[m.typ].sak).map(m => [m.typ, ...m.g.position.toArray().map(v => +v.toFixed(1)), falten.indexOf(m.falt), m.vaning]);
function laddaSaker(lista = []) {
  for (const [typ, x, y, z, f, vaning] of lista) if (MATSORTER[typ]) Object.assign(skapaMat(new THREE.Vector3(x, y, z), 'ligger', typ), { falt: falten[f], vaning });
}
