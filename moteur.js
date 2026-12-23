/* SysML Studio : le modèle du système et le dessin des cinq diagrammes.
   Un seul modèle, cinq vues : un nom changé une fois change partout. */
'use strict';
let LANGUE = 'fr';
const L = (fr, en) => (LANGUE === 'en' ? en : fr);
const VUES = ['uc', 'req', 'bdd', 'ibd', 'stm'];
const FLUX = { energie: '#b4430a', info: '#0b6b6b', matiere: '#5b4b9a' };
const POLICE = 'Arial, Helvetica, sans-serif';
const vide = () => ({ nom: '', acteurs: [], liens: [], exigences: [], composants: [], flux: [], etats: [], places: {} });

/* ---------- modèle propre ---------- */
const net = (s, n = 160) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const cle = s => net(s).toLowerCase();
const tab = v => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).slice(0, 60);
const mots = v => tab(typeof v === 'string' ? v.split(/[,;\n]/) : v).map(x => net(x)).filter(Boolean);

/* Accepte une saisie incomplète ou une réponse d'IA, et rend un modèle sans doublon ni lien cassé. */
function propre(j) {
  j = j && typeof j === 'object' ? j : {};
  const m = vide(), obj = v => tab(v).filter(x => x && typeof x === 'object');
  m.nom = net(j.nom, 60) || L('Mon système', 'My system');
  m.places = j.places && typeof j.places === 'object' ? j.places : {};
  const A = new Map(), C = new Map();
  for (const a of obj(j.acteurs)) {
    const n = net(a.nom, 60); if (!n) continue;
    if (!A.has(cle(n))) { const x = { nom: n, fait: [] }; A.set(cle(n), x); m.acteurs.push(x); }
    const x = A.get(cle(n)); for (const u of mots(a.fait)) if (!x.fait.some(v => cle(v) === cle(u))) x.fait.push(u);
  }
  const ajoute = (n, dans = '', valeurs = []) => { const x = { nom: n, dans, valeurs }; C.set(cle(n), x); m.composants.push(x); return x; };
  for (const c of obj(j.composants)) {
    const n = net(c.nom, 60); if (!n) continue;
    if (C.has(cle(n))) C.get(cle(n)).valeurs.push(...mots(c.valeurs)); else ajoute(n, net(c.dans, 60), mots(c.valeurs));
  }
  for (const c of m.composants) { const p = C.get(cle(c.dans)); c.dans = p && p !== c ? p.nom : ''; }
  for (const c of m.composants) { const vus = new Set([c]); let p = c; while (p.dans) { p = C.get(cle(p.dans)); if (vus.has(p)) { c.dans = ''; break; } vus.add(p); } }
  const bout = n => { n = net(n, 60); if (!n) return ''; const x = C.get(cle(n)) || A.get(cle(n)); return (x || ajoute(n)).nom; };
  for (const f of obj(j.flux)) {
    const de = bout(f.de), vers = bout(f.vers);
    if (de && vers) m.flux.push({ de, vers, quoi: net(f.quoi, 60), type: FLUX[f.type] ? f.type : 'info' });
  }
  const usages = new Map(); for (const a of m.acteurs) a.fait = a.fait.map(u => { if (!usages.has(cle(u))) usages.set(cle(u), u); return usages.get(cle(u)); });
  for (const l of obj(j.liens)) {
    const de = net(l.de, 80), vers = net(l.vers, 80); if (!de || !vers || cle(de) === cle(vers)) continue;
    for (const u of [de, vers]) if (!usages.has(cle(u))) usages.set(cle(u), u);
    m.liens.push({ de: usages.get(cle(de)), vers: usages.get(cle(vers)), type: l.type === 'extend' ? 'extend' : 'include' });
  }
  const ids = new Set();
  for (const e of obj(j.exigences)) {
    const titre = net(e.titre, 60), texte = net(e.texte, 240); if (!titre && !texte) continue;
    let id = net(e.id, 12).replace(/[^\d.]/g, '').replace(/^\.+|\.+$/g, '').replace(/\.{2,}/g, '.');
    if (!id || ids.has(id)) { let i = 1; const base = id.includes('.') ? id.replace(/\.\d+$/, '') + '.' : ''; while (ids.has(base + i)) i++; id = base + i; }
    ids.add(id);
    m.exigences.push({ id, titre: titre || L('Exigence', 'Requirement') + ' ' + id, texte, par: [...new Set(mots(e.par).map(p => (C.get(cle(p)) || {}).nom).filter(Boolean))] });
  }
  m.exigences.sort((a, b) => { const x = a.id.split('.').map(Number), y = b.id.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? -1) - (y[i] ?? -1); if (d) return d; } return 0; });
  const E = new Map(), etat = n => { n = net(n, 60); if (n && !E.has(cle(n))) E.set(cle(n), n); return n && E.get(cle(n)); };
  for (const t of obj(j.etats)) { const de = etat(t.de), vers = etat(t.vers); if (de && vers) m.etats.push({ de, vers, quand: net(t.quand, 80) }); }
  return m;
}
const parentId = (id, tous) => { while (id.includes('.')) { id = id.replace(/\.\d+$/, ''); if (tous.has(id)) return id; } return ''; };

