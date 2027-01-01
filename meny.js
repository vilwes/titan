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
  if (namn === 'hem') ritaSenast();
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
    datum: Date.now(), tranar, klocka, sagtSvamp,
    spelare: { x: spelare.x, z: spelare.z, yaw: spelare.yaw },
    hotbar: hotbar.map(r => [r.typ, r.antal]), vald,
    falten: falten.map(f => f.niva),
    aliens: aliens.filter(a => a.lage === 'hemma' || a.lage === 'flyger').map(a => [a.sortnamn, falten.indexOf(a.falt), a.vaning]),
  }));
}
// Bygger upp världen från en sparning. null = nytt spel
function aterstall(d) {
  if (!d || d.tranar) d = null;                       // träningen börjar alltid från början
  for (const a of [...aliens]) taBortAlien(a);
  for (const m of [...losMat]) taBortMat(m);
  falten.forEach((f, i) => { sattNiva(f, d ? d.falten[i] || 0 : i === 0 ? 1 : 0); f.vaxer = 1; });
  hotbar.forEach((r, i) => { const [typ, antal] = d && d.hotbar[i] || [null, 0]; r.typ = typ; r.antal = antal; });
  vald = d ? d.vald : 0;
  klocka = d ? d.klocka : 0;
  sagtSvamp = !!d && d.sagtSvamp;
  sagtNatt = false;
  sover = 0;
  spawnTimer = 0;
  Object.assign(spelare, { x: 0, z: 22, yaw: 0 }, d && d.spelare, { pitch: 0, vy: 0, knuffX: 0, knuffZ: 0, paMarken: true });
  iSkeppet = Math.hypot(...tillSkepp(spelare.x, spelare.z)) < SKEPP.radie;
  spelare.y = golvHojd(spelare.x, spelare.z, 0);
  if (d) {
    const ny = (sort, lage) => { const a = skapaAlien(sort, 0, 0); a.lage = lage; return a; };
    for (const r of hotbar) if (r.typ && r.typ !== 'svamp') for (let i = 0; i < r.antal; i++) ny(r.typ, 'hotbar').g.visible = false;
    for (const [sort, f, v] of d.aliens) {
      const a = ny(sort, 'hemma');
      a.falt = falten[f];
      a.vaning = v;
      a.riktning = slump(0, VARV);
      a.g.position.set(a.falt.x + slump(-3, 3), v * VANING_Y, a.falt.z + slump(-3, 3));
      a.g.scale.setScalar(a.sort.storlek * 0.7);
    }
    for (const k of PLATSER) for (let i = 0; i < 5; i++) spawna(k);
  }
  Object.assign(tran, { steg: -1, snurr: 0, gang: 0, hopp: 0, sprang: 0, yaw: spelare.yaw, x: spelare.x, z: spelare.z });
  tranar = !d;
  visaUppdrag.sist = null;
  ritaHotbar();
  startat = true;
  if (d) { visaUppdrag(); prata('Välkommen tillbaka!', 4); } else nastaTraning();
}
function spelaPlats(nr) {
  plats = nr;
  aterstall(lasPlats(nr));
  minne.skriv('senast', nr);
  spara();
  starta();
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

// ---------- Sparplatserna ----------
function platsRader(i, d) {                           // det som står på en sparplats
  const rader = [T('Plats {n}', i + 1)];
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
  [['Vänsterklick'], 'Håll in för att suga upp aliens och svampar'], [['Högerklick', 'E'], 'Skjut iväg det du har valt'],
  [['1–5', 'Mushjul'], 'Välj ruta i hotbaren'], [['F'], 'Tryck på byggknappar och sov i sängen'], [['Esc'], 'Pausa'],
];
const REGLER = [
  ['Aliens', 'Blob är en ljusblå slime som studsar. Teleportare försvinner och dyker upp en bit bort. Dyker är en blå groda som gömmer sig i sanden i 5 sekunder. Nattol kommer bara på natten. Titta på en alien eller på mat så ser du vad den heter.'],
  ['Dammsugaren', 'Du har en dammsugare på ryggen. Sikta på en alien och håll in vänsterklick tills mätaren är full. Du kan suga hur länge du vill, men inte genom berg.'],
  ['Hotbaren', 'Du har 5 rutor. Varje ruta rymmer 30 av samma sak.'],
  ['Skjuta', 'Prickarna visar vart skottet hamnar. Grönt betyder träff i ett magnetfält, rött att en annan sort redan bor där och vitt att det landar på marken.'],
  ['Magnetfält', 'Här bor dina aliens. Bara en sort får plats i varje. Gå till en tom plats vid basen och tryck F för att bygga ett nytt.'],
  ['Övervåning', 'Tryck F vid ett färdigt magnetfält för att bygga en övervåning till en sort till. Ställ dig i ljushissen för att åka upp.'],
  ['Mat', 'Sug upp svampar och skjut dem till dina aliens. Alla äter svamp, men det är rosa aliens favoritmat. Mätta aliens är inte rädda för dig.'],
  ['Dag och natt', 'Dagen och natten är 10 minuter var. På natten kommer nattaliens som knuffas, men de håller sig borta från lampor och från basen.'],
  ['Rymdskeppet', 'Gå in i rymdskeppet och tryck F vid sängen för att sova till natten eller morgonen.'],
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
  for (const id of ['meny', 'uppdrag', 'prat', 'tips', 'klocka']) $(id).dir = hall;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  ritaSenast();
  falten.forEach(ritaSkylt);
  visaUppdrag.sist = null;
  pratTimer = Math.min(pratTimer, 0.01);              // Bip säger det igen på rätt språk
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
