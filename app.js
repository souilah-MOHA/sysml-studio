/* Interface de SysML Studio. */
'use strict';
const $ = s => document.querySelector(s), CLE_M = 'sysml-studio:systeme';
const el = (n, a = {}, ...e) => { const x = document.createElement(n); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) x[k] = v; else if (k === 'value') x.value = v; else if (v === true) x.setAttribute(k, ''); else if (v !== false && v != null) x.setAttribute(k, v); } x.append(...e.filter(c => c != null)); return x; };
const met = (x, ...e) => x.replaceChildren(...e.filter(c => c != null));
const EXEMPLE = () => LANGUE === 'en' ? { nom: 'Automatic gate', acteurs: [{ nom: 'Resident', fait: ['Open the gate', 'Close the gate'] }, { nom: 'Technician', fait: ['Set the gate'] }], liens: [{ de: 'Close the gate', vers: 'Check the passage', type: 'include' }],
  exigences: [{ id: '1', titre: 'Open the passage', texte: 'The gate shall let a car through.', par: [] }, { id: '1.1', titre: 'Speed', texte: 'The gate shall open in less than 15 s.', par: ['Motor'] }, { id: '1.2', titre: 'Safety', texte: 'The gate shall stop when it meets an obstacle.', par: ['Sensor', 'Controller'] }],
  composants: [{ nom: 'Remote', valeurs: [] }, { nom: 'Controller', valeurs: ['supply = 5 V'] }, { nom: 'Motor', valeurs: ['supply = 24 V'] }, { nom: 'Leaf', valeurs: [] }, { nom: 'Sensor', valeurs: [] }],
  flux: [{ de: 'Remote', vers: 'Controller', quoi: 'order', type: 'info' }, { de: 'Controller', vers: 'Motor', quoi: 'voltage', type: 'energie' }, { de: 'Motor', vers: 'Leaf', quoi: 'torque', type: 'energie' }, { de: 'Leaf', vers: 'Sensor', quoi: 'position', type: 'info' }, { de: 'Sensor', vers: 'Controller', quoi: 'measure', type: 'info' }],
  etats: [{ de: 'Closed', vers: 'Opening', quand: 'order received' }, { de: 'Opening', vers: 'Open', quand: 'end of travel' }, { de: 'Open', vers: 'Closing', quand: 'after 30 s' }, { de: 'Closing', vers: 'Closed', quand: 'end of travel' }, { de: 'Closing', vers: 'Opening', quand: 'obstacle' }] }
  : { nom: 'Portail automatique', acteurs: [{ nom: 'Habitant', fait: ['Ouvrir le portail', 'Fermer le portail'] }, { nom: 'Technicien', fait: ['Régler le portail'] }], liens: [{ de: 'Fermer le portail', vers: 'Vérifier le passage', type: 'include' }],
  exigences: [{ id: '1', titre: 'Ouvrir le passage', texte: 'Le portail doit laisser passer une voiture.', par: [] }, { id: '1.1', titre: 'Rapidité', texte: 'L’ouverture doit durer moins de 15 s.', par: ['Moteur'] }, { id: '1.2', titre: 'Sécurité', texte: 'Le portail doit s’arrêter devant un obstacle.', par: ['Capteur', 'Carte'] }],
  composants: [{ nom: 'Télécommande', valeurs: [] }, { nom: 'Carte', valeurs: ['alimentation = 5 V'] }, { nom: 'Moteur', valeurs: ['alimentation = 24 V'] }, { nom: 'Vantail', valeurs: [] }, { nom: 'Capteur', valeurs: [] }],
  flux: [{ de: 'Télécommande', vers: 'Carte', quoi: 'ordre', type: 'info' }, { de: 'Carte', vers: 'Moteur', quoi: 'tension', type: 'energie' }, { de: 'Moteur', vers: 'Vantail', quoi: 'couple', type: 'energie' }, { de: 'Vantail', vers: 'Capteur', quoi: 'position', type: 'info' }, { de: 'Capteur', vers: 'Carte', quoi: 'mesure', type: 'info' }],
  etats: [{ de: 'Fermé', vers: 'Ouverture', quand: 'ordre reçu' }, { de: 'Ouverture', vers: 'Ouvert', quand: 'fin de course' }, { de: 'Ouvert', vers: 'Fermeture', quand: 'après 30 s' }, { de: 'Fermeture', vers: 'Fermé', quand: 'fin de course' }, { de: 'Fermeture', vers: 'Ouverture', quand: 'obstacle' }] };