/* ---------- mesure et retour à la ligne ---------- */
const mesureur = document.createElement('canvas').getContext('2d');
const large = (s, t = 13, g = false) => { mesureur.font = `${g ? 'bold ' : ''}${t}px ${POLICE}`; return mesureur.measureText(s).width; };
function plier(s, max, t = 13, g = false) {
  const lignes = []; let l = '';
  for (let mot of s.split(' ')) {
    while (large(mot, t, g) > max) { let n = mot.length; while (n > 1 && large(mot.slice(0, n), t, g) > max) n--; if (l) { lignes.push(l); l = ''; } lignes.push(mot.slice(0, n)); mot = mot.slice(n); }
    if (l && large(l + ' ' + mot, t, g) > max) { lignes.push(l); l = mot; } else l = l ? l + ' ' + mot : mot;
  }
  if (l) lignes.push(l); return lignes.length ? lignes : [''];
}

/* ---------- boîtes ---------- */
function boite(k, genre, nom, o = {}) {
  const b = { k, genre, nom, x: 0, y: 0, ...o }, g = 14;
  if (genre === 'debut') { b.w = b.h = 20; return b; }
  if (genre === 'fin') { b.w = b.h = 26; return b; }
  if (genre === 'acteur') { b.lignes = plier(nom, 110, 13, true); b.w = Math.max(60, ...b.lignes.map(l => large(l, 13, true))); b.h = 62 + b.lignes.length * 16; return b; }
  if (genre === 'usage') { b.lignes = plier(nom, 150); b.w = Math.max(130, Math.max(...b.lignes.map(l => large(l))) * 1.3 + 24); b.h = 34 + b.lignes.length * 16; return b; }
  const max = genre === 'exigence' ? 210 : 150;
  b.lignes = plier(nom, max, 13, true); b.corps = [];
  if (genre === 'exigence') b.corps = [`Id = ${o.id}`, ...(o.texte ? plier(`Text = ${o.texte}`, max, 12) : [])];
  if (genre === 'bloc') b.corps = (o.valeurs || []).flatMap(v => plier(v, max, 12));
  b.stereo = { exigence: '«requirement»', bloc: '«block»', part: o.acteur ? L('«acteur»', '«actor»') : '' }[genre] || '';
  b.w = Math.max(genre === 'exigence' ? 180 : 120, ...b.lignes.map(l => large(l, 13, true) + 2 * g), ...b.corps.map(l => large(l, 12) + 2 * g), large(b.stereo, 11) + 2 * g);
  b.tete = (b.stereo ? 16 : 0) + b.lignes.length * 16 + 14; b.h = b.tete + (b.corps.length ? b.corps.length * 15 + 12 : 0);
  if (!b.corps.length) b.h = Math.max(b.h, 46); return b;
}

/* Arbre : couche(profondeur) sur un axe, feuilles réparties sur l'autre. */
function arbre(racines, enfants, bas, pas, ecart) {
  const niveaux = []; let curseur = 0;
  const T = b => (bas ? b.w : b.h), P = b => (bas ? b.h : b.w);
  (function mesure(l, n) { for (const b of l) { niveaux[n] = Math.max(niveaux[n] || 0, P(b)); mesure(enfants(b), n + 1); } })(racines, 0);
  const debut = []; niveaux.reduce((s, v, i) => ((debut[i] = s), s + v + ecart), 0);
  const met = (b, t, n) => { if (bas) { b.x = t; b.y = debut[n]; } else { b.y = t; b.x = debut[n]; } };
  const lit = b => (bas ? b.x : b.y);
  function pose(b, n) {
    const e = enfants(b), avant = curseur; e.forEach(x => pose(x, n + 1));
    if (!e.length) { met(b, curseur, n); curseur += T(b) + pas; return; }
    const a = lit(e[0]), z = lit(e[e.length - 1]) + T(e[e.length - 1]); let t = (a + z) / 2 - T(b) / 2;
    if (t < avant) { const d = avant - t; (function bouge(l) { for (const x of l) { if (bas) x.x += d; else x.y += d; bouge(enfants(x)); } })(e); t = avant; curseur += d; }
    met(b, t, n); curseur = Math.max(curseur, t + T(b) + pas);
  }
  racines.forEach(r => pose(r, 0)); return debut.length ? debut[debut.length - 1] + niveaux[niveaux.length - 1] + ecart : 0;
}
const decale = (bs, places) => { for (const b of bs) { const d = places && places[b.k]; if (d && isFinite(d[0]) && isFinite(d[1])) { b.x += d[0]; b.y += d[1]; } } };
function empile(bs, vise, pas) { bs.sort((a, b) => vise(a) - vise(b)); let y = -1e9; for (const b of bs) { b.y = Math.max(vise(b) - b.h / 2, y); y = b.y + b.h + pas; } }

