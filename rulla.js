// =====================================================
//  RULLA: runda saker rullar när de landar eller blir blockade. Raka saker faller rakt ner
// =====================================================
// r = hur tjock den är när den rullar, mitt = hur högt upp mitten sitter
const RUND = { svamp: { r: 0.42, mitt: 0.72 }, slem: { r: 0.24, mitt: 0.12 }, vatten: { r: 0.27, mitt: 0.28 }, skuggbit: { r: 0.29, mitt: 0.28 } };
const RULLFART = 6.5;                                         // snabbare än så här rullar inget

// Runda saker får en egen kropp som snurrar runt mitten, inte runt foten
function rundKropp(m) {
  const rund = RUND[m.typ];
  if (!rund) return;
  m.kropp = new THREE.Group();
  for (const d of [...m.g.children]) { d.position.y -= rund.mitt; m.kropp.add(d); }
  m.kropp.position.y = rund.mitt;
  m.g.add(m.kropp);
}
// Något är i vägen: runda saker studsar tillbaka och raka faller rakt ner
function blockad(m) {
  const k = RUND[m.typ] ? 0.45 : 0.02;
  m.fart.set(-m.fart.x * k, Math.min(0, m.fart.y), -m.fart.z * k);
  m.rak = !RUND[m.typ];
}
function rakFaller(m) {                                       // efter en studs mot en maskin eller ett hus
  if (RUND[m.typ]) return;
  m.fart.multiplyScalar(0.3);
  m.rak = true;
}
function borjaRulla(m, yta) {                                 // den landade på marken
  const v = Math.hypot(m.fart.x, m.fart.z);
  m.rak = false;
  if (!RUND[m.typ] || v < 0.5 || yta <= SJO_Y) return;
  const k = Math.min(RULLFART, v * 0.5) / v;
  m.rull = { x: m.fart.x * k, z: m.fart.z * k, t: 0 };
}
const rullAxel = new THREE.Vector3();
function rullaSak(m, dt) {
  const v = m.rull, p = m.g.position, x0 = p.x, z0 = p.z, e = 0.4;
  if (!v) return;
  v.t += dt;
  if (!m.vaning && golvHojd(x0, z0, p.y) < mark(x0, z0) + 0.01) {   // nerför backar går det fortare
    v.x -= (mark(x0 + e, z0) - mark(x0 - e, z0)) / (2 * e) * 7 * dt;
    v.z -= (mark(x0, z0 + e) - mark(x0, z0 - e)) / (2 * e) * 7 * dt;
  }
  let fart = Math.hypot(v.x, v.z);
  const ny = Math.min(RULLFART, Math.max(0, fart * Math.exp(-dt * (v.t > 7 ? 3 : 0.5)) - 0.9 * dt));   // den stannar till slut
  if (ny < 0.08) { m.rull = null; return; }
  v.x *= ny / fart; v.z *= ny / fart;
  fart = ny;
  p.x += v.x * dt;
  p.z += v.z * dt;
  // Väggar och hus
  const x1 = p.x, z1 = p.z;
  krockaVagg(p, p.y, 0.4);
  krockaForrad(p);
  krockaButik(p);
  const f = m.falt, R = f && (m.vaning ? GOLV2 * f.s - 0.5 : f.r - 0.7);
  if (f) {                                                    // den som är i ett magnetfält stannar där
    const a = p.x - f.x, b = p.z - f.z, d = Math.hypot(a, b);
    if (d > R) { p.x = f.x + a / d * R; p.z = f.z + b / d * R; }
  }
  const nx = p.x - x1, nz = p.z - z1, n = Math.hypot(nx, nz);
  if (n > 1e-4) {                                             // studsar lite
    const in_ = (v.x * nx + v.z * nz) / n;
    if (in_ < 0) { v.x -= 1.4 * in_ * nx / n; v.z -= 1.4 * in_ * nz / n; }
  }
  p.y = Math.max(golvHojd(p.x, p.z, p.y), SJO_Y);
  if (p.y <= SJO_Y) { m.rull = null; return; }                // plums, i sjön flyter den
  const { r, mitt } = RUND[m.typ];
  m.kropp.position.y = mitt + (r - mitt) * Math.min(1, v.t / 0.35);
  m.kropp.rotateOnWorldAxis(rullAxel.set(v.z, 0, -v.x).normalize(), fart * dt / (r * MATSORTER[m.typ].los));
}

// ---------- Aliens: Blob är rund och rullar när den landar ----------
function rullaAlien(a, dt) {                                  // ger true så länge den rullar
  const p = a.g.position, v = Math.hypot(a.fart.x, a.fart.z), yta = mark(p.x, p.z);
  a.rullT = (a.rullT || 0) + dt;
  if (!a.sort.slime || a.rullT > 2.2 || v < 0.8 || yta <= SJO_Y) { a.rullT = 0; a.g.rotation.set(0, 0, 0); a.g.rotation.order = 'XYZ'; return false; }
  if (a.rullT <= dt) { a.rullV = 0; const k = Math.min(RULLFART, v * 0.55) / v; a.fart.x *= k; a.fart.z *= k; }
  const k = Math.exp(-dt * 0.9);
  a.fart.set(a.fart.x * k, 0, a.fart.z * k);
  krockaVagg(p, yta, 0.6);
  const mitten = 0.45 * a.sort.storlek;
  a.rullV += v * dt / mitten;
  a.g.rotation.order = 'YXZ';
  a.g.rotation.set(a.rullV, Math.atan2(a.fart.x, a.fart.z), 0);
  p.y = mark(p.x, p.z) + mitten * (1 - Math.cos(a.rullV));
  return true;
}
