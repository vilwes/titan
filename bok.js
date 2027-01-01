// =====================================================
//  ALIENBOKEN: en ny sida för varje ny alien du hittar
// =====================================================
// Det som står om varje alien. Ändra gärna, eller skriv en ny sida när du hittar på en ny alien!
const BOK = {
  slime: {
    ar: 'En mjuk och genomskinlig geléklump. Den har varken ögon eller mun.',
    gor: 'Studsar runt hela dagen.',
    ater: 'Det vet vi inte än. Den bryr sig inte om svampar.',
    gillar: 'Att studsa, och att bo ihop med andra av samma sort.',
  },
  rosa: {
    ar: 'Rosa med tre ögon och två antenner. Den är ganska blyg.',
    gor: 'Försvinner och dyker upp en bit bort.',
    ater: 'Svampar! Den är den enda som äter dem.',
    gillar: 'Att bli matad. När den är mätt är den inte rädd för dig.',
  },
  bla: {
    ar: 'En blå groda med prickar och bred mun.',
    gor: 'Dyker ner under marken och kommer upp på ett nytt ställe.',
    ater: 'Det vet vi inte än. Svampar vill den inte ha.',
    gillar: 'Att hoppa runt och gömma sig under marken.',
  },
  natt: {
    ar: 'En svart skugga med lysande ögon.',
    gor: 'Flyger runt, knuffar dig och flyger sedan iväg.',
    ater: 'Ingen vet. Kanske äter den mörker?',
    gillar: 'Mörker. I ljus försvinner den efter 1 minut, så ge den ett nattäcke.',
    var: 'Överallt på natten, men aldrig nära lampor.',
  },
};
// Fliken Mat
const MATBOK = {
  svamp: {
    namn: 'Svamp',
    ar: 'En stor svamp med turkos hatt och vita prickar.',
    vem: 'Teleportare. Ingen annan vill ha den.',
    var: 'I grupper nästan överallt på Titan, men inte i basen.',
    tips: 'När du har sugit upp en svamp växer den ut igen efter en stund.',
  },
};
const FLIKAR = { aliens: BOK, mat: MATBOK };
const sortnamn = sort => T((ALIENSORTER[sort] || MATBOK[sort]).namn);
const iFlik = (f = bokFlik) => hittade.filter(s => FLIKAR[f][s]), antalI = (f = bokFlik) => Object.keys(FLIKAR[f]).length;
const hittade = [];                                           // sorterna du har hittat, i den ordning du hittade dem
let bokFlik = 'aliens', bokSida = -1, bokFran = null, nySidaTimer;                // -1 = boken är stängd

function hittaSort(sort) {                                    // kallas när du tittar på en alien eller mat
  if (hittade.includes(sort) || !(BOK[sort] || MATBOK[sort])) return;
  hittade.push(sort);
  melodi([659, 784, 988, 1319]);
  $('nysida').textContent = '📖 ' + T('Ny sida: ') + sortnamn(sort) + ' (B)';
  $('nysida').classList.add('visa');
  clearTimeout(nySidaTimer);
  nySidaTimer = setTimeout(() => $('nysida').classList.remove('visa'), 7000);
  bokFlik = BOK[sort] ? 'aliens' : 'mat';
  oppnaBok.senast = iFlik().length - 1;                       // boken öppnas på den nya sidan
  visaBokknapp();
}
function visaBokknapp() { $('bokknapp').innerHTML = `📖 ${T('Alienboken')} <kbd>B</kbd> <span dir="ltr">${hittade.length}/${antalI('aliens') + antalI('mat')}</span>`; }   // knappen uppe till höger
function aterstallBok(d) {                                    // d = en sparning, eller null för en ny värld
  const har = d ? [...(d.bok || []), ...d.aliens.map(a => a[0]), ...d.hotbar.map(r => r[0])] : [];
  hittade.splice(0, 99, ...new Set(har.filter(s => BOK[s] || MATBOK[s])));
  oppnaBok.senast = 0;
  bokFlik = 'aliens';
  $('nysida').classList.remove('visa');
  visaBokknapp();
}

// Fotot i boken: modellen ritas en gång på en egen liten bild
const bokFoton = {};
function foto(sort) {
  if (bokFoton[sort]) return bokFoton[sort];
  const P = 360, svamp = sort === 'svamp', delar = svamp ? [new THREE.Mesh(fotGeo, fotMat), new THREE.Mesh(hattGeo, hattMat)] : livModell(sort).delar, s = new THREE.Scene(), k = new THREE.PerspectiveCamera(30, 1, 0.1, 50), mal = new THREE.WebGLRenderTarget(P, P, { encoding: THREE.sRGBEncoding, samples: 4 });
  const hojd = { slime: 0.55, bla: 0.62, svamp: 0.85 }[sort] || 1.05, ljus = new THREE.DirectionalLight(0xfff0cf, 1);
  ljus.position.set(2, 3, 4);
  s.background = new THREE.Color(sort === 'natt' ? 0x8f86c9 : 0xf2c48a);
  const figur = new THREE.Group();
  figur.add(...delar);
  figur.rotation.y = -0.35;
  s.add(ljus, new THREE.HemisphereLight(0xd9dcff, 0xe08a8a, 0.75), figur);
  k.position.set(0, hojd + 0.7, hojd > 1 ? 5.1 : 4);
  k.lookAt(0, hojd, 0);
  ritare.setRenderTarget(mal);
  ritare.render(s, k);
  const data = new Uint8Array(P * P * 4), duk = document.createElement('canvas'), c = duk.getContext('2d'), bild = c.createImageData(P, P);
  ritare.readRenderTargetPixels(mal, 0, 0, P, P, data);
  ritare.setRenderTarget(null);
  mal.dispose();
  duk.width = duk.height = P;
  for (let y = 0; y < P; y++) bild.data.set(data.subarray((P - 1 - y) * P * 4, (P - y) * P * 4), y * P * 4);   // bilden kommer upp och ner
  for (let i = 3; i < bild.data.length; i += 4) bild.data[i] = 255;
  c.putImageData(bild, 0, 0);
  return bokFoton[sort] = duk.toDataURL();
}

