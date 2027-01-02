// =====================================================
//  LIV: ögon, munnar, fötter och svansar som rör sig
//  Grafikkortet flyttar delarna, så det går fort även med många aliens
// =====================================================
// Vilken sorts rörelse en del av modellen har
const RORLIG = { lock: 1, pupill: 2, mun: 3, gap: 4, vansterFot: 5, hogerFot: 6, arm: 7, svans: 8, bubbla: 9, vinge: 10, har: 11, simben: 12, simarm: 13 };

// humor: x = munnen (1 = glad, -1 = ledsen), y = ögonen lutar (1 = sur, -1 = ledsen)
// ani: x = blinkar (0-1), y = munnen öppen (0-1), z och w = vart den tittar. gang: x = var i steget, y = hur mycket den rör sig
function levande(mat, liv) {
  const forr = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    forr(s);
    Object.assign(s.uniforms, { ani: { value: liv.ani }, gang: { value: liv.gang }, humor: { value: liv.humor } });
    s.vertexShader = 'attribute vec4 rorlig; uniform vec4 ani; uniform vec2 gang; uniform vec2 humor;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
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
        if (typ < 2.5) d.y += humor.y * 0.45 * sign(rorlig.y) * d.x;
        else if (typ < 3.5) d.y *= 1.0 + 0.5 * ani.y;
        else if (typ < 4.5) d.y *= ani.y * (1.0 + 0.5 * ani.y);
        if (typ > 2.5 && typ < 4.5) d.y = d.y * humor.x - 0.045 * (1.0 - humor.x);      // mungiporna neråt när den är ledsen
        else if (typ < 6.5) d += vec3(0.0, max(0.0, sin(ben)) * 0.2, -cos(ben) * 0.22) * gang.y;
        else if (typ < 7.5) d.z += sin(gang.x + (rorlig.y > 0.0 ? 0.0 : 3.1416)) * 0.16 * gang.y;
        else if (typ < 8.5) d.x += sin(gang.x + d.y * 5.0) * 0.16 * max(0.0, 1.1 - d.y) * gang.y;
        else if (typ < 9.5) d += vec3(cos(gang.x * 0.5 + rorlig.y * 20.0) * 0.05, sin(gang.x * 0.7 + rorlig.y * 20.0) * 0.08, 0.0) * gang.y;
        else if (typ > 11.5) {                                // simtag: benen sparkar bakåt och armarna sveper utåt
          float f = fract(gang.x / 6.2832), ben12 = step(typ, 12.5);
          float k = ben12 > 0.5 ? smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(0.5, 1.0, f)) : smoothstep(0.4, 0.7, f) * (1.0 - smoothstep(0.75, 1.0, f));
          float v = sign(rorlig.y) * (ben12 > 0.5 ? 0.9 + 1.9 * k : 0.2 + 1.9 * k) * gang.y;
          float ut = 1.0 + (ben12 > 0.5 ? 0.9 * k : 0.5) * gang.y;
          d = vec3((d.x * cos(v) + d.z * sin(v)) * ut, d.y * (1.0 - 0.45 * gang.y), (d.z * cos(v) - d.x * sin(v)) * ut);
        }
        else if (typ > 10.5) d += vec3(sin(gang.x + rorlig.y * 4.0 + rorlig.z * 3.0), 0.0, cos(gang.x * 0.8 + rorlig.w * 5.0) * 0.6) * 0.2 * max(0.0, -d.y) * (0.35 + 0.65 * gang.y);   // håret vajar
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
  const m = hamtaModell(sortnamn), liv = { ani: new THREE.Vector4(), gang: new THREE.Vector2(), humor: new THREE.Vector2(1, 0), fas: slump(0, 6), x: 0, z: 0, blickTid: 0, pa: false, vrid: 0, upp: 0 }, [hudMat, detaljMat] = m.material(liv);
  return { liv, delar: [new THREE.Mesh(m.detaljer, detaljMat), new THREE.Mesh(m.hud, hudMat)] };
}
// hur: { dragen, glad, radd, pratar, humor } bestämmer vad ansiktet gör
function uppdateraLiv(liv, sort, g, dt, tid, hur = {}) {
  const p = g.position, k = kamera.position, avst = Math.hypot(k.x - p.x, k.z - p.z);
  if (avst > 55 || dt <= 0) return;                           // för långt bort för att synas
  const mjukt = Math.min(1, dt * 14), { ani, gang } = liv;
  const t = (tid + liv.fas * 3) % (2.4 + liv.fas * 0.35);
  ani.x = t < 0.18 && !hur.dragen ? Math.sin(t / 0.18 * Math.PI) : 0;
  const h = hur.glad ? 0 : hur.humor || 0;
  ani.x = Math.max(ani.x, [0, 0.3, 0.35][h]);                 // halvslutna ögon när den är hungrig
  liv.humor.x += ([1, -0.8, -1][h] - liv.humor.x) * Math.min(1, dt * 5);
  liv.humor.y += ([0, -0.7, 1][h] - liv.humor.y) * Math.min(1, dt * 5);
  const mun = hur.dragen ? 1 : hur.glad ? 0.5 + 0.5 * Math.sin(tid * 17) : hur.radd ? 0.75 : h === 2 ? 0.4 + 0.4 * Math.sin(tid * 13) : hur.pratar || Math.sin(tid * 0.8 + liv.fas * 4) > 0.3 ? 0.35 + 0.35 * Math.sin(tid * 11 + liv.fas) : 0;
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
    if (fart < 30) { gang.x += Math.max(fart * 3.4, 1.3) * dt; gang.y += (Math.min(1, fart / 1.2) - gang.y) * mjukt; }
    liv.x = p.x;
    liv.z = p.z;
  } else if (sort.groda) {                                    // simtag när den simmar
    gang.x += dt * 7;
    gang.y += ((hur.simmar ? 1 : 0) - gang.y) * Math.min(1, dt * 6);
  } else { gang.x += dt * 5; gang.y = 1; }
}