/* ---------- les cinq vues ---------- */
const faire = {
  uc(m, places) {
    const A = m.acteurs.map(a => boite('a:' + a.nom, 'acteur', a.nom, { fait: a.fait })), U = new Map(), directs = [], autres = [];
    const met = (u, l) => { if (!U.has(u)) { const b = boite('u:' + u, 'usage', u); U.set(u, b); l.push(b); } };
    m.acteurs.forEach(a => a.fait.forEach(u => met(u, directs))); m.liens.forEach(l => { met(l.de, autres); met(l.vers, autres); });
    let y = 0; for (const b of directs) { b.y = y; y += b.h + 26; }
    const milieu = b => b.y + b.h / 2, ref = b => { const v = m.liens.filter(l => 'u:' + l.de === b.k || 'u:' + l.vers === b.k).map(l => U.get('u:' + l.de === b.k ? l.vers : l.de)).filter(x => directs.includes(x)); return v.length ? v.reduce((s, x) => s + milieu(x), 0) / v.length : y; };
    const vA = new Map(A.map(a => [a, a.fait.length ? a.fait.reduce((s, u) => s + milieu(U.get(u)), 0) / a.fait.length : y])), vU = new Map(autres.map(b => [b, ref(b)]));
    empile(A, a => vA.get(a), 24); empile(autres, b => vU.get(b), 26);
    const l1 = Math.max(0, ...directs.map(b => b.w)), l2 = Math.max(0, ...autres.map(b => b.w));
    A.forEach(a => (a.x = 55 - a.w / 2)); directs.forEach(b => (b.x = 250 + (l1 - b.w) / 2)); autres.forEach(b => (b.x = 250 + (l1 ? l1 + 130 : 0) + (l2 - b.w) / 2));
    const us = [...U.values()]; decale([...A, ...us], places);
    const fils = [];
    for (const a of A) for (const u of a.fait) { const b = U.get(u), g = a.x + a.w / 2 < b.x + b.w / 2; fils.push({ pts: [[g ? a.x + a.w / 2 + 22 : a.x + a.w / 2 - 22, a.y + 30], [g ? b.x : b.x + b.w, milieu(b)]] }); }
    m.liens.forEach((l, i) => { const a = U.get(l.de), b = U.get(l.vers), memes = Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < 80, g = a.x < b.x, nom = `«${l.type}»`;
      if (memes) { const x = Math.max(a.x + a.w, b.x + b.w) + 24 + (i % 4) * 16; fils.push({ pts: [[a.x + a.w, milieu(a)], [x, milieu(a)], [x, milieu(b)], [b.x + b.w, milieu(b)]], tirets: 1, fleche: 'v', nom, lieu: [x + 5, (milieu(a) + milieu(b)) / 2 + 4], ancre: 'start' }); }
      else { const p = [g ? a.x + a.w : a.x, milieu(a)], q = [g ? b.x : b.x + b.w, milieu(b)]; fils.push({ pts: [p, q], tirets: 1, fleche: 'v', nom, lieu: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 6], ancre: 'middle' }); } });
    let sujet = null;
    if (us.length) { const x = Math.min(...us.map(b => b.x)) - 30, yy = Math.min(...us.map(b => b.y)) - 44, X = Math.max(...us.map(b => b.x + b.w), ...fils.map(f => (f.lieu && f.ancre === 'start' ? f.lieu[0] + large(f.nom, 12) : -1e9))) + 30; sujet = { x, y: yy, w: Math.max(X - x, large(m.nom, 14, true) + 30), h: Math.max(...us.map(b => b.y + b.h)) + 26 - yy, nom: m.nom }; }
    return { boites: [...A, ...us], fils, sujet };
  },
  req(m, places) {
    const ids = new Set(m.exigences.map(e => e.id)), B = m.exigences.map(e => boite('e:' + e.id, 'exigence', e.titre, e)), par = new Map(B.map(b => [b.id, b]));
    B.forEach(b => (b.pere = parentId(b.id, ids))); const fin = arbre(B.filter(b => !b.pere), b => B.filter(x => x.pere === b.id), false, 22, 70);
    const C = m.composants.filter(c => m.exigences.some(e => e.par.includes(c.nom))).map(c => boite('c:' + c.nom, 'bloc', c.nom)), mil = b => b.y + b.h / 2;
    const vise = new Map(C.map(c => { const v = B.filter(b => b.par.includes(c.nom)); return [c, v.reduce((s, b) => s + mil(b), 0) / v.length]; }));
    empile(C, c => vise.get(c), 20); C.forEach(c => (c.x = fin + 40)); decale([...B, ...C], places);
    const fils = B.filter(b => b.pere).map(b => coude(par.get(b.pere), b, false, 'croix'));
    for (const c of C) B.filter(b => b.par.includes(c.nom)).forEach((b, i) => { const g = c.x > b.x + b.w / 2, p = [g ? c.x : c.x + c.w, mil(c)], q = [g ? b.x + b.w : b.x, mil(b)]; fils.push({ pts: [p, q], tirets: 1, fleche: 'v', nom: i ? '' : '«satisfy»', lieu: [p[0] + (g ? -8 : 8), p[1] + (q[1] < p[1] - 4 ? 17 : -7)], ancre: g ? 'end' : 'start' }); });
    return { boites: [...B, ...C], fils };
  },
  bdd(m, places) {
    const S = boite('s:', 'bloc', m.nom), B = m.composants.map(c => boite('c:' + c.nom, 'bloc', c.nom, { valeurs: c.valeurs, pere: c.dans })), par = new Map(B.map(b => [b.nom, b]));
    const enf = b => B.filter(x => (b === S ? !x.pere : x.pere === b.nom)), feuilles = B.filter(b => !enf(b).length).length, bas = feuilles <= 6;
    arbre([S], enf, bas, bas ? 24 : 16, 72); decale([S, ...B], places);
    return { boites: [S, ...B], fils: B.map(b => coude(b.pere ? par.get(b.pere) : S, b, bas, 'losange')) };
  },
  ibd(m, places) {
    const act = new Set(m.acteurs.map(a => a.nom)), noms = [...new Set(m.flux.flatMap(f => [f.de, f.vers]))], comp = new Set(m.composants.map(c => c.nom));
    const B = noms.map(n => boite((comp.has(n) ? 'c:' : 'a:') + n, 'part', n, { acteur: !comp.has(n) && act.has(n) }));
    m.composants.filter(c => !noms.includes(c.nom) && !m.composants.some(x => x.dans === c.nom)).forEach(c => B.push(boite('c:' + c.nom, 'part', c.nom)));
    return couches(B, m.flux.map(f => ({ de: f.de, vers: f.vers, nom: f.quoi, couleur: FLUX[f.type], type: f.type })), places, true);
  },
  stm(m, places) {
    const noms = [...new Set(m.etats.flatMap(t => [t.de, t.vers]))]; if (!noms.length) return { boites: [], fils: [] };
    const B = [boite('d:', 'debut', '\u0000'), ...noms.map(n => (/^(fin|end|final)$/i.test(n) ? boite('t:' + n, 'fin', n) : boite('t:' + n, 'etat', n)))];
    return couches(B, [{ de: '\u0000', vers: m.etats[0].de, nom: '' }, ...m.etats.map(t => ({ de: t.de, vers: t.vers, nom: t.quand }))], places, false);
  }
};
function coude(p, e, bas, tete) {
  if (bas) { const x = p.x + p.w / 2, X = e.x + e.w / 2, h = p.y + p.h, y = e.y > h ? h + Math.min(40, (e.y - h) / 2 + 8) : h + 24; return { pts: [[x, h], [x, y], [X, y], [X, e.y]], tete }; }
  const y = p.y + p.h / 2, Y = e.y + e.h / 2, d = p.x + p.w, x = e.x > d ? d + Math.min(40, (e.x - d) / 2 + 8) : d + 24; return { pts: [[d, y], [x, y], [x, Y], [e.x, Y]], tete };
}

