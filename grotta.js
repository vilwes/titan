// =====================================================
//  LABBET: grottan i berget bredvid och bakom raketen
//  Måtten räknas från ingången: x = åt sidan, z = utåt (minus = in i berget)
// =====================================================
const labb = { inne: new THREE.Group(), bubblor: [], holo: null, sagt: false };
{
  const tunnel = (x, y, z) => Math.max(Math.hypot(x, Math.max(0, y - 1.7)) - 1.9, -z - 9);
  const rum = (x, y, z) => Math.hypot(x, y * 1.25, z - GROTTA.rum) - GROTTA.radie;
  const knolig = (x, y, z) => 0.16 * Math.sin(x * 1.7 + z) * Math.sin(y * 2.1 + 1) + 0.12 * Math.sin(z * 2.3 - y * 1.3 + x);
  const vit = new THREE.Color(1, 1, 1), flytta = new THREE.Matrix4().makeRotationY(GROTTA.vrid).setPosition(GROTTA.x, GROTTA.golv, GROTTA.z);
  // Samma sten som i kanjonen, men utan hålet som ingången gör i berget
  const stenMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  stenMat.onBeforeCompile = s => { markMat.onBeforeCompile(s); s.uniforms.grotta = { value: new THREE.Vector4(9999, 9999, 0, 1) }; };
  const sten = (geo, ljus) => {                               // ljus(x, y, z) ger [solljus, annat ljus]
    const p = geo.attributes.position, l = [], f = [], c = new THREE.Color(0x96725f);
    for (let i = 0; i < p.count; i++) { l.push(...ljus(p.getX(i), p.getY(i), p.getZ(i))); f.push(c.r, c.g, c.b); }
    geo.setAttribute('ljus', new THREE.Float32BufferAttribute(l, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
    return new THREE.Mesh(geo.applyMatrix4(flytta), stenMat);
  };
  // Klippan runt ingången, med ett hål rakt igenom
  const klippa = (x, y, z) => Math.max((Math.hypot(x / 5.2, (y - 1.2) / 5, (z + 0.6) / 3) - 1) * 2.8 + 1.6 * knolig(x * 0.7, y * 0.7, z * 0.7), -tunnel(x, y, z));
  // Tunneln och det runda rummet
  const berg = (x, y, z) => -Math.max(Math.min(tunnel(x, y, z), rum(x, y, z)) + (y > 0.3 ? knolig(x, y, z) : 0), -y);
  const inne = sten(gjut(berg, [-7.9, -0.6, GROTTA.rum - 7.9], [7.9, 6.4, 1.3], 0.34, () => vit),
    (x, y, z) => [Math.max(0.12, mjuk(-5, 2, z)), 0.62 + 0.75 * Math.max(0, 1 - Math.hypot(x, y - 4, z - GROTTA.rum) / 10)]);
  labb.sten = inne;
  scen.add(inne, sten(gjut(klippa, [-6, -1.2, -3.8], [6, 7, 3.2], 0.3, () => vit), () => [1, 0.85]),
    sten(new THREE.PlaneGeometry(4.4, 2.4, 4, 3).rotateX(-Math.PI / 2).translate(0, 0.01, 1.75), (x, y, z) => [1, 0.8 + 0.2 * mjuk(1, 2.9, z)]));

  // ---------- Skylten ----------
  const malning = (b, h, rita) => {                           // en bild som målas med kod
    const duk = document.createElement('canvas');
    duk.width = b; duk.height = h;
    rita(duk.getContext('2d'));
    const t = new THREE.CanvasTexture(duk);
    t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshBasicMaterial({ map: t });
  };
  const ute = new THREE.Group();
  for (const g of [ute, labb.inne]) { g.position.set(GROTTA.x, GROTTA.golv, GROTTA.z); g.rotation.y = GROTTA.vrid; scen.add(g); }
  const METALL = 0x3b4148, MORK = 0x22262b, GLAS = 0xdff6ff, hallare = [], lyktor = [];
  const lada = (lista, b, h, d, x, y, z, farg, vrid = 0) => lista.push({ geo: new THREE.BoxGeometry(b, h, d).rotateY(vrid).translate(x, y, z), farg });
  const ror = (lista, r1, r2, h, x, y, z, farg, n = 14) => lista.push({ geo: new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z), farg });
  const lysande = new THREE.MeshBasicMaterial({ vertexColors: true });
  const ritaSkylten = c => {                                  // ordet byts när man byter språk
    c.shadowBlur = 0;
    c.fillStyle = '#10302c'; c.fillRect(0, 0, 512, 176);
    c.strokeStyle = '#7ff5e6'; c.lineWidth = 12; c.strokeRect(12, 12, 488, 152);
    c.fillStyle = '#eafffb'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const ord = T('LAB'), stil = px => `bold ${px}px "Trebuchet MS", sans-serif`;
    c.font = stil(128);
    c.font = stil(Math.min(128, Math.floor(128 * 440 / c.measureText(ord).width)));   // långa ord blir mindre så de får plats
    c.shadowColor = '#7ff5e6'; c.shadowBlur = 22; c.fillText(ord, 256, 94);
  };
  const skylt = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.2), malning(512, 176, ritaSkylten));
  labb.ritaSkylt = () => { ritaSkylten(skylt.material.map.image.getContext('2d')); skylt.material.map.needsUpdate = true; };
  skylt.position.set(0, 4.75, 2.77);
  lada(hallare, 3.8, 1.5, 0.22, 0, 4.75, 2.64, METALL);
  for (const s of [-1, 1]) {
    lada(hallare, 0.14, 0.14, 2, s * 1.4, 4.9, 1.7, METALL);
    ror(hallare, 0.1, 0.1, 0.5, s * 2.15, 3.1, 2.5, METALL);
    lyktor.push({ geo: new THREE.SphereGeometry(0.2, 12, 8).translate(s * 2.15, 3.45, 2.5), farg: 0xfff1cf });
  }
  ute.add(skylt, new THREE.Mesh(slaIhop(hallare), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80 })), new THREE.Mesh(slaIhop(lyktor), lysande));

  // ---------- Möblerna ----------
  const saker = [], lyser = [], glas = [], FARGER = [0x5dffb0, 0xff6fb9, 0xffc04a, 0x7fb8ff, 0xc08aff];
  const runt = (v, r, sida = 0) => { const s = Math.sin(v), k = Math.cos(v); return [s * r + k * sida, GROTTA.rum - k * r + s * sida]; };   // v = 0 är längst in
  for (const v of [-1.5, -0.75, 0, 0.75, 1.5]) {              // bänkar längs väggen
    const [x, z] = runt(v, 5.85);
    lada(saker, 3.7, 0.84, 0.95, x, 0.42, z, 0x6d7c86, -v);
    lada(saker, 3.9, 0.1, 1.15, x, 0.9, z, 0xf2f4f4, -v);
    for (const s of [-1, 0, 1]) { const [a, b] = runt(v, 5.36, s * 1.2); lada(saker, 0.5, 0.05, 0.05, a, 0.66, b, METALL, -v); }
  }
  [[-1.5, -1.2], [-1.5, 0.2], [-1.5, 1.1], [-0.75, -1.3], [0.75, 1.3], [1.5, -0.4], [1.5, 0.5]].forEach(([v, sida], nr) => {   // glaskolvar med färgad vätska
    const [x, z] = runt(v, 5.7, sida);
    ror(glas, 0.06, 0.24, 0.42, x, 1.17, z, GLAS);
    ror(glas, 0.06, 0.06, 0.2, x, 1.47, z, GLAS);
    ror(lyser, 0.13, 0.22, 0.22, x, 1.08, z, FARGER[nr % 5]);
  });
  for (let i = 0; i < 7; i++) {                               // provrör i ett ställ
    const [x, z] = runt(-0.75, 5.7, 0.1 + i * 0.17), h = 0.14 + 0.04 * (i * 3 % 5);
    ror(glas, 0.055, 0.055, 0.46, x, 1.22, z, GLAS, 8);
    ror(lyser, 0.045, 0.045, h, x, 1.01 + h / 2, z, FARGER[i % 5], 8);
  }
  { const [x, z] = runt(-0.75, 5.7, 0.6); lada(saker, 1.3, 0.05, 0.22, x, 1.14, z, 0xa8743f, 0.75); }
  {                                                           // mikroskop
    const [x, z] = runt(0.75, 5.7, -0.3), [a, b] = runt(0.75, 5.88, -0.3);
    lada(saker, 0.42, 0.07, 0.5, x, 0.98, z, MORK, -0.75);
    lada(saker, 0.1, 0.62, 0.12, a, 1.28, b, MORK, -0.75);
    lada(saker, 0.3, 0.04, 0.3, x, 1.14, z, 0x555c64, -0.75);
    saker.push({ geo: new THREE.CylinderGeometry(0.07, 0.09, 0.5, 12).rotateX(-0.45).rotateY(-0.75).translate(x, 1.55, z), farg: 0xe8ecec });
  }
  const skarm = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.45), malning(512, 256, c => {   // en skärm med kurvor och aliens
    c.fillStyle = '#06222a'; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#1d5a62'; c.lineWidth = 2;
    for (let i = 0; i <= 512; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); }
    c.strokeStyle = '#5dffb0'; c.lineWidth = 5; c.beginPath();
    for (let x = 0; x < 300; x += 3) c.lineTo(14 + x, 190 - 26 * Math.sin(x * 0.07) - 60 * Math.exp(-(((x - 160) / 16) ** 2)));
    c.stroke();
    ['#45c8ff', '#ff4fa8', '#2f6bff', '#8a6cff'].forEach((f, i) => {
      const x = 354 + i % 2 * 96, y = 72 + (i >> 1) * 104;
      c.fillStyle = f; c.beginPath(); c.ellipse(x, y, 34, 38, 0, 0, VARV); c.fill();
      c.fillStyle = '#fff';
      if (i) for (const s of [-12, 12]) { c.beginPath(); c.arc(x + s, y - 10, 8, 0, VARV); c.fill(); }
    });
  }));
  skarm.position.set(0, 2.15, GROTTA.rum - 5.82);
  lada(saker, 3.1, 1.65, 0.1, 0, 2.15, GROTTA.rum - 5.9, MORK);
  lada(saker, 0.2, 0.5, 0.1, 0, 1.15, GROTTA.rum - 5.95, MORK);
  lada(saker, 1.2, 0.04, 0.35, 0, 0.97, GROTTA.rum - 5.5, MORK);   // tangentbord
  const bubbelgeo = new THREE.SphereGeometry(0.06, 8, 6), bubbelmat = new THREE.MeshBasicMaterial({ color: 0xeafff6 });
  [-2.15, 2.15].forEach((v, nr) => {                          // tankar med bubblande vätska
    const [x, z] = runt(v, 5.6);
    ror(saker, 0.85, 0.95, 0.45, x, 0.22, z, METALL, 24);
    ror(saker, 0.95, 0.85, 0.35, x, 3.02, z, METALL, 24);
    ror(glas, 0.78, 0.78, 2.4, x, 1.65, z, GLAS, 24);
    ror(glas, 0.7, 0.7, 2.1, x, 1.5, z, [0x3fe08a, 0xa55cff][nr], 24);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(bubbelgeo, bubbelmat);
      b.position.set(x + 0.42 * Math.sin(i * 2.4), 0, z + 0.42 * Math.cos(i * 2.4));
      labb.bubblor.push(b);
    }
  });
  ror(saker, 1, 0.75, 0.85, 0, 0.42, GROTTA.rum, METALL, 28);    // hologrambordet
  ror(saker, 1.06, 1.06, 0.08, 0, 0.88, GROTTA.rum, 0xdfe6e6, 28);
  lyser.push({ geo: new THREE.TorusGeometry(0.82, 0.05, 8, 36).rotateX(Math.PI / 2).translate(0, 0.94, GROTTA.rum), farg: 0x7ff5e6 });
  for (const x of [-1.7, 1.7]) { lada(saker, 0.5, 0.12, 3.4, x, 4.78, GROTTA.rum, METALL); lada(lyser, 0.38, 0.08, 3.2, x, 4.7, GROTTA.rum, 0xfff6e0); }   // lampor i taket
  for (const z of [-1, -4.6]) lada(lyser, 0.9, 0.06, 0.24, 0, 3.34, z, 0xfff1cf);
  labb.inne.add(skarm, ...labb.bubblor, new THREE.Mesh(slaIhop(saker), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, emissive: 0x20242a })), new THREE.Mesh(slaIhop(lyser), lysande),
    new THREE.Mesh(slaIhop(glas), new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.34, shininess: 200, specular: 0xffffff, emissive: 0x10262a, depthWrite: false })));
  const [lx, lz] = franGrotta(0, GROTTA.rum);
  lampor.push(new THREE.Vector3(lx, GROTTA.golv + 4, lz));    // lyser upp labbet på natten
}

