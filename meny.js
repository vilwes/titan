// =====================================================
//  MENYN: startskärm, språk, hjälp och 20 sparplatser
// =====================================================
const ANTAL_PLATSER = 20;
let plats = null;                                     // sparplatsen du spelar på just nu

// ---------- Skärmarna ----------
function visaSkarm(namn) {
  document.querySelectorAll('.skarm').forEach(s => s.classList.toggle('visa', s.id === 'skarm-' + namn));
  $('meny').style.display = 'flex';
  $('meny').scrollTop = 0;
  $('meny').classList.toggle('hem', namn === 'hem');
  if (namn === 'hem') { ritaSenast(); visaBakgrund(); }
  if (namn === 'spara') ritaPlatser();
  if (namn === 'hjalp') ritaHjalp();
  visaSkarm.nu = namn;
}
const tillbaka = () => visaSkarm(startat ? 'paus' : 'hem');

// ---------- Spara och ladda ----------
function lasPlats(nr) {
  try { return JSON.parse(minne.las('plats-' + nr)); } catch (e) { return null; }
}
function spara() {
  if (plats === null || !startat) return false;
  return minne.skriv('plats-' + plats, JSON.stringify({
    datum: Date.now(), tranar, klocka, sagtMat,
    spelare: { x: spelare.x, z: spelare.z, yaw: spelare.yaw },
    hotbar: hotbar.map(r => [r.typ, r.antal]), vald,
    pengar,                                           // salj.js
    labb: sparaForskning(),                           // experimenten (experiment.js)
    anton: dator.bestallning, antonVanta: dator.vanta, hjalpt: antonHjalpt,    // det som MR. Anton behöver och hur många gånger du har hjälpt honom (dator.js)
    forrad: sparaForrad(),                            // förrådet och robotarna (forrad.js)
    saker: sparaSaker(),                              // mat och saker som ligger på marken
    bok: hittade, falten: falten.map(f => f.niva), morka: falten.map(f => f.mork),
    odling: falten.map(f => f.odling && [f.odling, ...f.vaxter.map(s => +s.vaxt.toFixed(3))]),
    odlingUpp: falten.map(f => [+!!f.snabb, +!!f.mer]),         // 2x snabbare och 2x mer
    aliens: aliens.filter(a => a.lage === 'hemma' || a.lage === 'flyger').map(a => [a.sortnamn, falten.indexOf(a.falt), a.vaning, Math.round(a.ljus), Math.round(a.hunger)]),
    hunger: aliens.filter(a => a.lage === 'hotbar' || a.lage === 'sugs').map(a => [a.sortnamn, Math.round(a.hunger)]),   // de i hotbaren
  }));
}
// Bygger upp världen från en sparning. null = nytt spel
function aterstall(d) {
  if (!d || d.tranar) d = null;                       // träningen börjar alltid från början
  for (const a of [...aliens]) taBortAlien(a);
  for (const m of [...losMat]) taBortMat(m);
  antonHjalpt = d && d.hjalpt || 0;
  falten.forEach((f, i) => { sattNiva(f, d ? d.falten[i] || 0 : i === 0 ? 1 : 0); const o = d && d.odling && d.odling[i], upp = o && d.odlingUpp && d.odlingUpp[i] || [0, 0]; f.snabb = !!upp[0]; f.mer = !!upp[1]; sattOdling(f, o && o[0], o ? o.slice(1) : []); f.vaxer = 1; sattMorkt(f, !!(d && d.morka && d.morka[i])); });
  aterstallForrad(d && d.forrad);
  hotbar.forEach((r, i) => { const [typ, antal] = d && d.hotbar[i] || [null, 0]; r.typ = typ; r.antal = antal; });
  vald = d ? d.vald : 0;
  klocka = d ? d.klocka : 0;
  sagtMat = { ...(d && (d.sagtMat || { svamp: d.sagtSvamp })) };
  sagtNatt = false;
  sover = 0;
  spawnTimer = 0;
  Object.assign(spelare, { x: 0, z: 22, yaw: 0 }, d && d.spelare, { pitch: 0, vy: 0, knuffX: 0, knuffZ: 0, paMarken: true });
  iSkeppet = Math.hypot(...tillSkepp(spelare.x, spelare.z)) < SKEPP.radie;
  spelare.y = golvHojd(spelare.x, spelare.z, 0);
  if (d) {
    const ny = (sort, lage, hunger) => { const a = skapaAlien(sort, 0, 0); a.lage = lage; a.hunger = hunger || 0; return a; }, hungern = [...(d.hunger || [])];
    for (const r of hotbar) if (r.typ && !MATSORTER[r.typ]) for (let i = 0; i < r.antal; i++) {
      const nr = hungern.findIndex(h => h[0] === r.typ);
      ny(r.typ, 'hotbar', nr < 0 ? 0 : hungern.splice(nr, 1)[0][1]).g.visible = false;
    }
    for (const [sort, f, v, ljus, hunger] of d.aliens) {
      const a = ny(sort, 'hemma', hunger);
      a.falt = falten[f];
      a.vaning = v;
      a.ljus = ljus || 0;
      a.riktning = slump(0, VARV);
      a.g.position.set(a.falt.x + slump(-3, 3), v * VANING_Y, a.falt.z + slump(-3, 3));
      a.g.scale.setScalar(a.sort.storlek * 0.7);
    }
    for (const k of PLATSER) for (let i = 0; i < 5; i++) spawna(k);
    laddaSaker(d.saker);
  }
  Object.assign(tran, { steg: -1, snurr: 0, gang: 0, hopp: 0, sprang: 0, yaw: spelare.yaw, x: spelare.x, z: spelare.z });
  tranar = !d;
  visaUppdrag.sist = null;
  ritaHotbar();
  aterstallBok(d);
  aterstallForskning(d && d.labb);
  aterstallBestallning(d && d.anton, d && d.antonVanta || 0);
  pengar = d && d.pengar >= 0 ? d.pengar : STARTPENGAR;
  startat = true;
  if (d) { visaUppdrag(); prata('Välkommen tillbaka!', 4); } else nastaTraning();
}
function spelaPlats(nr) {
  const d = lasPlats(nr);
  plats = nr;
  aterstall(d);
  minne.skriv('senast', nr);
  spara();
  if (d) starta(); else visaFilm();                   // nya världar börjar med filmen
}
function spela() {                                    // nytt spel på första tomma platsen
  for (let i = 0; i < ANTAL_PLATSER; i++) if (!lasPlats(i)) return spelaPlats(i);
  visaSkarm('spara');
}
function gaHem() {
  spara();
  startat = false;
  plats = null;
  $('hud').style.display = 'none';
  visaSkarm('hem');
}
setInterval(() => { if (spelar) spara(); }, 10000);   // sparar var tionde sekund
addEventListener('pagehide', spara);