/* Schéma en couches : chaque lien sort à droite, entre à gauche, et passe dans un couloir à lui. */
function couches(B, liens, places, ports) {
  const par = new Map(B.map(b => [b.nom, b])), E = liens.map(l => ({ ...l, a: par.get(l.de), b: par.get(l.vers), plis: l.nom ? plier(l.nom, 170, 12) : [] }));
  const vus = new Map(), retour = new Set(), sort = b => E.filter(e => e.a === b);
  const visite = b => { vus.set(b, 1); for (const e of sort(b)) { if (vus.get(e.b) === 1) retour.add(e); else if (!vus.has(e.b)) visite(e.b); } vus.set(b, 2); };
  B.filter(b => !E.some(e => e.b === b && e.a !== b)).concat(B).forEach(b => vus.has(b) || visite(b));
  B.forEach(b => (b.n = 0)); for (let i = 0, ch = true; ch && i <= B.length; i++) { ch = false; for (const e of E) if (!retour.has(e) && e.b.n < e.a.n + 1) { e.b.n = e.a.n + 1; ch = true; } }
  const isoles = B.filter(b => !E.some(e => e.a === b || e.b === b)), actifs = B.filter(b => !isoles.includes(b)), N = Math.max(0, ...actifs.map(b => b.n)) + 1;
  const C = Array.from({ length: N }, (_, i) => actifs.filter(b => b.n === i));
  const rang = new Map(); C.forEach(c => c.forEach((b, i) => rang.set(b, i - (c.length - 1) / 2)));
  for (let k = 0; k < 6; k++) for (const c of k % 2 ? [...C].reverse() : C) { const v = new Map(c.map(b => { const x = E.filter(e => (e.a === b || e.b === b) && e.a !== e.b).map(e => rang.get(e.a === b ? e.b : e.a)); return [b, x.length ? x.reduce((s, t) => s + t, 0) / x.length : rang.get(b)]; })); c.sort((p, q) => v.get(p) - v.get(q)); c.forEach((b, i) => rang.set(b, i - (c.length - 1) / 2)); }
  for (const e of E) { e.voie = e.b.n === e.a.n + 1 ? 0 : e.b.n > e.a.n ? -1 : 1; e.besoin = e.voie ? 20 : Math.max(20, e.plis.length * 14 + 10); }
  const S = new Map(B.map(b => [b, { s: E.filter(e => e.a === b), t: E.filter(e => e.b === b) }])), poids = (e, o) => e.voie * 1000 + rang.get(o);
  for (const [b, p] of S) { p.s.sort((x, y) => poids(x, x.b) - poids(y, y.b)); p.t.sort((x, y) => poids(x, x.a) - poids(y, y.a)); if (b.genre !== 'debut') b.h = Math.max(b.h, p.s.length * 20 + 14, p.t.reduce((s, e) => s + e.besoin, 0) + 14); }
  const H = c => c.reduce((s, b) => s + b.h + 34, -34), Hm = Math.max(0, ...C.map(H));
  for (const c of C) { let y = (Hm - H(c)) / 2; for (const b of c) { b.y = y; y += b.h + 34; } }
  const G = Array.from({ length: N + 1 }, () => []); // couloir i : juste avant la couche i
  for (const e of E) { if (!e.voie) G[e.b.n].push([e, 'c']); else { G[e.a.n + 1].push([e, 'c']); G[e.b.n].push([e, 'd']); } }
  let x = 0; const bande = [];
  C.forEach((c, i) => { const nom = Math.max(0, ...E.filter(e => !e.voie && e.b.n === i).flatMap(e => e.plis.map(l => large(l, 12)))); bande[i] = x + 16; x += G[i].length ? 30 + G[i].length * 12 + (nom ? nom + 18 : 14) + (c.some(b => b.genre === 'fin') ? 14 : 0) : 0; const w = Math.max(...c.map(b => b.w)); c.forEach(b => (b.x = x + (w - b.w) / 2)); x += w; }); bande[N] = x + 16;
  let xi = 0; isoles.forEach(b => { b.x = xi; b.y = Hm + 60 + E.filter(e => e.voie > 0).reduce((s, e) => s + 16 + e.plis.length * 14, 0); xi += b.w + 24; });
  decale(B, places);
  for (const [b, p] of S) { const rond = b.genre === 'debut' || b.genre === 'fin'; p.s.forEach((e, i) => (e.p = [b.x + b.w, rond ? b.y + b.h / 2 : b.y + b.h * (i + 1) / (p.s.length + 1)])); const tot = p.t.reduce((s, e) => s + e.besoin, 0); let y = b.y + (b.h - tot) / 2; p.t.forEach(e => { e.q = [b.x, p.t.length === 1 ? b.y + b.h / 2 : y + e.besoin - 8]; y += e.besoin; }); }
  G.forEach((g, i) => { g.sort(([e, r], [f, s]) => { const v = (z, q) => (q === 'c' ? z.p[1] : z.q[1]); const bas = z => z.voie > 0 || (!z.voie && z.q[1] > z.p[1]); return bas(e) !== bas(f) ? (bas(e) ? 1 : -1) : bas(e) ? v(f, s) - v(e, r) : v(e, r) - v(f, s); }); g.forEach(([e, r], k) => (e['x' + r] = bande[i] + k * 12)); });
  const haut = Math.min(0, ...actifs.map(b => b.y)), basY = Math.max(0, ...actifs.map(b => b.y + b.h)); let nh = 0, nb = 0;
  const fils = E.map(e => { const f = { couleur: e.couleur, type: e.type, fleche: 'p', ports, plis: e.plis, nom: e.nom };
    if (!e.voie) { f.pts = Math.abs(e.p[1] - e.q[1]) < 1 ? [e.p, [e.q[0], e.p[1]]] : [e.p, [e.xc, e.p[1]], [e.xc, e.q[1]], e.q]; f.lieu = [e.q[0] - (e.b.genre === 'fin' ? 26 : 14), e.q[1] - 6]; f.ancre = 'end'; }
    else { const pas = 16 + e.plis.length * 14, y = e.voie < 0 ? haut - 22 - (nh += pas) + pas : basY + 14 + (nb += pas); f.pts = [e.p, [e.xc, e.p[1]], [e.xc, y], [e.xd, y], [e.xd, e.q[1]], e.q]; f.lieu = [(e.xc + e.xd) / 2, y - 6]; f.ancre = 'middle'; }
    const cy = e.b.y + e.b.h / 2; if (e.b.genre === 'fin' && Math.abs(e.q[1] - cy) > 1) f.pts.splice(-1, 1, [e.q[0] - 16, e.q[1]], [e.q[0] - 16, cy], [e.q[0], cy]);
    return f; });
  return { boites: B, fils };
}