// Hologrammet visar en alien i taget, och det bubblar i tankarna
const HOLOSORTER = ['slime', 'rosa', 'bla', 'natt'];
function uppdateraLabb(tid) {
  const nara = Math.hypot(kamera.position.x - GROTTA.x, kamera.position.z - GROTTA.z) < 60;
  labb.inne.visible = labb.sten.visible = nara;
  if (!nara) return;
  labb.bubblor.forEach((b, i) => { b.position.y = 0.55 + (tid * (0.35 + 0.06 * (i % 4)) + i * 0.31) % 1.9; });
  if (!startat || !iGrottan(spelare)) return;
  if (!labb.holo) {
    labb.holo = new THREE.Mesh(hamtaModell('slime').hud, new THREE.MeshBasicMaterial({ color: 0x59e8ff, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    labb.holo.position.set(0, 1.15, GROTTA.rum);
    labb.inne.add(labb.holo);
  }
  const byte = (tid / 5) % 1;
  labb.holo.geometry = hamtaModell(HOLOSORTER[Math.floor(tid / 5) % 4]).hud;
  labb.holo.rotation.y = tid * 0.9;
  labb.holo.scale.setScalar(0.001 + 0.62 * mjuk(0, 0.08, byte) * mjuk(0, 0.08, 1 - byte));
  if (!labb.sagt && !tranar && spelar) { labb.sagt = true; prata('Välkommen till labbet! Här forskar MR. Anton och jag på aliens.', 6); }
}
