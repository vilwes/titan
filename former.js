// =====================================================
//  FORMER: gjuter mjuka former som händer och ansikten
//  En form är en funktion som svarar på hur långt det är till ytan (minus = inuti)
// =====================================================
const ihop = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };      // smälter ihop två former
const ator = (a, b, k) => -ihop(-a, b, k);                                                                                   // gröper ur b ur a
function minst(former, x, y, z) {                              // närmaste av många former
  let d = 99;
  for (let i = 0; i < former.length; i++) d = Math.min(d, former[i](x, y, z));
  return d;
}
function narmast(x, y, z, lista) {                            // hur långt det är till närmaste punkt i listan
  let d = 99;
  for (let i = 0; i < lista.length; i++) { const p = lista[i], a = x - p[0], b = y - p[1], c = z - p[2]; d = Math.min(d, a * a + b * b + c * c); }
  return Math.sqrt(d);
}
// En avlång form mellan två punkter, med olika tjocklek i ändarna
function kapsel([ax, ay, az], [bx, by, bz], r1, r2 = r1) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / l));
    const a = px - dx * h, b = py - dy * h, c = pz - dz * h;
    return Math.sqrt(a * a + b * b + c * c) - r1 - (r2 - r1) * h;
  };
}
function agg([cx, cy, cz], [rx, ry, rz]) {                     // ett ägg
  const m = Math.min(rx, ry, rz);
  return (x, y, z) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.sqrt(a * a + b * b + c * c);
    const n = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + c * c / (rz * rz));
    return n > 0 ? k * (k - 1) / n : -m;
  };
}
function block([cx, cy, cz], [hx, hy, hz], r) {                // en låda med runda hörn
  return (x, y, z) => {
    const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
  };
}
// Gör en modell av formen. steg = hur fina detaljer, farg(x, y, z) ger färgen, skugga = hur djupa veck som blir mörka
function gjut(form, lag, hog, steg, farg, skugga = steg * 7) {
  const n = [0, 1, 2].map(i => Math.ceil((hog[i] - lag[i]) / steg) + 1), hopp = [1, n[0], n[0] * n[1]], antal = n[0] * n[1] * n[2];
  const varde = new Float32Array(antal), nummer = new Int32Array(antal).fill(-1), pos = [], nor = [], far = [], index = [];
  // Räknar i block om 4 x 4 x 4 punkter. Är blocket långt från ytan behövs bara ett svar för hela blocket, och det går mycket fortare
  const B = 4, mitten = (B - 1) / 2 * steg, langt = B * steg * 1.5, nere = [];
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const d = form(lag[0] + I * steg + mitten, lag[1] + J * steg + mitten, lag[2] + K * steg + mitten), nara = Math.abs(d) < langt;
    if (nara) nere.push([I, J, K]);
    for (let k = K; k < Math.min(K + B, n[2]); k++) for (let j = J; j < Math.min(J + B, n[1]); j++) for (let i = I; i < Math.min(I + B, n[0]); i++)
      varde[i + j * hopp[1] + k * hopp[2]] = nara ? form(lag[0] + i * steg, lag[1] + j * steg, lag[2] + k * steg) : d;
  }
  const horn = [0, 1, 2, 3, 4, 5, 6, 7].map(h => (h & 1) * hopp[0] + (h >> 1 & 1) * hopp[1] + (h >> 2) * hopp[2]);
  const kanter = [];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) kanter.push([a, a | b]);
  const e = steg * 0.6, c = new THREE.Color();
  for (const [I, J, K] of nere) for (let k = K; k < Math.min(K + B, n[2] - 1); k++) for (let j = J; j < Math.min(J + B, n[1] - 1); j++) for (let i = I; i < Math.min(I + B, n[0] - 1); i++) {
    const q = i + j * hopp[1] + k * hopp[2];
    let mask = 0;
    for (let h = 0; h < 8; h++) if (varde[q + horn[h]] < 0) mask |= 1 << h;
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (let e2 = 0; e2 < 12; e2++) {
      const a = kanter[e2][0], b = kanter[e2][1];
      if ((mask >> a & 1) === (mask >> b & 1)) continue;
      const va = varde[q + horn[a]], vb = varde[q + horn[b]], t = va / (va - vb);
      x += (a & 1) + t * ((b & 1) - (a & 1));
      y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1));
      z += (a >> 2) + t * ((b >> 2) - (a >> 2));
      m++;
    }
    x = lag[0] + (i + x / m) * steg; y = lag[1] + (j + y / m) * steg; z = lag[2] + (k + z / m) * steg;
    let nx = form(x + e, y, z) - form(x - e, y, z), ny = form(x, y + e, z) - form(x, y - e, z), nz = form(x, y, z + e) - form(x, y, z - e);
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    nummer[q] = pos.length / 3;
    pos.push(x, y, z);
    nor.push(nx, ny, nz);
    const ljus = 0.4 + 0.6 * Math.max(0, Math.min(1, form(x + nx * skugga, y + ny * skugga, z + nz * skugga) / skugga));   // mörkare i vecken
    c.copy(farg(x, y, z, nx, ny, nz)).multiplyScalar(ljus);
    far.push(c.r, c.g, c.b);
  }
  for (const [I, J, K] of nere) for (let k = Math.max(K, 1); k < Math.min(K + B, n[2] - 1); k++) for (let j = Math.max(J, 1); j < Math.min(J + B, n[1] - 1); j++) for (let i = Math.max(I, 1); i < Math.min(I + B, n[0] - 1); i++) {
    const q = i + j * hopp[1] + k * hopp[2], inne = varde[q] < 0;
    for (let a = 0; a < 3; a++) {
      if (inne === varde[q + hopp[a]] < 0) continue;
      const u = hopp[(a + 1) % 3], w = hopp[(a + 2) % 3], f = [nummer[q - u - w], nummer[q - w], nummer[q], nummer[q - u]];
      if (f[0] < 0 || f[1] < 0 || f[2] < 0 || f[3] < 0) continue;
      if (inne) index.push(f[0], f[1], f[2], f[0], f[2], f[3]); else index.push(f[0], f[2], f[1], f[0], f[3], f[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
  g.setIndex(index);
  return g;
}