// ---------- Spelet du spelade senast, på startskärmen ----------
function ritaSenast() {
  const nr = minne.las('senast'), d = nr === null ? null : lasPlats(+nr), knapp = $('senast');
  knapp.hidden = !d;
  $('start').className = d ? 'andra' : '';
  $('start').dataset.t = d ? 'Nytt spel' : 'Spela';
  $('start').textContent = T($('start').dataset.t);
  if (!d) return;
  const [plats, ...resten] = platsRader(+nr, d);
  knapp.innerHTML = '';
  [['small', T('Senast spelad')], ['strong', T('Fortsätt')], ['span', plats + ' · ' + resten.slice(0, -1).join(' · ')]].forEach(([sort, text]) => { const r = document.createElement(sort); r.textContent = text; knapp.append(r); });
  knapp.onclick = () => spelaPlats(+nr);
}

// Basen från ditt senaste spel syns bakom startskärmen, med dina magnetfält och aliens
function visaBakgrund() {
  const nr = minne.las('senast');
  aterstall(nr === null ? null : lasPlats(+nr));
  startat = false;                                    // bara att titta på, inget spel är igång
}

// ---------- Menyn vid en plats: bygg, uppgradera eller ta bort ----------
// Små bilder som ritas med kod. bort = ett rött kryss över bilden
const KRYSS = '<path d="M24 14 L72 62 M72 14 L24 62" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M24 14 L72 62 M72 14 L24 62" stroke="#e0321c" stroke-width="7" stroke-linecap="round"/>';
function faltbild(sort, bort) {
  const extra = { snabb: '<path d="M74 4 L58 26 H68 L62 42 L82 18 H71 Z" fill="#ffe27a" stroke="#1c0d06" stroke-width="2"/>', mer: '<circle cx="70" cy="20" r="14" fill="#ffe27a" stroke="#1c0d06" stroke-width="2"/><path d="M70 12 V28 M62 20 H78" stroke="#1c0d06" stroke-width="4"/>' }[sort] || '';
  if (sort === 'maskin') return `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" rx="8" fill="#8fa3ad"/><rect x="30" y="12" width="36" height="44" fill="#dff6ff"/><path d="M39 52 a9 11 0 0 1 18 0 z" fill="#ff4fa8"/><circle cx="45" cy="47" r="1.8" fill="#fff"/><circle cx="51" cy="47" r="1.8" fill="#fff"/><path d="M26 54 H70 L74 66 H22 Z M30 6 H66 L70 14 H26 Z" fill="#3b4148"/><path d="M26 54 H70 M26 14 H70" stroke="#ffc22e" stroke-width="4"/><path d="M28 32 H68" stroke="#1fc9b4" stroke-width="3"/>${bort ? KRYSS : ''}</svg>`;
  if (sort === 'robot') return `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" rx="8" fill="#e9a765"/><path d="M16 30 H80" stroke="#59616a" stroke-width="4"/><ellipse cx="14" cy="30" rx="11" ry="4" fill="#3b4148"/><ellipse cx="82" cy="30" rx="11" ry="4" fill="#3b4148"/><path d="M48 12 V4" stroke="#3b4148" stroke-width="2"/><circle cx="48" cy="4" r="3" fill="#e0321c"/><ellipse cx="48" cy="31" rx="23" ry="20" fill="#24b8ac"/><rect x="31" y="20" width="34" height="18" rx="9" fill="#05090c"/><path d="M36 30 a4 4 0 0 1 8 0 M52 30 a4 4 0 0 1 8 0" stroke="#8ffcf0" stroke-width="2.5" fill="none"/><path d="M44 50 H52 L58 62 H38 Z" fill="#ffc22e"/>${bort ? KRYSS : ''}</svg>`;
  if (sort === 'forrad') return `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" rx="8" fill="#e9a765"/><path d="M0 60 H96 V64 a8 8 0 0 1 -8 8 H8 a8 8 0 0 1 -8 -8 Z" fill="#8a6554"/><rect x="18" y="26" width="60" height="36" fill="#e6ddcb"/><path d="M14 27 L34 10 H62 L82 27 Z" fill="#c9502a"/><rect x="38" y="7" width="20" height="5" fill="#59616a"/>${[['#45c8ff', 12], ['#3a2466', 20], ['#8fdcff', 8], ['#ff4fa8', 16]].map(([farg, h], i) => `<rect x="${23 + i * 13}" y="34" width="9" height="24" rx="2" fill="#dff6ff"/><rect x="${23 + i * 13}" y="${58 - h}" width="9" height="${h}" rx="2" fill="${farg}"/>`).join('')}${bort ? KRYSS : ''}</svg>`;
  if (sort === 'odling' || extra) return `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" rx="8" fill="#e9a765"/><ellipse cx="48" cy="55" rx="40" ry="13" fill="#b98a6c"/><ellipse cx="48" cy="54" rx="34" ry="9" fill="#4b2d1e"/>${[[28, 52, 1], [68, 52, 1], [48, 58, 1.35]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 L-2 -14 H2 L3 0 Z" fill="#fff3df"/><path d="M-12 -12 C-12 -27 12 -27 12 -12 Z" fill="#35c9bd"/><circle cx="-4" cy="-17" r="2" fill="#fff"/><circle cx="4" cy="-16" r="1.6" fill="#fff"/></g>`).join('')}
    ${extra}${bort ? KRYSS : ''}</svg>`;
  const hog = sort === 'vaning', natt = sort === 'natt', topp = hog ? 8 : 20;
  const kupol = `M12 62 C12 ${topp} 84 ${topp} 84 62 Z`, stjarnor = [[34, 44], [46, 36], [60, 42], [52, 51], [28, 54], [70, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff3a8"/>`).join('');
  const alien = (x, y, farg) => `<path d="M${x - 8} ${y} a8 9 0 0 1 16 0 z" fill="${farg}"/><circle cx="${x - 3}" cy="${y - 4}" r="1.5" fill="#fff"/><circle cx="${x + 3}" cy="${y - 4}" r="1.5" fill="#fff"/>`;
  return `<svg viewBox="0 0 96 72" aria-hidden="true"><rect width="96" height="72" rx="8" fill="#e9a765"/><path d="M0 58 H96 V64 a8 8 0 0 1 -8 8 H8 a8 8 0 0 1 -8 -8 Z" fill="#8a6554"/>
    <path d="${kupol}" fill="${natt ? '#160c34' : '#7ff5e6'}" fill-opacity="${natt ? 0.95 : 0.4}" stroke="#7ff5e6" stroke-width="3"/>${natt ? stjarnor : `<path d="M48 ${hog ? 22 : 31} V62 M30 62 Q32 ${hog ? 30 : 38} 48 ${hog ? 22 : 31} Q64 ${hog ? 30 : 38} 66 62" fill="none" stroke="#7ff5e6" stroke-width="1.5"/>`}
    ${hog ? '<path d="M19 42 H77" stroke="#5fd8ff" stroke-width="4"/>' + alien(40, 40, '#ff4fa8') + alien(56, 61, '#2f6bff') : natt ? alien(48, 62, '#4b3a86') : alien(48, 61, '#2f6bff')}
    ${bort ? KRYSS : ''}</svg>`;
}
// Börjar på en ny meny. val(...) lägger till en knapp, val.rad(...) en rad text och val.klar() visar menyn
function borjaMeny(f, rubriktext, bred) {
  faltmeny = f;
  sugPa = blasPa = springLas = false;
  for (const k in knappar) knappar[k] = false;
  const ruta = $('faltmeny');
  ruta.innerHTML = '';
  ruta.classList.toggle('bred', bred);                        // långa menyer har två spalter
  const rubrik = document.createElement('h2');
  rubrik.textContent = T(rubriktext);
  const kassa = document.createElement('p');
  kassa.textContent = '💰 ' + T('Du har {n} ystron', pengar);
  ruta.append(rubrik, kassa);
  const val = (text, info, bild, gor, klass = '', fraga = false, kvar = false, pris = 0) => {
    const b = document.createElement('button'), nr = ruta.querySelectorAll('button').length + 1, ord = document.createElement('span'), titel = document.createElement('strong'), rad = document.createElement('small');
    const visa = t => { titel.textContent = `${nr}. ${t === '???' ? t : T(t)}`; };
    visa(text);
    const fattig = pris > pengar;
    rad.textContent = info && T(fattig ? 'Du har inte råd än. Sälj saker så får du ystron.' : info);
    ord.append(titel, rad);
    if (bild[0] === '#') b.innerHTML = `<img src="${foto(bild.slice(1))}" alt="">`;   // #svamp = fotot av en svamp
    else if (bild === '?') b.innerHTML = '<i>?</i>';
    else if (bild) b.innerHTML = faltbild(bild, klass === 'bort');
    b.disabled = bild === '?' || klass === 'last' || fattig;   // går inte att välja
    b.append(ord);
    if (pris) { const e = document.createElement('em'); e.textContent = '💰 ' + pris; e.dir = 'ltr'; b.append(e); }
    b.className = klass;
    b.onclick = () => {
      if (fraga && !b.saker) { b.saker = true; return visa('Säker?'); }   // hela platsen måste man trycka två gånger på
      if (kvar) return gor();                                 // öppnar nästa meny
      stangFaltmeny();
      if (gor && betala(pris)) gor();
    };
    ruta.append(b);
  };
  val.rad = text => { const p = document.createElement('p'); p.textContent = text; ruta.append(p); };
  val.klar = () => {
    val('Stäng', '', '', null, 'andra');
    ruta.style.display = 'grid';
    if (document.pointerLockElement) document.exitPointerLock();   // så att du kan klicka med musen
  };
  return val;
}
function oppnaFaltmeny(f, odla = !!f.odling) {                // odla = välj vad som ska växa i trädgården
  if (lastFalt(f)) return prata('De här två stora magnetfälten får du när du har hjälpt MR. Anton 3 gånger. Ring honom från datorn i rymdskeppet och fråga om han behöver något!', 7);
  if (f.forrad) return oppnaForrad(f);                        // forrad.js
  const val = borjaMeny(f, f.niva ? 'Ändra magnetfältet' : odla ? 'Vad ska växa?' : 'Vad vill du bygga?', !!f.odling || f.niva > 0);
  const HAR = 'Du har den här. Klicka för att ta bort den';
  if (odla) {
    val.rad(T('Bara mat som du har hittat kan växa här.'));
    for (const typ in MATSORTER) {
      if (MATSORTER[typ].sak) continue;                       // bara mat kan växa
      if (hittade.includes(typ)) val(MATSORTER[typ].namn, f.odling === typ ? 'Det växer här nu' : 'Odla det här', '#' + typ, () => byggOdling(f, typ), '', false, false, f.odling ? 0 : KOSTAR.odling);   // att byta mat är gratis
      else val('???', 'Inte hittad än', '?', null, 'andra');
    }
    if (f.odling) {
      if (f.snabb) val('Ta bort 2x snabbare', HAR, 'snabb', () => bytOdling(f, 'snabb'), 'bort', false, false, KOSTAR.bort);
      else val('Väx 2x snabbare', 'Maten är klar på 4 minuter i stället för 8', 'snabb', () => bytOdling(f, 'snabb'), '', false, false, KOSTAR.uppgradering);
      if (f.mer) val('Ta bort 2x mer', HAR, 'mer', () => bytOdling(f, 'mer'), 'bort', false, false, KOSTAR.bort);
      else val('Väx 2x mer', '16 plantor i stället för 8', 'mer', () => bytOdling(f, 'mer'), '', false, false, KOSTAR.uppgradering);
      val('Ta bort trädgården', 'Maten som växer här försvinner', 'odling', () => rivOdling(f), 'bort', false, false, KOSTAR.bort);
    }
  } else if (f.niva === 0) {
    val('Bygg magnetfält', 'Ett hem för en sorts aliens', 'falt', () => byggUt(f), '', false, false, KOSTAR.falt);
    if (f.s > 1) return val.klar();                           // på de stora platserna får bara magnetfält plats
    val('Bygg trädgård', 'Odla mat till dina aliens', 'odling', () => oppnaFaltmeny(f, true), '', false, true, KOSTAR.odling);   // man betalar när man har valt mat
    if (!forradsplats()) val('Bygg förråd', 'Här hamnar det som roboten 6-79 samlar', 'forrad', () => byggForrad(f), '', false, false, KOSTAR.forrad);
  }
  else {
    if (f.niva === 1) val('Bygg övervåning', 'Plats för en sort till', 'vaning', () => byggUt(f), '', false, false, KOSTAR.vaning);
    else val('Ta bort övervåningen', HAR, 'vaning', () => rivNer(f, 1), 'bort', false, false, KOSTAR.bort);
    if (f.mork) val('Ta bort nattäcket', HAR, 'natt', () => bytMorkt(f), 'bort', false, false, KOSTAR.bort);
    else val('Lägg på nattäcke', 'Mörkt inuti, så att Nattol kan bo här', 'natt', () => bytMorkt(f), '', false, false, KOSTAR.natt);
    if (f.robot) val('Ta bort roboten 6-79', HAR, 'robot', () => bytRobot(f), 'bort', false, false, KOSTAR.bort);
    else val('Robot 6-79', 'Samlar allt som aliens tappar och lägger det i förrådet', 'robot', () => bytRobot(f), '', false, false, KOSTAR.robot);
    if (!tranar) val('Ta bort magnetfältet', 'Dina aliens hamnar i hotbaren', 'falt', () => rivNer(f, 0), 'bort', true, false, KOSTAR.bort);
  }
  val.klar();
}
function stangFaltmeny(vidare = true) {                       // vidare = fortsätt spela direkt
  slutaSamtal();                                              // om du pratar med MR. Anton (dator.js)
  faltmeny = null;
  $('faltmeny').style.display = 'none';
  if (document.activeElement) document.activeElement.blur();
  if (vidare) las();
}
function tangentFaltmeny(e) {                                 // siffrorna väljer, F och Esc stänger
  if (e.repeat) return;
  if (e.code === 'KeyF' || e.code === 'Escape') return stangFaltmeny();
  const nr = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), b = nr && $('faltmeny').querySelectorAll('button')[nr[1] - 1];
  if (b) b.click();
}

