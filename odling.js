// =====================================================
//  TRÄDGÅRDEN: odla mat på en tom plats vid basen
//  Man kan bara odla mat som man har hittat (som står i alienboken)
// =====================================================
const ODLINGSTID = 45;                                        // så många sekunder tar det för en planta att växa klart
const BADDAR = {                                              // hur det ser ut där maten växer
  svamp: { botten: 0x4b2d1e, storlek: 0.95 },                 // jord
  sjogras: { botten: 0x2c6f78, storlek: 0.55, vatten: true }, // en damm
  malm: { botten: 0x4a4456, storlek: 1.05 },                  // mörk sten
};
const baddGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.1, 40), baddKant = new THREE.TorusGeometry(5.7, 0.3, 8, 44).rotateX(Math.PI / 2).scale(1, 1.3, 1);
const baddKantMat = new THREE.MeshLambertMaterial({ color: 0xb98a6c, flatShading: true });
const dammMat = new THREE.MeshPhongMaterial({ color: 0x3fb4d8, transparent: true, opacity: 0.45, shininess: 160, depthWrite: false });

// typ = maten som ska växa, eller null för att ta bort. vaxt = hur stora plantorna är (0-1) när man laddar ett sparat spel
function sattOdling(f, typ, vaxt = []) {
  for (const s of f.vaxter || []) {
    s.vaxt = 0;
    visaVaxt(s);
    vaxande.splice(vaxande.indexOf(s), 1);
  }
  if (f.badd) { scen.remove(f.badd); f.badd = null; }
  f.vaxter = [];
  f.odling = typ || null;
  if (typ) {
    const B = BADDAR[typ], botten = new THREE.Mesh(baddGeo, new THREE.MeshLambertMaterial({ color: B.botten }));
    f.badd = new THREE.Group();
    f.badd.position.set(f.x, 0.06, f.z);
    f.badd.add(botten, new THREE.Mesh(baddKant, baddKantMat));
    if (B.vatten) {
      const v = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40).rotateX(-Math.PI / 2), dammMat);
      v.position.y = 0.28;
      f.badd.add(v);
    }
    scen.add(f.badd);
    for (let i = 0; i < ODLADE; i++) {                        // två i mitten och resten i en ring
      const r = i < 2 ? 1.3 : 3.9, v = i < 2 ? i * Math.PI : i * VARV / (ODLADE - 2);
      const s = { typ, nr: MATSORTER[typ].antal + falten.indexOf(f) * ODLADE + i, x: f.x + Math.cos(v) * r, y: 0.1, z: f.z + Math.sin(v) * r, storlek: B.storlek * slump(0.85, 1.15), vrid: slump(0, 6), upp: UPPAT, vaxt: vaxt[i] || 0, vanta: slump(0, 5), sug: 0, tid: ODLINGSTID };
      f.vaxter.push(s);
      vaxande.push(s);
      visaVaxt(s);
    }
  }
  sattNiva(f, f.niva);                                        // knappen, skylten och lampan
}
function byggOdling(f, typ) {
  if (f.odling === typ || !hittade.includes(typ)) return;
  sattOdling(f, typ);
  jordsprut(f.x, 0.3, f.z, 40, BADDAR[typ].botten, 1.4);
  melodi([330, 440, 554, 659]);
  prata('En trädgård! Sug upp maten när den har vuxit klart. Sedan växer den ut igen.', 6);
}
function rivOdling(f) {
  sattOdling(f, null);
  jordsprut(f.x, 0.5, f.z, 40, 0x8a5c40, 1.5);
  melodi([554, 440, 330]);
  prata('Borttaget!', 4);
}
