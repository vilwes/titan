// =====================================================
//  SPRÅK: texterna skrivs på svenska i spelet och byts ut här
//  Varje språk har en egen fil i mappen sprak
//  Nytt språk? Gör en ny fil där, lägg till den i index.html och i SPRAKLISTA.
// =====================================================
const SPRAKLISTA = { sv: 'Svenska', no: 'Norsk', da: 'Dansk', fi: 'Suomi', is: 'Íslenska', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', ja: '日本語', zh: '中文', ar: 'العربية' };
const HOGERSPRAK = ['ar'];                             // läses från höger till vänster
const OVERSATTNINGAR = {};                             // fylls på av filerna i mappen sprak

// Minnet i webbläsaren. Fungerar även om det är avstängt
const minne = {
  las(namn) { try { return localStorage.getItem('titan-' + namn); } catch (e) { return null; } },
  skriv(namn, varde) { try { localStorage.setItem('titan-' + namn, varde); return true; } catch (e) { return false; } },
  tabort(namn) { try { localStorage.removeItem('titan-' + namn); } catch (e) { /* inget att ta bort */ } },
};
let sprak = minne.las('sprak');
if (!Object.keys(SPRAKLISTA).includes(sprak)) sprak = 'sv';
const saknarOversattning = new Set();
// Översätter en text. {n} och {m} byts mot siffror. Saknas den visas engelska
function T(text, n, m) {
  let ut = text;
  if (sprak !== 'sv') {
    const egen = (OVERSATTNINGAR[sprak] || {})[text];
    if (!egen) saknarOversattning.add(text);
    ut = egen || (OVERSATTNINGAR.en || {})[text] || text;
  }
  return ut.replace('{n}', n).replace('{m}', m);
}