// ---------- Sparplatserna ----------
const platsNamn = i => minne.las('platsnamn-' + i) || T('Plats {n}', i + 1);   // namnet du har hittat på, annars numret
function platsRader(i, d) {                           // det som står på en sparplats
  const rader = [d ? platsNamn(i) : T('Plats {n}', i + 1)];
  if (!d) return [...rader, T('Tom'), T('Nytt spel')];
  const datum = new Date(d.datum).toLocaleDateString(sprak);
  if (d.tranar) return [...rader, T('Träning'), datum];
  return [...rader, `${T('Dag {n}', Math.floor(d.klocka / (INSTALLNINGAR.dagLangd + INSTALLNINGAR.nattLangd)) + 1)}, ${T('{n} aliens', d.aliens.length)}`, T('{n} magnetfält', d.falten.filter(n => n > 0).length), datum];
}
function ritaPlatser() {
  $('platser').innerHTML = '';
  $('sparinfo').textContent = T(minne.skriv('test', '1') ? 'Välj en plats. Spelet sparar sig självt medan du spelar.' : 'Det går inte att spara i den här webbläsaren.');
  for (let i = 0; i < ANTAL_PLATSER; i++) {
    const d = lasPlats(i), kort = document.createElement('div'), knapp = document.createElement('button');
    kort.className = 'plats' + (d ? ' full' : '');
    knapp.className = 'platsknapp';
    platsRader(i, d).forEach((text, n) => { const r = document.createElement(n ? 'span' : 'strong'); r.textContent = text; knapp.append(r); });
    knapp.onclick = () => spelaPlats(i);
    kort.append(knapp);
    if (d) {
      const namn = document.createElement('input');   // här döper du sparplatsen
      namn.className = 'platsnamn';
      namn.maxLength = 20;
      namn.dir = 'auto';
      namn.autocomplete = 'off';
      namn.spellcheck = false;
      namn.value = minne.las('platsnamn-' + i) || '';
      namn.placeholder = T('Skriv ett namn');
      namn.setAttribute('aria-label', T('Plats {n}', i + 1) + ': ' + T('Skriv ett namn'));
      namn.oninput = () => {                          // sparas direkt medan du skriver
        const nytt = namn.value.trim();
        if (nytt) minne.skriv('platsnamn-' + i, nytt); else minne.tabort('platsnamn-' + i);
        knapp.firstChild.textContent = platsNamn(i);
      };
      namn.onkeydown = e => { if (e.key === 'Enter') namn.blur(); };
      kort.append(namn);
      const bort = document.createElement('button');
      bort.className = 'bort';
      bort.textContent = T('Ta bort');
      bort.onclick = () => {                          // man måste trycka två gånger
        if (!bort.saker) {
          bort.saker = true;
          bort.textContent = T('Säker?');
          setTimeout(() => { bort.saker = false; bort.textContent = T('Ta bort'); }, 3000);
          return;
        }
        minne.tabort('plats-' + i);
        minne.tabort('platsnamn-' + i);
        ritaPlatser();
      };
      kort.append(bort);
    }
    $('platser').append(kort);
  }
}