let m = vide(), vue = 'uc', choisi = '', cam = null, passe = [], pos = 0, minuteur = 0, invite = null, rendu = null;
try { LANGUE = localStorage.getItem('sysml-studio:lang') === 'en' ? 'en' : 'fr'; } catch (e) { /* stockage indisponible */ }
const complete = j => { const p = propre(j); if (!net(j && j.nom)) p.nom = ''; return p; };
const plein = () => ['acteurs', 'liens', 'exigences', 'composants', 'flux', 'etats'].some(k => m[k].length);
const texte = () => JSON.stringify(m);

/* ---------- mémoire et annulation ---------- */
function garde() { try { localStorage.setItem(CLE_M, texte()); } catch (e) { /* stockage indisponible */ } }
function note() { clearTimeout(minuteur); minuteur = 0; const t = texte(); if (t !== passe[pos]) { passe = passe.slice(Math.max(0, pos - 99), pos + 1).concat(t); pos = passe.length - 1; } garde(); boutons(); }
function bientot() { clearTimeout(minuteur); minuteur = setTimeout(note, 500); }
function va(d) { if (minuteur) note(); if (passe[pos + d] == null) return; pos += d; m = JSON.parse(passe[pos]); garde(); cam = null; tout(); }
function boutons() { $('#b-an').disabled = pos < 1 && !minuteur; $('#b-re').disabled = pos >= passe.length - 1; }
let tMsg = 0; function dis(t, mal, action) { clearTimeout(tMsg); const p = $('#msg'); p.className = mal ? 'mal' : ''; p.replaceChildren(t); if (action) p.append(el('button', { onclick: () => { dis(''); action[1](); } }, action[0])); if (t && !mal) tMsg = setTimeout(() => p.replaceChildren(), 9000); }

