// =====================================================
//  LIV: ögon, munnar, fötter och svansar som rör sig
//  Grafikkortet flyttar delarna, så det går fort även med många aliens
// =====================================================
// Vilken sorts rörelse en del av modellen har
const RORLIG = { lock: 1, pupill: 2, mun: 3, gap: 4, vansterFot: 5, hogerFot: 6, arm: 7, svans: 8, bubbla: 9, vinge: 10 };

// ani: x = blinkar (0-1), y = munnen öppen (0-1), z och w = vart den tittar. gang: x = var i steget, y = hur mycket den rör sig
function levande(mat, liv) {
  const forr = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    forr(s);
    Object.assign(s.uniforms, { ani: { value: liv.ani }, gang: { value: liv.gang } });
    s.vertexShader = 'attribute vec4 rorlig; uniform vec4 ani; uniform vec2 gang;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float typ = rorlig.x;
      if (typ > 0.5) {
        vec3 d = transformed - rorlig.yzw;
        float ben = gang.x + (typ > 5.5 ? 3.1416 : 0.0);
        if (typ < 1.5) d.y *= 1.0 - 0.93 * ani.x;
        else if (typ < 2.5) {
          float a = cos(ani.w), b = sin(ani.w), e = cos(ani.z), f = sin(ani.z);
          d = vec3(d.x, d.y * a + d.z * b, d.z * a - d.y * b);
          d = vec3(d.x * e + d.z * f, d.y * (1.0 - 0.93 * ani.x), d.z * e - d.x * f);
        }
        else if (typ < 3.5) d.y *= 1.0 + 0.5 * ani.y;
        else if (typ < 4.5) d.y *= ani.y * (1.0 + 0.5 * ani.y);
        else if (typ < 6.5) d += vec3(0.0, max(0.0, sin(ben)) * 0.2, -cos(ben) * 0.22) * gang.y;
        else if (typ < 7.5) d.z += sin(gang.x + (rorlig.y > 0.0 ? 0.0 : 3.1416)) * 0.16 * gang.y;
        else if (typ < 8.5) d.x += sin(gang.x + d.y * 5.0) * 0.16 * max(0.0, 1.1 - d.y) * gang.y;
        else if (typ < 9.5) d += vec3(cos(gang.x * 0.5 + rorlig.y * 20.0) * 0.05, sin(gang.x * 0.7 + rorlig.y * 20.0) * 0.08, 0.0) * gang.y;
        else d.y += sin(gang.x * 1.3) * 0.5 * max(0.0, abs(d.x) - 0.3) * gang.y;
        transformed = rorlig.yzw + d;
      }`);
  };
  return mat;
}
// En mun som kan öppnas. R = hur stor, halv = hur bred båge. Bågen syns alltid och gapet växer när den öppnas
function munnen(R, halv, x, y, z, tjock, farg, inuti, gapZ = z + 0.015) {
  const topp = y - R * Math.cos(halv), gap = new THREE.Shape();
  gap.absarc(0, 0, R, -Math.PI / 2 - halv, -Math.PI / 2 + halv);
  return [
    { geo: new THREE.TorusGeometry(R, tjock, 7, 18, 2 * halv).rotateZ(-Math.PI / 2 - halv).translate(x, y, z), farg, ror: [RORLIG.mun, x, topp, z] },
    { geo: new THREE.ShapeGeometry(gap, 14).translate(x, y, gapZ), farg: inuti, ror: [RORLIG.gap, x, topp, z] },
  ];
}

// En hel alien med egna ögon och egen mun
function livModell(sortnamn) {
  const m = hamtaModell(sortnamn), liv = { ani: new THREE.Vector4(), gang: new THREE.Vector2(), fas: slump(0, 6), x: 0, z: 0, blickTid: 0, pa: false, vrid: 0, upp: 0 }, [hudMat, detaljMat] = m.material(liv);
  return { liv, delar: [new THREE.Mesh(m.detaljer, detaljMat), new THREE.Mesh(m.hud, hudMat)] };
}
// hur: { dragen, glad, radd, pratar } bestämmer vad ansiktet gör
function uppdateraLiv(liv, sort, g, dt, tid, hur = {}) {
  const p = g.position, k = kamera.position, avst = Math.hypot(k.x - p.x, k.z - p.z);
  if (avst > 55 || dt <= 0) return;                           // för långt bort för att synas
  const mjukt = Math.min(1, dt * 14), { ani, gang } = liv;
  const t = (tid + liv.fas * 3) % (2.4 + liv.fas * 0.35);
  ani.x = t < 0.18 && !hur.dragen ? Math.sin(t / 0.18 * Math.PI) : 0;
  const mun = hur.dragen ? 1 : hur.glad ? 0.5 + 0.5 * Math.sin(tid * 17) : hur.radd ? 0.75 : hur.pratar || Math.sin(tid * 0.8 + liv.fas * 4) > 0.3 ? 0.35 + 0.35 * Math.sin(tid * 11 + liv.fas) : 0;
  ani.y += (mun - ani.y) * mjukt;
  // Ögonen hoppar snabbt mellan olika håll. Varannan gång tittar den på dig, om du är nära och framför
  liv.blickTid -= dt;
  if (liv.blickTid <= 0) {
    liv.blickTid = slump(0.5, 1.5);
    liv.pa = !liv.pa;
    if (!liv.pa || avst >= 24) {                              // byter sida varje gång den ser sig omkring
      liv.vrid = (liv.vrid > 0 ? -1 : 1) * slump(0.55, 1);
      liv.upp = slump(-0.45, 0.55);
    }
  }
  let { vrid, upp } = liv;
  if (avst < 24 && liv.pa) {
    const v = Math.atan2(k.x - p.x, k.z - p.z) - g.rotation.y, rak = Math.atan2(Math.sin(v), Math.cos(v));
    if (Math.abs(rak) < 1.8) { vrid = begransa(rak, -1, 1); upp = begransa(Math.atan2(k.y - p.y - g.scale.y, avst), -0.55, 0.55); }
  }
  const langt = sort.nattdjur ? 0.4 : 1, snabbt = Math.min(1, dt * 16);   // Nattols ögon sitter på själva skuggan
  ani.z += (vrid * langt - ani.z) * snabbt;
  ani.w += (upp * langt - ani.w) * snabbt;
  if (sort.gar) {                                             // fötterna går lika fort som den rör sig
    const fart = Math.hypot(p.x - liv.x, p.z - liv.z) / dt;
    if (fart < 30) { gang.x += fart * dt * 3.4; gang.y += (Math.min(1, fart / 1.2) - gang.y) * mjukt; }
    liv.x = p.x;
    liv.z = p.z;
  } else { gang.x += dt * 5; gang.y = 1; }
}