// ---------- Hur man spelar ----------
const KNAPPHJALP = [
  [['W', 'A', 'S', 'D'], 'Gå'], [['Mus'], 'Titta runt och sikta'], [['Mellanslag'], 'Hoppa'], [['Shift'], 'Spring (eller tryck W två gånger snabbt)'],
  [['Vänsterklick'], 'Håll in för att suga upp aliens och mat'], [['Högerklick', 'E'], 'Skjut iväg det du har valt'],
  [['1–5', 'Mushjul'], 'Välj ruta i hotbaren'], [['F'], 'Tryck på byggknappar och sov i sängen'], [['B'], 'Öppna alienboken'], [['Esc'], 'Pausa'],
];
const REGLER = [
  ['Aliens', 'Blob är en ljusblå slime som studsar. Teleportare är hårig och kan teleportera. Dykare är en blå groda som simmar och dyker i sjön. Nattol är en svart skugga som flyger runt på natten och knuffas. Titta på en alien eller på mat så ser du vad den heter.'],
  ['Alienboken', 'När du hittar en ny sorts alien får du en ny sida i boken. Tryck B för att läsa hur den är, vad den äter och gillar och var den finns.'],
  ['Dammsugaren', 'Du har en dammsugare på ryggen. Sikta på en alien och håll in vänsterklick tills mätaren är full. Du kan suga hur länge du vill, men inte genom berg.'],
  ['Hotbaren', 'Du har 5 rutor. Varje ruta rymmer 30 av samma sak.'],
  ['Skjuta', 'Prickarna visar vart skottet hamnar. Grönt betyder träff i ett magnetfält, rött att en annan sort redan bor där och vitt att det landar på marken.'],
  ['Magnetfält', 'Här bor dina aliens. Bara en sort får plats i varje. Gå till en tom plats vid basen och tryck F för att bygga ett nytt.'],
  ['Övervåning', 'Tryck F vid ett färdigt magnetfält för att bygga en övervåning till en sort till. Ställ dig i ljushissen för att åka upp.'],
  ['Ändra magnetfältet', 'Tryck F vid ett färdigt magnetfält så öppnas en meny. Där kan du bygga en övervåning, lägga på ett nattäcke eller ta bort saker. Aliens som bodde där hamnar i hotbaren.'],
  ['Mörkt magnetfält', 'Nattol försvinner efter 1 minut i ljus. Tryck F vid ett färdigt magnetfält och lägg på ett nattäcke, så blir det mörkt och den stannar kvar.'],
  ['Mat', 'Sug upp mat och skjut den till dina aliens. Teleportare äter svampar, Dykare äter sjögräs från sjöns botten och Nattol äter malm som sticker ut från väggarna. Blob äter ingenting. Mätta aliens är inte rädda för dig.'],
  ['Saker aliens tappar', 'När en alien äter tappar den en sak. Nattol tappar skugga, Dykare tappar vatten och Teleportare tappar telos. Blob tappar slime var femte minut. Du kan suga upp sakerna och sälja dem.'],
  ['Ystron', 'Du börjar med 500 ystron. Ett magnetfält eller en trädgård kostar 250, ett nattäcke 300, en övervåning 200, en uppgradering av trädgården 210 och en experimentmaskin 100. Att ta bort något kostar 15.'],
  ['Sälj saker', 'I basen står en maskin med ett stort hål. Skjut in saker som aliens har tappat i hålet, så får du ystron. Skugga ger 30, vatten 15, telos 15 och slime 10.'],
  ['Experiment', 'Det finns två platser i labbet. Gå dit och tryck F för att bygga en experimentmaskin. Där kan du undersöka aliens, mat och saker som aliens har tappat. Sura aliens går inte att undersöka, så mata dem först. När du har undersökt 6 olika saker får du en nyckel.'],
  ['Roboten 6-79 och förrådet', 'Bygg ett förråd på en tom plats för 310 ystron. Köp sedan roboten 6-79 till ett magnetfält för 200 ystron. Den suger upp allt som aliens tappar där och flyger med det till förrådet. Tryck F vid förrådet för att ta ut sakerna. På baksidan finns ett hål där du själv kan skjuta in saker.'],
  ['Trädgård', 'Tryck F vid en tom plats och välj trädgård. Välj sedan vad som ska växa: svamp, sjögräs eller malm. Du kan bara odla mat som du har hittat.'],
  ['Uppgradera trädgården', 'Det tar 8 minuter för maten att växa klart. Tryck F vid trädgården för att uppgradera den. Då kan den växa 2x snabbare och 2x mer.'],
  ['Hunger', 'Efter 5 minuter utan mat blir en alien lite ledsen och hungrig. Efter 12 minuter blir den sur och springer runt. Mata en ledsen alien så blir den glad. En sur alien måste du mata två gånger. Glada aliens är mätta och äter inte. Titta på en alien så ser du hur den mår. Blob blir aldrig hungrig.'],
  ['Dag och natt', 'Dagen och natten är 10 minuter var. På natten kommer nattaliens som knuffas, men de håller sig borta från lampor och från basen.'],
  ['Rymdskeppet', 'Gå in i rymdskeppet och tryck F vid sängen för att sova till natten eller morgonen.'],
  ['Ring MR. Anton', 'Gå till datorn i rymdskeppet och tryck F. Fråga hur man gör, fråga om Titan eller fråga om MR. Anton behöver något. Hjälper du honom så får du ystron. Han kan vilja ha flera olika saker, och du har 10 minuter på dig. Säger han nej får du vänta 8 minuter innan du kan fråga igen. När du har hjälpt honom får du vänta 10 minuter.'],
  ['Stora magnetfält', 'Hjälp MR. Anton 3 gånger, så får du två stora magnetfält. De finns utanför labbet. Gå till höger när du kommer ut och följ skyltarna.'],
  ['Spara', 'Spelet sparar sig självt. Du har 20 sparplatser i huvudmenyn.'],
];
function ritaHjalp() {
  const knapp = k => `<kbd>${k.length > 3 && k !== 'Shift' ? T(k) : k === 'Mus' ? T(k) : k}</kbd>`;
  $('hjalptext').innerHTML = `<h3>${T('Knappar')}</h3><dl>${KNAPPHJALP.map(([k, text]) => `<dt>${k.map(knapp).join(' ')}</dt><dd>${T(text)}</dd>`).join('')}</dl>
    <h3>${T('Så funkar spelet')}</h3><dl>${REGLER.map(([r, text]) => `<dt>${T(r)}</dt><dd>${T(text)}</dd>`).join('')}</dl>`;
}

