/* Connexion à une IA. La clé reste dans ce navigateur et n'est envoyée qu'au service choisi. */
'use strict';
const lit = (o, c) => { try { return o().getItem(c); } catch (e) { return null; } };
const pose = (o, c, v) => { try { v == null ? o().removeItem(c) : o().setItem(c, v); } catch (e) { /* stockage indisponible */ } };
const SES = () => sessionStorage, LOC = () => localStorage;
const Ia = {
  etat() { try { return JSON.parse(lit(SES, 'sysml-ia') || lit(LOC, 'sysml-ia')); } catch (e) { return null; } },
  garde(service, cle, reste) { this.oublie(); pose(reste ? LOC : SES, 'sysml-ia', JSON.stringify({ service, cle })); },
  oublie() { pose(SES, 'sysml-ia'); pose(LOC, 'sysml-ia'); },

  /* OpenRouter : la personne se connecte sur openrouter.ai, puis revient ici avec un code à usage unique (OAuth PKCE). */
  async ouvreOpenRouter(reste) {
    const b64 = t => btoa(String.fromCharCode(...new Uint8Array(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const secret = b64(crypto.getRandomValues(new Uint8Array(32))), defi = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
    pose(SES, 'sysml-retour', JSON.stringify({ secret, reste }));
    location.href = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(location.origin + location.pathname)}&code_challenge=${defi}&code_challenge_method=S256`;
  },
  async retour() {
    const code = new URLSearchParams(location.search).get('code'); if (!code) return null;
    history.replaceState(null, '', location.pathname);
    let r = null; try { r = JSON.parse(lit(SES, 'sysml-retour')); } catch (e) { /* rien */ } pose(SES, 'sysml-retour');
    if (!r) return false;
    try { const j = await this.json('https://openrouter.ai/api/v1/auth/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, code_verifier: r.secret, code_challenge_method: 'S256' }) }); if (!j.key) return false; this.garde('openrouter', j.key, r.reste); return true; } catch (e) { return false; }
  },
  async json(url, o) {
    let r; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 120000);
    try { r = await fetch(url, { ...o, signal: stop.signal }); if (r.ok) return await r.json(); } catch (e) { throw new Error(L('Connexion impossible. Vérifie Internet, puis réessaie.', 'Cannot connect. Check your internet, then try again.')); } finally { clearTimeout(t); }
    throw new Error([400, 401, 403].includes(r.status) ? L('Le service a refusé la connexion. Reconnecte ton IA.', 'The service refused the connection. Reconnect your AI.') : r.status === 429 ? L('Limite gratuite atteinte. Attends un peu, ou utilise le copier-coller.', 'Free limit reached. Wait a little, or use copy and paste.') : L(`Le service ne répond pas (erreur ${r.status}). Réessaie plus tard.`, `The service is not answering (error ${r.status}). Try again later.`));
  },
  async demande(texte) {
    const { service, cle } = this.etat();
    if (service === 'openrouter') {
      const r = await this.json('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openrouter/free', messages: [{ role: 'user', content: texte }] }) });
      return (((r.choices || [])[0] || {}).message || {}).content || '';
    }
    const base = 'https://generativelanguage.googleapis.com/v1beta/', headers = { 'x-goog-api-key': cle, 'Content-Type': 'application/json' }, version = n => parseFloat(/gemini-([\d.]+)/.exec(n)[1]);
    const noms = ((await this.json(base + 'models?pageSize=200', { headers })).models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name).filter(n => /^models\/gemini-[\d.]+-flash(-lite)?$/.test(n)).sort((a, b) => version(b) - version(a) || a.length - b.length);
    if (!noms.length) throw new Error(L('Aucun modèle disponible avec cette clé.', 'No model available with this key.'));
    const r = await this.json(base + noms[0] + ':generateContent', { method: 'POST', headers, body: JSON.stringify({ contents: [{ parts: [{ text: texte }] }] }) });
    return ((((r.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
  },

  /* La demande : le format attendu, le système actuel s'il existe, et les mots de la personne. */
  prepare(mots, modele) {
    const { places, ...actuel } = modele || {}, langue = LANGUE === 'en' ? 'anglais' : 'français';
    return `Tu es ingénieur système. ${modele ? 'Voici un système décrit en JSON. Applique la demande et rends le JSON complet, sans rien perdre du reste.' : 'Décris le système demandé en JSON pour dessiner ses diagrammes SysML.'}

${modele ? `<systeme>\n${JSON.stringify(actuel)}\n</systeme>\n\n` : ''}<demande>
${mots}
</demande>

Réponds seulement avec un objet JSON de cette forme (exemple d'un autre système) :
{"nom":"Portail automatique",
"acteurs":[{"nom":"Habitant","fait":["Ouvrir le portail"]}],
"liens":[{"de":"Ouvrir le portail","vers":"Vérifier le passage","type":"include"}],
"exigences":[{"id":"1","titre":"Ouvrir","texte":"Le portail doit laisser passer une voiture.","par":[]},{"id":"1.1","titre":"Rapidité","texte":"L'ouverture doit durer moins de 15 s.","par":["Moteur"]}],
"composants":[{"nom":"Moteur","dans":"","valeurs":["tension = 24 V"]}],
"flux":[{"de":"Carte","vers":"Moteur","quoi":"tension","type":"energie"}],
"etats":[{"de":"Fermé","vers":"Ouverture","quand":"ordre reçu"}]}

Règles :
- "type" d'un lien : include ou extend (pour extend, "de" est l'usage en option). "type" d'un flux : energie, info ou matiere.
- Une exigence 1.1 précise l'exigence 1. "par" cite les composants qui y répondent.
- "dans" cite le composant qui contient celui-ci, ou reste vide.
- Le premier état de "etats" est l'état de départ.
- Garde exactement le même nom pour un même composant partout.
- Noms courts, 1 à 4 mots, en ${langue}. Entre 3 et 10 éléments par liste.
- N'invente aucune valeur chiffrée : écris « à définir » si elle manque.`;
  },
  lis(texte) {
    const a = texte.indexOf('{'), z = texte.lastIndexOf('}'); let j;
    try { j = JSON.parse(texte.slice(a, z + 1).replace(/,\s*([}\]])/g, '$1')); } catch (e) { j = null; }
    if (!j || !['acteurs', 'exigences', 'composants', 'flux', 'etats'].some(c => Array.isArray(j[c]) && j[c].length)) throw new Error(L('La réponse n’est pas complète. Redemande à l’IA, ou copie toute sa réponse.', 'The answer is incomplete. Ask the AI again, or copy its whole answer.'));
    return j;
  }
};