// ---------- Öppna, bläddra och stänga ----------
function oppnaBok() {                                         // spelet pausar medan du läser
  bokFran = spelar ? 'spel' : 'paus';
  spelar = sugPa = blasPa = springLas = false;
  for (const k in knappar) knappar[k] = false;
  if (surr) surr.gain.value = 0;
  $('meny').style.display = 'none';
  $('nysida').classList.remove('visa');
  $('bok').style.display = 'flex';
  bokSida = Math.min(oppnaBok.senast, sistaSidan());
  ritaBok();
  if (document.pointerLockElement) document.exitPointerLock();
}
oppnaBok.senast = 0;
function stangBok() {
  if (bokSida < 0) return;
  oppnaBok.senast = bokSida;
  bokSida = -1;
  $('bok').style.display = 'none';
  if (bokFran === 'spel') starta(); else visaSkarm('paus');
}
function bladdra(steg) {
  const ny = begransa(bokSida + steg, 0, sistaSidan());
  if (ny === bokSida) return;
  bokSida = ny;
  ljud(500 + 120 * steg, 0.08, 'triangle', 300);
  ritaBok();
}
const sistaSidan = () => iFlik().length - (iFlik().length === antalI() ? 1 : 0);   // sista sidan är tom tills du har hittat alla
function bytFlik(flik) {
  if (flik === bokFlik) return;
  bokFlik = flik;
  bokSida = 0;
  ljud(620, 0.08, 'triangle', 300);
  ritaBok();
}
function ritaBok() {
  const sort = iFlik()[bokSida], vanster = $('bokvanster'), hoger = $('bokhoger'), ny = (typ, text, till) => { const e = document.createElement(typ); e.textContent = text; till.append(e); return e; };
  vanster.innerHTML = hoger.innerHTML = '';
  if (sort) {
    const s = FLIKAR[bokFlik][sort], bild = ny('img', '', vanster);
    bild.src = foto(sort);
    bild.alt = '';
    ny('h2', sortnamn(sort), vanster);
    const platser = PLATSER.filter(p => p.sort === sort).map(p => T(p.namn)).join(' · ');
    const rader = bokFlik === 'mat' ? [['Hur den är', T(s.ar)], ['Vem äter den', T(s.vem)], ['Var den växer', T(s.var)], ['Bra att veta', T(s.tips)]] : [['Hur den är', T(s.ar)], ['Vad den gör', T(s.gor)], ['Vad den äter', T(s.ater)], ['Vad den gillar', T(s.gillar)], ['Var den finns', s.var ? T(s.var) : platser]];
    for (const [rubrik, text] of rader) { ny('h3', T(rubrik), hoger); ny('p', text, hoger); }
  } else {
    ny('div', '?', vanster).className = 'okand';
    ny('h2', '???', vanster);
    ny('p', T(bokFlik === 'mat' ? 'Du har inte hittat någon mat än. Titta på det som växer ute på Titan, så får du en sida.' : 'Det finns fler aliens att hitta! Titta på alla nya varelser du möter, så får du en ny sida.'), hoger);
  }
  ny('small', T('Hittade: {n} av {m}', iFlik().length, antalI()), vanster);
  for (const [f, namn] of [['aliens', 'Aliens'], ['mat', 'Mat']]) { const b = $('flik-' + f); b.textContent = T(namn); b.setAttribute('aria-pressed', f === bokFlik); }
  $('bokrubrik').textContent = T('Alienboken');
  $('bokstang').textContent = T('Stäng');
  $('bokbak').disabled = bokSida === 0;
  $('bokfram').disabled = bokSida >= sistaSidan();
}

$('bokbak').onclick = () => bladdra(-1);
$('bokfram').onclick = () => bladdra(1);
$('bokstang').onclick = stangBok;
$('flik-aliens').onclick = () => bytFlik('aliens');
$('flik-mat').onclick = () => bytFlik('mat');
$('oppnabok').onclick = oppnaBok;
$('bokknapp').onclick = () => { if (spelar && !faltmeny && !sover) oppnaBok(); };
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (bokSida < 0) { if (e.code === 'KeyB' && spelar && !faltmeny && !sover) oppnaBok(); return; }
  if (e.code === 'KeyB' || e.code === 'Escape') stangBok();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') bladdra(-1);
  if (e.code === 'ArrowRight' || e.code === 'KeyD') bladdra(1);
});