// ---------- Språk ----------
function bytSprak(nytt) {
  sprak = nytt;
  minne.skriv('sprak', nytt);
  document.documentElement.lang = nytt;
  const hall = HOGERSPRAK.includes(nytt) ? 'rtl' : 'ltr';
  for (const id of ['meny', 'uppdrag', 'prat', 'tips', 'klocka', 'film', 'faltmeny', 'samtal', 'bok']) $(id).dir = hall;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  ritaSenast();
  falten.forEach(ritaSkylt);
  labb.ritaSkylt();
  namnskyltar.forEach(rita => rita());
  saljtexter.forEach(rita => rita());
  visaBokknapp();
  visaUppdrag.sist = visaNamn.sist = null;
  pratTimer = Math.min(pratTimer, 0.01);              // 6-78 säger det igen på rätt språk
  $('spraklista').innerHTML = '';
  for (const [kod, namn] of Object.entries(SPRAKLISTA)) {
    const b = document.createElement('button');
    b.textContent = namn;
    b.lang = kod;
    if (kod !== sprak) b.className = 'andra';
    b.setAttribute('aria-pressed', kod === sprak);
    b.onclick = () => bytSprak(kod);
    $('spraklista').append(b);
  }
}

// ---------- Koppla ihop knapparna ----------
$('start').onclick = spela;
$('fortsatt').onclick = starta;
$('tillhem').onclick = gaHem;
document.querySelectorAll('[data-till]').forEach(b => { b.onclick = () => visaSkarm(b.dataset.till); });
document.querySelectorAll('.tillbaka').forEach(b => { b.onclick = tillbaka; });
bytSprak(sprak);
visaSkarm('hem');
$('start').disabled = false;                          // färdigladdat