/* ---------- dessin, zoom, déplacement ---------- */
function trait() {
  rendu = dessine(m, vue, choisi); const s = $('#dessin'); s.innerHTML = rendu ? rendu.corps : ''; $('#rien').hidden = !!rendu; $('.outils').hidden = !rendu;
  s.setAttribute('aria-label', L(...{ uc: ['Diagramme des cas d’utilisation', 'Use case diagram'], req: ['Diagramme des exigences', 'Requirement diagram'], bdd: ['Diagramme de définition de blocs', 'Block definition diagram'], ibd: ['Diagramme de blocs internes', 'Internal block diagram'], stm: ['Diagramme d’états', 'State machine diagram'] }[vue]));
  if (rendu && !cam) ajuste(); else cadre();
  const v = $('#voir'), c = plein() ? controle(m) : []; v.hidden = !c.length;
  v.replaceChildren(el('h2', {}, L(`À vérifier (${c.length})`, `To check (${c.length})`)), el('ul', { class: 'voir' }, ...c.slice(0, 8).map(([w, t]) => el('li', {}, el('button', { class: 'lien', onclick: () => ouvre(w) }, t)))));
}
function ajuste() { const r = $('#table').getBoundingClientRect(), c = rendu.cadre; if (!r.width) return; const H = r.height - 56, k = Math.min((r.width - 24) / c.w, (H - 24) / c.h, 1.5); cam = { k, x: c.x - (r.width / k - c.w) / 2, y: c.y - (H / k - c.h) / 2 }; cadre(); }
function cadre() { if (!cam) return; const r = $('#table').getBoundingClientRect(); $('#dessin').setAttribute('viewBox', `${cam.x} ${cam.y} ${r.width / cam.k} ${r.height / cam.k}`); }
function zoom(f, X, Y) { if (!cam) return; const r = $('#table').getBoundingClientRect(); X ??= r.width / 2; Y ??= r.height / 2; const k = Math.min(4, Math.max(0.1, cam.k * f)); cam.x += X / cam.k - X / k; cam.y += Y / cam.k - Y / k; cam.k = k; cadre(); }
{
  const s = $('#dessin'), doigts = new Map(); let g = null;
  s.addEventListener('pointerdown', e => {
    s.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size > 1) { g = null; return; }
    const b = e.target.closest('[data-k]'), k = b && b.dataset.k; g = { k, x: e.clientX, y: e.clientY, bouge: false, cx: cam && cam.x, cy: cam && cam.y, p: k ? ((m.places[vue] || {})[k] || [0, 0]) : null };
  });
  s.addEventListener('pointermove', e => {
    if (!doigts.has(e.pointerId) || !cam) return;
    if (doigts.size === 2) { const o = [...doigts].find(([i]) => i !== e.pointerId)[1], a = doigts.get(e.pointerId), r = $('#table').getBoundingClientRect(), d = p => Math.hypot(p[0] - o[0], p[1] - o[1]) || 1; zoom(d([e.clientX, e.clientY]) / d(a), (o[0] + e.clientX) / 2 - r.left, (o[1] + e.clientY) / 2 - r.top); doigts.set(e.pointerId, [e.clientX, e.clientY]); return; }
    if (!g) return; const dx = (e.clientX - g.x) / cam.k, dy = (e.clientY - g.y) / cam.k; if (!g.bouge && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return; g.bouge = true;
    if (g.k) { (m.places[vue] ||= {})[g.k] = [Math.round(g.p[0] + dx), Math.round(g.p[1] + dy)]; trait(); } else { cam.x = g.cx - dx; cam.y = g.cy - dy; cadre(); }
  });
  const fin = e => { doigts.delete(e.pointerId); if (!g) return; if (g.bouge) { if (g.k) note(); } else if (e.type === 'pointerup') { choisi = g.k || ''; trait(); if (g.k) montre(g.k); } g = null; };
  s.addEventListener('pointerup', fin); s.addEventListener('pointercancel', fin);
  s.addEventListener('wheel', e => { e.preventDefault(); const r = s.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  new ResizeObserver(() => rendu && ajuste()).observe($('#table'));
}
function montre(k) {
  document.querySelectorAll('.ligne.vu').forEach(x => x.classList.remove('vu')); const n = cle(k.slice(2)), c = [...document.querySelectorAll('#saisie [data-n]')].find(i => (k[0] === 'e' ? net(i.dataset.id) === n : i.dataset.n.split(';').includes(cle(i.value)) || mots(i.value).some(v => cle(v) === n) || cle(i.value) === n));
  if (k === 's:') { $('#nom').focus(); $('#nom').select(); return; } if (c) { c.closest('.ligne').classList.add('vu'); c.focus({ preventScroll: true }); c.closest('.ligne').scrollIntoView({ block: 'nearest' }); }
}

/* ---------- saisie : cinq questions ---------- */
const Q = { uc: ['Qui l’utilise ?', 'Who uses it?', 'Cas d’utilisation', 'Use cases'], req: ['Que doit-il faire ?', 'What must it do?', 'Exigences', 'Requirements'], bdd: ['De quoi est-il fait ?', 'What is it made of?', 'Blocs (BDD)', 'Blocks (BDD)'], ibd: ['Qu’est-ce qui circule ?', 'What flows inside?', 'Blocs internes (IBD)', 'Internal blocks (IBD)'], stm: ['Comment il réagit ?', 'How does it react?', 'États', 'States'] };
const change = () => { trait(); bientot(); };
function champ(o, k, nom, c, p = {}) {
  let avant = o[k]; const i = el(p.long ? 'textarea' : 'input', { value: p.liste ? (o[k] || []).join(', ') : o[k] ?? '', placeholder: p.ex, list: p.dl, 'data-n': p.vise ? '' : null, 'data-id': p.id, rows: p.long && 2, autocomplete: 'off' });
  i.oninput = () => { o[k] = p.liste ? mots(i.value) : i.value; change(); };
  i.onfocus = () => { avant = o[k]; }; i.onchange = () => { if (p.renomme && net(avant) && net(o[k]) && avant !== o[k]) { p.renomme(net(avant), net(o[k])); avant = o[k]; change(); } };
  i.onkeydown = e => { if (e.key === 'Enter' && !p.long) { e.preventDefault(); i.dispatchEvent(new Event('change')); i.closest('.groupe').querySelector('.plus').click(); } };
  return el('div', { class: 'c' + c }, el('label', {}, nom, i));
}
function choix(o, k, nom, c, l) { const s = el('select', { onchange: () => { o[k] = s.value; change(); } }, ...l.map(([v, t]) => el('option', { value: v }, t))); if (!l.some(([v]) => v === (o[k] || ''))) s.append(el('option', { value: o[k] }, o[k])); s.value = o[k] || ''; return el('div', { class: 'c' + c }, el('label', {}, nom, s)); }
function groupe(liste, neuf, titre, rang, ajout) {
  const g = el('div', { class: 'groupe' }), lignes = el('div'), refait = i => { lignes.replaceChildren(...liste.map((o, n) => el('div', { class: 'ligne' }, ...rang(o), el('div', { class: 'c6' }, el('button', { class: 'lien', onclick: () => { liste.splice(n, 1); refait(); change(); } }, L('Supprimer', 'Delete')))))); if (i != null) { const c = lignes.children[i] && lignes.children[i].querySelector('input,select,textarea'); if (c) c.focus(); } };
  refait(); g.append(...(titre ? [el('h2', { style: 'margin-top:1.4rem;font-size:1rem' }, titre)] : []), lignes, el('button', { class: 'plus', style: 'margin-top:.6rem', onclick: () => { liste.push(neuf()); refait(liste.length - 1); } }, ajout)); return g;
}
const partout = (a, b) => { const r = v => (cle(v) === cle(a) ? b : v); for (const f of m.flux) { f.de = r(f.de); f.vers = r(f.vers); } for (const c of m.composants) c.dans = r(c.dans); for (const e of m.exigences) e.par = (e.par || []).map(r); for (const [v, x] of Object.entries(m.places)) for (const t of ['c:', 'a:']) if (x[t + a]) { x[t + b] = x[t + a]; delete x[t + a]; } };
function saisie() {
  const z = $('#saisie'), comps = () => m.composants.map(c => net(c.nom)).filter(Boolean), gens = () => m.acteurs.map(a => net(a.nom)).filter(Boolean), o = [el('h2', {}, L(Q[vue][0], Q[vue][1]))];
  if (vue === 'uc') o.push(el('p', { class: 'doux' }, L('Une personne ou une machine, puis ce qu’elle fait avec le système. Sépare par des virgules.', 'A person or a machine, then what it does with the system. Separate with commas.')),
    groupe(m.acteurs, () => ({ nom: '', fait: [] }), '', a => [champ(a, 'nom', L('Qui', 'Who'), 6, { ex: L('Habitant', 'Resident'), vise: 1, renomme: partout }), champ(a, 'fait', L('Fait quoi', 'Does what'), 6, { liste: 1, long: 1, vise: 1, ex: L('Ouvrir le portail, Fermer le portail', 'Open the gate, Close the gate') })], L('Ajouter quelqu’un', 'Add someone')),
    el('datalist', { id: 'dl-u' }, ...[...new Set(m.acteurs.flatMap(a => a.fait || []))].map(u => el('option', { value: u }))),
    groupe(m.liens, () => ({ de: '', vers: '', type: 'include' }), L('Liens entre usages', 'Links between uses'), l => [champ(l, 'de', L('Usage', 'Use'), 6, { dl: 'dl-u', vise: 1 }), choix(l, 'type', L('Lien', 'Link'), 6, [['include', L('demande toujours (include)', 'always needs (include)')], ['extend', L('complète parfois (extend)', 'sometimes extends (extend)')]]), champ(l, 'vers', L('Autre usage', 'Other use'), 6, { dl: 'dl-u', vise: 1 })], L('Ajouter un lien', 'Add a link')));
  if (vue === 'req') o.push(el('p', { class: 'doux' }, L('Le numéro 1.1 précise l’exigence 1. Choisis les composants qui répondent à chaque exigence.', 'Number 1.1 details requirement 1. Choose the components that satisfy each requirement.')),
    groupe(m.exigences, () => { const n = m.exigences.map(e => net(e.id)), d = n[n.length - 1] || '', b = d.includes('.') ? d.replace(/\.\d+$/, '') + '.' : d ? d + '.' : ''; let i = 1; while (n.includes(b + i)) i++; return { id: b + i, titre: '', texte: '', par: [] }; }, '', e => [champ(e, 'id', L('Numéro', 'Number'), 2), champ(e, 'titre', L('Titre', 'Title'), 4, { vise: 1, id: e.id, ex: L('Rapidité', 'Speed') }), champ(e, 'texte', L('Ce que le système doit faire', 'What the system shall do'), 6, { long: 1, ex: L('L’ouverture doit durer moins de 15 s.', 'The gate shall open in less than 15 s.') }), comps().length ? el('div', { class: 'c6' }, el('label', {}, L('Composants qui y répondent', 'Components that satisfy it')), puces(e, comps())) : null].filter(Boolean), L('Ajouter une exigence', 'Add a requirement')));
  if (vue === 'bdd') o.push(el('p', { class: 'doux' }, L('Les pièces du système. Les valeurs sont facultatives.', 'The parts of the system. Values are optional.')),
    groupe(m.composants, () => ({ nom: '', dans: '', valeurs: [] }), '', c => [champ(c, 'nom', L('Composant', 'Component'), 3, { vise: 1, ex: L('Moteur', 'Motor'), renomme: partout }), choix(c, 'dans', L('Fait partie de', 'Part of'), 3, [['', L('le système', 'the system')], ...comps().filter(n => n !== net(c.nom)).map(n => [n, n])]), champ(c, 'valeurs', L('Valeurs', 'Values'), 6, { liste: 1, ex: L('tension = 24 V, masse = 2 kg', 'voltage = 24 V, mass = 2 kg') })], L('Ajouter un composant', 'Add a component')));
  if (vue === 'ibd') { const b = [['', L('Choisir', 'Choose')], ...comps().map(n => [n, n]), ...gens().filter(n => !comps().includes(n)).map(n => [n, n])];
    o.push(el('p', { class: 'doux' }, comps().length ? L('Ce qui passe d’un composant à l’autre.', 'What goes from one component to another.') : L('Ajoute d’abord des composants dans « De quoi est-il fait ? ».', 'First add components in “What is it made of?”.')),
      groupe(m.flux, () => ({ de: '', vers: '', quoi: '', type: 'info' }), '', f => [choix(f, 'de', L('De', 'From'), 3, b), choix(f, 'vers', L('Vers', 'To'), 3, b), champ(f, 'quoi', L('Quoi', 'What'), 3, { ex: L('tension', 'voltage') }), choix(f, 'type', 'Type', 3, [['info', L('Information', 'Information')], ['energie', L('Énergie', 'Energy')], ['matiere', L('Matière', 'Matter')]])], L('Ajouter un flux', 'Add a flow'))); }
  if (vue === 'stm') o.push(el('p', { class: 'doux' }, L('Le premier état est le départ. Écris « Fin » pour un arrêt définitif.', 'The first state is the start. Write “End” for a final stop.')), el('datalist', { id: 'dl-e' }, ...[...new Set(m.etats.flatMap(t => [t.de, t.vers]).filter(Boolean))].map(u => el('option', { value: u }))),
    groupe(m.etats, () => ({ de: m.etats.length ? m.etats[m.etats.length - 1].vers : '', vers: '', quand: '' }), '', t => [champ(t, 'de', L('État', 'State'), 3, { dl: 'dl-e', vise: 1, ex: L('Fermé', 'Closed') }), champ(t, 'vers', L('Devient', 'Becomes'), 3, { dl: 'dl-e', vise: 1, ex: L('Ouvert', 'Open') }), champ(t, 'quand', L('Quand', 'When'), 6, { ex: L('ordre reçu', 'order received') })], L('Ajouter un changement', 'Add a change')));
  met(z, ...o);
}
function puces(e, noms) { const d = el('div', { class: 'puces' }); for (const n of noms) { const b = el('button', { 'aria-pressed': String((e.par || []).includes(n)), onclick: () => { e.par = (e.par || []).includes(n) ? e.par.filter(x => x !== n) : [...(e.par || []), n]; b.setAttribute('aria-pressed', String(e.par.includes(n))); change(); } }, n); d.append(b); } return d; }

/* ---------- IA ---------- */
let attente = false;
function blocIa() {
  const e = Ia.etat(), t = el('textarea', { id: 'dem', rows: 3, 'aria-label': L('Ta demande', 'Your request'), placeholder: plein() ? L('Ajoute un capteur de pluie relié à la carte.', 'Add a rain sensor linked to the controller.') : L('Un ventilateur qui démarre quand la pièce est trop chaude…', 'A fan that starts when the room is too hot…'), value: ($('#dem') || {}).value ?? '' });
  $('.ia').replaceChildren(el('h2', {}, plein() ? L('Demande un changement', 'Ask for a change') : L('Décris ton système', 'Describe your system')), t,
    el('div', { class: 'rang' }, plein() ? el('button', { class: 'fort', id: 'ia-mod', disabled: attente, onclick: () => demande(true) }, attente ? L('L’IA travaille…', 'The AI is working…') : L('Modifier', 'Change')) : null, el('button', { class: plein() ? '' : 'fort', id: 'ia-new', disabled: attente, onclick: () => demande(false) }, attente && !plein() ? L('L’IA travaille…', 'The AI is working…') : plein() ? L('Nouveau système', 'New system') : L('Créer les diagrammes', 'Create the diagrams'))),
    el('p', { class: 'doux', style: 'margin-bottom:0' }, e ? L('IA connectée : ', 'AI connected: ') + (e.service === 'gemini' ? 'Gemini' : 'OpenRouter') + '. ' : L('Aucune IA connectée. ', 'No AI connected. '), el('button', { class: 'lien', id: 'ia-con', onclick: () => fenetre() }, e ? L('Changer', 'Change') : L('Connecter une IA', 'Connect an AI'))));
}
function recois(rep, modif) {
  const n = complete(Ia.lis(rep)), noms = x => new Set([...x.acteurs, ...x.composants].map(c => cle(c.nom)).concat(x.exigences.map(e => cle(e.titre)))), A = noms(m), B = noms(n), plus = [...B].filter(x => !A.has(x)).length, moins = [...A].filter(x => !B.has(x)).length;
  if (modif) { n.places = m.places; if (!n.nom) n.nom = m.nom; } if (minuteur) note(); m = n; choisi = ''; cam = null; note(); const t = $('#dem'); if (t) t.value = ''; tout();
  dis(modif ? L(`Changement fait : ${plus} ajouté(s), ${moins} retiré(s). Relis le résultat.`, `Changed: ${plus} added, ${moins} removed. Check the result.`) : L('Diagrammes créés. Relis-les : une IA peut se tromper.', 'Diagrams created. Check them: an AI can be wrong.'), false, [L('Annuler', 'Undo'), () => va(-1)]);
}
async function demande(modif) {
  const t = $('#dem').value.trim(); if (!t) { dis(L('Écris d’abord ta demande.', 'Write your request first.'), true); $('#dem').focus(); return; }
  const txt = Ia.prepare(t, modif ? propre(m) : null); if (!Ia.etat()) return fenetre(txt, modif);
  attente = true; blocIa(); dis(''); try { const r = await Ia.demande(txt); attente = false; recois(r, modif); } catch (e) { attente = false; dis(e.message, true, [L('Copier-coller', 'Copy and paste'), () => fenetre(txt, modif)]); } blocIa();
}
function fenetre(txt, modif) {
  const f = $('#fen'), reste = el('input', { type: 'checkbox', id: 'reste' }), k = el('input', { type: 'password', id: 'cle', autocomplete: 'off', 'aria-label': L('Clé Gemini', 'Gemini key') }), rep = el('textarea', { rows: 4, id: 'rep', 'aria-label': L('Réponse de l’IA', 'AI answer') }), err = el('p', { role: 'alert', style: 'color:var(--mal);font-weight:500' });
  const suite = () => { f.close(); blocIa(); if (txt) demande(modif); else dis(L('IA connectée.', 'AI connected.')); };
  const site = (n, u) => el('button', { onclick: async () => { try { await navigator.clipboard.writeText(txt); window.open(u, '_blank', 'noopener'); } catch (e) { err.textContent = L('Copie impossible. Autorise le presse-papiers.', 'Cannot copy. Allow the clipboard.'); } } }, n);
  met(f, el('h2', { style: 'float:left' }, L('Connecter une IA', 'Connect an AI')), el('button', { style: 'float:right', onclick: () => f.close() }, L('Fermer', 'Close')), el('div', { style: 'clear:both' }),
    ...(txt ? [el('section', {}, el('h2', {}, L('Sans connexion : copier-coller', 'Without connecting: copy and paste')), el('p', { class: 'doux' }, L('Choisis ton IA : la demande est copiée. Colle-la là-bas, puis colle sa réponse ici.', 'Choose your AI: the request is copied. Paste it there, then paste the answer here.')), el('div', { class: 'rang', style: 'margin:.5rem 0' }, site('Claude', 'https://claude.ai/new'), site('ChatGPT', 'https://chatgpt.com/'), site('Gemini', 'https://gemini.google.com/app')), rep, el('button', { class: 'fort', id: 'rep-ok', style: 'margin-top:.5rem', onclick: () => { try { recois(rep.value, modif); f.close(); } catch (e) { err.textContent = e.message; } } }, L('Dessiner', 'Draw')))] : []),
    el('section', {}, el('h2', {}, 'OpenRouter'), el('p', { class: 'doux' }, L('Tu te connectes sur leur site, puis tu reviens ici. Les modèles gratuits ont une limite par jour.', 'You sign in on their site, then come back here. Free models have a daily limit.')), el('button', { class: txt ? '' : 'fort', id: 'or', onclick: () => { pose(SES, 'sysml-demande', $('#dem').value); Ia.ouvreOpenRouter(reste.checked); } }, L('Se connecter avec OpenRouter', 'Connect with OpenRouter'))),
    el('section', {}, el('h2', {}, 'Gemini'), el('p', { class: 'doux' }, L('Crée une clé sur ', 'Create a key on '), el('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'Google AI Studio'), L(', puis colle-la ici.', ', then paste it here.')), el('div', { class: 'rang', style: 'flex-wrap:nowrap' }, k, el('button', { id: 'cle-ok', onclick: () => { if (!k.value.trim()) { err.textContent = L('Colle d’abord ta clé.', 'Paste your key first.'); return; } Ia.garde('gemini', k.value.trim(), reste.checked); suite(); } }, L('Connecter', 'Connect')))),
    el('section', {}, el('label', { class: 'rang' }, reste, L('Rester connecté sur cet appareil (pas sur un ordinateur partagé)', 'Stay connected on this device (not on a shared computer)')), el('p', { class: 'doux' }, L('La clé reste dans ton navigateur. Ta demande et ton système sont envoyés au service choisi : n’écris rien de confidentiel.', 'The key stays in your browser. Your request and your system are sent to the service you choose: write nothing confidential.')), Ia.etat() ? el('button', { onclick: () => { Ia.oublie(); f.close(); blocIa(); dis(L('IA déconnectée.', 'AI disconnected.')); } }, L('Déconnecter l’IA', 'Disconnect the AI')) : null), err);
  if (!f.open) f.showModal();
}

/* ---------- fichiers ---------- */
const fichier = () => (net(m.nom) || 'systeme').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').toLowerCase();
function donne(b, n) { const a = el('a', { href: URL.createObjectURL(b), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const rien = () => dis(L('Ce diagramme est vide.', 'This diagram is empty.'), true);
const sortir = {
  svg() { const r = dessine(m, vue); if (!r) return rien(); donne(new Blob([enSvg(r)], { type: 'image/svg+xml' }), `${fichier()}-${vue}.svg`); },
  png() { const r = dessine(m, vue); if (!r) return rien(); const i = new Image(), u = URL.createObjectURL(new Blob([enSvg(r)], { type: 'image/svg+xml' })), k = Math.min(3, 8000 / Math.max(r.cadre.w, r.cadre.h)); i.onload = () => { const c = el('canvas', { width: Math.round(r.cadre.w * k), height: Math.round(r.cadre.h * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => donne(b, `${fichier()}-${vue}.png`)); }; i.src = u; },
  pdf() { const l = VUES.map(v => dessine(m, v)).filter(Boolean); if (!l.length) return rien(); $('#impression').innerHTML = l.map(enSvg).join(''); window.print(); },
  json() { note(); donne(new Blob([JSON.stringify(m, null, 1)], { type: 'application/json' }), fichier() + '.json'); }
};
$('#fichier').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); if (!Array.isArray(j.composants) || !Array.isArray(j.exigences)) throw 0; note(); m = complete(j); cam = null; choisi = ''; note(); tout(); } catch (x) { dis(L('Ce fichier ne vient pas de cette version de SysML Studio.', 'This file does not come from this version of SysML Studio.'), true); } };
function menu(b, l) { const v = $('#menu'); if (v) { v.remove(); if (v.de === b) return; } const r = b.getBoundingClientRect(), d = el('div', { id: 'menu', style: `left:${Math.max(4, Math.min(r.left, innerWidth - 260))}px;top:${r.bottom + scrollY + 4}px` }, ...l.map(([t, f]) => el('button', { onclick: () => { d.remove(); f(); } }, t))); d.de = b; document.body.append(d); d.firstChild.focus(); }
addEventListener('pointerdown', e => { const v = $('#menu'); if (v && !v.contains(e.target) && !v.de.contains(e.target)) v.remove(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#menu')) { const b = $('#menu').de; $('#menu').remove(); b.focus(); } if ((e.ctrlKey || e.metaKey) && !$('#fen').open && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); va(e.shiftKey ? 1 : -1); } if (k === 'y') { e.preventDefault(); va(1); } } });
addEventListener('beforeunload', () => minuteur && note());

/* ---------- écran ---------- */
function ouvre(v) { vue = v; choisi = ''; cam = null; onglets(); saisie(); trait(); }
function onglets() { $('.vues').replaceChildren(...VUES.map(v => el('button', { role: 'tab', 'aria-selected': String(v === vue), 'data-v': v, onclick: () => ouvre(v) }, L(Q[v][0], Q[v][1]), el('small', {}, L(Q[v][2], Q[v][3]))))); }
function tete() {
  const nom = el('input', { id: 'nom', value: m.nom, placeholder: L('Nom du système', 'System name'), 'aria-label': L('Nom du système', 'System name'), oninput: () => { m.nom = nom.value; change(); } });
  met($('.barre'), el('h1', {}, 'SysML Studio'), nom, el('button', { id: 'b-an', onclick: () => va(-1) }, L('Annuler', 'Undo')), el('button', { id: 'b-re', onclick: () => va(1) }, L('Rétablir', 'Redo')), el('span', { class: 'e' }),
    el('button', { id: 'b-fi', 'aria-haspopup': 'true', onclick: e => menu(e.currentTarget, [[L('Nouveau système', 'New system'), () => { note(); m = vide(); cam = null; choisi = ''; note(); tout(); dis(L('Système vide. Tu peux annuler.', 'Empty system. You can undo.')); }], [L('Ouvrir un fichier', 'Open a file'), () => $('#fichier').click()], [L('Enregistrer le système (.json)', 'Save the system (.json)'), sortir.json], [L('Voir l’exemple', 'See the example'), exemple]]) }, L('Fichier', 'File')),
    el('button', { id: 'b-ex', class: 'fort', style: 'background:#ffcf33;color:#0a2a2d;border-color:#ffcf33', 'aria-haspopup': 'true', onclick: e => menu(e.currentTarget, [[L('Image de ce diagramme (PNG)', 'Image of this diagram (PNG)'), sortir.png], [L('Dessin de ce diagramme (SVG)', 'Drawing of this diagram (SVG)'), sortir.svg], [L('Tous les diagrammes (PDF)', 'All diagrams (PDF)'), sortir.pdf]]) }, L('Exporter', 'Export')),
    invite ? el('button', { onclick: async () => { const i = invite; invite = null; i.prompt(); await i.userChoice; tete(); } }, L('Installer', 'Install')) : null,
    el('button', { id: 'b-la', lang: LANGUE === 'fr' ? 'en' : 'fr', onclick: () => { LANGUE = LANGUE === 'fr' ? 'en' : 'fr'; try { localStorage.setItem('sysml-studio:lang', LANGUE); } catch (e) { /* stockage indisponible */ } tout(); } }, LANGUE === 'fr' ? 'English' : 'Français')); boutons();
}
function exemple() { note(); m = complete(EXEMPLE()); cam = null; choisi = ''; note(); tout(); }
function tout() {
  document.documentElement.lang = LANGUE; tete(); onglets(); blocIa(); saisie();
  $('#rien').replaceChildren(el('h2', {}, plein() ? L('Ce diagramme est encore vide', 'This diagram is still empty') : L('Commence ici', 'Start here')), el('p', {}, plein() ? L('Réponds à la question à gauche, ou demande à l’IA.', 'Answer the question on the left, or ask the AI.') : L('Décris ton système, ou réponds aux cinq questions. Les cinq diagrammes se dessinent.', 'Describe your system, or answer the five questions. The five diagrams are drawn.')), plein() ? '' : el('button', { id: 'b-exemple', onclick: exemple }, L('Voir un exemple', 'See an example')));
  $('.outils').replaceChildren(el('button', { 'aria-label': L('Réduire', 'Zoom out'), onclick: () => zoom(1 / 1.25) }, '−'), el('button', { 'aria-label': L('Agrandir', 'Zoom in'), onclick: () => zoom(1.25) }, '+'), el('button', { onclick: ajuste }, L('Tout voir', 'Fit')), el('button', { id: 'b-ra', onclick: () => { delete m.places[vue]; note(); cam = null; trait(); } }, L('Ranger', 'Tidy')));
  $('#pied').replaceChildren(L('Fait par ', 'Made by '), el('a', { href: '/' }, 'Mohammed Souilah'), '. ', el('a', { href: 'https://github.com/souilah-MOHA/sysml-studio' }, L('Code source', 'Source code')), L('. Ton travail reste dans ce navigateur.', '. Your work stays in this browser.'));
  trait();
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; tete(); });
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
try { const j = JSON.parse(localStorage.getItem(CLE_M)); if (j) m = complete(j); } catch (e) { /* rien d'enregistré */ }
passe = [texte()]; tout();
Ia.retour().then(r => { if (r === null) return; const d = lit(SES, 'sysml-demande'); pose(SES, 'sysml-demande'); blocIa(); if (d) $('#dem').value = d; dis(r ? L('IA connectée. Tu peux envoyer ta demande.', 'AI connected. You can send your request.') : L('La connexion n’a pas marché. Réessaie, ou utilise le copier-coller.', 'The connection did not work. Try again, or use copy and paste.'), !r); });