/* ---------- dessin ---------- */
const sur = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const n1 = v => Math.round(v * 10) / 10;
const ecrit = (x, y, s, o = {}) => `<text x="${n1(x)}" y="${n1(y)}" font-size="${o.t || 13}" text-anchor="${o.a || 'middle'}"${o.g ? ' font-weight="bold"' : ''} fill="${o.c || '#0d3336'}"${o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"' : ''}>${sur(s)}</text>`;
function pointe(f) {
  const p = f.pts, [x, y] = p[p.length - 1], [u, v] = p[p.length - 2], a = Math.atan2(y - v, x - u), c = f.couleur || '#0d3336', r = f.ports ? 5 : 0;
  const X = x - Math.cos(a) * r, Y = y - Math.sin(a) * r, q = (d, l) => `${n1(X - Math.cos(a + d) * l)},${n1(Y - Math.sin(a + d) * l)}`;
  return f.fleche === 'v' ? `<polyline points="${q(0.42, 12)} ${n1(X)},${n1(Y)} ${q(-0.42, 12)}" fill="none" stroke="${c}" stroke-width="1.4"/>` : `<polygon points="${n1(X)},${n1(Y)} ${q(0.38, 11)} ${q(-0.38, 11)}" fill="${c}"/>`;
}
function trace(f) {
  const c = f.couleur || '#0d3336', ep = f.type === 'energie' ? 2.6 : 1.5, tr = f.tirets ? '6 4' : f.type === 'matiere' ? '12 4 2 4' : '';
  let s = `<polyline points="${f.pts.map(p => p.map(n1).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${ep}"${tr ? ` stroke-dasharray="${tr}"` : ''} stroke-linejoin="round"/>`;
  const [x, y] = f.pts[0], bas = f.pts[1][1] > y;
  if (f.tete === 'losange') s += bas ? `<polygon points="${n1(x)},${n1(y)} ${n1(x - 6)},${n1(y + 9)} ${n1(x)},${n1(y + 18)} ${n1(x + 6)},${n1(y + 9)}" fill="${c}"/>` : `<polygon points="${n1(x)},${n1(y)} ${n1(x + 9)},${n1(y - 6)} ${n1(x + 18)},${n1(y)} ${n1(x + 9)},${n1(y + 6)}" fill="${c}"/>`;
  if (f.tete === 'croix') s += `<circle cx="${n1(x + 8)}" cy="${n1(y)}" r="8" fill="#fff" stroke="${c}" stroke-width="1.4"/><path d="M${n1(x)} ${n1(y)}h16M${n1(x + 8)} ${n1(y - 8)}v16" stroke="${c}" stroke-width="1.4"/>`;
  if (f.ports) for (const [a, b] of [f.pts[0], f.pts[f.pts.length - 1]]) s += `<rect x="${n1(a - 5)}" y="${n1(b - 5)}" width="10" height="10" fill="#fff" stroke="${c}" stroke-width="1.5"/>`;
  return s + (f.fleche ? pointe(f) : '');
}
const nomme = f => (f.nom && f.lieu ? (f.plis || [f.nom]).map((l, i, t) => ecrit(f.lieu[0], f.lieu[1] - (t.length - 1 - i) * 14, l, { t: 12, a: f.ancre, c: f.couleur, halo: 1 })).join('') : '');
function forme(b, choisi) {
  const { x, y, w, h } = b, cx = x + w / 2, tr = `stroke="${choisi ? '#b07a00' : '#0d3336'}" stroke-width="${choisi ? 3 : 1.4}"`; let s = '';
  if (b.genre === 'debut') s = `<circle cx="${n1(cx)}" cy="${n1(y + h / 2)}" r="10" fill="#0d3336"/>`;
  else if (b.genre === 'fin') s = `<circle cx="${n1(cx)}" cy="${n1(y + h / 2)}" r="12" fill="#fff" ${tr}/><circle cx="${n1(cx)}" cy="${n1(y + h / 2)}" r="7" fill="#0d3336"/>`;
  else if (b.genre === 'acteur') s = `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="transparent"/><circle cx="${n1(cx)}" cy="${n1(y + 9)}" r="8" fill="#fff" ${tr}/><path d="M${n1(cx)} ${n1(y + 17)}v18M${n1(cx - 15)} ${n1(y + 25)}h30M${n1(cx - 12)} ${n1(y + 52)}l12 -17l12 17" fill="none" ${tr}/>` + b.lignes.map((l, i) => ecrit(cx, y + 69 + i * 16, l, { g: 1 })).join('');
  else if (b.genre === 'usage') s = `<ellipse cx="${n1(cx)}" cy="${n1(y + h / 2)}" rx="${n1(w / 2)}" ry="${n1(h / 2)}" fill="#fff6d6" ${tr}/>` + b.lignes.map((l, i) => ecrit(cx, y + h / 2 + 5 + (i - (b.lignes.length - 1) / 2) * 16, l)).join('');
  else {
    const fond = { exigence: '#fff6d6', bloc: '#e3f0ee', part: '#e3f0ee', etat: '#fff6d6' }[b.genre]; let t = y + (b.corps.length ? 7 : (h - b.tete) / 2 + 7);
    s = `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${b.genre === 'etat' ? 14 : 2}" fill="${b.acteur ? '#fff' : fond}" ${tr}${b.acteur ? ' stroke-dasharray="5 3"' : ''}/>`;
    if (b.stereo) { s += ecrit(cx, t + 11, b.stereo, { t: 11, c: '#46666a' }); t += 16; }
    b.lignes.forEach((l, i) => (s += ecrit(cx, t + 13 + i * 16, l, { g: 1 })));
    if (b.corps.length) s += `<path d="M${n1(x)} ${n1(y + b.tete)}h${n1(w)}" stroke="#0d3336"/>` + b.corps.map((l, i) => ecrit(x + 12, y + b.tete + 17 + i * 15, l, { t: 12, a: 'start' })).join('');
  }
  return `<g data-k="${sur(b.k)}">${s}</g>`;
}
const TITRE = { uc: ['uc [Package]', 'Cas d’utilisation', 'Use cases'], req: ['req [Package]', 'Exigences', 'Requirements'], bdd: ['bdd [Package]', 'Composition', 'Structure'], ibd: ['ibd [Block]', 'Flux internes', 'Internal flows'], stm: ['stm [State Machine]', 'Fonctionnement', 'Behaviour'] };
function dessine(brut, vue, choisi) {
  const m = propre(brut), d = faire[vue](m, m.places[vue]);
  if (!d.boites.length) return null;
  const X = [], Y = []; for (const b of d.boites) { X.push(b.x, b.x + b.w); Y.push(b.y, b.y + b.h); } if (d.sujet) { X.push(d.sujet.x, d.sujet.x + d.sujet.w); Y.push(d.sujet.y, d.sujet.y + d.sujet.h); }
  for (const f of d.fils) { f.pts.forEach(p => { X.push(p[0]); Y.push(p[1]); }); if (f.nom && f.lieu) { const w = Math.max(...(f.plis || [f.nom]).map(l => large(l, 12))), a = f.ancre === 'end' ? w : f.ancre === 'start' ? 0 : w / 2; X.push(f.lieu[0] - a, f.lieu[0] - a + w); Y.push(f.lieu[1] - (f.plis || [1]).length * 14); } }
  const titre = `${TITRE[vue][0]} ${m.nom} [${L(TITRE[vue][1], TITRE[vue][2])}]`, lt = large(titre, 13, true) + 34, types = vue === 'ibd' ? Object.keys(FLUX).filter(t => m.flux.some(f => f.type === t)) : [];
  const c = { x: Math.min(...X) - 26, y: Math.min(...Y) - 54 }; c.w = Math.max(Math.max(...X) + 26 - c.x, lt + 20, types.length * 110 + 30); c.h = Math.max(...Y) + (types.length ? 56 : 26) - c.y;
  let s = `<rect x="${n1(c.x)}" y="${n1(c.y)}" width="${n1(c.w)}" height="${n1(c.h)}" fill="#fff" stroke="#0d3336" stroke-width="1.4"/><path d="M${n1(c.x)} ${n1(c.y)}h${n1(lt)}v16l-10 10h${n1(10 - lt)}z" fill="#0a2a2d"/>` + ecrit(c.x + 12, c.y + 18, titre, { a: 'start', g: 1, c: '#fff' });
  if (d.sujet) s += `<rect x="${n1(d.sujet.x)}" y="${n1(d.sujet.y)}" width="${n1(d.sujet.w)}" height="${n1(d.sujet.h)}" fill="#f4f8f7" stroke="#0d3336"/>` + ecrit(d.sujet.x + d.sujet.w / 2, d.sujet.y + 22, d.sujet.nom, { t: 14, g: 1 });
  s += d.fils.map(trace).join('') + d.boites.map(b => forme(b, b.k === choisi)).join('') + (vue === 'ibd' ? d.fils.map(trace).join('') : '') + d.fils.map(nomme).join('');
  types.forEach((t, i) => { const x = c.x + 20 + i * 110, y = c.y + c.h - 20; s += trace({ pts: [[x, y], [x + 28, y]], couleur: FLUX[t], type: t }) + ecrit(x + 35, y + 4, { energie: L('énergie', 'energy'), info: L('information', 'information'), matiere: L('matière', 'matter') }[t], { a: 'start', t: 12, c: FLUX[t] }); });
  return { corps: s, cadre: { x: c.x - 8, y: c.y - 8, w: c.w + 16, h: c.h + 16 }, boites: d.boites, fils: d.fils };
}
const enSvg = r => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(r.cadre.x)} ${n1(r.cadre.y)} ${n1(r.cadre.w)} ${n1(r.cadre.h)}" width="${Math.ceil(r.cadre.w)}" height="${Math.ceil(r.cadre.h)}" font-family="${POLICE}">${r.corps}</svg>`;

/* ---------- ce qui manque ---------- */
function controle(brut) {
  const m = propre(brut), o = [], q = s => `« ${s} »`;
  for (const a of m.acteurs) if (!a.fait.length) o.push(['uc', L(`${q(a.nom)} n’utilise aucun service.`, `${q(a.nom)} uses no service.`)]);
  const ids = new Set(m.exigences.map(e => e.id));
  for (const e of m.exigences) if (!e.par.length && !m.exigences.some(x => parentId(x.id, ids) === e.id)) o.push(['req', L(`Aucun composant ne répond à l’exigence ${e.id} ${q(e.titre)}.`, `No component satisfies requirement ${e.id} ${q(e.titre)}.`)]);
  if (m.flux.length) for (const c of m.composants) if (!m.flux.some(f => f.de === c.nom || f.vers === c.nom) && !m.composants.some(x => x.dans === c.nom)) o.push(['ibd', L(`${q(c.nom)} n’échange rien.`, `${q(c.nom)} exchanges nothing.`)]);
  for (const f of m.flux) if (!f.quoi) o.push(['ibd', L(`Que passe-t-il entre ${q(f.de)} et ${q(f.vers)} ?`, `What goes from ${q(f.de)} to ${q(f.vers)}?`)]);
  return o;
}
