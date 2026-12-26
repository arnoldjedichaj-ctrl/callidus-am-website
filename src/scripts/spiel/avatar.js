// Die eigene Figur: was man wählen kann und was gerade gilt. Ohne Bild und ohne Browser.
export const FARBEN = [
  { id: 'mint', name: 'Mint', f: '#4fe3b0', schein: '#0c5a41', fuss: '#0f8a68' }, { id: 'himmel', name: 'Himmelblau', f: '#5cc4ff', schein: '#0a466e', fuss: '#176fae' },
  { id: 'blau', name: 'Blau', f: '#3f6dff', schein: '#0a1f70', fuss: '#1b3ba8' }, { id: 'violett', name: 'Violett', f: '#8a63ff', schein: '#2a1170', fuss: '#4a2bb0' },
  { id: 'rot', name: 'Rot', f: '#f2402f', schein: '#5c0f06', fuss: '#9c1c10' }, { id: 'orange', name: 'Orange', f: '#ff8a26', schein: '#6b2c00', fuss: '#b04e06' },
  { id: 'gelb', name: 'Gelb', f: '#ffd22e', schein: '#6b4a00', fuss: '#b57f00' }, { id: 'weiss', name: 'Weiß', f: '#eef4f8', schein: '#3a4650', fuss: '#7f95a6' },
];
export const GESICHTER = [['froh', 'Fröhlich'], ['lacht', 'Lachend'], ['zwinkert', 'Zwinkernd'], ['staunt', 'Staunend'], ['mutig', 'Mutig']].map(([id, name]) => ({ id, name }));
export const HUETE = [['ohne', 'Ohne Hut'], ['kappe', 'Kappe'], ['muetze', 'Wollmütze'], ['zylinder', 'Zylinder'], ['kopfhoerer', 'Kopfhörer'], ['stirnband', 'Stirnband'], ['party', 'Partyhut'], ['blume', 'Blume']].map(([id, name]) => ({ id, name }));
export const BRILLEN = [['ohne', 'Ohne Brille'], ['rund', 'Runde Brille'], ['sonne', 'Sonnenbrille'], ['stern', 'Sternbrille'], ['taucher', 'Taucherbrille']].map(([id, name]) => ({ id, name }));
export const TEILE = { farbe: FARBEN, gesicht: GESICHTER, hut: HUETE, brille: BRILLEN };
const GRUND = { farbe: 'mint', gesicht: 'froh', hut: 'ohne', brille: 'ohne' };

// Unbekanntes aus einem alten oder beschädigten Spielstand fällt auf die Grundfigur zurück.
export const pruefe = (wahl) => Object.fromEntries(Object.entries(TEILE).map(([teil, liste]) => [teil, liste.some((x) => x.id === wahl?.[teil]) ? wahl[teil] : GRUND[teil]]));
export const farbeVon = (wahl) => FARBEN.find((f) => f.id === wahl.farbe);
export function wuerfle(alt, zufall = Math.random) {
  for (let i = 0; i < 20; i += 1) { const neu = Object.fromEntries(Object.entries(TEILE).map(([teil, liste]) => [teil, liste[Math.floor(zufall() * liste.length)].id])); if (Object.keys(neu).some((k) => neu[k] !== alt?.[k])) return neu; }
  return pruefe(alt);
}
let jetzt = pruefe(); export const aktuell = () => jetzt; export const setze = (wahl) => { jetzt = pruefe(wahl); return jetzt; };