// Dykare skjuter fart när benen sparkar och glider sedan
const simfart = a => { const f = (a.liv.gang.x / VARV) % 1; return 0.45 + 1.1 * mjuk(0, 0.2, f) * (1 - mjuk(0.3, 0.9, f)); };
// Hur djupt den är i sjön: den simmar ner till botten och upp igen
const simdjup = a => mjuk(0, 1.5, INSTALLNINGAR.dykTid - a.dyk) * mjuk(0, 1.3, a.dyk) * Math.max(0, SJO_Y - 0.6 - mark(a.g.position.x, a.g.position.z) + 0.1 * Math.sin(a.liv.gang.x));

// =====================================================
//  LIVET I MAGNETFÄLTEN: alla går hit och dit och gör samma saker som ute
// =====================================================
const hemRadie = a => (a.vaning ? 5.1 : 6) * a.falt.s - (a.sort.nattdjur ? 0.3 : 0);      // så långt från mitten de kan gå
function platsIFaltet(a) {                                    // en slumpad plats i samma magnetfält
  const v = slump(0, VARV), r = Math.sqrt(Math.random()) * hemRadie(a);
  return { x: a.falt.x + Math.cos(v) * r, z: a.falt.z + Math.sin(v) * r };
}
const spelarenArInne = a => spelar && !sover && Math.hypot(spelare.x - a.falt.x, spelare.z - a.falt.z) < a.falt.r - 0.5 && Math.abs(spelare.y - a.vaning * VANING_Y) < 3;
function uppdateraHemma(a, dt, tid, dragen) {
  const p = a.g.position, s = a.sort, st = s.storlek * 0.7, golv = a.vaning * VANING_Y, mat = matFor(a), grannar = aliens.filter(b => b !== a && b.falt === a.falt && b.vaning === a.vaning && b.lage === 'hemma');
  a.glad = Math.max(0, a.glad - dt);
  a.matt = Math.max(0, a.matt - dt);
  a.paus -= dt;
  a.vila -= dt;
  a.byt -= dt;
  // Vart ska den? Den går rakt mot en plats, vilar lite och väljer sedan en ny
  const sur = humor(a) === 2;                                  // jättehungrig: springer runt utan att vila
  let mal = a.mal, fart = s.fart * (sur ? 0.7 : s.groda ? 0.3 : 0.28), vilar = a.vila > 0 && !sur;
  if (mat) { mal = mat.g.position; fart = s.fart * 0.5; vilar = false; }
  else if (s.nattdjur && a.paus <= 0) {                       // Nattol smyger fram och knuffas: dig om du är där, annars en kompis
    const dig = a.matt <= 0 && spelarenArInne(a), offer = dig ? spelare : a.offer && grannar.includes(a.offer) ? a.offer : null;
    if (!offer && a.byt <= 0 && grannar.length) { a.offer = grannar[Math.floor(slump(0, grannar.length))]; a.byt = slump(4, 9); }
    if (offer && !dragen) {
      const q = dig ? spelare : offer.g.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
      mal = q;
      fart = s.fart * 0.4;
      vilar = false;
      if (d < (dig ? 1.9 : 1.3) && !(dig && a.falt.knuffad > klocka && a.falt.knuffad < klocka + 4)) {
        if (dig) {
          Object.assign(spelare, { knuffX: dx / d * 12, knuffZ: dz / d * 12, vy: 3, paMarken: false });
          a.falt.knuffad = klocka + 3;                        // de andra väntar lite innan de knuffas
          prata('Hallå! Den knuffade dig!', 2.5);
        } else { offer.stotX = dx / d * 7; offer.stotZ = dz / d * 7; }
        if (spelar) { jordsprut(p.x, p.y + 0.7, p.z, 14, 0x120c1e, 0.9); if (dig || Math.hypot(p.x - spelare.x, p.z - spelare.z) < 18) ljud(700, 0.25, 'sawtooth', 150); }
        a.offer = null;
        a.paus = slump(4, 7);
        a.byt = a.paus + slump(1, 5);
        mal = a.mal = { x: a.falt.x - dx / d * hemRadie(a), z: a.falt.z - dz / d * hemRadie(a) };   // och sticker iväg
        a.framme = 6;
      }
    }
  }
  if (!mal) mal = a.mal = platsIFaltet(a);
  if (s.nattdjur && a.paus > 2) fart = s.fart * 0.6;          // flyger iväg snabbt efter en knuff
  const mx = mal.x - p.x, mz = mal.z - p.z, kvar = Math.hypot(mx, mz);
  a.framme -= dt;
  if (mal === a.mal && !vilar && (kvar < 0.5 || a.framme <= 0)) { a.mal = platsIFaltet(a); a.framme = 6; a.vila = s.slime || s.nattdjur ? slump(0, 0.6) : slump(0.3, 2.2); vilar = true; }
  let sving = 0;
  if (!vilar && kvar > 0.2) { sving = Math.atan2(mx, mz) - a.riktning; sving = Math.atan2(Math.sin(sving), Math.cos(sving)); a.riktning += sving * Math.min(1, dt * 7); }
  if (vilar || kvar < 0.3 || a.glad > 0) fart = 0;
  fart *= Math.max(0, Math.cos(sving));                       // vänder sig först och går sedan, så att den inte går i cirklar
  // Hoppar och teleporterar
  if (s.groda) {
    fart *= a.hojd > 0 ? 1.4 : 0.15;                          // i magnetfältet finns inget vatten, så den hoppar
    if (a.hojd <= 0 && !dragen && Math.random() < dt * (fart > 0 ? 4 : 0.5)) a.vy = slump(3, 4.5);
  }
  if (s.slime && a.hojd <= 0 && !dragen) a.vy = slump(3, 4.8);
  let tpSnurr = 0;
  if (a.tp > 0) { tpSnurr = ticTeleport(a, dt); fart = 0; }
  else {
    a.g.scale.setScalar(s.nattdjur ? a.g.scale.x : st);       // Nattol krymper i ljus (se bleknar)
    if (s.teleporterar && !mat && !dragen && a.glad <= 0 && a.fangst < 0.3 && (a.tele -= dt) < 0) { a.tele = slump(5, 11); borjaTeleportera(a); }
  }
  if (dragen) fart *= 0.3; else a.fangst = Math.max(0, a.fangst - dt * 0.3);
  const broms = Math.exp(-4 * dt);
  a.stotX *= broms;
  a.stotZ *= broms;
  p.x += (Math.sin(a.riktning) * fart + a.stotX) * dt;
  p.z += (Math.cos(a.riktning) * fart + a.stotZ) * dt;
  if (a.tp <= 0) for (const b of grannar) {     // de går inte rakt igenom varandra
    const q = b.g.position, x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z) || 0.01, minst = st + b.sort.storlek * 0.35;
    if (d < minst) { const k = (minst - d) * Math.min(1, dt * 4) / d; p.x += x * k; p.z += z * k; }
  }
  const fx = p.x - a.falt.x, fz = p.z - a.falt.z, ut = Math.hypot(fx, fz), R = hemRadie(a);
  if (ut > R) { p.x = a.falt.x + fx / ut * R; p.z = a.falt.z + fz / ut * R; }   // aldrig utanför magnetfältet
  a.vy -= 10 * dt;
  a.hojd = Math.max(0, a.hojd + a.vy * dt);
  if (a.hojd === 0) a.vy = Math.max(0, a.vy);
  a.flyg = s.nattdjur ? (a.flyg || 0) + ((mat ? 0.1 : 0.9 + 0.3 * Math.sin(tid * 2.1 + a.fas)) - (a.flyg || 0)) * Math.min(1, dt * 5) : 0;   // flyger ner till maten
  p.y = golv + a.hojd + a.flyg + (dragen ? 0.4 : 0);
  a.g.rotation.set(s.nattdjur ? 0.2 : 0, a.riktning + tpSnurr + (a.glad > 0 ? tid * 7 : 0), dragen ? Math.sin(tid * 30) * 0.18 : s.gar ? Math.sin(a.liv.gang.x) * 0.07 * a.liv.gang.y : sur ? Math.sin(tid * 30) * 0.05 : 0);
  if (s.slime) tryckIhop(a, st, 0.7 + Math.min(a.hojd, 1) * 0.35 + Math.abs(a.vy) * 0.05);
}
